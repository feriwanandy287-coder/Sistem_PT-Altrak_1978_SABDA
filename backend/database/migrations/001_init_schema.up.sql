-- =============================================================
-- SABDA Database Schema - Initial Migration
-- =============================================================
-- This migration creates the complete database schema for
-- PT. Altrak 1978 Division Spareparts Management System
-- Generated: 2026-06-20
-- =============================================================

-- ============================================================
-- CORE TABLES
-- ============================================================

-- Users Table: System users and administrators
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    full_name VARCHAR(150) NOT NULL COMMENT 'User full name',
    username VARCHAR(100) NOT NULL UNIQUE COMMENT 'Login username',
    password_hash VARCHAR(255) NOT NULL COMMENT 'Hashed password (bcrypt)',
    role VARCHAR(20) NOT NULL DEFAULT 'staff' COMMENT 'User role: admin, manager, staff, user, superadmin',
    is_active BOOLEAN DEFAULT 1 COMMENT 'User active status',
    branch_id INTEGER DEFAULT 1 COMMENT 'Branch assignment',
    tokens_revoked_at TIMESTAMP NULL COMMENT 'Time after which all old tokens are invalid',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

-- Indexes for users table
CREATE UNIQUE INDEX idx_users_username ON users(username) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_branch_id ON users(branch_id);
CREATE INDEX idx_users_tokens_revoked_at ON users(tokens_revoked_at);
CREATE INDEX idx_users_deleted_at ON users(deleted_at);

-- Roles Table: RBAC role definitions
CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    name VARCHAR(50) NOT NULL UNIQUE COMMENT 'Role name',
    description VARCHAR(150) COMMENT 'Role description',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE INDEX idx_roles_deleted_at ON roles(deleted_at);

-- Role Permissions Table: Maps permissions to roles
CREATE TABLE IF NOT EXISTS role_permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    role_id INTEGER NOT NULL COMMENT 'Foreign key to roles',
    permission VARCHAR(100) NOT NULL COMMENT 'Permission name',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE (role_id, permission)
);

CREATE INDEX idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX idx_role_permissions_deleted_at ON role_permissions(deleted_at);

-- Password Reset Tokens Table: Secure password reset flow
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    user_id INTEGER NOT NULL COMMENT 'Foreign key to users',
    token VARCHAR(255) NOT NULL UNIQUE COMMENT 'Reset token (random, secure)',
    expires_at TIMESTAMP NOT NULL COMMENT 'Token expiration time',
    used_at TIMESTAMP NULL COMMENT 'Token usage time',
    is_used BOOLEAN DEFAULT 0 COMMENT 'Token usage status',
    ip_address VARCHAR(45) COMMENT 'IP address of reset request',
    user_agent TEXT COMMENT 'Browser user agent',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);
CREATE INDEX idx_password_reset_tokens_is_used ON password_reset_tokens(is_used);
CREATE INDEX idx_password_reset_tokens_deleted_at ON password_reset_tokens(deleted_at);

-- ============================================================
-- AUTHENTICATION & SECURITY TABLES
-- ============================================================

-- Refresh Tokens Table: OAuth-style refresh token management
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    user_id INTEGER NOT NULL COMMENT 'Foreign key to users',
    token_hash VARCHAR(255) NOT NULL UNIQUE COMMENT 'Hash of refresh token',
    expires_at TIMESTAMP NOT NULL COMMENT 'Token expiration time',
    revoked_at TIMESTAMP NULL COMMENT 'Token revocation time',
    ip_address VARCHAR(45) COMMENT 'IP address of token creation',
    user_agent TEXT COMMENT 'Browser user agent',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);
CREATE INDEX idx_refresh_tokens_revoked_at ON refresh_tokens(revoked_at);
CREATE INDEX idx_refresh_tokens_deleted_at ON refresh_tokens(deleted_at);

