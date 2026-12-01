package job

import (
	"context"
	"system-sabda/internal/domain"
	"system-sabda/internal/repository"
)

type JobRepository interface {
	Create(ctx context.Context, job *domain.BackgroundJob) error
	Update(ctx context.Context, job *domain.BackgroundJob) error
	GetByID(ctx context.Context, id uint) (*domain.BackgroundJob, error)
	ListActive(ctx context.Context, branchID uint) ([]domain.BackgroundJob, error)
	ListAll(ctx context.Context, page, limit int, branchID uint) ([]domain.BackgroundJob, int64, error)
	ListPending(ctx context.Context, queueName string, limit int) ([]domain.BackgroundJob, error)
}

type repositoryImpl struct {
	base *repository.Repository
}

func NewRepository(base *repository.Repository) JobRepository {
	return &repositoryImpl{base: base}
}

func (r *repositoryImpl) Create(ctx context.Context, job *domain.BackgroundJob) error {
	return r.base.GetDB(ctx).Create(job).Error
}

func (r *repositoryImpl) Update(ctx context.Context, job *domain.BackgroundJob) error {
	return r.base.GetDB(ctx).Save(job).Error
}

func (r *repositoryImpl) GetByID(ctx context.Context, id uint) (*domain.BackgroundJob, error) {
	var job domain.BackgroundJob
	err := r.base.GetDB(ctx).First(&job, id).Error
	return &job, err
}

func (r *repositoryImpl) ListActive(ctx context.Context, branchID uint) ([]domain.BackgroundJob, error) {
	var jobs []domain.BackgroundJob
	q := r.base.GetDB(ctx).Where("status IN ?", []string{"PENDING", "PROCESSING"})
	if branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.Order("created_at DESC").Find(&jobs).Error
	return jobs, err
}

func (r *repositoryImpl) ListAll(ctx context.Context, page, limit int, branchID uint) ([]domain.BackgroundJob, int64, error) {
	var jobs []domain.BackgroundJob
	var total int64

	q := r.base.GetDB(ctx).Model(&domain.BackgroundJob{})
	if branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	q.Count(&total)

	offset := (page - 1) * limit
	err := q.Order("created_at DESC").Limit(limit).Offset(offset).Find(&jobs).Error

	return jobs, total, err
}

func (r *repositoryImpl) ListPending(ctx context.Context, queueName string, limit int) ([]domain.BackgroundJob, error) {
	var jobs []domain.BackgroundJob
	q := r.base.GetDB(ctx).
		Where("status = ?", "PENDING").
		Where("queue_name = ?", queueName).
		Order("created_at ASC")

	if limit > 0 {
		q = q.Limit(limit)
	}

	err := q.Find(&jobs).Error
	return jobs, err
}
