package middleware

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"os"
	"runtime/debug"
	"system-sabda/internal/config"
	"system-sabda/pkg/utils"
	"time"

	"github.com/gofiber/fiber/v2"
	"go.uber.org/zap"
)

func GlobalErrorHandler(c *fiber.Ctx, err error) error {
	code := fiber.StatusInternalServerError
	if e, ok := err.(*fiber.Error); ok {
		code = e.Code
	}

	// Log errors (4xx as Info/Warn, 5xx as Error)
	rid := getRequestIDFromContext(c)
	sanitizedErr := config.SanitizeLogOutput(err.Error())
	if code >= 500 {
		utils.Error("Handler Error",
			zap.Error(errors.New(sanitizedErr)),
			zap.Any("requestId", rid),
			zap.String("method", c.Method()),
			zap.String("path", c.Path()),
			zap.String("client_ip", c.IP()),
			zap.Int("status", code),
			zap.String("stack", string(debug.Stack())),
		)
		sendTelegramAlert(err, c)
	} else if code != fiber.StatusNotFound || (c.Path() != "/favicon.ico") {
		// Log 4xx as Info, except for common noise like missing favicon
		utils.Info("Client Error",
			zap.Error(errors.New(sanitizedErr)),
			zap.Any("requestId", rid),
			zap.String("method", c.Method()),
			zap.String("path", c.Path()),
			zap.Int("status", code),
		)
	}

	if code == fiber.StatusRequestTimeout {
		return utils.ErrorResponse(c, fiber.StatusRequestTimeout, "Request timeout. Silakan coba lagi.")
	}

	if code == fiber.StatusNotFound {
		return utils.NotFoundResponse(c, "Halaman")
	}

	// Use appropriate response functions based on status code (do not leak internal errors)
	switch code {
	case fiber.StatusUnauthorized:
		return utils.UnauthorizedResponse(c, "")
	case fiber.StatusForbidden:
		return utils.ForbiddenResponse(c, "")
	case fiber.StatusBadRequest:
		return utils.ErrorResponse(c, code, "Bad request")
	default:
		// Sembunyikan detail error database/sistem internal dari user luar demi keamanan (anti information leakage)
		return utils.InternalErrorResponse(c, "Terjadi kesalahan internal pada server")
	}
}

func getRequestIDFromContext(c *fiber.Ctx) string {
	if requestID := c.Locals("requestId"); requestID != nil {
		if id, ok := requestID.(string); ok && id != "" {
			return id
		}
	}

	if rid := c.Get("X-Request-ID"); rid != "" {
		return rid
	}

	if rid := c.GetRespHeader("X-Request-ID-Response"); rid != "" {
		return rid
	}

	return ""
}

func sendTelegramAlert(err error, c *fiber.Ctx) {
	token := os.Getenv("TELEGRAM_TOKEN")
	chatID := os.Getenv("TELEGRAM_CHAT_ID")
	if token == "" || chatID == "" {
		return
	}

	sanitizedErr := config.SanitizeLogOutput(err.Error())
	msg := fmt.Sprintf("🚨 *SADS SYSTEM ALERT ERROR 500*\n\n"+
		"*Env:* `%s`\n"+
		"*Path:* `%s %s`\n"+
		"*Request ID:* `%v`\n"+
		"*Error:* `%v`",
		os.Getenv("ENV"),
		c.Method(), c.Path(),
		c.Locals("requestId"),
		sanitizedErr,
	)

	sendTelegramAlertMessage(token, chatID, msg)
}

// sendTelegramAlertMessage - Extracted helper for generic telegram message sending
func sendTelegramAlertMessage(token, chatID, message string) {
	go func() {
		client := &http.Client{Timeout: 5 * time.Second}

		payload := map[string]interface{}{
			"chat_id":    chatID,
			"text":       message,
			"parse_mode": "Markdown",
		}

		jsonData, jsonErr := json.Marshal(payload)
		if jsonErr != nil {
			return
		}

		url := fmt.Sprintf("https://api.telegram.org/bot%s/sendMessage", token)
		resp, postErr := client.Post(url, "application/json", bytes.NewBuffer(jsonData))
		if postErr != nil {
			return
		}
		defer resp.Body.Close()
	}()
}
