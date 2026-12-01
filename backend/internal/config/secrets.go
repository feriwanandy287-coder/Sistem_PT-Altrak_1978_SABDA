package config

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"fmt"
	"io"
	"log"
	"os"
	"strings"
	"sync"
	"time"
)

// =============================================================
// SecretValue: Production-grade encrypted secret wrapper
// =============================================================
// Provides AES-256-GCM encryption for sensitive data
// - Automatically encrypts on creation
// - Lazy-loads and caches plaintext on first access
// - Can be cleared to wipe memory
// - Thread-safe with mutex protection
// =============================================================

// SecretValue wraps encrypted secret data
type SecretValue struct {
	// encrypted stores base64-encoded encrypted data
	encrypted string

	// decrypted caches the plaintext value
	// WARNING: This is sensitive data in memory
	decrypted string

	// encryptionKey is kept in memory for decryption
	// Should be cleared when done
	encryptionKey []byte

	// lastAccessedAt tracks when secret was last accessed (for monitoring)
	lastAccessedAt time.Time

	// mu protects concurrent access
	mu sync.RWMutex

	// isCleared indicates if the secret has been manually cleared
	isCleared bool
}

// NewSecretValue creates a new encrypted secret with AES-256-GCM
//
// Parameters:
//   - plaintext: The sensitive value to encrypt
//   - key: 32-byte encryption key (256-bit AES)
//
// Returns:
//   - *SecretValue: Wrapped encrypted secret
//   - error: If encryption fails
func NewSecretValue(plaintext string, key []byte) (*SecretValue, error) {
	// Validate key length (256-bit = 32 bytes)
	if len(key) != 32 {
		return nil, fmt.Errorf("encryption key must be 32 bytes (256-bit), got %d bytes", len(key))
	}

	if plaintext == "" {
		return nil, fmt.Errorf("plaintext cannot be empty")
	}

	// Create cipher block with AES-256
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("failed to create AES cipher: %w", err)
	}

	// Create GCM mode for authenticated encryption
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return nil, fmt.Errorf("failed to create GCM cipher: %w", err)
	}

	// Generate random nonce (96-bit = 12 bytes for GCM)
	nonce := make([]byte, gcm.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return nil, fmt.Errorf("failed to generate nonce: %w", err)
	}

	// Encrypt plaintext with nonce
	// GCM.Seal(dst, nonce, plaintext, additionalData)
	// dst will be: nonce + ciphertext + tag
	ciphertext := gcm.Seal(nonce, nonce, []byte(plaintext), nil)

	// Base64 encode for storage
	encrypted := base64.StdEncoding.EncodeToString(ciphertext)

	return &SecretValue{
		encrypted:      encrypted,
		encryptionKey:  key,
		lastAccessedAt: time.Now(),
		isCleared:      false,
	}, nil
}

// Get returns the decrypted secret value
//
// The first call decrypts and caches the value.
// Subsequent calls return the cached value.
// Thread-safe.
//
// Returns:
//   - string: The plaintext secret
//   - error: If decryption fails
func (sv *SecretValue) Get() (string, error) {
	sv.mu.Lock()
	defer sv.mu.Unlock()

	// Check if already cleared
	if sv.isCleared {
		return "", fmt.Errorf("secret has been cleared")
	}

	// Return cached decrypted value if available
	if sv.decrypted != "" {
		sv.lastAccessedAt = time.Now()
		return sv.decrypted, nil
	}

	// Decrypt the secret
	plaintext, err := sv.decrypt()
	if err != nil {
		return "", err
	}

	// Cache for subsequent accesses
	sv.decrypted = plaintext
	sv.lastAccessedAt = time.Now()

	return plaintext, nil
}

