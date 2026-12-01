package service

import (
	"time"

	"system-sabda/internal/domain"
	"system-sabda/pkg/utils"

	"gorm.io/gorm"
)

type dbUserRevocationStore struct {
	db *gorm.DB
}

// NewDBUserRevocationStore returns a UserRevocationStore backed by the users table.
func NewDBUserRevocationStore(db *gorm.DB) utils.UserRevocationStore {
	return &dbUserRevocationStore{db: db}
}

func (s *dbUserRevocationStore) GetUserRevokedAt(userID uint) (time.Time, bool, error) {
	var u domain.User
	if err := s.db.Select("tokens_revoked_at").First(&u, userID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			return time.Time{}, false, nil
		}
		return time.Time{}, false, err
	}

	if u.TokensRevokedAt == nil {
		return time.Time{}, false, nil
	}

	return *u.TokensRevokedAt, true, nil
}

func (s *dbUserRevocationStore) SetUserRevokedAt(userID uint, t time.Time) error {
	return s.db.Model(&domain.User{}).Where("id = ?", userID).Update("tokens_revoked_at", t).Error
}
