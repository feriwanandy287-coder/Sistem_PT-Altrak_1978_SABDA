package auth

import (
	"context"
	"system-sabda/internal/domain"

	"gorm.io/gorm"
)

type AuthRepository interface {
	GetUserByUsername(ctx context.Context, username string) (*domain.User, error)
	GetUserByID(ctx context.Context, id uint) (*domain.User, error)
	SaveRefreshToken(ctx context.Context, token *domain.RefreshToken) error
	GetRefreshToken(ctx context.Context, hash string) (*domain.RefreshToken, error)
	RevokeRefreshToken(ctx context.Context, userID uint) error
	WithTransaction(ctx context.Context, fn func(repo AuthRepository) error) error
}

type repositoryImpl struct {
	db *gorm.DB
}

func NewRepository(db *gorm.DB) AuthRepository {
	return &repositoryImpl{db: db}
}

func (r *repositoryImpl) GetUserByUsername(ctx context.Context, username string) (*domain.User, error) {
	var user domain.User
	err := r.db.Where("LOWER(username) = LOWER(?)", username).First(&user).Error
	return &user, err
}

func (r *repositoryImpl) GetUserByID(ctx context.Context, id uint) (*domain.User, error) {
	var user domain.User
	err := r.db.First(&user, id).Error
	return &user, err
}

func (r *repositoryImpl) SaveRefreshToken(ctx context.Context, token *domain.RefreshToken) error {
	return r.db.Create(token).Error
}

func (r *repositoryImpl) GetRefreshToken(ctx context.Context, hash string) (*domain.RefreshToken, error) {
	var rt domain.RefreshToken
	err := r.db.Where("token_hash = ?", hash).First(&rt).Error
	return &rt, err
}

func (r *repositoryImpl) RevokeRefreshToken(ctx context.Context, userID uint) error {
	return r.db.Model(&domain.RefreshToken{}).Where("user_id = ?", userID).Update("revoked", true).Error
}

func (r *repositoryImpl) WithTransaction(ctx context.Context, fn func(repo AuthRepository) error) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		return fn(&repositoryImpl{db: tx})
	})
}
