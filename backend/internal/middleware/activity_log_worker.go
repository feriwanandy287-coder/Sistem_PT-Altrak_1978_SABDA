package middleware

import (
	"context"
	"log"
	"sync"
	"system-sabda/internal/domain"
	"system-sabda/pkg/utils"
	"time"

	"go.uber.org/zap"
	"gorm.io/gorm"
)

// ✅ PERBAIKAN KRITIS #2: Activity Log Worker Pool
// Menggantikan per-request goroutine dengan bounded worker pool
// Prevents goroutine leak dan memory exhaustion under load

// ActivityLogWorker manages a pool of workers processing activity logs
// from a bounded queue dengan graceful shutdown
type ActivityLogWorker struct {
	db        *gorm.DB
	queue     chan *domain.ActivityLog
	wg        sync.WaitGroup
	cancel    context.CancelFunc
	ctx       context.Context
	mu        sync.Mutex
	isRunning bool
}

var activityLogWorker *ActivityLogWorker

// InitActivityLogWorker initializes the activity log worker pool
// Call this from main.go during startup
// Workers: 3 (tunable based on load)
// Queue size: 1000 (drops logs if queue full to prevent memory exhaustion)
func InitActivityLogWorker(db *gorm.DB) {
	mu.Lock()
	defer mu.Unlock()

	if activityLogWorker != nil {
		utils.Info("Activity log worker already initialized, skipping")
		return
	}

	ctx, cancel := context.WithCancel(context.Background())
	worker := &ActivityLogWorker{
		db:        db,
		queue:     make(chan *domain.ActivityLog, 1000), // Bounded queue
		cancel:    cancel,
		ctx:       ctx,
		isRunning: true,
	}

	// Start 3 worker goroutines (not per-request)
	// 3 workers dapat handle ~300 logs/sec = safe untuk most deployments
	const numWorkers = 3
	for i := 0; i < numWorkers; i++ {
		worker.wg.Add(1)
		go worker.processLogs(i + 1)
	}

	activityLogWorker = worker
	utils.Info("Activity log worker pool initialized",
		zap.Int("workers", numWorkers),
		zap.Int("queue_size", 1000),
	)
}

// processLogs processes logs from the bounded queue
// Each worker runs in its own goroutine and drains remaining logs on shutdown
func (w *ActivityLogWorker) processLogs(workerID int) {
	defer w.wg.Done()

	for {
		select {
		case <-w.ctx.Done():
			// Drain remaining logs before exiting
			w.drainPendingLogs(workerID)
			return

		case log := <-w.queue:
			if log == nil {
				return
			}

			if err := w.db.Create(log).Error; err != nil {
				utils.Error("Failed to save activity log",
					zap.Error(err),
					zap.String("username", log.Username),
					zap.String("action", log.Action),
					zap.String("module", log.Module),
					zap.Int("worker", workerID),
				)
			}
		}
	}
}

// drainPendingLogs drains remaining logs from queue during shutdown
// Ensures no logs are lost when worker stops
func (w *ActivityLogWorker) drainPendingLogs(workerID int) {
	count := 0
	for {
		select {
		case log := <-w.queue:
			if log == nil {
				return
			}
			if err := w.db.Create(log).Error; err != nil {
				utils.Error("Failed to save activity log during shutdown",
					zap.Error(err),
					zap.String("username", log.Username),
					zap.String("action", log.Action),
					zap.Int("worker", workerID),
				)
			}
			count++
		default:
			if count > 0 {
				utils.Info("Drained pending activity logs",
					zap.Int("count", count),
					zap.Int("worker", workerID),
				)
			}
			return
		}
	}
}

// QueueLog queue activity log asynchronously (non-blocking, bounded)
// If queue is full, log is dropped and error is logged
// Returns error only if worker not available (for error handling in middleware)
func (w *ActivityLogWorker) QueueLog(log *domain.ActivityLog) error {
	if w == nil || w.ctx.Err() != nil {
		utils.Warn("Activity log worker not available, skipping log",
			zap.String("username", log.Username),
		)
		return nil // Silent skip during shutdown
	}

	w.mu.Lock()
	isRunning := w.isRunning
	w.mu.Unlock()

	if !isRunning {
		return nil
	}

	select {
	case w.queue <- log:
		// Successfully queued
		return nil
	case <-w.ctx.Done():
		// Worker shutting down
		utils.Warn("Activity log worker shutting down, skipping log",
			zap.String("username", log.Username),
		)
		return nil
	default:
		// Queue full, log the overflow (don't crash, just skip)
		utils.Error("Activity log queue full, dropping log",
			zap.String("username", log.Username),
			zap.String("action", log.Action),
			zap.Int("queue_size", 1000),
		)
		return nil // Return nil to not break request handling
	}
}

// ShutdownActivityLogWorker gracefully shuts down the activity log worker
// Drains all pending logs before returning
// Call this from main.go during graceful shutdown
// timeout: max time to wait for graceful drain
func ShutdownActivityLogWorker(timeout time.Duration) {
	mu.Lock()
	if activityLogWorker == nil {
		mu.Unlock()
		return
	}
	mu.Unlock()

	log.Println("[shutdown] Waiting for pending activity logs...")

	activityLogWorker.mu.Lock()
	activityLogWorker.isRunning = false
	activityLogWorker.mu.Unlock()

	activityLogWorker.cancel()

	// Close queue to signal workers to drain and exit
	close(activityLogWorker.queue)

	// Wait with timeout
	done := make(chan struct{})
	go func() {
		activityLogWorker.wg.Wait()
		close(done)
	}()

	select {
	case <-done:
		log.Println("[shutdown] ✅ Activity logs flushed")
	case <-time.After(timeout):
		log.Println("[shutdown] ⚠️  Timeout waiting for activity logs (some logs may have been dropped)")
	}

	mu.Lock()
	activityLogWorker = nil
	mu.Unlock()
}

// getActivityLogWorker returns the singleton activity log worker
// Used by middleware to queue logs
func getActivityLogWorker() *ActivityLogWorker {
	mu.Lock()
	defer mu.Unlock()
	return activityLogWorker
}

// Global mutex untuk thread-safe access ke singleton
var mu sync.Mutex