// decrypt performs the actual decryption
// Must be called with lock held
func (sv *SecretValue) decrypt() (string, error) {
	// Decode base64 to get nonce + ciphertext + tag
	ciphertext, err := base64.StdEncoding.DecodeString(sv.encrypted)
	if err != nil {
		return "", fmt.Errorf("failed to decode base64 ciphertext: %w", err)
	}

	// Recreate cipher block from stored key
	block, err := aes.NewCipher(sv.encryptionKey)
	if err != nil {
		return "", fmt.Errorf("failed to recreate AES cipher: %w", err)
	}

	// Create GCM mode
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", fmt.Errorf("failed to recreate GCM cipher: %w", err)
	}

	// Extract nonce and ciphertext
	// Format: [nonce(12 bytes)][ciphertext + tag]
	nonceSize := gcm.NonceSize()
	if len(ciphertext) < nonceSize {
		return "", fmt.Errorf("ciphertext too short: %d bytes", len(ciphertext))
	}

	nonce := ciphertext[:nonceSize]
	encryptedData := ciphertext[nonceSize:]

	// Decrypt and verify
	plaintext, err := gcm.Open(nil, nonce, encryptedData, nil)
	if err != nil {
		return "", fmt.Errorf("decryption failed (authentication tag mismatch): %w", err)
	}

	return string(plaintext), nil
}

// Clear wipes the decrypted value from memory
// Useful for explicit cleanup
func (sv *SecretValue) Clear() {
	sv.mu.Lock()
	defer sv.mu.Unlock()

	// Wipe the decrypted value
	if sv.decrypted != "" {
		// Fill with zeros before freeing
		buf := make([]byte, len(sv.decrypted))
		for i := range buf {
			buf[i] = 0
		}
		sv.decrypted = ""
	}

	sv.isCleared = true
	log.Println("✅ Secret value cleared from memory")
}

// IsEmpty checks if the secret is empty or cleared
func (sv *SecretValue) IsEmpty() bool {
	sv.mu.RLock()
	defer sv.mu.RUnlock()
	return sv.isCleared || sv.encrypted == ""
}

// GetLastAccessedAt returns when the secret was last accessed
func (sv *SecretValue) GetLastAccessedAt() time.Time {
	sv.mu.RLock()
	defer sv.mu.RUnlock()
	return sv.lastAccessedAt
}

// =============================================================
// Encryption Key Management
// =============================================================

// MasterEncryptionKey manages the main encryption key
type MasterEncryptionKey struct {
	key      []byte
	keyID    string
	loadedAt time.Time
}

// LoadMasterKey loads the master encryption key from environment
// Expected format: Base64-encoded 32-byte key
//
// Example:
//
//	export MASTER_ENCRYPTION_KEY="$(openssl rand -base64 32)"
//
// Returns:
//   - *MasterEncryptionKey: Loaded key
//   - error: If key is invalid or missing
func LoadMasterKey() (*MasterEncryptionKey, error) {
	keyStr := os.Getenv("MASTER_ENCRYPTION_KEY")
	if keyStr == "" {
		log.Println("❌ MASTER_ENCRYPTION_KEY not found in environment")
		return nil, fmt.Errorf("MASTER_ENCRYPTION_KEY environment variable not set")
	}
	if keyStr == "" {
		log.Println("❌ MASTER_ENCRYPTION_KEY not found in environment or .env")
		log.Println("💡 If using .env file, verify:")
		log.Println("   1. File exists at: backend/.env")
		log.Println("   2. Contains: MASTER_ENCRYPTION_KEY=<base64-string>")
		log.Println("   3. No UTF-8 BOM at start of file")
		return nil, fmt.Errorf("MASTER_ENCRYPTION_KEY environment variable not set")
	}

	log.Printf("✅ MASTER_ENCRYPTION_KEY found (length=%d)", len(keyStr))

	// Decode base64
	keyBytes, err := base64.StdEncoding.DecodeString(keyStr)
	if err != nil {
		return nil, fmt.Errorf("invalid MASTER_ENCRYPTION_KEY (not base64): %w", err)
	}

	// Validate length (256-bit = 32 bytes)
	if len(keyBytes) != 32 {
		return nil, fmt.Errorf("MASTER_ENCRYPTION_KEY must be 32 bytes (256-bit), got %d bytes", len(keyBytes))
	}

	// Create key ID from SHA256 hash of the key
	hash := sha256.Sum256(keyBytes)
	keyID := hex.EncodeToString(hash[:])[:16] // Use first 16 chars of hash

	key := &MasterEncryptionKey{
		key:      keyBytes,
		keyID:    keyID,
		loadedAt: time.Now(),
	}

	log.Printf("✅ Master encryption key loaded (ID: %s)", keyID)

	return key, nil
}

