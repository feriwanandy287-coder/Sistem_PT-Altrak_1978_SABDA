package job

import (
	"context"
	"encoding/json"
	"fmt"
	"strings"
	"time"

	"system-sabda/internal/domain"
	"system-sabda/pkg/utils"
	"go.uber.org/zap"
)

type JobProcessor func(ctx context.Context, job *domain.BackgroundJob) error

type JobWorker struct {
	repo         JobRepository
	processors   map[string]JobProcessor
	queueName    string
	pollInterval time.Duration
	concurrency  int
	semaphore    chan struct{}
}

func NewWorker(repo JobRepository, queueName string, concurrency int, pollInterval time.Duration) *JobWorker {
	if concurrency <= 0 {
		concurrency = 1
	}
	if pollInterval <= 0 {
		pollInterval = 5 * time.Second
	}

	return &JobWorker{
		repo:         repo,
		processors:   make(map[string]JobProcessor),
		queueName:    queueName,
		pollInterval: pollInterval,
		concurrency:  concurrency,
		semaphore:    make(chan struct{}, concurrency),
	}
}

func (w *JobWorker) RegisterProcessor(jobType string, processor JobProcessor) {
	w.processors[strings.ToUpper(strings.TrimSpace(jobType))] = processor
}

func (w *JobWorker) Start(ctx context.Context) {
	ticker := time.NewTicker(w.pollInterval)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			utils.Log.Info("Job worker stopped", zap.String("queue", w.queueName))
			return
		case <-ticker.C:
			w.processPendingJobs(ctx)
		}
	}
}

func (w *JobWorker) processPendingJobs(ctx context.Context) {
	jobs, err := w.repo.ListPending(ctx, w.queueName, w.concurrency)
	if err != nil {
		utils.Log.Error("Job worker failed to list pending jobs", zap.String("queue", w.queueName), zap.Error(err))
		return
	}

	for _, job := range jobs {
		select {
		case w.semaphore <- struct{}{}:
			jobCopy := job
			go func() {
				defer func() { <-w.semaphore }()
				if err := w.handleJob(ctx, &jobCopy); err != nil {
					utils.Log.Error("Job processing failed", zap.Uint("job_id", jobCopy.ID), zap.Error(err))
				}
			}()
		default:
			return
		}
	}
}

func (w *JobWorker) handleJob(ctx context.Context, job *domain.BackgroundJob) error {
	processor, ok := w.processors[strings.ToUpper(strings.TrimSpace(job.JobType))]
	if !ok {
		job.ErrorMessage = fmt.Sprintf("no processor registered for job type %s", job.JobType)
		job.Status = "FAILED"
		return w.repo.Update(ctx, job)
	}

	now := time.Now()
	job.Status = "PROCESSING"
	job.StartedAt = &now
	job.WorkerName = fmt.Sprintf("worker-%s", w.queueName)
	if err := w.repo.Update(ctx, job); err != nil {
		return err
	}

	err := processor(ctx, job)
	if err != nil {
		job.AttemptCount++
		job.ErrorMessage = err.Error()
		if job.AttemptCount >= job.MaxRetries {
			job.Status = "FAILED"
		} else {
			job.Status = "PENDING"
		}
		return w.repo.Update(ctx, job)
	}

	if job.Progress < 100 {
		job.Progress = 100
	}
	job.Status = "COMPLETED"
	completedAt := time.Now()
	job.CompletedAt = &completedAt
	if job.ExpiresAt == nil {
		expires := time.Now().Add(24 * time.Hour)
		job.ExpiresAt = &expires
	}

	if err := w.repo.Update(ctx, job); err != nil {
		utils.Log.Error("Failed to persist completed job", zap.Uint("job_id", job.ID), zap.Error(err))
		return err
	}

	utils.Log.Info("Job completed successfully", zap.Uint("job_id", job.ID), zap.String("job_type", job.JobType), zap.String("result_path", job.ResultPath))
	return nil
}

type ExportPdfPayload struct {
	Module   string `json:"module"`
	Search   string `json:"search"`
	Cutoff   string `json:"cutoff"`
	FileName string `json:"file_name"`
}

func ParseExportPdfPayload(payload string) (*ExportPdfPayload, error) {
	var parsed ExportPdfPayload
	if err := json.Unmarshal([]byte(payload), &parsed); err != nil {
		return nil, err
	}
	return &parsed, nil
}
