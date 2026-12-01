package creditlimit

import (
	"context"
	"system-sabda/internal/domain"
	"system-sabda/internal/repository"
)

type CreditLimitRepository interface {
	Create(ctx context.Context, cl *domain.CreditLimit) error
	GetByID(ctx context.Context, id uint, branchID uint, role string) (*domain.CreditLimit, error)
	List(ctx context.Context, branchID uint, role string) ([]domain.CreditLimit, error)
	GetNextSequence(ctx context.Context, docType string, year, month int) (int, error)
	Update(ctx context.Context, cl *domain.CreditLimit) error
	Delete(ctx context.Context, id uint, branchID uint, role string) error
}

type repositoryImpl struct {
	base *repository.Repository
}

func NewRepository(base *repository.Repository) CreditLimitRepository {
	return &repositoryImpl{base: base}
}

func (r *repositoryImpl) Create(ctx context.Context, cl *domain.CreditLimit) error {
	return r.base.GetDB(ctx).Create(cl).Error
}

func (r *repositoryImpl) GetByID(ctx context.Context, id uint, branchID uint, role string) (*domain.CreditLimit, error) {
	var cl domain.CreditLimit
	q := r.base.GetDB(ctx)
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.First(&cl, id).Error
	return &cl, err
}

func (r *repositoryImpl) List(ctx context.Context, branchID uint, role string) ([]domain.CreditLimit, error) {
	var list []domain.CreditLimit
	q := r.base.GetDB(ctx).Order("created_at desc")
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.Find(&list).Error
	return list, err
}

func (r *repositoryImpl) GetNextSequence(ctx context.Context, docType string, year, month int) (int, error) {
	return r.base.GetNextSequence(ctx, docType, year, month)
}

func (r *repositoryImpl) Update(ctx context.Context, cl *domain.CreditLimit) error {
	return r.base.GetDB(ctx).Save(cl).Error
}

func (r *repositoryImpl) Delete(ctx context.Context, id uint, branchID uint, role string) error {
	q := r.base.GetDB(ctx).Where("id = ?", id)
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	return q.Delete(&domain.CreditLimit{}).Error
}
