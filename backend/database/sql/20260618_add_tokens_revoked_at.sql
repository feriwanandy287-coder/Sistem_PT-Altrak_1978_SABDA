-- Migration: add tokens_revoked_at to users
-- Purpose: Support persistent per-user token revocation for multi-instance deployments
-- Run this migration on MySQL/Postgres before deploying the updated application

-- ============================================
-- UP (MySQL)
-- ============================================
-- Idempotent: Check if column exists before adding
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS tokens_revoked_at DATETIME NULL
    DEFAULT NULL
    COMMENT 'Timestamp when all user tokens were revoked; any token issued before this time is invalid';

-- Add index for faster token validation queries
CREATE INDEX IF NOT EXISTS idx_users_tokens_revoked_at 
ON users(tokens_revoked_at);

-- ============================================
-- DOWN (Rollback - MySQL)
-- ============================================
-- Uncomment and run to rollback this migration
-- ALTER TABLE users DROP COLUMN IF EXISTS tokens_revoked_at;
-- DROP INDEX IF EXISTS idx_users_tokens_revoked_at ON users;

-- ============================================
-- UP (Postgres - uncomment if using Postgres)
-- ============================================
-- ALTER TABLE users
--     ADD COLUMN IF NOT EXISTS tokens_revoked_at TIMESTAMP WITH TIME ZONE
--     DEFAULT NULL;
-- CREATE INDEX IF NOT EXISTS idx_users_tokens_revoked_at 
-- ON users(tokens_revoked_at);

-- ============================================
-- DOWN (Postgres - uncomment if using Postgres)
-- ============================================
-- ALTER TABLE users DROP COLUMN IF EXISTS tokens_revoked_at;
-- DROP INDEX IF EXISTS idx_users_tokens_revoked_at;
