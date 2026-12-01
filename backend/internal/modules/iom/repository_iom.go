package iom

import (
	"context"
	"system-sabda/internal/domain"
	"system-sabda/internal/repository"
)

type IOMRepository interface {
	CreateMemorandum(ctx context.Context, memo *domain.Memorandum) error
	GetMemorandumByID(ctx context.Context, id uint, branchID uint, role string) (*domain.Memorandum, error)
	ListMemorandums(ctx context.Context, branchID uint, role string) ([]domain.Memorandum, error)
	GetNextSequence(ctx context.Context, docType string, year, month int) (int, error)
	DeleteMemorandum(ctx context.Context, id uint, branchID uint, role string) error
}

type repositoryImpl struct {
	base *repository.Repository
}

func NewRepository(base *repository.Repository) IOMRepository {
	return &repositoryImpl{base: base}
}

func (r *repositoryImpl) CreateMemorandum(ctx context.Context, memo *domain.Memorandum) error {
	return r.base.GetDB(ctx).Create(memo).Error
}

func (r *repositoryImpl) GetMemorandumByID(ctx context.Context, id uint, branchID uint, role string) (*domain.Memorandum, error) {
	var memo domain.Memorandum
	q := r.base.GetDB(ctx)
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.First(&memo, id).Error
	return &memo, err
}

func (r *repositoryImpl) ListMemorandums(ctx context.Context, branchID uint, role string) ([]domain.Memorandum, error) {
	var memos []domain.Memorandum
	q := r.base.GetDB(ctx).Order("created_at desc")
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.Find(&memos).Error
	return memos, err
}

func (r *repositoryImpl) GetNextSequence(ctx context.Context, docType string, year, month int) (int, error) {
	return r.base.GetNextSequence(ctx, docType, year, month)
}

func (r *repositoryImpl) DeleteMemorandum(ctx context.Context, id uint, branchID uint, role string) error {
	q := r.base.GetDB(ctx).Where("id = ?", id)
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	return q.Delete(&domain.Memorandum{}).Error
}
