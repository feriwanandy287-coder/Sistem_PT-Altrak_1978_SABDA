package job

import (
	"context"
	"strings"
	"system-sabda/internal/domain"
	"time"
)

type JobService interface {
	CreateJob(ctx context.Context, jobType, description string, totalItems int, branchID, userID uint) (*domain.BackgroundJob, error)
	CreateJobWithPayload(ctx context.Context, jobType, description, payload string, totalItems int, branchID, userID uint) (*domain.BackgroundJob, error)
	StartJob(ctx context.Context, jobID uint) error
	UpdateProgress(ctx context.Context, jobID uint, processed int, description string) error
	CompleteJob(ctx context.Context, jobID uint) error
	FailJob(ctx context.Context, jobID uint, message string) error
	GetActiveJobs(ctx context.Context, branchID uint) ([]domain.BackgroundJob, error)
	ListJobs(ctx context.Context, page, limit int, branchID uint) ([]domain.BackgroundJob, int64, error)
	GetJobByID(ctx context.Context, id uint) (*domain.BackgroundJob, error)
}

type serviceImpl struct {
	repo JobRepository
}

func NewService(repo JobRepository) JobService {
	return &serviceImpl{repo: repo}
}

func (s *serviceImpl) CreateJob(ctx context.Context, jobType, description string, totalItems int, branchID, userID uint) (*domain.BackgroundJob, error) {
	return s.CreateJobWithPayload(ctx, jobType, description, "", totalItems, branchID, userID)
}

func (s *serviceImpl) CreateJobWithPayload(ctx context.Context, jobType, description, payload string, totalItems int, branchID, userID uint) (*domain.BackgroundJob, error) {
	normalizedJobType := strings.ToUpper(strings.TrimSpace(jobType))
	if normalizedJobType == "" {
		normalizedJobType = "GENERIC"
	}

	job := &domain.BackgroundJob{
		JobType:      normalizedJobType,
		Description:  description,
		Payload:      payload,
		QueueName:    normalizedJobType,
		Status:       "PENDING",
		TotalItems:   totalItems,
		Progress:     0,
		BranchID:     branchID,
		CreatedBy:    userID,
		MaxRetries:   3,
		AttemptCount: 0,
	}
	err := s.repo.Create(ctx, job)
	return job, err
}

func (s *serviceImpl) StartJob(ctx context.Context, jobID uint) error {
	job, err := s.repo.GetByID(ctx, jobID)
	if err != nil {
		return err
	}
	now := time.Now()
	job.Status = "PROCESSING"
	job.StartedAt = &now
	return s.repo.Update(ctx, job)
}

func (s *serviceImpl) UpdateProgress(ctx context.Context, jobID uint, processed int, description string) error {
	job, err := s.repo.GetByID(ctx, jobID)
	if err != nil {
		return err
	}
	job.Processed = processed
	if job.TotalItems > 0 {
		job.Progress = (processed * 100) / job.TotalItems
	}
	if description != "" {
		job.Description = description
	}
	return s.repo.Update(ctx, job)
}

func (s *serviceImpl) CompleteJob(ctx context.Context, jobID uint) error {
	job, err := s.repo.GetByID(ctx, jobID)
	if err != nil {
		return err
	}
	now := time.Now()
	job.Status = "COMPLETED"
	job.Progress = 100
	job.CompletedAt = &now
	return s.repo.Update(ctx, job)
}

func (s *serviceImpl) FailJob(ctx context.Context, jobID uint, message string) error {
	job, err := s.repo.GetByID(ctx, jobID)
	if err != nil {
		return err
	}
	now := time.Now()
	job.Status = "FAILED"
	job.ErrorMessage = message
	job.CompletedAt = &now
	return s.repo.Update(ctx, job)
}

func (s *serviceImpl) GetActiveJobs(ctx context.Context, branchID uint) ([]domain.BackgroundJob, error) {
	return s.repo.ListActive(ctx, branchID)
}

func (s *serviceImpl) ListJobs(ctx context.Context, page, limit int, branchID uint) ([]domain.BackgroundJob, int64, error) {
	return s.repo.ListAll(ctx, page, limit, branchID)
}

func (s *serviceImpl) GetJobByID(ctx context.Context, id uint) (*domain.BackgroundJob, error) {
	return s.repo.GetByID(ctx, id)
}
