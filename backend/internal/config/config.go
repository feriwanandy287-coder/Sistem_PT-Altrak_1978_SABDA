package config

import (
	"fmt"
	"log"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"github.com/joho/godotenv"
)

// ============================================================
// Config: Application configuration with encrypted secrets
// ============================================================
// CRITICAL FIX #3: Secrets are now encrypted at rest with AES-256-GCM
// Use getter methods to access secrets safely
// ============================================================
type Config struct {
	DBType string
	DBDSN  string
	// Deprecated exported fields retained for backward compatibility and tests.
	// Prefer using getter methods: GetJWTSecret(), GetCSRFSecret(), GetTelegramToken().
	JWTSecret           string
	CSRFSecret          string
	TelegramTokenString string
	// Private: Use GetJWTSecret() to access
	jwtSecret *SecretValue
	// Private: Use GetCSRFSecret() to access
	csrfSecret  *SecretValue
	AppPort     string
	Environment string

	AllowedOrigins       []string
	TrustProxy           bool
	ProxyHeader          string
	TrustProxyProxies    []string
	TrustProxyLoopback   bool
	TrustProxyLinkLocal  bool
	TrustProxyPrivate    bool
	TrustProxyUnixSocket bool
	EnableIPValidation   bool
	// Private: Use GetTelegramToken() to access
	telegramToken  *SecretValue
	TelegramChatID string
	// Private: Use GetSuperAdminPassword() to access
	superAdminPassword *SecretValue
	// Encryption key ID for audit logging
	encryptionKeyID string
}

// ============================================================
// LoadConfig: Load and validate configuration with encrypted secrets
// ============================================================
// CRITICAL FIX #3: Secrets are encrypted immediately after loading
// Environment variables are read as plaintext, then encrypted in memory
// ============================================================
func loadDotEnv() {
	if err := godotenv.Load(); err == nil {
		log.Println("✅ .env loaded from current working directory (godotenv)")
		return
	}

	cwd, err := os.Getwd()
	if err != nil {
		log.Printf("⚠️  cannot determine working directory: %v", err)
		return
	}

	for {
		candidate := filepath.Join(cwd, ".env")
		if info, err := os.Stat(candidate); err == nil && !info.IsDir() {
			log.Printf("ℹ️  found .env at %s (size=%d bytes)", candidate, info.Size())
			
			if err := godotenv.Load(candidate); err == nil {
				log.Printf("✅ .env loaded from %s (godotenv)", candidate)
				return
			}
			
			log.Printf("⚠️  godotenv.Load() returned error (or silent-fail): %v. Attempting manual parse...", err)
			if loadDotEnvManual(candidate) {
				return
			}
		}
		
		parent := filepath.Dir(cwd)
		if parent == cwd {
			break
		}
		cwd = parent
	}

	log.Println("⚠️  .env not loaded; relying on existing environment variables")
}

func loadDotEnvManual(path string) bool {
	data, err := os.ReadFile(path)
	if err != nil {
		log.Printf("❌ cannot read .env file: %v", err)
		return false
	}

	if len(data) == 0 {
		log.Println("⚠️  .env file is empty")
		return false
	}

	text := string(data)
	if len(text) > 2 && text[0] == '\xEF' && text[1] == '\xBB' && text[2] == '\xBF' {
		log.Println("ℹ️  removing UTF-8 BOM from .env")
		text = text[3:]
	}

	lines := strings.Split(text, "\n")
	count := 0
	for i, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		parts := strings.SplitN(line, "=", 2)
		if len(parts) != 2 {
			log.Printf("⚠️  line %d malformed: %s", i+1, line)
			continue
		}

		key := strings.TrimSpace(parts[0])
		val := strings.TrimSpace(parts[1])
		if key == "" {
			continue
		}
		if _, exists := os.LookupEnv(key); exists {
			log.Printf("ℹ️  skipping %s from .env because environment already provides it", key)
			continue
		}
		os.Setenv(key, val)
		count++
	}

	log.Printf("✅ manually loaded %d variables from %s", count, path)
	return count > 0
}