-- Revoked Tokens Table: Persistent token blacklist (dual persistence with Redis)
CREATE TABLE IF NOT EXISTS revoked_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    user_id INTEGER NOT NULL COMMENT 'Foreign key to users',
    token_hash VARCHAR(255) NOT NULL UNIQUE COMMENT 'Hash of revoked token',
    expires_at TIMESTAMP NOT NULL COMMENT 'Token expiration time',
    reason VARCHAR(200) COMMENT 'Revocation reason',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_revoked_tokens_user_id ON revoked_tokens(user_id);
CREATE INDEX idx_revoked_tokens_expires_at ON revoked_tokens(expires_at);

-- Login Attempts Table: Rate limiting and security monitoring
CREATE TABLE IF NOT EXISTS login_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    username VARCHAR(100) NOT NULL COMMENT 'Username attempted',
    ip_address VARCHAR(45) NOT NULL COMMENT 'IP address of attempt',
    success BOOLEAN NOT NULL COMMENT 'Attempt success status',
    failure_reason VARCHAR(200) COMMENT 'Reason for failure',
    user_agent TEXT COMMENT 'Browser user agent',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp'
);

-- Critical indexes for rate limiting performance
CREATE INDEX idx_login_attempts_ip_timestamp ON login_attempts(ip_address, created_at DESC);
CREATE INDEX idx_login_attempts_username_timestamp ON login_attempts(username, created_at DESC);
CREATE INDEX idx_login_attempts_created_at ON login_attempts(created_at DESC);

-- ============================================================
-- BUSINESS DOCUMENTS TABLES
-- ============================================================

