package user

import (
	"context"
	"system-sabda/internal/domain"

	"gorm.io/gorm"
)

type UserRepository interface {
	List(ctx context.Context) ([]domain.User, error)
	GetByID(ctx context.Context, id uint) (*domain.User, error)
	Create(ctx context.Context, user *domain.User) error
	Update(ctx context.Context, user *domain.User) error
	Delete(ctx context.Context, id uint) error
	CountByRole(ctx context.Context, role string) (int64, error)
}

type repositoryImpl struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) UserRepository {
	return &repositoryImpl{db: db}
}

func (r *repositoryImpl) List(ctx context.Context) ([]domain.User, error) {
	var users []domain.User
	err := r.db.Order("created_at desc").Find(&users).Error
	return users, err
}

func (r *repositoryImpl) GetByID(ctx context.Context, id uint) (*domain.User, error) {
	var user domain.User
	err := r.db.First(&user, id).Error
	return &user, err
}

func (r *repositoryImpl) Create(ctx context.Context, user *domain.User) error {
	return r.db.Create(user).Error
}

func (r *repositoryImpl) Update(ctx context.Context, user *domain.User) error {
	return r.db.Save(user).Error
}

func (r *repositoryImpl) Delete(ctx context.Context, id uint) error {
	return r.db.Delete(&domain.User{}, id).Error
}

func (r *repositoryImpl) CountByRole(ctx context.Context, role string) (int64, error) {
	var count int64
	err := r.db.Model(&domain.User{}).Where("LOWER(role) = LOWER(?)", role).Count(&count).Error
	return count, err
}
