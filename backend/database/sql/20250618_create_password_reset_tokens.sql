-- Migration: Create password_reset_tokens table
-- Purpose: Support secure password reset flow with time-limited tokens
-- Security: Prevents unauthorized account recovery and enables account remediation
-- Run this migration on MySQL/Postgres before deploying the updated application

-- ============================================
-- UP (MySQL)
-- ============================================
-- Create password reset tokens table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT 'Primary Key',
    user_id BIGINT UNSIGNED NOT NULL COMMENT 'Reference to users table',
    token VARCHAR(255) NOT NULL UNIQUE COMMENT 'Secure reset token (hashed)',
    expires_at DATETIME NOT NULL COMMENT 'Token expiration time (max 15 minutes)',
    used_at DATETIME NULL DEFAULT NULL COMMENT 'Time when token was used',
    is_used BOOLEAN DEFAULT FALSE COMMENT 'Flag indicating if token has been used',
    ip_address VARCHAR(45) NULL COMMENT 'IP address of reset request for audit trail',
    user_agent TEXT NULL COMMENT 'User agent of reset request for audit trail',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation time',
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Record update time',
    deleted_at DATETIME NULL COMMENT 'Soft delete timestamp',
    
    -- Foreign key constraint with cascade delete
    CONSTRAINT fk_password_reset_tokens_user_id 
        FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Password reset tokens for secure account recovery';

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id 
ON password_reset_tokens(user_id);

-- Unique index on user_id + is_used to ensure only one active reset per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_tokens_user_active_token 
ON password_reset_tokens(user_id, is_used) 
WHERE is_used = FALSE AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at 
ON password_reset_tokens(expires_at);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_is_used 
ON password_reset_tokens(is_used);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token 
ON password_reset_tokens(token);

-- Composite index for cleanup queries (find expired unused tokens)
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_cleanup 
ON password_reset_tokens(is_used, expires_at);

-- ============================================
-- DOWN (Rollback - MySQL)
-- ============================================
-- Uncomment and run to rollback this migration
-- DROP TABLE IF EXISTS password_reset_tokens;

-- ============================================
-- UP (Postgres - uncomment if using Postgres)
-- ============================================
-- CREATE TABLE IF NOT EXISTS password_reset_tokens (
--     id BIGSERIAL PRIMARY KEY,
--     user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
--     token VARCHAR(255) NOT NULL UNIQUE,
--     expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
--     used_at TIMESTAMP WITH TIME ZONE NULL,
--     is_used BOOLEAN DEFAULT FALSE,
--     ip_address VARCHAR(45) NULL,
--     user_agent TEXT NULL,
--     created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
--     updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
--     deleted_at TIMESTAMP WITH TIME ZONE NULL
-- );
-- 
-- CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
-- CREATE UNIQUE INDEX IF NOT EXISTS idx_password_reset_tokens_user_active_token 
--     ON password_reset_tokens(user_id, is_used) WHERE is_used = FALSE AND deleted_at IS NULL;
-- CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
-- CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_is_used ON password_reset_tokens(is_used);
-- CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_token ON password_reset_tokens(token);
-- CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_cleanup ON password_reset_tokens(is_used, expires_at);

-- ============================================
-- DOWN (Postgres - uncomment if using Postgres)
-- ============================================
-- DROP TABLE IF EXISTS password_reset_tokens;
