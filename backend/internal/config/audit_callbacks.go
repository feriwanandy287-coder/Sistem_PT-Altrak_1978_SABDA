package config

import (
	"encoding/json"
	"log"
	"strings"
	"system-sabda/internal/domain"
	"time"

	"gorm.io/gorm"
)

const (
	auditActionCreate = "CREATE"
	auditActionUpdate = "UPDATE"
	auditActionDelete = "DELETE"
)

func registerAuditCallbacks(db *gorm.DB) {
	if db == nil {
		return
	}
	// Note: master key will be loaded dynamically when encrypting audit payloads
	// Enqueue audit entries during CRUD callbacks; flush them only after commit.
	_ = db.Callback().Create().After("gorm:create").Register("system_sabda_audit_create", func(tx *gorm.DB) {
		enqueueAuditEntry(tx, auditActionCreate)
	})

	_ = db.Callback().Update().After("gorm:update").Register("system_sabda_audit_update", func(tx *gorm.DB) {
		enqueueAuditEntry(tx, auditActionUpdate)
	})

	_ = db.Callback().Delete().After("gorm:delete").Register("system_sabda_audit_delete", func(tx *gorm.DB) {
		enqueueAuditEntry(tx, auditActionDelete)
	})

	flushAuditEntries := func(tx *gorm.DB) {
		if tx == nil || tx.Error != nil {
			return
		}

		v, ok := tx.InstanceGet("audit:entries")
		if !ok {
			return
		}

		entries, ok := v.([]domain.AuditLog)
		if !ok || len(entries) == 0 {
			return
		}

		for _, audit := range entries {
			now := time.Now()
			if err := tx.Session(&gorm.Session{SkipHooks: true, NewDB: true}).Exec(
				"INSERT INTO audit_logs (user_id, action, module_name, payload, encrypted_payload, encryption_key_id, encrypted_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
				audit.UserID,
				audit.Action,
				audit.ModuleName,
				audit.Payload,
				audit.EncryptedPayload,
				audit.EncryptionKeyID,
				audit.EncryptedAt,
				now,
				now,
			).Error; err != nil {
				log.Printf("audit flush failed for module %s action %s: %v", audit.ModuleName, audit.Action, err)
			}
		}
		tx.InstanceSet("audit:entries", nil)
	}

	_ = db.Callback().Create().After("gorm:after_create").Register("system_sabda_audit_flush", flushAuditEntries)
	_ = db.Callback().Update().After("gorm:after_update").Register("system_sabda_audit_flush", flushAuditEntries)
	_ = db.Callback().Delete().After("gorm:after_delete").Register("system_sabda_audit_flush", flushAuditEntries)
}

func recordAuditLog(tx *gorm.DB, action string) {
	if tx == nil || tx.Statement == nil {
		return
	}

	table := strings.TrimSpace(tx.Statement.Table)
	if table == "" {
		return
	}

	if table == "audit_logs" || table == "activity_logs" || table == "login_attempts" || table == "revoked_tokens" {
		return
	}

	if tx.Error != nil {
		return
	}

	payloadRaw, err := json.Marshal(tx.Statement.Dest)
	if err != nil {
		payloadRaw = []byte("{}")
	}

	userID := uint(0)
	if tx.Statement.Context != nil {
		if v := tx.Statement.Context.Value("audit_user_id"); v != nil {
			switch val := v.(type) {
			case uint:
				userID = val
			case int:
				if val > 0 {
					userID = uint(val)
				}
			case int64:
				if val > 0 {
					userID = uint(val)
				}
			}
		}
	}

	audit := domain.AuditLog{
		UserID:     userID,
		Action:     action,
		ModuleName: table,
		Payload:    string(payloadRaw),
	}

	// Enqueue audit onto transaction-local storage to be flushed after commit
	enqueueAudit(tx, audit)
}