func LoadConfig() (*Config, error) {
	loadDotEnv()

	// Load master encryption key for secrets encryption
	masterKey, err := LoadMasterKey()
	if err != nil {
		return nil, fmt.Errorf("FATAL: Failed to load master encryption key: %w", err)
	}

	encryptionKey := masterKey.Get()
	encryptionKeyID := masterKey.GetKeyID()

	dbType := getEnv("DB_TYPE", "sqlite")
	dbDSN := getEnv("DB_DSN", "spareparts.db")

	// Jika tipe data adalah mysql dan DSN tidak disediakan, coba bangun dari komponen .env lain
	if dbType == "mysql" && (dbDSN == "spareparts.db" || os.Getenv("DB_DSN") == "") {
		user := getEnv("DB_USER", "root")
		pass := getEnv("DB_PASSWORD", "")
		host := getEnv("DB_HOST", "127.0.0.1")
		port := getEnv("DB_PORT", "3306")
		name := getEnv("DB_NAME", "spareparts")
		charset := getEnv("DB_CHARSET", "utf8mb4")

		// Validasi: di production, DB_PASSWORD tidak boleh kosong
		env := getEnv("ENV", "production")
		if env == "production" && strings.TrimSpace(pass) == "" {
			return nil, fmt.Errorf("FATAL: DB_PASSWORD tidak boleh kosong di environment production. Set DB_PASSWORD dengan password yang kuat di file .env")
		}
		if strings.TrimSpace(pass) == "" {
			log.Println("⚠️  WARNING: DB_PASSWORD kosong. Sangat tidak disarankan untuk production.")
		}

		// format: user:password@tcp(host:port)/dbname?charset=utf8mb4&parseTime=True&loc=Local
		dbDSN = user + ":" + pass + "@tcp(" + host + ":" + port + ")/" + name + "?charset=" + charset + "&parseTime=True&loc=Local"
	}

	// Load JWT secret from environment
	jwtSecretPlaintext := os.Getenv("JWT_SECRET")
	if jwtSecretPlaintext == "" {
		return nil, fmt.Errorf("FATAL: JWT_SECRET environment variable is not set. Security risk detected.")
	}

	// Validate JWT secret strength
	if err := ValidateSecretStrength(jwtSecretPlaintext); err != nil {
		log.Printf("⚠️  WARNING: %v", err)
		log.Println("⚠️  For production, please use a strong random secret.")
		PrintSecretGenerationInstructions()
	}

	// Encrypt JWT secret immediately
	jwtSecret, err := NewSecretValue(jwtSecretPlaintext, encryptionKey)
	if err != nil {
		return nil, fmt.Errorf("FATAL: Failed to encrypt JWT_SECRET: %w", err)
	}
	log.Println("✅ JWT secret encrypted with AES-256-GCM")

	// Load CSRF secret (default to JWT secret if not provided)
	csrfSecretPlaintext := strings.TrimSpace(os.Getenv("CSRF_SECRET"))
	if csrfSecretPlaintext == "" {
		csrfSecretPlaintext = jwtSecretPlaintext
	}

	// Encrypt CSRF secret
	csrfSecret, err := NewSecretValue(csrfSecretPlaintext, encryptionKey)
	if err != nil {
		return nil, fmt.Errorf("FATAL: Failed to encrypt CSRF_SECRET: %w", err)
	}
	log.Println("✅ CSRF secret encrypted with AES-256-GCM")

	// Load Telegram token (optional, but encrypt if provided)
	var telegramToken *SecretValue
	telegramTokenPlaintext := strings.TrimSpace(os.Getenv("TELEGRAM_TOKEN"))
	if telegramTokenPlaintext != "" {
		var err error
		telegramToken, err = NewSecretValue(telegramTokenPlaintext, encryptionKey)
		if err != nil {
			return nil, fmt.Errorf("FATAL: Failed to encrypt TELEGRAM_TOKEN: %w", err)
		}
		log.Println("✅ Telegram token encrypted with AES-256-GCM")
	} else {
		// Create placeholder encrypted value if not provided
		telegramToken, _ = NewSecretValue("placeholder", encryptionKey)
	}

	// Load SuperAdmin password (optional, but encrypt if provided)
	var superAdminPassword *SecretValue
	superAdminPasswordPlaintext := strings.TrimSpace(os.Getenv("SUPERADMIN_PASSWORD"))
	if superAdminPasswordPlaintext != "" {
		var err error
		superAdminPassword, err = NewSecretValue(superAdminPasswordPlaintext, encryptionKey)
		if err != nil {
			return nil, fmt.Errorf("FATAL: Failed to encrypt SUPERADMIN_PASSWORD: %w", err)
		}
		log.Println("✅ SuperAdmin password encrypted with AES-256-GCM")
	} else {
		// Create placeholder if not provided
		superAdminPassword, _ = NewSecretValue("placeholder", encryptionKey)
	}
	environment := getEnv("ENV", "development")

	corsRaw, corsConfigured := os.LookupEnv("CORS_ALLOW_ORIGINS")
	if !corsConfigured {
		if environment == "production" {
			return nil, fmt.Errorf("FATAL: CORS_ALLOW_ORIGINS must be configured in production.")
		}
		corsRaw = "http://localhost:3000"
	}

	allowedOrigins := parseCSV(corsRaw)
	if err := validateAllowedOrigins(allowedOrigins, environment); err != nil {
		return nil, err
	}

	trustProxy := getEnvBool("TRUST_PROXY", false)
	proxyHeader := strings.TrimSpace(getEnv("PROXY_HEADER", "X-Forwarded-For"))
	trustProxyProxies := parseCSV(getEnv("TRUST_PROXY_PROXIES", ""))
	trustProxyLoopback := getEnvBool("TRUST_PROXY_LOOPBACK", false)
	trustProxyLinkLocal := getEnvBool("TRUST_PROXY_LINK_LOCAL", false)
	trustProxyPrivate := getEnvBool("TRUST_PROXY_PRIVATE", false)
	trustProxyUnixSocket := getEnvBool("TRUST_PROXY_UNIX_SOCKET", false)
	enableIPValidation := getEnvBool("ENABLE_IP_VALIDATION", false)

	return &Config{
		DBType:               dbType,
		DBDSN:                dbDSN,
		JWTSecret:            "",
		CSRFSecret:           "",
		TelegramTokenString:  "",
		jwtSecret:            jwtSecret,
		csrfSecret:           csrfSecret,
		AppPort:              getAppPort(),
		Environment:          environment,
		AllowedOrigins:       allowedOrigins,
		TrustProxy:           trustProxy,
		ProxyHeader:          proxyHeader,
		TrustProxyProxies:    trustProxyProxies,
		TrustProxyLoopback:   trustProxyLoopback,
		TrustProxyLinkLocal:  trustProxyLinkLocal,
		TrustProxyPrivate:    trustProxyPrivate,
		TrustProxyUnixSocket: trustProxyUnixSocket,
		EnableIPValidation:   enableIPValidation,
		telegramToken:        telegramToken,
		TelegramChatID:       os.Getenv("TELEGRAM_CHAT_ID"),
		superAdminPassword:   superAdminPassword,
		encryptionKeyID:      encryptionKeyID,
	}, nil
}

