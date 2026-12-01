package customerprofile

import (
	"context"
	"system-sabda/internal/repository"
)

type CustomerProfileRepository interface {
	GetDB(ctx context.Context) *repository.Repository
}

type repositoryImpl struct {
	base *repository.Repository
}

func NewRepository(base *repository.Repository) CustomerProfileRepository {
	return &repositoryImpl{base: base}
}

func (r *repositoryImpl) GetDB(ctx context.Context) *repository.Repository {
	return r.base
}
