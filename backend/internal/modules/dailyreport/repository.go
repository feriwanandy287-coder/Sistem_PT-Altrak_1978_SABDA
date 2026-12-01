package dailyreport

import (
	"context"
	"errors"
	"strings"
	"system-sabda/internal/domain"
	"system-sabda/internal/repository"
	"time"

	"gorm.io/gorm"
)

type DailyReportRepository interface {
	ListHistoricalRecords(ctx context.Context, search, from, to string, branchID uint, role string, archived bool) ([]domain.OperationalRecord, error)
	RevertVerification(ctx context.Context, id uint, branchID uint, role string) error
	MarkAsExported(ctx context.Context, ids []uint, branchID uint, exportedBy uint) error
	GetLastArchivedAt(ctx context.Context, branchID uint) (*time.Time, error)
}

type repositoryImpl struct {
	base *repository.Repository
}

func NewRepository(base *repository.Repository) DailyReportRepository {
	return &repositoryImpl{base: base}
}

func parseDateRangeInput(value string, isEnd bool) (*time.Time, error) {
	if strings.TrimSpace(value) == "" {
		return nil, nil
	}
	parsed, err := time.Parse("2006-01-02", value)
	if err != nil {
		return nil, err
	}
	if isEnd {
		parsed = parsed.Add(24 * time.Hour).Add(-time.Nanosecond)
	}
	return &parsed, nil
}

func (r *repositoryImpl) ListHistoricalRecords(ctx context.Context, search, from, to string, branchID uint, role string, archived bool) ([]domain.OperationalRecord, error) {
	var records []domain.OperationalRecord
	// Show verified records
	query := r.base.GetDB(ctx).Where("is_verified = ?", true)
	if archived {
		query = query.Where("exported_at IS NOT NULL")
	} else {
		query = query.Where("exported_at IS NULL")
	}
	if role != "superadmin" && branchID > 0 {
		query = query.Where("branch_id = ?", branchID)
	}
	if search != "" {
		prefixSearch := strings.TrimSpace(search) + "%"
		containsSearch := "%" + strings.TrimSpace(search) + "%"
		query = query.Where("pso_no LIKE ? OR po_no LIKE ? OR customer_name LIKE ?", prefixSearch, prefixSearch, containsSearch)
	}
	if from != "" {
		fromTime, err := parseDateRangeInput(from, false)
		if err == nil && fromTime != nil {
			query = query.Where("verified_at >= ?", *fromTime)
		}
	}
	if to != "" {
		toTime, err := parseDateRangeInput(to, true)
		if err == nil && toTime != nil {
			query = query.Where("verified_at <= ?", *toTime)
		}
	}
	err := query.Order("verified_at asc").Find(&records).Error
	return records, err
}

func (r *repositoryImpl) RevertVerification(ctx context.Context, id uint, branchID uint, role string) error {
	query := r.base.GetDB(ctx).Model(&domain.OperationalRecord{}).Where("id = ?", id)
	if role != "superadmin" && branchID > 0 {
		query = query.Where("branch_id = ?", branchID)
	}
	tx := query.Updates(map[string]interface{}{
		"is_verified": false,
		"verified_at": nil,
		"verified_by": nil,
	})
	if tx.Error != nil {
		return tx.Error
	}
	if tx.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}

	return nil
}

func (r *repositoryImpl) MarkAsExported(ctx context.Context, ids []uint, branchID uint, exportedBy uint) error {
	now := time.Now()
	query := r.base.GetDB(ctx).Model(&domain.OperationalRecord{}).Where("id IN ?", ids)
	if branchID > 0 {
		query = query.Where("branch_id = ?", branchID)
	}
	return query.Updates(map[string]interface{}{
		"exported_at": now,
		"exported_by": exportedBy,
		"updated_at":  now,
	}).Error
}
func (r *repositoryImpl) GetLastArchivedAt(ctx context.Context, branchID uint) (*time.Time, error) {
	var record domain.OperationalRecord
	query := r.base.GetDB(ctx).Where("exported_at IS NOT NULL")
	if branchID > 0 {
		query = query.Where("branch_id = ?", branchID)
	}
	err := query.Order("exported_at desc").First(&record).Error
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, nil
		}
		return nil, err
	}
	return record.ExportedAt, nil
}
