package service

import (
	"context"
	"log"
	"runtime/debug"
	"sync"
	"system-sabda/pkg/utils"
	"time"

	"go.uber.org/zap"
)

// ✅ PERBAIKAN #6: Background Task Manager
// Menggantikan untracked goroutines dengan managed task lifecycle
// Features:
// - Tracked goroutine execution dengan WaitGroup
// - Graceful shutdown dengan timeout
// - Panic recovery dengan stack trace logging
// - Context cancellation awareness
// - Per-task error logging

// BackgroundTask represents a managed background task
type BackgroundTask struct {
	name      string
	cancel    context.CancelFunc
	ctx       context.Context
	wg        sync.WaitGroup
	mu        sync.Mutex
	isRunning bool
}

// BackgroundTaskManager manages lifecycle of all background tasks
type BackgroundTaskManager struct {
	tasks  map[string]*BackgroundTask
	mu     sync.RWMutex
	closed bool
}

var taskManager = &BackgroundTaskManager{
	tasks: make(map[string]*BackgroundTask),
}

// NewBackgroundTask creates a new managed background task
// name: unique task identifier for logging/debugging
// fn: function to run in background
// Returns: task context to use in goroutine for cancellation awareness
func (m *BackgroundTaskManager) NewTask(name string, fn func(ctx context.Context)) {
	m.mu.Lock()
	if m.closed {
		m.mu.Unlock()
		utils.Warn("Background task manager is closed, skipping task", zap.String("task", name))
		return
	}
	m.mu.Unlock()

	ctx, cancel := context.WithCancel(context.Background())
	task := &BackgroundTask{
		name:      name,
		cancel:    cancel,
		ctx:       ctx,
		isRunning: true,
	}

	m.mu.Lock()
	m.tasks[name] = task
	m.mu.Unlock()

	task.wg.Add(1)
	go func() {
		defer task.wg.Done()
		defer m.removeTask(name)

		// ✅ Panic recovery dengan stack trace
		defer func() {
			if r := recover(); r != nil {
				utils.Error("Background task panicked",
					zap.String("task", name),
					zap.Any("panic", r),
					zap.String("stack", string(debug.Stack())),
				)
			}
		}()

		log.Printf("[task] Starting background task: %s", name)
		fn(ctx)
		log.Printf("[task] Background task completed: %s", name)
	}()
}

// removeTask removes task from manager
func (m *BackgroundTaskManager) removeTask(name string) {
	m.mu.Lock()
	delete(m.tasks, name)
	m.mu.Unlock()
}

// StopTask stops a specific background task
func (m *BackgroundTaskManager) StopTask(name string) {
	m.mu.RLock()
	task, ok := m.tasks[name]
	m.mu.RUnlock()

	if !ok {
		return
	}

	task.mu.Lock()
	if !task.isRunning {
		task.mu.Unlock()
		return
	}
	task.isRunning = false
	task.mu.Unlock()

	task.cancel()
	task.wg.Wait()
}

// ShutdownAll stops all background tasks gracefully
// timeout: max time to wait for all tasks to complete
func (m *BackgroundTaskManager) ShutdownAll(timeout time.Duration) {
	m.mu.Lock()
	if m.closed {
		m.mu.Unlock()
		return
	}
	m.closed = true

	tasks := make([]*BackgroundTask, 0, len(m.tasks))
	for _, task := range m.tasks {
		tasks = append(tasks, task)
	}
	m.mu.Unlock()

	log.Printf("[shutdown] Stopping %d background tasks...", len(tasks))

	// Signal all tasks to stop
	for _, task := range tasks {
		task.mu.Lock()
		task.isRunning = false
		task.mu.Unlock()
		task.cancel()
	}

	// Wait with timeout
	done := make(chan struct{})
	go func() {
		var wg sync.WaitGroup
		for _, task := range tasks {
			wg.Add(1)
			go func(t *BackgroundTask) {
				t.wg.Wait()
				wg.Done()
			}(task)
		}
		wg.Wait()
		close(done)
	}()

	select {
	case <-done:
		log.Println("[shutdown] ✅ All background tasks stopped")
	case <-time.After(timeout):
		log.Printf("[shutdown] ⚠️ Timeout waiting for %d tasks to stop", len(tasks))
	}

	m.mu.Lock()
	m.tasks = make(map[string]*BackgroundTask)
	m.mu.Unlock()
}

// GetTaskManager returns the global task manager
func GetTaskManager() *BackgroundTaskManager {
	return taskManager
}

// ============= Convenience Functions =============

// StartBackgroundTask is shorthand for GetTaskManager().NewTask()
func StartBackgroundTask(name string, fn func(ctx context.Context)) {
	GetTaskManager().NewTask(name, fn)
}

// StopBackgroundTask is shorthand for GetTaskManager().StopTask()
func StopBackgroundTask(name string) {
	GetTaskManager().StopTask(name)
}

// ShutdownBackgroundTasks is shorthand for GetTaskManager().ShutdownAll()
func ShutdownBackgroundTasks(timeout time.Duration) {
	GetTaskManager().ShutdownAll(timeout)
}
