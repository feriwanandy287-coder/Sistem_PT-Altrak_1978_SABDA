-- =============================================================
-- SABDA Database Schema - Rollback Migration
-- =============================================================
-- This migration rolls back the initial schema creation
-- All tables will be dropped in reverse dependency order
-- Generated: 2026-06-20
-- =============================================================

-- Drop tables in reverse order of dependencies
DROP TABLE IF EXISTS background_jobs;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS serial_sequences;
DROP TABLE IF EXISTS service_authorizations;
DROP TABLE IF EXISTS system_settings;
DROP TABLE IF EXISTS credit_limits;
DROP TABLE IF EXISTS customer_affiliations;
DROP TABLE IF EXISTS customer_equipments;
DROP TABLE IF EXISTS customer_decision_makers;
DROP TABLE IF EXISTS customer_profiles;
DROP TABLE IF EXISTS operational_records;
DROP TABLE IF EXISTS memo_service_kalibrasi_equipments;
DROP TABLE IF EXISTS memo_service_kalibrasi_checklists;
DROP TABLE IF EXISTS memo_service_kalibasis;
DROP TABLE IF EXISTS memo_service_parts_equipments;
DROP TABLE IF EXISTS memo_service_parts_checklists;
DROP TABLE IF EXISTS memo_service_parts;
DROP TABLE IF EXISTS service_requisition_equipments;
DROP TABLE IF EXISTS service_requisition_checklists;
DROP TABLE IF EXISTS service_requisitions;
DROP TABLE IF EXISTS memorandums;
DROP TABLE IF EXISTS login_attempts;
DROP TABLE IF EXISTS revoked_tokens;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS password_reset_tokens;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS users;

-- End of rollback migration
