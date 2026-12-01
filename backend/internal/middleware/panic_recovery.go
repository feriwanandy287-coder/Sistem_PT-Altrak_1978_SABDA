package middleware

import (
	"fmt"
	"os"
	"runtime/debug"
	"system-sabda/pkg/utils"

	"github.com/gofiber/fiber/v2"
	"go.uber.org/zap"
)

// ============================================================
// PanicRecoveryMiddleware - Graceful panic handling for prod
// ============================================================
// CRITICAL FIX #5: Add panic recovery middleware
// Prevents panic in request handlers from crashing entire server.
// Logs full stack trace and context for debugging.
// ============================================================

func PanicRecoveryMiddleware() fiber.Handler {
	return func(c *fiber.Ctx) (err error) {
		defer func() {
			if r := recover(); r != nil {
				// Panic caught - log with full context and stack trace
				rid := c.Locals("requestId")

				// Determine error message
				var message string
				switch x := r.(type) {
				case string:
					message = x
				case error:
					message = x.Error()
				default:
					message = fmt.Sprintf("%v", x)
				}

				// Log panic event
				utils.Error("🚨 PANIC RECOVERED",
					zap.String("message", message),
					zap.Any("requestId", rid),
					zap.String("method", c.Method()),
					zap.String("path", c.Path()),
					zap.String("client_ip", c.IP()),
					zap.String("user", fmt.Sprintf("%v", c.Locals("userId"))),
					zap.String("stack", string(debug.Stack())),
				)

				// Send alert to Telegram
				sendTelegramPanicAlert(message, c, string(debug.Stack()))

				// Return 500 response without leaking stack trace
				err = fiber.NewError(
					fiber.StatusInternalServerError,
					"Internal server error - panic recovered",
				)
			}
		}()

		return c.Next()
	}
}

// sendTelegramPanicAlert - Send critical alerts to ops team
func sendTelegramPanicAlert(message string, c *fiber.Ctx, stackTrace string) {
	token := os.Getenv("TELEGRAM_TOKEN")
	chatID := os.Getenv("TELEGRAM_CHAT_ID")
	if token == "" || chatID == "" {
		return
	}

	go func() {
		defer func() {
			// Prevent panic in alert sender from crashing server again
			if r := recover(); r != nil {
				utils.Warn("Failed to send Telegram panic alert", zap.Any("error", r))
			}
		}()

		msg := fmt.Sprintf(
			"🚨 *CRITICAL PANIC ALERT*\n\n"+
				"*Environment:* `%s`\n"+
				"*Method:* `%s`\n"+
				"*Path:* `%s`\n"+
				"*Request ID:* `%v`\n"+
				"*Error:* `%s`\n\n"+
				"*Stack:*\n```\n%s\n```",
			os.Getenv("ENV"),
			c.Method(), c.Path(),
			c.Locals("requestId"),
			message,
			stackTrace[:min(len(stackTrace), 500)], // Truncate to avoid message size limit
		)

		// Use existing sendTelegramAlert pattern (see error_handler.go)
		sendTelegramAlertMessage(token, chatID, msg)
	}()
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
