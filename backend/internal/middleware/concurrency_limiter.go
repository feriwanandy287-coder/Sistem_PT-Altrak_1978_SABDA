package middleware

import (
	"context"
	"log"
	"sync"
	"sync/atomic"
	"time"

	"github.com/gofiber/fiber/v2"
)

// ConcurrencyLimiterConfig holds configuration for the concurrency limiter middleware
type ConcurrencyLimiterConfig struct {
	// MaxConcurrent adalah jumlah maksimal goroutine simultan yang diizinkan
	// Untuk cPanel dengan 25 Entry Processes limit, set ke 20 (buffer 5 slot)
	MaxConcurrent int

	// WaitTimeout adalah berapa lama request boleh menunggu di queue
	// Jika timeout, return 503 (Service Unavailable)
	WaitTimeout time.Duration

	// QueueSize adalah ukuran maksimal queue waiting requests
	// Jika queue penuh, return 503 immediately
	QueueSize int
}

// DefaultConcurrencyLimiterConfig memberikan default values
func DefaultConcurrencyLimiterConfig() ConcurrencyLimiterConfig {
	return ConcurrencyLimiterConfig{
		MaxConcurrent: 20,              // cPanel limit 25 - buffer 5
		WaitTimeout:   5 * time.Second, // Wait max 5 second
		QueueSize:     50,              // Queue up to 50 pending requests
	}
}

func DefaultExportConcurrencyLimiterConfig() ConcurrencyLimiterConfig {
	return ConcurrencyLimiterConfig{
		MaxConcurrent: 6,               // reserve capacity for export-heavy flows
		WaitTimeout:   4 * time.Second, // export requests may wait a little longer
		QueueSize:     10,              // keep export queue small to preserve app capacity
	}
}

var exportConcurrencyLimiter = NewConcurrencyLimiter(DefaultExportConcurrencyLimiterConfig())

func ExportConcurrencyLimiterMiddleware() fiber.Handler {
	return exportConcurrencyLimiter.Middleware()
}

func ExportCircuitBreakerMiddleware() fiber.Handler {
	return exportConcurrencyLimiter.CircuitBreakerMiddleware(CircuitBreakerConfig{
		Threshold:     5,
		RejectMessage: "Layanan ekspor sedang sibuk. Silakan coba lagi dalam beberapa saat.",
	})
}

// ConcurrencyLimiter adalah instance untuk managing goroutine concurrency
type ConcurrencyLimiter struct {
	config        ConcurrencyLimiterConfig
	semaphore     chan struct{} // Slot untuk active goroutines
	waitingQueue  int32         // Atomic counter untuk waiting requests
	activeCount   int32         // Atomic counter untuk active goroutines
	mu            sync.Mutex    // Protect stats
	totalRequests int64         // Stats: total requests
	rejectedCount int64         // Stats: rejected (queue full)
	timeoutCount  int64         // Stats: timeout while waiting
}

// NewConcurrencyLimiter membuat instance concurrency limiter
func NewConcurrencyLimiter(cfg ConcurrencyLimiterConfig) *ConcurrencyLimiter {
	if cfg.MaxConcurrent <= 0 {
		cfg.MaxConcurrent = DefaultConcurrencyLimiterConfig().MaxConcurrent
	}
	if cfg.WaitTimeout <= 0 {
		cfg.WaitTimeout = DefaultConcurrencyLimiterConfig().WaitTimeout
	}
	if cfg.QueueSize <= 0 {
		cfg.QueueSize = DefaultConcurrencyLimiterConfig().QueueSize
	}

	cl := &ConcurrencyLimiter{
		config:    cfg,
		semaphore: make(chan struct{}, cfg.MaxConcurrent),
	}

	// Goroutine untuk logging stats setiap 30 detik (optional)
	go cl.logStats()

	return cl
}

// logStats mencatat statistik setiap 30 detik untuk observability
func (cl *ConcurrencyLimiter) logStats() {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for range ticker.C {
		active := atomic.LoadInt32(&cl.activeCount)
		waiting := atomic.LoadInt32(&cl.waitingQueue)

		cl.mu.Lock()
		total := cl.totalRequests
		rejected := cl.rejectedCount
		timeouts := cl.timeoutCount
		cl.mu.Unlock()

		log.Printf(
			"[ConcurrencyLimiter] Active=%d, Waiting=%d, Total=%d, Rejected=%d, Timeouts=%d",
			active, waiting, total, rejected, timeouts,
		)
	}
}