// enqueueAuditEntry creates an AuditLog from the tx.Statement and action and enqueues it
// sensitiveFieldNames — fields that should be excluded from audit logs (PII, secrets, credentials)
var sensitiveFieldNames = map[string]bool{
	"password_hash":     true,
	"password":          true,
	"secret_key":        true,
	"api_key":           true,
	"tokens_revoked_at": true, // Per-user revocation timestamp (privacy concern)
	"last_login_at":     true,
	"2fa_secret":        true,
	"refresh_token":     true,
	"access_token":      true,
	"email":             true, // Often considered PII
	"phone_number":      true,
	"ssn":               true,
	"credit_card":       true,
	"bank_account":      true,
}

// sanitizePayload removes sensitive fields from audit payload to protect PII/secrets.
// It sanitizes nested objects and arrays recursively so sensitive data cannot leak through
// embedded structures in the payload.
func sanitizePayload(payload []byte) []byte {
	var obj interface{}
	if err := json.Unmarshal(payload, &obj); err != nil {
		// If not JSON, return as-is (unlikely for GORM models, but safe)
		return payload
	}

	sanitized := sanitizeValue(obj)
	sanitizedBytes, err := json.Marshal(sanitized)
	if err != nil {
		return []byte("{}")
	}

	return sanitizedBytes
}

func sanitizeValue(value interface{}) interface{} {
	switch v := value.(type) {
	case map[string]interface{}:
		cleaned := make(map[string]interface{}, len(v))
		for key, child := range v {
			if sensitiveFieldNames[key] {
				continue
			}
			cleaned[key] = sanitizeValue(child)
		}
		return cleaned
	case []interface{}:
		cleaned := make([]interface{}, len(v))
		for i, child := range v {
			cleaned[i] = sanitizeValue(child)
		}
		return cleaned
	default:
		return value
	}
}

// enqueueAuditEntry creates an AuditLog from the tx.Statement and action and enqueues it
func enqueueAuditEntry(tx *gorm.DB, action string) {
	if tx == nil || tx.Statement == nil {
		return
	}

	table := strings.TrimSpace(tx.Statement.Table)
	if table == "" {
		return
	}

	if table == "audit_logs" || table == "activity_logs" || table == "login_attempts" || table == "revoked_tokens" {
		return
	}

	if tx.Error != nil {
		return
	}

	payloadRaw, err := json.Marshal(tx.Statement.Dest)
	if err != nil {
		payloadRaw = []byte("{}")
	}

	// Determine user id from context for audit metadata
	userID := uint(0)
	if tx.Statement.Context != nil {
		if v := tx.Statement.Context.Value("audit_user_id"); v != nil {
			switch val := v.(type) {
			case uint:
				userID = val
			case int:
				if val > 0 {
					userID = uint(val)
				}
			case int64:
				if val > 0 {
					userID = uint(val)
				}
			}
		}
	}

	// Sanitize payload to remove sensitive fields (PII, secrets)
	payloadRaw = sanitizePayload(payloadRaw)

	// Attempt to encrypt payload if master key available
	if mk, err := LoadMasterKey(); err == nil {
		if sv, err := NewSecretValue(string(payloadRaw), mk.Get()); err == nil {
			// Store encrypted payload and metadata separately to avoid plaintext at rest
			now := time.Now()
			audit := domain.AuditLog{
				UserID:           userID,
				Action:           action,
				ModuleName:       table,
				Payload:          "",
				EncryptedPayload: sv.encrypted,
				EncryptionKeyID:  mk.GetKeyID(),
				EncryptedAt:      &now,
			}
			enqueueAudit(tx, audit)
			return
		} else {
			// Log but continue with sanitized plaintext
			log.Printf("⚠️ audit encryption failed: %v", err)
		}
	}

	// Fallback: store sanitized plaintext payload when encryption unavailable
	audit := domain.AuditLog{
		UserID:     userID,
		Action:     action,
		ModuleName: table,
		Payload:    string(payloadRaw),
	}

	enqueueAudit(tx, audit)
}

func enqueueAudit(tx *gorm.DB, audit domain.AuditLog) {
	if tx == nil {
		return
	}

	v, _ := tx.InstanceGet("audit:entries")
	var entries []domain.AuditLog
	if v != nil {
		entries, _ = v.([]domain.AuditLog)
	}
	entries = append(entries, audit)
	tx.InstanceSet("audit:entries", entries)
}
