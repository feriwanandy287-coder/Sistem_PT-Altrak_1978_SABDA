package user

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"system-sabda/internal/domain"
	actModule "system-sabda/internal/modules/activity"
	"system-sabda/pkg/utils"
	"time"
)

type UserService interface {
	List(ctx context.Context) ([]domain.User, error)
	Create(ctx context.Context, user *domain.User, ip, userAgent string) error
	Update(ctx context.Context, user *domain.User, isActive *bool, ip, userAgent string) error
	Delete(ctx context.Context, id, actorID uint, ip, userAgent string) error
}

type serviceImpl struct {
	repo UserRepository
	act  actModule.ActivityService
}

func NewService(repo UserRepository, act actModule.ActivityService) UserService {
	return &serviceImpl{repo: repo, act: act}
}

func (s *serviceImpl) List(ctx context.Context) ([]domain.User, error) {
	users, err := s.repo.List(ctx)
	if err != nil {
		return nil, err
	}
	for i := range users {
		users[i].PasswordHash = ""
	}
	return users, nil
}

func (s *serviceImpl) Create(ctx context.Context, user *domain.User, ip, userAgent string) error {
	// Simple validation
	user.FullName = strings.TrimSpace(user.FullName)
	user.Username = strings.TrimSpace(user.Username)
	if user.Username == "" || user.PasswordHash == "" {
		return errors.New("username and password are required")
	}
	if user.BranchID == 0 {
		user.BranchID = 1
	}

	normalizedRole, err := normalizeUserRole(user.Role)
	if err != nil {
		return err
	}
	user.Role = normalizedRole

	hash, err := utils.HashPassword(user.PasswordHash)
	if err != nil {
		return err
	}
	user.PasswordHash = hash
	if err := s.repo.Create(ctx, user); err != nil {
		return err
	}

	_ = s.act.Log(ctx, 0, user.Username, "SYSTEM", "USER_MGMT", "CREATE", "New personnel registered: "+user.FullName, ip, userAgent, user.BranchID)
	return nil
}

func (s *serviceImpl) Update(ctx context.Context, user *domain.User, isActive *bool, ip, userAgent string) error {
	existing, err := s.repo.GetByID(ctx, user.ID)
	if err != nil {
		return err
	}

	user.FullName = strings.TrimSpace(user.FullName)
	user.Username = strings.TrimSpace(user.Username)

	normalizedRole, err := normalizeUserRole(user.Role)
	if err != nil {
		return err
	}

	existing.FullName = user.FullName
	existing.Username = user.Username
	existing.Role = normalizedRole
	if user.BranchID > 0 {
		existing.BranchID = user.BranchID
	}
	if isActive != nil {
		existing.IsActive = *isActive
	}

	if user.PasswordHash != "" {
		hash, err := utils.HashPassword(user.PasswordHash)
		if err != nil {
			return err
		}
		existing.PasswordHash = hash
	}

	if err := s.repo.Update(ctx, existing); err != nil {
		return err
	}

	_ = s.act.Log(ctx, existing.ID, existing.Username, "SYSTEM", "USER_MGMT", "UPDATE", "Personnel profile modified in matrix", ip, userAgent, existing.BranchID)
	return nil
}

func (s *serviceImpl) Delete(ctx context.Context, id, actorID uint, ip, userAgent string) error {
	if id == 0 {
		return errors.New("invalid user id")
	}

	existing, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return err
	}

	if strings.EqualFold(existing.Role, "superadmin") {
		superadminCount, err := s.repo.CountByRole(ctx, "superadmin")
		if err != nil {
			return err
		}
		if superadminCount <= 1 {
			return errors.New("cannot delete the last superadmin account")
		}
	}

	existing.Username = fmt.Sprintf("%s_deleted_%d", existing.Username, time.Now().Unix())
	if err := s.repo.Update(ctx, existing); err != nil {
		return err
	}

	if err := s.repo.Delete(ctx, existing.ID); err != nil {
		return err
	}

	_ = s.act.Log(ctx, actorID, existing.Username, "SYSTEM", "USER_MGMT", "DELETE", "Personnel profile deleted from matrix", ip, userAgent, existing.BranchID)
	return nil
}

func normalizeUserRole(role string) (string, error) {
	normalized := strings.ToLower(strings.TrimSpace(role))
	switch normalized {
	case "manager":
		return "admin", nil
	case "user", "staff":
		return "staff", nil
	case "admin", "superadmin":
		return normalized, nil
	default:
		return "", errors.New("invalid role value: must be superadmin, admin, or staff")
	}
}