// Middleware returns Fiber handler untuk concurrency limiting
func (cl *ConcurrencyLimiter) Middleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		// Increment total requests counter
		cl.mu.Lock()
		cl.totalRequests++
		totalReqs := cl.totalRequests
		cl.mu.Unlock()

		// Check if waiting queue sudah penuh
		currentWaiting := atomic.LoadInt32(&cl.waitingQueue)
		if currentWaiting >= int32(cl.config.QueueSize) {
			cl.mu.Lock()
			cl.rejectedCount++
			cl.mu.Unlock()

			log.Printf("[ConcurrencyLimiter] Request #%d REJECTED (queue full: %d/%d)",
				totalReqs, currentWaiting, cl.config.QueueSize)

			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"success":    false,
				"message":    "Sistem sedang kewalahan. Silakan coba lagi dalam beberapa detik.",
				"error":      "service_overloaded",
				"retryAfter": 5,
			})
		}

		// Increment waiting counter
		atomic.AddInt32(&cl.waitingQueue, 1)

		// Create context dengan timeout untuk acquire semaphore
		ctx, cancel := context.WithTimeout(c.Context(), cl.config.WaitTimeout)
		defer cancel()

		// Try to acquire semaphore slot dengan timeout
		select {
		case cl.semaphore <- struct{}{}:
			// ✅ Acquired slot
			atomic.AddInt32(&cl.waitingQueue, -1) // Decrement waiting
			atomic.AddInt32(&cl.activeCount, 1)   // Increment active

			log.Printf("[ConcurrencyLimiter] Request #%d ACCEPTED (active=%d/%d)",
				totalReqs, atomic.LoadInt32(&cl.activeCount), cl.config.MaxConcurrent)

			defer func() {
				<-cl.semaphore                       // Release slot
				atomic.AddInt32(&cl.activeCount, -1) // Decrement active
			}()

			// Continue to next handler
			return c.Next()

		case <-ctx.Done():
			// ❌ Timeout waiting for slot
			atomic.AddInt32(&cl.waitingQueue, -1) // Decrement waiting

			cl.mu.Lock()
			cl.timeoutCount++
			cl.mu.Unlock()

			log.Printf("[ConcurrencyLimiter] Request #%d TIMEOUT (waited %v, active=%d/%d)",
				totalReqs, cl.config.WaitTimeout, atomic.LoadInt32(&cl.activeCount), cl.config.MaxConcurrent)

			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"success":    false,
				"message":    "Antrian permintaan penuh. Silakan coba lagi nanti.",
				"error":      "request_queue_timeout",
				"retryAfter": 10,
			})
		}
	}
}

// GetStats returns current statistics (untuk monitoring)
func (cl *ConcurrencyLimiter) GetStats() map[string]interface{} {
	active := atomic.LoadInt32(&cl.activeCount)
	waiting := atomic.LoadInt32(&cl.waitingQueue)

	cl.mu.Lock()
	defer cl.mu.Unlock()

	return map[string]interface{}{
		"max_concurrent":      cl.config.MaxConcurrent,
		"active_goroutines":   active,
		"waiting_requests":    waiting,
		"total_requests":      cl.totalRequests,
		"rejected_requests":   cl.rejectedCount,
		"timeout_requests":    cl.timeoutCount,
		"utilization_percent": float64(active) / float64(cl.config.MaxConcurrent) * 100,
	}
}

// CircuitBreakerConfig holds configuration for circuit breaker
type CircuitBreakerConfig struct {
	// Threshold adalah entry process percentage yang trigger circuit breaker
	// Jika active goroutines > threshold, reject new requests
	// Contoh: threshold=23 dari max_concurrent=20 berarti cadangan 2
	Threshold int32

	// RejectMessage adalah pesan error yang dikembalikan
	RejectMessage string
}

// DefaultCircuitBreakerConfig provides default values
func DefaultCircuitBreakerConfig() CircuitBreakerConfig {
	return CircuitBreakerConfig{
		Threshold:     18, // Start rejecting at 18/20 (90% utilization)
		RejectMessage: "Sistem sedang kewalahan. Permintaan baru ditolak sementara.",
	}
}

// CircuitBreaker middleware untuk mencegah overload
// Ini layer kedua defense: jika concurrent limiter belum cukup, circuit breaker stop cascade
func (cl *ConcurrencyLimiter) CircuitBreakerMiddleware(cfg CircuitBreakerConfig) fiber.Handler {
	if cfg.Threshold <= 0 {
		cfg.Threshold = DefaultCircuitBreakerConfig().Threshold
	}

	return func(c *fiber.Ctx) error {
		active := atomic.LoadInt32(&cl.activeCount)

		if active > cfg.Threshold {
			log.Printf("[CircuitBreaker] OPEN: active=%d > threshold=%d, rejecting request",
				active, cfg.Threshold)

			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"success": false,
				"message": cfg.RejectMessage,
				"error":   "circuit_breaker_open",
			})
		}

		return c.Next()
	}
}

// HealthCheckEndpoint untuk monitoring entry process usage
// Bisa dipanggil dari /api/health atau /metrics
func (cl *ConcurrencyLimiter) HealthCheckEndpoint() map[string]interface{} {
	stats := cl.GetStats()

	// Determine health status
	utilization := stats["utilization_percent"].(float64)
	status := "healthy"
	if utilization > 80 {
		status = "degraded"
	} else if utilization > 95 {
		status = "critical"
	}

	return map[string]interface{}{
		"status": status,
		"concurrency": map[string]interface{}{
			"active":  stats["active_goroutines"],
			"max":     stats["max_concurrent"],
			"percent": utilization,
			"waiting": stats["waiting_requests"],
		},
		"requests": map[string]interface{}{
			"total":    stats["total_requests"],
			"rejected": stats["rejected_requests"],
			"timeout":  stats["timeout_requests"],
		},
	}
}
