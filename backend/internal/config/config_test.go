package config

import (
	"strings"
	"testing"
)

func contains(s, sub string) bool {
	return len(s) >= len(sub) && (s == sub || strings.Contains(s, sub))
}

func TestLoadConfigRejectsInvalidCORSOrigins(t *testing.T) {
	key := make([]byte, 32)
	for i := 0; i < len(key); i++ {
		key[i] = byte(i)
	}
	keyB64 := "AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA="
	t.Setenv("MASTER_ENCRYPTION_KEY", keyB64)
	t.Setenv("ENV", "development")
	t.Setenv("DB_TYPE", "sqlite")
	t.Setenv("DB_DSN", "spareparts.db")
	t.Setenv("JWT_SECRET", "0123456789abcdef0123456789abcdef")
	t.Setenv("CORS_ALLOW_ORIGINS", "http://localhost:3000,not-a-valid-origin")

	_, err := LoadConfig()
	if err == nil {
		t.Fatal("expected invalid CORS origin to be rejected")
	}
	if got := err.Error(); got == "" || !contains(got, "invalid CORS_ALLOW_ORIGINS") {
		t.Fatalf("expected invalid CORS origin error, got %q", got)
	}
}

func TestLoadConfigParsesTrustedProxySettings(t *testing.T) {
	// Generate valid master encryption key for test
	key := make([]byte, 32)
	for i := 0; i < len(key); i++ {
		key[i] = byte(i)
	}
	keyB64 := "AQIDBAUGBwgJCgsMDQ4PEBESExQVFhcYGRobHB0eHyA=" // base64 of above
	t.Setenv("MASTER_ENCRYPTION_KEY", keyB64)
	
	t.Setenv("ENV", "development")
	t.Setenv("DB_TYPE", "sqlite")
	t.Setenv("DB_DSN", "spareparts.db")
	t.Setenv("JWT_SECRET", "0123456789abcdef0123456789abcdef")
	t.Setenv("CORS_ALLOW_ORIGINS", "http://localhost")
	t.Setenv("TRUST_PROXY", "true")
	t.Setenv("PROXY_HEADER", "X-Real-IP")
	t.Setenv("TRUST_PROXY_PROXIES", "10.0.0.1,10.0.0.0/24")
	t.Setenv("TRUST_PROXY_LOOPBACK", "true")
	t.Setenv("TRUST_PROXY_LINK_LOCAL", "true")
	t.Setenv("TRUST_PROXY_PRIVATE", "false")
	t.Setenv("TRUST_PROXY_UNIX_SOCKET", "true")
	t.Setenv("ENABLE_IP_VALIDATION", "false")

	cfg, err := LoadConfig()
	if err != nil {
		t.Fatalf("Failed to load config: %v", err)
	}

	if !cfg.TrustProxy {
		t.Fatal("expected trust proxy to be enabled")
	}
	if cfg.ProxyHeader != "X-Real-IP" {
		t.Fatalf("expected proxy header X-Real-IP, got %q", cfg.ProxyHeader)
	}
	if got := len(cfg.TrustProxyProxies); got != 2 {
		t.Fatalf("expected 2 trusted proxies, got %d", got)
	}
	if !cfg.TrustProxyLoopback {
		t.Fatal("expected loopback trust to be enabled")
	}
	if !cfg.TrustProxyLinkLocal {
		t.Fatal("expected link-local trust to be enabled")
	}
	if cfg.TrustProxyPrivate {
		t.Fatal("expected private trust to stay disabled")
	}
	if !cfg.TrustProxyUnixSocket {
		t.Fatal("expected unix socket trust to be enabled")
	}
	if cfg.EnableIPValidation {
		t.Fatal("expected IP validation to respect the env override")
	}
}
