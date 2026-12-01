package auth

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"system-sabda/internal/domain"
	"system-sabda/pkg/utils"
	"time"

	"go.uber.org/zap"
	"gorm.io/gorm"
)

var (
	ErrInvalidAccessToken     = errors.New("invalid access token")
	ErrInvalidRefreshToken    = errors.New("invalid refresh token")
	ErrUnableToDetermineUser  = errors.New("unable to determine user session")
	ErrInvalidSession         = errors.New("invalid session")
	ErrFailedRevokeAccess     = errors.New("failed to revoke access token")
	ErrFailedRevokeUserTokens = errors.New("failed to revoke user tokens")
	ErrInvalidCredentials     = errors.New("invalid username or password")
)

type AuthService interface {
	Login(ctx context.Context, username, password string, rememberMe bool) (*domain.User, string, string, error)
	Refresh(ctx context.Context, refreshToken string) (string, string, bool, error)
	Logout(ctx context.Context, accessToken string, refreshToken string) error
	GetSession(ctx context.Context, userID uint) (*domain.User, error)
}

type serviceImpl struct {
	repo      AuthRepository
	jwtSecret string
}

func NewService(repo AuthRepository, jwtSecret string) AuthService {
	return &serviceImpl{
		repo:      repo,
		jwtSecret: jwtSecret,
	}
}

func (s *serviceImpl) Login(ctx context.Context, username, password string, rememberMe bool) (*domain.User, string, string, error) {
	normalizedUsername := strings.TrimSpace(username)
	if normalizedUsername == "" || strings.TrimSpace(password) == "" {
		utils.Warn("Auth Login: Percobaan login gagal dengan parameter kosong", zap.String("username", username))
		return nil, "", "", ErrInvalidCredentials
	}

	user, err := s.repo.GetUserByUsername(ctx, normalizedUsername)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			utils.Warn("Auth Login: User tidak ditemukan", zap.String("username", normalizedUsername))
			return nil, "", "", ErrInvalidCredentials
		}
		utils.Error("Auth Login: Gagal memuat data user", zap.String("username", normalizedUsername), zap.Error(err))
		return nil, "", "", fmt.Errorf("failed to load user: %w", err)
	}
	if !user.IsActive {
		utils.Warn("Auth Login: User tidak aktif mencoba masuk", zap.String("username", normalizedUsername), zap.Uint("user_id", user.ID))
		return nil, "", "", ErrInvalidCredentials
	}
	if !utils.CheckPasswordHash(password, user.PasswordHash) {
		utils.Warn("Auth Login: Password salah untuk user", zap.String("username", normalizedUsername), zap.Uint("user_id", user.ID))
		return nil, "", "", ErrInvalidCredentials
	}
	at, rt, err := utils.GenerateToken(user.ID, user.Username, user.Role, user.BranchID, s.jwtSecret)
	if err != nil {
		utils.Error("Auth Login: Gagal generate JWT token", zap.Uint("user_id", user.ID), zap.Error(err))
		return nil, "", "", err
	}

	if err := s.repo.WithTransaction(ctx, func(txRepo AuthRepository) error {
		if err := txRepo.RevokeRefreshToken(ctx, user.ID); err != nil {
			return errors.New("failed to rotate refresh token")
		}

		newRefreshToken := &domain.RefreshToken{
			UserID:     user.ID,
			TokenHash:  utils.HashToken(rt),
			ExpiresAt:  time.Now().Add(7 * 24 * time.Hour),
			Persistent: rememberMe,
			Revoked:    false,
		}

		if err := txRepo.SaveRefreshToken(ctx, newRefreshToken); err != nil {
			return errors.New("failed to save refresh token")
		}

		return nil
	}); err != nil {
		utils.Error("Auth Login: Transaksi penyimpanan token gagal", zap.Uint("user_id", user.ID), zap.Error(err))
		return nil, "", "", err
	}

	utils.Info("Auth Login: User berhasil login", zap.String("username", normalizedUsername), zap.Uint("user_id", user.ID), zap.String("role", user.Role))
	user.PasswordHash = ""
	return user, at, rt, nil
}