func getAppPort() string {
	port := strings.TrimSpace(getEnv("PORT", ""))
	if port == "" {
		port = strings.TrimSpace(getEnv("APP_PORT", ""))
	}
	if port == "" {
		return "8080"
	}
	n, err := strconv.Atoi(port)
	if err != nil || n <= 0 || n > 65535 {
		log.Printf("⚠️  invalid port value %q; falling back to 8080", port)
		return "8080"
	}
	return strconv.Itoa(n)
}

// ============================================================
// Getter methods for accessing encrypted secrets
// ============================================================
// These methods safely decrypt secrets on demand
// Each call decrypts and caches the value
// ============================================================

// GetJWTSecret returns the decrypted JWT secret
func (c *Config) GetJWTSecret() (string, error) {
	if c.jwtSecret == nil {
		return "", fmt.Errorf("JWT secret not configured")
	}
	return c.jwtSecret.Get()
}

// GetCSRFSecret returns the decrypted CSRF secret
func (c *Config) GetCSRFSecret() (string, error) {
	if c.csrfSecret == nil {
		return "", fmt.Errorf("CSRF secret not configured")
	}
	return c.csrfSecret.Get()
}

// GetTelegramToken returns the decrypted Telegram token
func (c *Config) GetTelegramToken() (string, error) {
	if c.telegramToken == nil {
		return "", fmt.Errorf("Telegram token not configured")
	}
	token, err := c.telegramToken.Get()
	// If placeholder, return empty
	if token == "placeholder" {
		return "", nil
	}
	return token, err
}