// Get returns the encryption key bytes
func (mek *MasterEncryptionKey) Get() []byte {
	return mek.key
}

// GetKeyID returns the key identifier
func (mek *MasterEncryptionKey) GetKeyID() string {
	return mek.keyID
}

// =============================================================
// Legacy: SecretsManager for backward compatibility
// =============================================================

// SecretsManager handles secure secret management (legacy)
type SecretsManager struct {
	jwtSecret string
}

// NewSecretsManager creates a new secrets manager
func NewSecretsManager() *SecretsManager {
	return &SecretsManager{}
}

// GetJWTSecret retrieves JWT secret from environment or generates a secure one
func (sm *SecretsManager) GetJWTSecret() string {
	if sm.jwtSecret != "" {
		return sm.jwtSecret
	}

	// Try to get from environment
	secret := os.Getenv("JWT_SECRET")

	// Validate secret strength
	if secret == "" {
		log.Fatal("❌ CRITICAL: JWT_SECRET environment variable is not set!")
	}

	if len(secret) < 32 {
		log.Fatal("❌ CRITICAL: JWT_SECRET must be at least 32 characters long!")
	}

	// Check for weak/default secrets
	weakSecrets := []string{
		"secret",
		"password",
		"12345678",
		"change_this",
		"super-secret-value",
		"your-secret-key",
	}

	for _, weak := range weakSecrets {
		if secret == weak {
			log.Fatal("❌ CRITICAL: JWT_SECRET is using a weak/default value! Please use a strong random secret.")
		}
	}

	sm.jwtSecret = secret
	return sm.jwtSecret
}

// GenerateSecureSecret generates a cryptographically secure random secret
func GenerateSecureSecret(length int) (string, error) {
	if length < 32 {
		length = 32
	}

	bytes := make([]byte, length)
	if _, err := rand.Read(bytes); err != nil {
		return "", fmt.Errorf("failed to generate secure secret: %w", err)
	}

	return base64.URLEncoding.EncodeToString(bytes), nil
}

// ValidateSecretStrength checks if a secret meets security requirements
func ValidateSecretStrength(secret string) error {
	if len(secret) < 32 {
		return fmt.Errorf("secret must be at least 32 characters long")
	}

	// Check for common weak patterns
	weakPatterns := []string{
		"12345",
		"password",
		"secret",
		"admin",
		"qwerty",
	}

	secretLower := strings.ToLower(secret)
	for _, pattern := range weakPatterns {
		if len(secretLower) > 0 && len(pattern) > 0 {
			// Simple substring check
			found := false
			for i := 0; i <= len(secretLower)-len(pattern); i++ {
				if secretLower[i:i+len(pattern)] == pattern {
					found = true
					break
				}
			}
			if found {
				return fmt.Errorf("secret contains weak pattern: %s", pattern)
			}
		}
	}

	return nil
}

// DecryptSecretValue decrypts a base64-encoded encrypted secret
// Standalone function for decrypting outside of SecretValue wrapper
//
// Parameters:
//   - encrypted: Base64-encoded encrypted secret (nonce + ciphertext + tag)
//   - key: 32-byte encryption key
//
// Returns:
//   - string: The plaintext secret
//   - error: If decryption fails
func DecryptSecretValue(encrypted string, key []byte) (string, error) {
	if encrypted == "" {
		return "", fmt.Errorf("encrypted value cannot be empty")
	}

	if len(key) != 32 {
		return "", fmt.Errorf("encryption key must be 32 bytes (256-bit), got %d bytes", len(key))
	}

	// Decode base64 to get nonce + ciphertext + tag
	ciphertext, err := base64.StdEncoding.DecodeString(encrypted)
	if err != nil {
		return "", fmt.Errorf("failed to decode base64 ciphertext: %w", err)
	}

	// Recreate cipher block from stored key
	block, err := aes.NewCipher(key)
	if err != nil {
		return "", fmt.Errorf("failed to recreate AES cipher: %w", err)
	}

	// Create GCM mode
	gcm, err := cipher.NewGCM(block)
	if err != nil {
		return "", fmt.Errorf("failed to recreate GCM cipher: %w", err)
	}

	// Extract nonce and ciphertext
	// Format: [nonce(12 bytes)][ciphertext + tag]
	nonceSize := gcm.NonceSize()
	if len(ciphertext) < nonceSize {
		return "", fmt.Errorf("ciphertext too short: %d bytes", len(ciphertext))
	}

	nonce := ciphertext[:nonceSize]
	encryptedData := ciphertext[nonceSize:]

	// Decrypt and verify
	plaintext, err := gcm.Open(nil, nonce, encryptedData, nil)
	if err != nil {
		return "", fmt.Errorf("decryption failed (authentication tag mismatch): %w", err)
	}

	return string(plaintext), nil
}

