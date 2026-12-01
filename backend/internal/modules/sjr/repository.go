package sjr

import (
	"context"
	"system-sabda/internal/domain"
	"system-sabda/internal/repository"
)

type SJRRepository interface {
	CreateAuthorization(ctx context.Context, auth *domain.ServiceAuthorization) error
	GetAuthorizationByID(ctx context.Context, id uint, branchID uint, role string) (*domain.ServiceAuthorization, error)
	ListAuthorizations(ctx context.Context, branchID uint, role string) ([]domain.ServiceAuthorization, error)
	FetchSerialSequence(ctx context.Context, docType string, year, month int) (int, error)
	UpdateAuthorization(ctx context.Context, auth *domain.ServiceAuthorization) error
	DeleteRecord(ctx context.Context, id uint, branchID uint, role string) error
}

type repositoryImpl struct {
	base *repository.Repository
}

func NewRepository(base *repository.Repository) SJRRepository {
	return &repositoryImpl{base: base}
}

func (r *repositoryImpl) CreateAuthorization(ctx context.Context, auth *domain.ServiceAuthorization) error {
	return r.base.GetDB(ctx).Create(auth).Error
}

func (r *repositoryImpl) GetAuthorizationByID(ctx context.Context, id uint, branchID uint, role string) (*domain.ServiceAuthorization, error) {
	var auth domain.ServiceAuthorization
	q := r.base.GetDB(ctx)
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.First(&auth, id).Error
	return &auth, err
}

func (r *repositoryImpl) ListAuthorizations(ctx context.Context, branchID uint, role string) ([]domain.ServiceAuthorization, error) {
	var list []domain.ServiceAuthorization
	q := r.base.GetDB(ctx).Order("created_at desc")
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	err := q.Find(&list).Error
	return list, err
}

func (r *repositoryImpl) FetchSerialSequence(ctx context.Context, docType string, year, month int) (int, error) {
	return r.base.GetNextSequence(ctx, docType, year, month)
}

func (r *repositoryImpl) UpdateAuthorization(ctx context.Context, auth *domain.ServiceAuthorization) error {
	return r.base.GetDB(ctx).Save(auth).Error
}

func (r *repositoryImpl) DeleteRecord(ctx context.Context, id uint, branchID uint, role string) error {
	q := r.base.GetDB(ctx).Where("id = ?", id)
	if role != "superadmin" && branchID > 0 {
		q = q.Where("branch_id = ?", branchID)
	}
	return q.Delete(&domain.ServiceAuthorization{}).Error
}
