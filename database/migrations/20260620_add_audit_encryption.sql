-- Migration: Add encryption metadata to audit_logs
-- Adds columns to store encrypted payloads and key metadata

-- MySQL / MariaDB
ALTER TABLE `audit_logs` ADD COLUMN IF NOT EXISTS `encrypted_payload` LONGTEXT NULL;
ALTER TABLE `audit_logs` ADD COLUMN IF NOT EXISTS `encryption_key_id` VARCHAR(64) NULL;
ALTER TABLE `audit_logs` ADD COLUMN IF NOT EXISTS `encrypted_at` DATETIME NULL;

-- SQLite (simple ADD COLUMN; ignore errors if already present)
PRAGMA foreign_keys=off;
BEGIN TRANSACTION;
ALTER TABLE audit_logs ADD COLUMN encrypted_payload TEXT;
ALTER TABLE audit_logs ADD COLUMN encryption_key_id TEXT;
ALTER TABLE audit_logs ADD COLUMN encrypted_at DATETIME;
COMMIT;
PRAGMA foreign_keys=on;
