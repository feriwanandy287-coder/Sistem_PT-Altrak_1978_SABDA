package service

import (
	"context"
	"sync"
	"time"

	"system-sabda/internal/domain"
	"system-sabda/pkg/utils"

	"go.uber.org/zap"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type dbTokenBlacklist struct {
	db    *gorm.DB
	cache sync.Map // key: tokenHash (string), value: expiresAt (time.Time)
}

// NewDBTokenBlacklist creates a persistent token blacklist backed by the application database and optimized with in-memory caching.
func NewDBTokenBlacklist(db *gorm.DB) utils.TokenBlacklist {
	b := &dbTokenBlacklist{db: db}

	// ✅ PERBAIKAN #6: Use BackgroundTaskManager instead of untracked goroutine
	// Ensures proper cleanup on graceful shutdown with context awareness
	StartBackgroundTask("token-blacklist-cleanup", func(ctx context.Context) {
		ticker := time.NewTicker(1 * time.Hour)
		defer ticker.Stop()

		for {
			select {
			case <-ctx.Done():
				// Context cancelled on shutdown
				return
			case <-ticker.C:
				// Periodic cleanup (every hour)
				if err := b.Cleanup(); err != nil {
					utils.Error("Token blacklist cleanup failed",
						zap.Error(err),
					)
				}
			}
		}
	})

	return b
}

func (b *dbTokenBlacklist) preloadCache() {
	var tokens []domain.RevokedToken
	err := b.db.Where("expires_at > ?", time.Now()).Find(&tokens).Error
	if err != nil {
		utils.Warn("Failed to preload revoked tokens into memory cache")
		return
	}

	for _, t := range tokens {
		b.cache.Store(t.TokenHash, t.ExpiresAt)
	}
	utils.Info("Revoked tokens preloaded into memory cache", zap.Int("count", len(tokens)))
}

func (b *dbTokenBlacklist) Add(tokenHash string, expiry time.Time) error {
	entry := domain.RevokedToken{
		TokenHash: tokenHash,
		ExpiresAt: expiry,
	}

	err := b.db.Clauses(clause.OnConflict{
		Columns:   []clause.Column{{Name: "token_hash"}},
		DoUpdates: clause.AssignmentColumns([]string{"expires_at"}),
	}).Create(&entry).Error

	if err == nil {
		b.cache.Store(tokenHash, expiry)
	}
	return err
}

func (b *dbTokenBlacklist) IsBlacklisted(tokenHash string) bool {
	val, ok := b.cache.Load(tokenHash)
	if ok {
		expiry, ok := val.(time.Time)
		if !ok {
			return false
		}

		if expiry.Before(time.Now()) {
			b.cache.Delete(tokenHash)
			return false
		}

		return true
	}

	// Cache miss: fallback to DB lookup (read-through cache)
	var rt domain.RevokedToken
	err := b.db.Where("token_hash = ?", tokenHash).First(&rt).Error
	if err != nil {
		return false
	}

	if rt.ExpiresAt.Before(time.Now()) {
		return false
	}

	// Store into cache for future fast lookup
	b.cache.Store(tokenHash, rt.ExpiresAt)
	return true
}

func (b *dbTokenBlacklist) Cleanup() error {
	err := b.db.Where("expires_at <= ?", time.Now()).Delete(&domain.RevokedToken{}).Error
	if err != nil {
		return err
	}

	// Clean up memory cache
	b.cache.Range(func(key, value interface{}) bool {
		if expiry, ok := value.(time.Time); ok && expiry.Before(time.Now()) {
			b.cache.Delete(key)
		}
		return true
	})
	return nil
}

func (b *dbTokenBlacklist) Size() int {
	count := 0
	b.cache.Range(func(key, value interface{}) bool {
		if expiry, ok := value.(time.Time); ok && expiry.After(time.Now()) {
			count++
		}
		return true
	})
	return count
}