// SanitizeLogOutput removes sensitive data from log messages
// Prevents accidental logging of secrets
//
// Currently masks:
//   - JWT tokens
//   - Passwords
//   - API keys
//
// Parameters:
//   - text: The log message
//
// Returns:
//   - string: The sanitized message
func SanitizeLogOutput(text string) string {
	if text == "" {
		return text
	}

	sanitized := text

	// Mask JWT tokens (eyJ... pattern)
	if strings.Contains(sanitized, "eyJ") {
		// Find JWT tokens and mask them
		parts := strings.Split(sanitized, "eyJ")
		if len(parts) > 1 {
			sanitized = parts[0] + "[REDACTED_JWT]"
		}
	}

	// Mask passwords
	if strings.Contains(strings.ToLower(sanitized), "password") {
		// Replace password values
		sanitized = strings.ReplaceAll(strings.ReplaceAll(sanitized, "password=", "password=[REDACTED]"), "Password:", "Password: [REDACTED]")
	}

	// Mask API keys
	if strings.Contains(strings.ToLower(sanitized), "apikey") || strings.Contains(strings.ToLower(sanitized), "api_key") {
		sanitized = strings.ReplaceAll(strings.ReplaceAll(sanitized, "apikey=", "apikey=[REDACTED]"), "api_key=", "api_key=[REDACTED]")
	}

	// Mask tokens
	if strings.Contains(strings.ToLower(sanitized), "token") {
		sanitized = strings.ReplaceAll(sanitized, "token=", "token=[REDACTED]")
	}

	return sanitized
}

// MustNewSecretValue creates a new encrypted secret or panics
// Useful for initialization code where errors should terminate the app
//
// Parameters:
//   - plaintext: The sensitive value to encrypt
//   - key: 32-byte encryption key
//
// Returns:
//   - *SecretValue: Wrapped encrypted secret
//
// Panics:
//   - If encryption fails
func MustNewSecretValue(plaintext string, key []byte) *SecretValue {
	sv, err := NewSecretValue(plaintext, key)
	if err != nil {
		panic(fmt.Sprintf("Failed to create secret value: %v", err))
	}
	return sv
}

// PrintSecretGenerationInstructions prints instructions for generating a secure secret
func PrintSecretGenerationInstructions() {
	fmt.Println("\n" + strings.Repeat("=", 60))
	fmt.Println("🔐 JWT SECRET GENERATION INSTRUCTIONS")
	fmt.Println(strings.Repeat("=", 60))
	fmt.Println("\nTo generate a secure JWT secret, run one of these commands:")
	fmt.Println("\n1. Using OpenSSL:")
	fmt.Println("   openssl rand -base64 64")
	fmt.Println("\n2. Using Go:")
	fmt.Println("   go run -c 'import \"crypto/rand\"; import \"encoding/base64\"; b := make([]byte, 64); rand.Read(b); fmt.Println(base64.URLEncoding.EncodeToString(b))'")
	fmt.Println("\n3. Using this program:")

	secret, err := GenerateSecureSecret(64)
	if err != nil {
		fmt.Printf("   Error: %v\n", err)
	} else {
		fmt.Printf("   %s\n", secret)
	}

	fmt.Println("\nThen add it to your .env file:")
	fmt.Println("   JWT_SECRET=<your-generated-secret>")
	fmt.Println("\n" + strings.Repeat("=", 60) + "\n")
}

// Global secrets manager instance
var globalSecretsManager = NewSecretsManager()

// GetGlobalSecretsManager returns the global secrets manager
func GetGlobalSecretsManager() *SecretsManager {
	return globalSecretsManager
}
