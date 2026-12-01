package repository_test

import (
	"context"
	"system-sabda/internal/domain"
	"system-sabda/internal/modules/auth"
	"system-sabda/internal/repository"
	"testing"

	"github.com/glebarez/sqlite"
	"github.com/stretchr/testify/assert"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func setupTestDB() *gorm.DB {
	db, _ := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	db.AutoMigrate(
		&domain.User{},
		&domain.OperationalRecord{},
		&domain.Memorandum{},
		&domain.SerialSequence{},
		&domain.RefreshToken{},
	)
	return db
}

func TestRepository_UserOperations(t *testing.T) {
	db := setupTestDB()
	repo := auth.NewRepository(db)

	t.Run("Save and Get Refresh Token", func(t *testing.T) {
		token := &domain.RefreshToken{
			UserID:    1,
			TokenHash: "hash123",
			Revoked:   false,
		}
		err := repo.SaveRefreshToken(context.Background(), token)
		assert.NoError(t, err)

		retrieved, err := repo.GetRefreshToken(context.Background(), "hash123")
		assert.NoError(t, err)
		assert.Equal(t, uint(1), retrieved.UserID)
	})
}

func TestRepository_OperationalRecordOperations(t *testing.T) {
	db := setupTestDB()
	repo := repository.NewRepository(db)

	t.Run("Upsert OperationalRecord", func(t *testing.T) {
		record := &domain.OperationalRecord{
			PsoNo:        "PSO-001",
			CustomerName: "Test Customer",
			Amount:       1000000,
		}
		err := repo.UpsertOperationalRecord(context.Background(), record)
		assert.NoError(t, err)

		retrieved, err := repo.GetOperationalRecordByPsoNo(context.Background(), "PSO-001")
		assert.NoError(t, err)
		assert.Equal(t, "Test Customer", retrieved.CustomerName)
	})
}

func TestRepository_MemorandumOperations(t *testing.T) {
	db := setupTestDB()
	repo := repository.NewRepository(db)

	t.Run("Get Next Serial Sequence", func(t *testing.T) {
		// First call should create sequence 1
		seq, err := repo.GetNextSequence(context.Background(), "MEMO", 2024, 2)
		assert.NoError(t, err)
		assert.Equal(t, 1, seq)

		// Second call should return 2
		seq2, err := repo.GetNextSequence(context.Background(), "MEMO", 2024, 2)
		assert.NoError(t, err)
		assert.Equal(t, 2, seq2)
	})
}

func TestRepository_Transaction(t *testing.T) {
	db := setupTestDB()
	repo := repository.NewRepository(db)

	t.Run("Transaction Rollback", func(t *testing.T) {
		err := repo.WithTransaction(context.Background(), func(txRepo *repository.Repository) error {
			record := &domain.OperationalRecord{PsoNo: "PSO-TX", CustomerName: "TX"}
			txRepo.UpsertOperationalRecord(context.Background(), record)
			return assert.AnError // Force rollback
		})
		assert.Error(t, err)

		_, err = repo.GetOperationalRecordByPsoNo(context.Background(), "PSO-TX")
		assert.Error(t, err) // Should not exist
	})
}
