package middleware

import (
	"crypto/rand"
	"encoding/base64"
	"io"
	"log"
	"strings"

	"github.com/gofiber/fiber/v2"
)

// SecurityHeadersMiddleware adds security headers to all responses
// Implements per-request CSP nonce and removes 'unsafe-inline'/'unsafe-eval'.
// Templates should use the `cspNonce` local: <script nonce="{{ .cspNonce }}">...
func SecurityHeadersMiddleware() fiber.Handler {
	return func(c *fiber.Ctx) error {
		// Prevent MIME type sniffing
		c.Set("X-Content-Type-Options", "nosniff")

		// Prevent clickjacking attacks
		c.Set("X-Frame-Options", "DENY")

		// Generate per-request nonce for inline scripts/styles
		nonceBytes := make([]byte, 16)
		if _, err := io.ReadFull(rand.Reader, nonceBytes); err != nil {
			// fallback to empty nonce (shouldn't happen)
			log.Printf("⚠️ Failed to generate CSP nonce: %v", err)
		}
		nonce := base64.StdEncoding.EncodeToString(nonceBytes)
		// Expose nonce to templates and handlers
		c.Locals("cspNonce", nonce)

		// Content Security Policy
		// Skip CSP for API responses to avoid "unneeded headers" audit warnings.
		if !strings.HasPrefix(c.Path(), "/api") {
			// Use nonce to allow approved inline scripts/styles
			csp := "default-src 'self'; " +
				"script-src 'self' 'nonce-" + nonce + "' https://cdnjs.cloudflare.com; " +
				"style-src 'self' 'nonce-" + nonce + "' https://cdnjs.cloudflare.com https://fonts.googleapis.com; " +
				"font-src 'self' https://cdnjs.cloudflare.com https://fonts.gstatic.com; " +
				"img-src 'self' data: https:; " +
				"connect-src 'self' ws: wss:; " +
				"frame-ancestors 'none'; " +
				"base-uri 'self'; " +
				"form-action 'self'; " +
				"object-src 'none'"
			c.Set("Content-Security-Policy", csp)

			// Report-only policy mirrors the enforced CSP with a report-uri so
			// violations are logged without blocking execution.
			reportOnlyCSP := "default-src 'self'; " +
				"script-src 'self' 'nonce-" + nonce + "' https://cdnjs.cloudflare.com; " +
				"style-src 'self' 'nonce-" + nonce + "' https://cdnjs.cloudflare.com https://fonts.googleapis.com; " +
				"font-src 'self' https://cdnjs.cloudflare.com https://fonts.gstatic.com; " +
				"img-src 'self' data: https:; " +
				"connect-src 'self' ws: wss:; " +
				"frame-ancestors 'none'; " +
				"base-uri 'self'; " +
				"form-action 'self'; " +
				"object-src 'none'; " +
				"report-uri /api/security/csp-report"
			c.Set("Content-Security-Policy-Report-Only", reportOnlyCSP)
		}

		// Strict Transport Security (HSTS)
		// Only enable in production with HTTPS
		forwardedProto := strings.ToLower(strings.TrimSpace(c.Get("X-Forwarded-Proto")))
		if c.Protocol() == "https" || forwardedProto == "https" {
			c.Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")
		}

		// Referrer Policy
		c.Set("Referrer-Policy", "strict-origin-when-cross-origin")

		// Permissions Policy (formerly Feature Policy)
		c.Set("Permissions-Policy", "geolocation=(), microphone=(), camera=()")
		c.Set("Cross-Origin-Opener-Policy", "same-origin")
		c.Set("Cross-Origin-Resource-Policy", "same-origin")
		c.Set("X-Permitted-Cross-Domain-Policies", "none")

		// Remove server header to hide technology stack
		c.Set("Server", "")

		return c.Next()
	}
}

// CSPReportHandler accepts CSP violation reports (application/csp-report+json)
func CSPReportHandler(c *fiber.Ctx) error {
	// Log the report body for later analysis; avoid storing PII here
	body := c.Body()
	log.Printf("CSP Report: %s", string(body))
	return c.SendStatus(fiber.StatusNoContent)
}
