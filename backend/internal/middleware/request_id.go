package middleware

import (
	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

func RequestIDMiddleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		// ============================================================
		// CRITICAL FIX #8b: Ensure RequestID is captured on ALL requests
		// including errors and timeouts. Generate if not present.
		// ============================================================
		rid := c.Get("X-Request-ID")
		if rid == "" {
			rid = uuid.New().String()
		}
		c.Set("X-Request-ID", rid)
		c.Set("X-Request-ID-Response", rid)  // Also set in response
		c.Locals("requestId", rid)
		
		return c.Next()
	}
}
