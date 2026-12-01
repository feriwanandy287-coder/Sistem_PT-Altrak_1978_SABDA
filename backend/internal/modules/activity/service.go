package activity

import (
	"context"
	"system-sabda/internal/domain"
)

type ActivityService interface {
	List(ctx context.Context, branchID uint, role string) ([]domain.ActivityLog, error)
	Dashboard(ctx context.Context, branchID uint, role string) (*DashboardResponse, error)
	Restore(ctx context.Context, resource string, id uint, branchID uint, role string) error
	Log(ctx context.Context, userID uint, username, role, module, action, details, ip, userAgent string, branchID uint) error
}

type serviceImpl struct {
	repo ActivityRepository
}

func NewService(repo ActivityRepository) ActivityService {
	return &serviceImpl{repo: repo}
}

func (s *serviceImpl) List(ctx context.Context, branchID uint, role string) ([]domain.ActivityLog, error) {
	return s.repo.List(ctx, branchID, role)
}

func (s *serviceImpl) Dashboard(ctx context.Context, branchID uint, role string) (*DashboardResponse, error) {
	return s.repo.Dashboard(ctx, branchID, role)
}

func (s *serviceImpl) Restore(ctx context.Context, resource string, id uint, branchID uint, role string) error {
	return s.repo.Restore(ctx, resource, id, branchID, role)
}

func (s *serviceImpl) Log(ctx context.Context, userID uint, username, role, module, action, details, ip, userAgent string, branchID uint) error {
	return s.repo.Log(ctx, &domain.ActivityLog{
		UserID:    userID,
		Username:  username,
		Role:      role,
		Module:    module,
		Action:    action,
		Details:   details,
		IPAddress: ip,
		UserAgent: userAgent,
		BranchID:  branchID,
	})
}