// GetSuperAdminPassword returns the decrypted SuperAdmin password
func (c *Config) GetSuperAdminPassword() (string, error) {
	if c.superAdminPassword == nil {
		return "", fmt.Errorf("SuperAdmin password not configured")
	}
	pass, err := c.superAdminPassword.Get()
	// If placeholder, return empty
	if pass == "placeholder" {
		return "", nil
	}
	return pass, err
}

// GetEncryptionKeyID returns the ID of the encryption key in use (for audit logs)
func (c *Config) GetEncryptionKeyID() string {
	return c.encryptionKeyID
}

func getEnv(key, fallback string) string {
	if value, ok := os.LookupEnv(key); ok {
		return value
	}
	return fallback
}

func getEnvBool(key string, fallback bool) bool {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}

	parsed, err := strconv.ParseBool(raw)
	if err != nil {
		return fallback
	}

	return parsed
}

func parseCSV(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))

	for _, p := range parts {
		trimmed := strings.TrimSpace(p)
		if trimmed == "" {
			continue
		}
		out = append(out, trimmed)
	}

	return out
}

func validateAllowedOrigins(origins []string, environment string) error {
	if environment == "production" && len(origins) == 0 {
		return fmt.Errorf("FATAL: CORS_ALLOW_ORIGINS cannot be empty in production.")
	}

	for _, origin := range origins {
		if origin == "*" {
			if environment == "production" {
				return fmt.Errorf("FATAL: wildcard CORS origin is not allowed in production.")
			}
			continue
		}

		parsed, err := url.Parse(origin)
		if err != nil || parsed.Scheme == "" || parsed.Host == "" {
			return fmt.Errorf("FATAL: invalid CORS_ALLOW_ORIGINS entry %q: expected an absolute http(s) URL", origin)
		}
		if parsed.Scheme != "http" && parsed.Scheme != "https" {
			return fmt.Errorf("FATAL: invalid CORS_ALLOW_ORIGINS entry %q: only http and https schemes are allowed", origin)
		}
		if parsed.User != nil || parsed.Path != "" && parsed.Path != "/" || parsed.RawQuery != "" || parsed.Fragment != "" {
			return fmt.Errorf("FATAL: invalid CORS_ALLOW_ORIGINS entry %q: origin should not include a path, query, or fragment", origin)
		}
	}

	return nil
}

// ============================================================
// Test Helpers (for unit tests)
// ============================================================

// NewMockConfig creates a mock config for testing with plaintext secrets
// This bypasses encryption and is ONLY for testing purposes
// DO NOT use in production code
func NewMockConfig(jwtSecret, csrfSecret, telegramToken, superAdminPassword string) *Config {
	// Create dummy SecretValue wrappers that hold plaintext (for test only)
	// In real code, these would be encrypted, but for testing we use plaintext
	key := make([]byte, 32) // dummy key not used in test
	
	mockJWTSecret, _ := NewSecretValue(jwtSecret, key)
	mockCSRFSecret, _ := NewSecretValue(csrfSecret, key)
	mockTelegramToken, _ := NewSecretValue(telegramToken, key)
	mockSuperAdminPassword, _ := NewSecretValue(superAdminPassword, key)
	
	return &Config{
		DBType:               "sqlite",
		DBDSN:                ":memory:",
		JWTSecret:            jwtSecret,
		CSRFSecret:           csrfSecret,
		TelegramTokenString:  telegramToken,
		jwtSecret:            mockJWTSecret,
		csrfSecret:           mockCSRFSecret,
		telegramToken:        mockTelegramToken,
		superAdminPassword:   mockSuperAdminPassword,
		AppPort:              "8080",
		Environment:          "test",
		AllowedOrigins:       []string{"http://localhost:3000"},
		TrustProxy:           false,
		ProxyHeader:          "X-Forwarded-For",
		TrustProxyProxies:    []string{},
		TrustProxyLoopback:   false,
		TrustProxyLinkLocal:  false,
		TrustProxyPrivate:    false,
		TrustProxyUnixSocket: false,
		EnableIPValidation:   false,
		TelegramChatID:       "",
		encryptionKeyID:      "test-key-id",
	}
}
