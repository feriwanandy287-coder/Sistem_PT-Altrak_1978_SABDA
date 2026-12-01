package setting

import (
	"context"
	"system-sabda/internal/domain"
)

type SettingService interface {
	Get(ctx context.Context, key string) (string, error)
	Set(ctx context.Context, key, value string) error
	List(ctx context.Context) ([]domain.SystemSetting, error)
	ListPermissions(ctx context.Context) ([]domain.RolePermission, error)
	UpdatePermission(ctx context.Context, role, module string, canView, canCreate, canEdit, canDelete, canExport bool) error
	GetStats(ctx context.Context) (map[string]interface{}, error)
	OptimizeDB(ctx context.Context) error
}

type serviceImpl struct {
	repo SettingRepository
}

func NewService(repo SettingRepository) SettingService {
	return &serviceImpl{repo: repo}
}

func (s *serviceImpl) Get(ctx context.Context, key string) (string, error) {
	set, err := s.repo.Get(ctx, key)
	if err != nil {
		return "", err
	}
	return set.Value, nil
}

func (s *serviceImpl) Set(ctx context.Context, key, value string) error {
	return s.repo.Set(ctx, key, value)
}

func (s *serviceImpl) ListPermissions(ctx context.Context) ([]domain.RolePermission, error) {
	return s.repo.ListPermissions(ctx)
}

func (s *serviceImpl) UpdatePermission(ctx context.Context, role, module string, canView, canCreate, canEdit, canDelete, canExport bool) error {
	return s.repo.UpdatePermission(ctx, role, module, canView, canCreate, canEdit, canDelete, canExport)
}

func (s *serviceImpl) List(ctx context.Context) ([]domain.SystemSetting, error) {
	return s.repo.List(ctx)
}
func (s *serviceImpl) GetStats(ctx context.Context) (map[string]interface{}, error) {
	return s.repo.GetDBStats(ctx)
}
func (s *serviceImpl) OptimizeDB(ctx context.Context) error {
	return s.repo.OptimizeDB(ctx)
}
