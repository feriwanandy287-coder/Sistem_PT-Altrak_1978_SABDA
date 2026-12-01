package config

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"testing"

	"system-sabda/internal/domain"

	"github.com/glebarez/sqlite"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func setupAuditTestDB(t *testing.T) *gorm.DB {
	t.Helper()

	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{Logger: logger.Default.LogMode(logger.Silent)})
	if err != nil {
		t.Fatalf("failed to open sqlite db: %v", err)
	}

	if err := db.AutoMigrate(&domain.User{}, &domain.AuditLog{}); err != nil {
		t.Fatalf("failed to migrate audit test database: %v", err)
	}

	registerAuditCallbacks(db)
	return db
}

func TestAuditCallbacksFlushAfterCommit(t *testing.T) {
	key := make([]byte, 32)
	for i := range key {
		key[i] = byte(i)
	}
	keyB64 := base64.StdEncoding.EncodeToString(key)
	t.Setenv("MASTER_ENCRYPTION_KEY", keyB64)

	db := setupAuditTestDB(t)

	ctx := context.WithValue(context.Background(), "audit_user_id", uint(42))
	user := &domain.User{Username: "audit_test_user", PasswordHash: "secrethash"}

	if err := db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		return tx.Create(user).Error
	}); err != nil {
		t.Fatalf("transaction failed: %v", err)
	}

	var audits []domain.AuditLog
	if err := db.Find(&audits).Error; err != nil {
		t.Fatalf("failed to query audit logs: %v", err)
	}

	if len(audits) != 1 {
		t.Fatalf("expected 1 audit log, got %d", len(audits))
	}

	audit := audits[0]
	if audit.UserID != 42 {
		t.Fatalf("expected audit user id 42, got %d", audit.UserID)
	}
	if audit.EncryptedPayload == "" {
		t.Fatal("expected encrypted payload to be stored")
	}
	if audit.Payload != "" {
		t.Fatal("expected plaintext payload to be empty when encryption is enabled")
	}
	if audit.EncryptionKeyID == "" {
		t.Fatal("expected encryption key id to be recorded")
	}
	if audit.EncryptedAt == nil {
		t.Fatal("expected encrypted timestamp to be set")
	}
}

func TestAuditCallbacksNotFlushedOnRollback(t *testing.T) {
	key := make([]byte, 32)
	for i := range key {
		key[i] = byte(i)
	}
	keyB64 := base64.StdEncoding.EncodeToString(key)
	t.Setenv("MASTER_ENCRYPTION_KEY", keyB64)

	db := setupAuditTestDB(t)

	ctx := context.WithValue(context.Background(), "audit_user_id", uint(100))
	user := &domain.User{Username: "rollback_test_user", PasswordHash: "secrethash"}

	err := db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if err := tx.Create(user).Error; err != nil {
			return err
		}
		return fmt.Errorf("force rollback")
	})
	if err == nil {
		t.Fatal("expected transaction rollback due to error")
	}

	var count int64
	if err := db.Model(&domain.AuditLog{}).Count(&count).Error; err != nil {
		t.Fatalf("failed to count audit logs: %v", err)
	}
	if count != 0 {
		t.Fatalf("expected 0 audit logs after rollback, got %d", count)
	}
}

func TestSanitizePayloadRemovesSensitiveNestedFields(t *testing.T) {
	payload := []byte(`{"username":"alice","password_hash":"secret","profile":{"email":"alice@example.com","access_token":"abc123"},"safe":"ok"}`)

	sanitized := sanitizePayload(payload)

	var decoded map[string]interface{}
	if err := json.Unmarshal(sanitized, &decoded); err != nil {
		t.Fatalf("failed to unmarshal sanitized payload: %v", err)
	}

	if _, ok := decoded["password_hash"]; ok {
		t.Fatalf("expected password_hash to be removed, got %v", decoded["password_hash"])
	}

	profile, ok := decoded["profile"].(map[string]interface{})
	if !ok {
		t.Fatalf("expected nested profile object, got %T", decoded["profile"])
	}

	if _, ok := profile["email"]; ok {
		t.Fatalf("expected email to be removed, got %v", profile["email"])
	}
	if _, ok := profile["access_token"]; ok {
		t.Fatalf("expected access_token to be removed, got %v", profile["access_token"])
	}

	if decoded["safe"] != "ok" {
		t.Fatalf("expected safe field to remain, got %v", decoded["safe"])
	}
}