-- Service Requisition (SR) - Header
CREATE TABLE IF NOT EXISTS service_requisitions (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    ref VARCHAR(50) NOT NULL UNIQUE COMMENT 'Document reference number',
    date DATE NOT NULL COMMENT 'Document date',
    charge_to VARCHAR(150) COMMENT 'Charge to customer',
    to_field VARCHAR(150) COMMENT 'To recipient',
    from_field VARCHAR(150) COMMENT 'From sender',
    cc VARCHAR(150) COMMENT 'Carbon copy recipients',
    product_mgr VARCHAR(150) COMMENT 'Product manager name',
    customer VARCHAR(150) NOT NULL COMMENT 'Customer name',
    equipment_location VARCHAR(255) COMMENT 'Equipment location',
    sales_agreement_no VARCHAR(100) COMMENT 'Sales agreement number',
    description TEXT COMMENT 'Service description',
    requested_by VARCHAR(150) COMMENT 'Requested by person',
    received_by VARCHAR(150) COMMENT 'Received by person',
    approved_by VARCHAR(150) COMMENT 'Approved by person (Manager)',
    approved_at TIMESTAMP NULL COMMENT 'Approval timestamp',
    dept_mgr VARCHAR(150) COMMENT 'Department manager',
    status VARCHAR(20) DEFAULT 'draft' COMMENT 'Document status: draft, submitted, approved, rejected, archived',
    revision_number INTEGER DEFAULT 0 COMMENT 'Document revision number',
    created_by INTEGER COMMENT 'User who created document',
    branch_id INTEGER COMMENT 'Branch assignment',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_service_requisitions_ref ON service_requisitions(ref);
CREATE INDEX idx_service_requisitions_date ON service_requisitions(date DESC);
CREATE INDEX idx_service_requisitions_status ON service_requisitions(status);
CREATE INDEX idx_service_requisitions_branch_id ON service_requisitions(branch_id);
CREATE INDEX idx_service_requisitions_deleted_at ON service_requisitions(deleted_at);

-- Service Requisition Checklist
CREATE TABLE IF NOT EXISTS service_requisition_checklists (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    service_requisition_id INTEGER NOT NULL UNIQUE COMMENT 'Foreign key to service_requisitions',
    pre_delivery_check BOOLEAN DEFAULT 0 COMMENT 'Pre-delivery check flag',
    delivery_check BOOLEAN DEFAULT 0 COMMENT 'Delivery check flag',
    periodic_maintenance BOOLEAN DEFAULT 0 COMMENT 'Periodic maintenance flag',
    repair BOOLEAN DEFAULT 0 COMMENT 'Repair flag',
    assemble BOOLEAN DEFAULT 0 COMMENT 'Assemble flag',
    recondition BOOLEAN DEFAULT 0 COMMENT 'Recondition flag',
    training BOOLEAN DEFAULT 0 COMMENT 'Training flag',
    other BOOLEAN DEFAULT 0 COMMENT 'Other activity flag',
    unit BOOLEAN DEFAULT 0 COMMENT 'Scope: Unit',
    panel_cabel BOOLEAN DEFAULT 0 COMMENT 'Scope: Panel & Cable',
    fuel_tank BOOLEAN DEFAULT 0 COMMENT 'Scope: Fuel Tank',
    exhaust_system BOOLEAN DEFAULT 0 COMMENT 'Scope: Exhaust System',
    front_attachment BOOLEAN DEFAULT 0 COMMENT 'Scope: Front Attachment',
    rear_attachment BOOLEAN DEFAULT 0 COMMENT 'Scope: Rear Attachment',
    manuals BOOLEAN DEFAULT 0 COMMENT 'Scope: Manuals',
    others BOOLEAN DEFAULT 0 COMMENT 'Scope: Others',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (service_requisition_id) REFERENCES service_requisitions(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_service_requisition_checklists_sr_id ON service_requisition_checklists(service_requisition_id);

-- Service Requisition Equipment
CREATE TABLE IF NOT EXISTS service_requisition_equipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    service_requisition_id INTEGER NOT NULL COMMENT 'Foreign key to service_requisitions',
    no INTEGER NOT NULL COMMENT 'Equipment sequence number',
    brand VARCHAR(100) COMMENT 'Equipment brand',
    model VARCHAR(100) COMMENT 'Equipment model',
    serial_number VARCHAR(100) COMMENT 'Equipment serial number',
    qty INTEGER DEFAULT 1 COMMENT 'Equipment quantity',
    mhp_no VARCHAR(100) COMMENT 'MHP number',
    table_block INTEGER DEFAULT 1 COMMENT 'Table block number',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (service_requisition_id) REFERENCES service_requisitions(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_service_requisition_equipments_sr_id ON service_requisition_equipments(service_requisition_id);

-- ============================================================
-- MEMO TABLES (Service Parts, Kalibrasi)
-- ============================================================

-- Memo Service Parts
CREATE TABLE IF NOT EXISTS memo_service_parts (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    ref VARCHAR(50) NOT NULL UNIQUE COMMENT 'Document reference number',
    date DATE NOT NULL COMMENT 'Document date',
    charge_to VARCHAR(150) COMMENT 'Charge to customer',
    to_field VARCHAR(150) COMMENT 'To recipient',
    from_field VARCHAR(150) COMMENT 'From sender',
    cc VARCHAR(150) COMMENT 'Carbon copy recipients',
    product_mgr VARCHAR(150) COMMENT 'Product manager name',
    customer VARCHAR(150) NOT NULL COMMENT 'Customer name',
    equipment_location VARCHAR(255) COMMENT 'Equipment location',
    sales_agreement_no VARCHAR(100) COMMENT 'Sales agreement number',
    description TEXT COMMENT 'Service description',
    requested_by VARCHAR(150) COMMENT 'Requested by person',
    received_by VARCHAR(150) COMMENT 'Received by person',
    approved_by VARCHAR(150) COMMENT 'Approved by person',
    approved_at TIMESTAMP NULL COMMENT 'Approval timestamp',
    dept_mgr VARCHAR(150) COMMENT 'Department manager',
    status VARCHAR(20) DEFAULT 'draft' COMMENT 'Document status',
    revision_number INTEGER DEFAULT 0 COMMENT 'Document revision number',
    created_by INTEGER COMMENT 'User who created document',
    branch_id INTEGER COMMENT 'Branch assignment',
    engine_unit VARCHAR(150) COMMENT 'Engine unit',
    esn_number VARCHAR(100) COMMENT 'ESN number',
    spv_name VARCHAR(150) COMMENT 'Supervisor name',
    spv_position VARCHAR(100) COMMENT 'Supervisor position',
    subject VARCHAR(255) COMMENT 'Subject',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_memo_service_parts_ref ON memo_service_parts(ref);
CREATE INDEX idx_memo_service_parts_date ON memo_service_parts(date DESC);
CREATE INDEX idx_memo_service_parts_status ON memo_service_parts(status);
CREATE INDEX idx_memo_service_parts_deleted_at ON memo_service_parts(deleted_at);

-- Memo Service Parts Checklist
CREATE TABLE IF NOT EXISTS memo_service_parts_checklists (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    memo_service_parts_id INTEGER NOT NULL UNIQUE COMMENT 'Foreign key to memo_service_parts',
    pre_delivery_check BOOLEAN DEFAULT 0,
    delivery_check BOOLEAN DEFAULT 0,
    periodic_maintenance BOOLEAN DEFAULT 0,
    repair BOOLEAN DEFAULT 0,
    assemble BOOLEAN DEFAULT 0,
    recondition BOOLEAN DEFAULT 0,
    training BOOLEAN DEFAULT 0,
    other BOOLEAN DEFAULT 0,
    unit BOOLEAN DEFAULT 0,
    panel_cabel BOOLEAN DEFAULT 0,
    fuel_tank BOOLEAN DEFAULT 0,
    exhaust_system BOOLEAN DEFAULT 0,
    front_attachment BOOLEAN DEFAULT 0,
    rear_attachment BOOLEAN DEFAULT 0,
    manuals BOOLEAN DEFAULT 0,
    others BOOLEAN DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (memo_service_parts_id) REFERENCES memo_service_parts(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Memo Service Parts Equipment
CREATE TABLE IF NOT EXISTS memo_service_parts_equipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    memo_service_parts_id INTEGER NOT NULL COMMENT 'Foreign key to memo_service_parts',
    no INTEGER NOT NULL COMMENT 'Equipment sequence number',
    brand VARCHAR(100) COMMENT 'Equipment brand',
    model VARCHAR(100) COMMENT 'Equipment model',
    serial_number VARCHAR(100) COMMENT 'Equipment serial number',
    qty INTEGER DEFAULT 1 COMMENT 'Equipment quantity',
    mhp_no VARCHAR(100) COMMENT 'MHP number',
    table_block INTEGER DEFAULT 1 COMMENT 'Table block number',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (memo_service_parts_id) REFERENCES memo_service_parts(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_memo_service_parts_equipments_parts_id ON memo_service_parts_equipments(memo_service_parts_id);

-- Memo Service Kalibrasi
CREATE TABLE IF NOT EXISTS memo_service_kalibasis (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    ref VARCHAR(50) NOT NULL UNIQUE COMMENT 'Document reference number',
    date DATE NOT NULL COMMENT 'Document date',
    charge_to VARCHAR(150) COMMENT 'Charge to customer',
    to_field VARCHAR(150) COMMENT 'To recipient',
    from_field VARCHAR(150) COMMENT 'From sender',
    cc VARCHAR(150) COMMENT 'Carbon copy recipients',
    product_mgr VARCHAR(150) COMMENT 'Product manager name',
    customer VARCHAR(150) NOT NULL COMMENT 'Customer name',
    equipment_location VARCHAR(255) COMMENT 'Equipment location',
    sales_agreement_no VARCHAR(100) COMMENT 'Sales agreement number',
    description TEXT COMMENT 'Service description',
    requested_by VARCHAR(150) COMMENT 'Requested by person',
    received_by VARCHAR(150) COMMENT 'Received by person',
    approved_by VARCHAR(150) COMMENT 'Approved by person',
    approved_at TIMESTAMP NULL COMMENT 'Approval timestamp',
    dept_mgr VARCHAR(150) COMMENT 'Department manager',
    status VARCHAR(20) DEFAULT 'draft' COMMENT 'Document status',
    revision_number INTEGER DEFAULT 0 COMMENT 'Document revision number',
    created_by INTEGER COMMENT 'User who created document',
    branch_id INTEGER COMMENT 'Branch assignment',
    engine_unit VARCHAR(150) COMMENT 'Engine unit',
    esn_number VARCHAR(100) COMMENT 'ESN number',
    component_name VARCHAR(150) COMMENT 'Component name',
    spv_name VARCHAR(150) COMMENT 'Supervisor name',
    spv_position VARCHAR(100) COMMENT 'Supervisor position',
    subject VARCHAR(255) COMMENT 'Subject',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_memo_service_kalibasis_ref ON memo_service_kalibasis(ref);
CREATE INDEX idx_memo_service_kalibasis_date ON memo_service_kalibasis(date DESC);
CREATE INDEX idx_memo_service_kalibasis_status ON memo_service_kalibasis(status);
CREATE INDEX idx_memo_service_kalibasis_deleted_at ON memo_service_kalibasis(deleted_at);

-- Memo Service Kalibrasi Checklist
CREATE TABLE IF NOT EXISTS memo_service_kalibrasi_checklists (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    memo_service_kalibrasi_id INTEGER NOT NULL UNIQUE COMMENT 'Foreign key to memo_service_kalibasis',
    pre_delivery_check BOOLEAN DEFAULT 0,
    delivery_check BOOLEAN DEFAULT 0,
    periodic_maintenance BOOLEAN DEFAULT 0,
    repair BOOLEAN DEFAULT 0,
    assemble BOOLEAN DEFAULT 0,
    recondition BOOLEAN DEFAULT 0,
    training BOOLEAN DEFAULT 0,
    other BOOLEAN DEFAULT 0,
    unit BOOLEAN DEFAULT 0,
    panel_cabel BOOLEAN DEFAULT 0,
    fuel_tank BOOLEAN DEFAULT 0,
    exhaust_system BOOLEAN DEFAULT 0,
    front_attachment BOOLEAN DEFAULT 0,
    rear_attachment BOOLEAN DEFAULT 0,
    manuals BOOLEAN DEFAULT 0,
    others BOOLEAN DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (memo_service_kalibrasi_id) REFERENCES memo_service_kalibasis(id) ON DELETE CASCADE ON UPDATE CASCADE
);

-- Memo Service Kalibrasi Equipment
CREATE TABLE IF NOT EXISTS memo_service_kalibrasi_equipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    memo_service_kalibrasi_id INTEGER NOT NULL COMMENT 'Foreign key to memo_service_kalibasis',
    no INTEGER NOT NULL COMMENT 'Equipment sequence number',
    brand VARCHAR(100) COMMENT 'Equipment brand',
    model VARCHAR(100) COMMENT 'Equipment model',
    serial_number VARCHAR(100) COMMENT 'Equipment serial number',
    qty INTEGER DEFAULT 1 COMMENT 'Equipment quantity',
    mhp_no VARCHAR(100) COMMENT 'MHP number',
    table_block INTEGER DEFAULT 1 COMMENT 'Table block number',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (memo_service_kalibrasi_id) REFERENCES memo_service_kalibasis(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_memo_service_kalibrasi_equipments_kalibrasi_id ON memo_service_kalibrasi_equipments(memo_service_kalibrasi_id);

-- ============================================================
-- OPERATIONAL RECORDS TABLES
-- ============================================================

-- Service Operational Records (IOM, SJR, SR, etc.)
CREATE TABLE IF NOT EXISTS operational_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    ref VARCHAR(50) NOT NULL UNIQUE COMMENT 'Document reference number',
    record_type VARCHAR(20) NOT NULL COMMENT 'Record type: IOM, SJR, SR, PSO, etc.',
    status VARCHAR(20) DEFAULT 'draft' COMMENT 'Document status',
    customer_id INTEGER COMMENT 'Foreign key to customer profile',
    branch_id INTEGER COMMENT 'Branch assignment',
    created_by INTEGER COMMENT 'User who created document',
    approved_by INTEGER COMMENT 'User who approved document',
    data TEXT COMMENT 'JSON-encoded document data',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_operational_records_ref ON operational_records(ref);
CREATE INDEX idx_operational_records_type ON operational_records(record_type);
CREATE INDEX idx_operational_records_status ON operational_records(status);
CREATE INDEX idx_operational_records_branch_id ON operational_records(branch_id);
CREATE INDEX idx_operational_records_deleted_at ON operational_records(deleted_at);

-- ============================================================
-- CUSTOMER & CREDIT TABLES
-- ============================================================

-- Customer Profile
CREATE TABLE IF NOT EXISTS customer_profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    customer_code VARCHAR(50) NOT NULL UNIQUE COMMENT 'Unique customer code',
    customer_name VARCHAR(150) NOT NULL COMMENT 'Customer name',
    address TEXT COMMENT 'Customer address',
    city VARCHAR(100) COMMENT 'City',
    province VARCHAR(100) COMMENT 'Province',
    postal_code VARCHAR(10) COMMENT 'Postal code',
    phone VARCHAR(20) COMMENT 'Phone number',
    email VARCHAR(100) COMMENT 'Email address',
    business_type VARCHAR(100) COMMENT 'Type of business',
    branch_id INTEGER COMMENT 'Branch assignment',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_customer_profiles_code ON customer_profiles(customer_code);
CREATE INDEX idx_customer_profiles_name ON customer_profiles(customer_name);
CREATE INDEX idx_customer_profiles_deleted_at ON customer_profiles(deleted_at);

-- Customer Decision Makers
CREATE TABLE IF NOT EXISTS customer_decision_makers (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    customer_id INTEGER NOT NULL COMMENT 'Foreign key to customer_profiles',
    name VARCHAR(150) NOT NULL COMMENT 'Decision maker name',
    position VARCHAR(100) COMMENT 'Position/title',
    phone VARCHAR(20) COMMENT 'Phone number',
    email VARCHAR(100) COMMENT 'Email address',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (customer_id) REFERENCES customer_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_customer_decision_makers_customer_id ON customer_decision_makers(customer_id);
CREATE INDEX idx_customer_decision_makers_deleted_at ON customer_decision_makers(deleted_at);

-- Customer Equipment
CREATE TABLE IF NOT EXISTS customer_equipments (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    customer_id INTEGER NOT NULL COMMENT 'Foreign key to customer_profiles',
    equipment_name VARCHAR(150) NOT NULL COMMENT 'Equipment name',
    brand VARCHAR(100) COMMENT 'Equipment brand',
    model VARCHAR(100) COMMENT 'Equipment model',
    serial_number VARCHAR(100) COMMENT 'Serial number',
    purchase_date DATE COMMENT 'Purchase date',
    location VARCHAR(255) COMMENT 'Equipment location',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (customer_id) REFERENCES customer_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_customer_equipments_customer_id ON customer_equipments(customer_id);
CREATE INDEX idx_customer_equipments_deleted_at ON customer_equipments(deleted_at);

-- Customer Affiliations
CREATE TABLE IF NOT EXISTS customer_affiliations (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    customer_id INTEGER NOT NULL COMMENT 'Foreign key to customer_profiles',
    affiliate_name VARCHAR(150) COMMENT 'Affiliate company name',
    relationship VARCHAR(50) COMMENT 'Relationship type',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (customer_id) REFERENCES customer_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_customer_affiliations_customer_id ON customer_affiliations(customer_id);
CREATE INDEX idx_customer_affiliations_deleted_at ON customer_affiliations(deleted_at);

-- Credit Limits
CREATE TABLE IF NOT EXISTS credit_limits (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    customer_id INTEGER NOT NULL COMMENT 'Foreign key to customer_profiles',
    limit_amount DECIMAL(15,2) NOT NULL COMMENT 'Credit limit amount',
    used_amount DECIMAL(15,2) DEFAULT 0 COMMENT 'Currently used amount',
    approval_date DATE COMMENT 'Approval date',
    approved_by INTEGER COMMENT 'User who approved',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp',
    FOREIGN KEY (customer_id) REFERENCES customer_profiles(id) ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_credit_limits_customer_id ON credit_limits(customer_id);
CREATE INDEX idx_credit_limits_deleted_at ON credit_limits(deleted_at);

-- ============================================================
-- SYSTEM & CONFIGURATION TABLES
-- ============================================================

-- System Settings
CREATE TABLE IF NOT EXISTS system_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    setting_key VARCHAR(100) NOT NULL UNIQUE COMMENT 'Setting key',
    setting_value TEXT COMMENT 'Setting value (JSON for complex)',
    description VARCHAR(255) COMMENT 'Setting description',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_system_settings_key ON system_settings(setting_key);
CREATE INDEX idx_system_settings_deleted_at ON system_settings(deleted_at);

-- Service Authorizations
CREATE TABLE IF NOT EXISTS service_authorizations (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    service_code VARCHAR(50) NOT NULL COMMENT 'Service code',
    description VARCHAR(255) COMMENT 'Service description',
    is_active BOOLEAN DEFAULT 1 COMMENT 'Active status',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_service_authorizations_code ON service_authorizations(service_code);
CREATE INDEX idx_service_authorizations_active ON service_authorizations(is_active);
CREATE INDEX idx_service_authorizations_deleted_at ON service_authorizations(deleted_at);

-- Serial Sequences (Document number management)
CREATE TABLE IF NOT EXISTS serial_sequences (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    sequence_key VARCHAR(50) NOT NULL UNIQUE COMMENT 'Sequence identifier',
    current_value INTEGER DEFAULT 1 COMMENT 'Current sequence value',
    prefix VARCHAR(20) COMMENT 'Document prefix',
    suffix VARCHAR(20) COMMENT 'Document suffix',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp'
);

CREATE UNIQUE INDEX idx_serial_sequences_key ON serial_sequences(sequence_key);

-- ============================================================
-- LOGGING & AUDIT TABLES
-- ============================================================

-- Activity Logs: User activity tracking
CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    user_id INTEGER NOT NULL COMMENT 'Foreign key to users',
    activity_type VARCHAR(50) NOT NULL COMMENT 'Activity type (viewed, created, updated, etc.)',
    entity_type VARCHAR(100) COMMENT 'Entity type (User, Document, etc.)',
    entity_id VARCHAR(100) COMMENT 'Entity ID',
    description TEXT COMMENT 'Activity description',
    old_data TEXT COMMENT 'JSON-encoded old data',
    new_data TEXT COMMENT 'JSON-encoded new data',
    ip_address VARCHAR(45) COMMENT 'IP address',
    user_agent TEXT COMMENT 'Browser user agent',
    branch_id INTEGER COMMENT 'Branch context',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp'
);

-- Critical indexes for activity log queries
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_entity ON activity_logs(entity_type, entity_id);
CREATE INDEX idx_activity_logs_timestamp ON activity_logs(created_at DESC);
CREATE INDEX idx_activity_logs_type ON activity_logs(activity_type);
CREATE INDEX idx_activity_logs_branch_id ON activity_logs(branch_id);

-- Audit Logs: Compliance and security audit trail
CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    user_id INTEGER COMMENT 'User who made the change',
    action VARCHAR(50) NOT NULL COMMENT 'Action: CREATE, READ, UPDATE, DELETE',
    entity_type VARCHAR(100) NOT NULL COMMENT 'Entity type (User, Document, etc.)',
    entity_id VARCHAR(100) NOT NULL COMMENT 'Entity ID',
    payload LONGTEXT COMMENT 'Encrypted JSON payload with changes',
    encrypted_at TIMESTAMP NULL COMMENT 'Encryption timestamp',
    encryption_key VARCHAR(50) COMMENT 'Encryption key identifier',
    ip_address VARCHAR(45) COMMENT 'IP address',
    user_agent TEXT COMMENT 'Browser user agent',
    status VARCHAR(20) DEFAULT 'success' COMMENT 'Action status: success, error',
    error_message TEXT COMMENT 'Error message if any',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp'
);

-- Critical indexes for audit log queries
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- ============================================================
-- BACKGROUND JOB TABLES
-- ============================================================

-- Background Jobs: Scheduled and async task management
CREATE TABLE IF NOT EXISTS background_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    job_type VARCHAR(100) NOT NULL COMMENT 'Job type identifier',
    status VARCHAR(20) DEFAULT 'pending' COMMENT 'Status: pending, running, completed, failed',
    payload TEXT COMMENT 'JSON-encoded job parameters',
    result TEXT COMMENT 'Job result/output',
    error_message TEXT COMMENT 'Error message if failed',
    attempts INTEGER DEFAULT 0 COMMENT 'Number of attempts',
    max_attempts INTEGER DEFAULT 3 COMMENT 'Maximum attempts',
    scheduled_at TIMESTAMP COMMENT 'Scheduled execution time',
    started_at TIMESTAMP NULL COMMENT 'Actual start time',
    completed_at TIMESTAMP NULL COMMENT 'Completion time',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp'
);

CREATE INDEX idx_background_jobs_type ON background_jobs(job_type);
CREATE INDEX idx_background_jobs_status ON background_jobs(status);
CREATE INDEX idx_background_jobs_scheduled_at ON background_jobs(scheduled_at);

-- ============================================================
-- MEMORANDUM TABLES
-- ============================================================

-- Inter-Office Memorandum (IOM)
CREATE TABLE IF NOT EXISTS memorandums (
    id INTEGER PRIMARY KEY AUTOINCREMENT COMMENT 'Internal PK',
    ref VARCHAR(50) NOT NULL UNIQUE COMMENT 'Document reference number',
    date DATE NOT NULL COMMENT 'Document date',
    to_department VARCHAR(150) COMMENT 'To department',
    from_department VARCHAR(150) COMMENT 'From department',
    subject VARCHAR(255) COMMENT 'Memorandum subject',
    body TEXT COMMENT 'Memorandum body',
    status VARCHAR(20) DEFAULT 'draft' COMMENT 'Document status',
    created_by INTEGER COMMENT 'User who created',
    branch_id INTEGER COMMENT 'Branch assignment',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
    deleted_at TIMESTAMP NULL COMMENT 'Soft delete timestamp'
);

CREATE UNIQUE INDEX idx_memorandums_ref ON memorandums(ref);
CREATE INDEX idx_memorandums_date ON memorandums(date DESC);
CREATE INDEX idx_memorandums_status ON memorandums(status);
CREATE INDEX idx_memorandums_deleted_at ON memorandums(deleted_at);

-- ============================================================
-- INITIAL DATA SEEDING (Minimal)
-- ============================================================

-- Insert default system settings
INSERT OR IGNORE INTO system_settings (setting_key, setting_value, description) VALUES
('APP_NAME', '"SABDA"', 'Application name'),
('APP_VERSION', '"1.0.0"', 'Application version'),
('DATABASE_VERSION', '"1"', 'Database schema version');

-- Insert default roles
INSERT OR IGNORE INTO roles (name, description) VALUES
('superadmin', 'Super Administrator - Full system access'),
('admin', 'Administrator - Full module access'),
('manager', 'Manager - Team and report access'),
('staff', 'Staff - Standard user'),
('user', 'Read-only user');

-- End of initial schema migration