func (s *serviceImpl) Refresh(ctx context.Context, refreshToken string) (string, string, bool, error) {
	// ✅ PERBAIKAN KEAMANAN #4: Blacklist refresh token abuse attempts
	rtHash := utils.HashToken(refreshToken)
	if utils.GetTokenBlacklist().IsBlacklisted(rtHash) {
		utils.Warn("Auth Refresh: Refresh token blacklisted", zap.String("token_hash", rtHash))
		return "", "", false, errors.New("invalid refresh token")
	}

	claims, err := utils.ValidateToken(refreshToken, s.jwtSecret)
	if err != nil {
		utils.Warn("Auth Refresh: Validasi token gagal", zap.Error(err))
		return "", "", false, errors.New("invalid refresh token")
	}

	var (
		accessToken string
		newToken    string
		persistent  bool
	)

	if err := s.repo.WithTransaction(ctx, func(txRepo AuthRepository) error {
		storedToken, err := txRepo.GetRefreshToken(ctx, rtHash)
		if err != nil {
			return errors.New("refresh token not found")
		}
		if storedToken.Revoked {
			// Reuse Detection: Token refresh dicuri atau digunakan kembali.
			// Batalkan semua sesi token aktif milik user ini.
			if err := txRepo.RevokeRefreshToken(ctx, storedToken.UserID); err != nil {
				return err
			}
			if err := utils.RevokeAllUserTokens(storedToken.UserID); err != nil {
				utils.Error("Auth Refresh: Gagal persist revoke-all pada reuse detection", zap.Uint("user_id", storedToken.UserID), zap.Error(err))
				return errors.New("failed to revoke user tokens")
			}
			utils.Warn("Auth Refresh: Deteksi penggunaan kembali refresh token (reuse attempt)! Seluruh sesi dicabut.", zap.Uint("user_id", storedToken.UserID))
			return errors.New("refresh token has already been used and revoked")
		}
		if storedToken.ExpiresAt.Before(time.Now()) {
			return errors.New("refresh token expired")
		}

		user, err := txRepo.GetUserByID(ctx, storedToken.UserID)
		if err != nil {
			return err
		}

		at, rt, err := utils.GenerateToken(user.ID, user.Username, user.Role, user.BranchID, s.jwtSecret)
		if err != nil {
			return err
		}

		newRefreshToken := &domain.RefreshToken{
			UserID:     user.ID,
			TokenHash:  utils.HashToken(rt),
			ExpiresAt:  time.Now().Add(7 * 24 * time.Hour),
			Persistent: storedToken.Persistent,
			Revoked:    false,
		}

		if err := txRepo.RevokeRefreshToken(ctx, storedToken.UserID); err != nil {
			return err
		}

		if err := txRepo.SaveRefreshToken(ctx, newRefreshToken); err != nil {
			return err
		}

		accessToken = at
		newToken = rt
		persistent = storedToken.Persistent
		return nil
	}); err != nil {
		utils.Error("Auth Refresh: Transaksi refresh token gagal", zap.Uint("user_id", claims.UserID), zap.Error(err))
		return "", "", false, err
	}

	utils.Info("Auth Refresh: Token berhasil di-refresh", zap.Uint("user_id", claims.UserID))
	return accessToken, newToken, persistent, nil
}

func (s *serviceImpl) Logout(ctx context.Context, accessToken string, refreshToken string) error {
	var userID uint

	if accessToken != "" {
		claims, err := utils.ValidateToken(accessToken, s.jwtSecret)
		if err != nil {
			utils.Warn("Auth Logout: Access token tidak valid saat mencoba logout", zap.Error(err))
			return ErrInvalidAccessToken
		}

		userID = claims.UserID
		if err := utils.RevokeToken(accessToken, s.jwtSecret); err != nil {
			utils.Error("Auth Logout: Gagal mencabut access token", zap.Uint("user_id", userID), zap.Error(err))
			return ErrFailedRevokeAccess
		}
	}

	if refreshToken != "" {
		claims, err := utils.ValidateToken(refreshToken, s.jwtSecret)
		if err == nil {
			userID = claims.UserID
		}
	}

	if userID == 0 {
		return ErrUnableToDetermineUser
	}

	if err := utils.RevokeAllUserTokens(userID); err != nil {
		utils.Error("Auth Logout: Gagal mencabut semua token user", zap.Uint("user_id", userID), zap.Error(err))
		return ErrFailedRevokeUserTokens
	}

	if refreshToken != "" {
		if err := utils.RevokeToken(refreshToken, s.jwtSecret); err != nil {
			utils.Error("Auth Logout: Gagal mencabut refresh token", zap.Uint("user_id", userID), zap.Error(err))
			return ErrFailedRevokeUserTokens
		}
	}

	if err := s.repo.RevokeRefreshToken(ctx, userID); err != nil {
		utils.Error("Auth Logout: Gagal mencabut token refresh di database", zap.Uint("user_id", userID), zap.Error(err))
		return err
	}

	utils.Info("Auth Logout: User berhasil logout", zap.Uint("user_id", userID))
	return nil
}

func (s *serviceImpl) GetSession(ctx context.Context, userID uint) (*domain.User, error) {
	if userID == 0 {
		return nil, ErrInvalidSession
	}

	user, err := s.repo.GetUserByID(ctx, userID)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, ErrInvalidSession
		}
		return nil, fmt.Errorf("failed to load session user: %w", err)
	}

	if user == nil || !user.IsActive {
		return nil, ErrInvalidSession
	}

	userCopy := *user
	userCopy.PasswordHash = ""

	return &userCopy, nil
}
