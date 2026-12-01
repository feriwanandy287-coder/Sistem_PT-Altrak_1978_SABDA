package middleware

import (
	"context"

	"github.com/gofiber/fiber/v2"
)

func AuditContextMiddleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		// Get authenticated user ID from context locals (set by JWTMiddleware)
		userID, _ := c.Locals("user_id").(uint)

		// Create a context carrying the audit_user_id
		ctx := context.WithValue(c.UserContext(), "audit_user_id", userID)

		// Store in Fiber's UserContext
		c.SetUserContext(ctx)

		return c.Next()
	}
}
