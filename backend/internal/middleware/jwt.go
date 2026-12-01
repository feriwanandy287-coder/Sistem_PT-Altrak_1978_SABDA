package middleware

import (
	"log"
	"strings"
	"system-sabda/internal/config"
	"system-sabda/pkg/utils"

	"github.com/gofiber/fiber/v2"
)

func extractTokenFromRequest(c *fiber.Ctx) (string, bool) {
	authHeader := strings.TrimSpace(c.Get("Authorization"))
	if authHeader != "" {
		if !strings.HasPrefix(strings.ToLower(authHeader), "bearer ") {
			return "", false
		}
		return strings.TrimSpace(authHeader[len("Bearer "):]), true
	}

	cookieToken := strings.TrimSpace(c.Cookies("access_token"))
	if cookieToken != "" {
		return cookieToken, true
	}

	queryToken := strings.TrimSpace(c.Query("token"))
	if queryToken != "" {
		return "", false
	}

	return "", true
}

func JWTMiddleware(cfg *config.Config) fiber.Handler {
	// ✅ PERBAIKAN KEAMANAN #2: Apply JWT validation before delegating to
	// Fiber middleware chain. The shared JWT validation limiter only needs to
	// be invoked once this request has successfully authenticated.
	return func(c *fiber.Ctx) error {
		tokenString, validScheme := extractTokenFromRequest(c)
		if !validScheme {
			return utils.UnauthorizedResponse(c, "Skema token tidak valid")
		}

		if tokenString == "" {
			return utils.UnauthorizedResponse(c, "Autentikasi diperlukan")
		}

		jwtSecret, err := cfg.GetJWTSecret()
		if err != nil {
			log.Printf("❌ JWTMiddleware: gagal mendekripsi JWT secret: %v", err)
			return utils.UnauthorizedResponse(c, "Sistem error")
		}

		claims, err := utils.ValidateToken(tokenString, jwtSecret)
		if err != nil {
			return utils.UnauthorizedResponse(c, "Token tidak valid atau kadaluarsa")
		}

		c.Locals("access_token", tokenString)
		c.Locals("user_id", claims.UserID)
		c.Locals("username", claims.Username)
		c.Locals("role", claims.Role)
		c.Locals("branch_id", claims.BranchID)
		if strings.ToLower(strings.TrimSpace(claims.Role)) == "superadmin" {
			c.Locals("current_branch_id", uint(0))
		} else {
			c.Locals("current_branch_id", claims.BranchID)
		}

		return JWTValidationLimiter()(c)
	}
}

// OptionalJWTMiddleware enriches context with user claims when a valid token exists.
// ✅ PERBAIKAN KEAMANAN #2: Rate limiting also applies to optional JWT validation
// This prevents attackers from probing authentication with different tokens
func OptionalJWTMiddleware(cfg *config.Config) fiber.Handler {
	return func(c *fiber.Ctx) error {
		tokenString, validScheme := extractTokenFromRequest(c)
		if !validScheme {
			return utils.UnauthorizedResponse(c, "Skema token tidak valid")
		}

		if tokenString == "" {
			return c.Next()
		}

		jwtSecret, err := cfg.GetJWTSecret()
		if err != nil {
			log.Printf("❌ OptionalJWTMiddleware: gagal mendekripsi JWT secret: %v", err)
			return c.Next()
		}

		claims, err := utils.ValidateToken(tokenString, jwtSecret)
		if err != nil {
			return utils.UnauthorizedResponse(c, "Token tidak valid atau kadaluarsa")
		}

		c.Locals("access_token", tokenString)
		c.Locals("user_id", claims.UserID)
		c.Locals("username", claims.Username)
		c.Locals("role", claims.Role)
		c.Locals("branch_id", claims.BranchID)
		if strings.ToLower(strings.TrimSpace(claims.Role)) == "superadmin" {
			c.Locals("current_branch_id", uint(0))
		} else {
			c.Locals("current_branch_id", claims.BranchID)
		}

		return JWTValidationLimiter()(c)
	}
}

// OptionalJWTMiddlewareAnonymous allows public endpoints like /csrf-token to
// continue even when a stale or invalid auth token is present.
func OptionalJWTMiddlewareAnonymous(cfg *config.Config) fiber.Handler {
	return func(c *fiber.Ctx) error {
		tokenString, validScheme := extractTokenFromRequest(c)
		if !validScheme || tokenString == "" {
			return c.Next()
		}

		// CRITICAL FIX #3: Use getter method to access encrypted JWT secret
		jwtSecret, err := cfg.GetJWTSecret()
		if err != nil {
			return c.Next()
		}

		claims, err := utils.ValidateToken(tokenString, jwtSecret)
		if err != nil {
			return c.Next()
		}

		c.Locals("access_token", tokenString)
		c.Locals("user_id", claims.UserID)
		c.Locals("username", claims.Username)
		c.Locals("role", claims.Role)
		c.Locals("branch_id", claims.BranchID)
		if strings.ToLower(strings.TrimSpace(claims.Role)) == "superadmin" {
			c.Locals("current_branch_id", uint(0))
		} else {
			c.Locals("current_branch_id", claims.BranchID)
		}
		return c.Next()
	}
}
