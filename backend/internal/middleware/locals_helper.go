package middleware

import (
	"system-sabda/pkg/utils"

	"github.com/gofiber/fiber/v2"
	"go.uber.org/zap"
)

// ✅ HELPER: Safe extraction dari Fiber Locals
// Menggantikan unsafe pattern: `val, _ := c.Locals("key").(type)`
// Dengan explicit nil checking dan logging

// GetLocalString safely extracts string from Fiber context locals
// Returns empty string if key not found or type mismatch (with logging)
func GetLocalString(c *fiber.Ctx, key string) string {
	val := c.Locals(key)
	if val == nil {
		return "" // Key not set, middleware not applied
	}

	str, ok := val.(string)
	if !ok {
		utils.Warn("Type assertion failed for locals key",
			zap.String("key", key),
			zap.String("expected", "string"),
			zap.String("actual_type", typeOf(val)),
		)
		return ""
	}

	return str
}

// GetLocalUint safely extracts uint from Fiber context locals
// Returns 0 if key not found or type mismatch (with logging)
func GetLocalUint(c *fiber.Ctx, key string) uint {
	val := c.Locals(key)
	if val == nil {
		return 0 // Key not set
	}

	num, ok := val.(uint)
	if !ok {
		utils.Warn("Type assertion failed for locals key",
			zap.String("key", key),
			zap.String("expected", "uint"),
			zap.String("actual_type", typeOf(val)),
		)
		return 0
	}

	return num
}

// GetLocalUint64 safely extracts uint64 from Fiber context locals
func GetLocalUint64(c *fiber.Ctx, key string) uint64 {
	val := c.Locals(key)
	if val == nil {
		return 0
	}

	num, ok := val.(uint64)
	if !ok {
		utils.Warn("Type assertion failed for locals key",
			zap.String("key", key),
			zap.String("expected", "uint64"),
			zap.String("actual_type", typeOf(val)),
		)
		return 0
	}

	return num
}

// typeOf returns string representation of value type
// Helper untuk logging
func typeOf(v interface{}) string {
	if v == nil {
		return "nil"
	}

	switch v.(type) {
	case string:
		return "string"
	case uint:
		return "uint"
	case uint64:
		return "uint64"
	case int:
		return "int"
	case float64:
		return "float64"
	case bool:
		return "bool"
	default:
		return "unknown"
	}
}

// ValidateAuthContext validates critical auth values dari Fiber locals
// Returns (userID, username, role, ok) dengan explicit validation
// Used di handlers untuk ensure JWT middleware applied correctly
func ValidateAuthContext(c *fiber.Ctx) (userID uint, username string, role string, ok bool) {
	// Ambil dengan safe helpers
	userID = GetLocalUint(c, "user_id")
	username = GetLocalString(c, "username")
	role = GetLocalString(c, "role")

	// Validate required fields
	if userID == 0 {
		utils.Warn("Missing user_id in context",
			zap.String("path", c.Path()),
			zap.String("method", c.Method()),
		)
		return 0, "", "", false
	}

	if username == "" {
		utils.Warn("Missing username in context",
			zap.String("path", c.Path()),
			zap.String("method", c.Method()),
			zap.Uint("user_id", userID),
		)
		return 0, "", "", false
	}

	if role == "" {
		utils.Warn("Missing role in context",
			zap.String("path", c.Path()),
			zap.String("method", c.Method()),
			zap.Uint("user_id", userID),
		)
		return 0, "", "", false
	}

	return userID, username, role, true
}
