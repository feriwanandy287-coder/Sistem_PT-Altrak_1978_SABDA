# 📚 Database Migrations Guide

**Status**: Production-Ready  
**Version**: 1.0  
**Last Updated**: 2026-06-20

---

## Overview

SABDA menggunakan **versioned database migrations** dengan SQL files untuk schema management. Ini menggantikan AutoMigrate yang merupakan anti-pattern di production.

### Keuntungan Versioned Migrations

```
✅ Version Control          - Track schema changes via Git
✅ Rollback Capability       - Undo bad migrations anytime
✅ No Race Conditions        - Safe for multi-instance deployments
✅ Audit Trail              - Know exactly what changed when
✅ Production-Safe          - No concurrent schema modifications
✅ Team Collaboration       - Clear review process
```

---

## Directory Structure

```
backend/database/
├── migrations/
│   ├── 001_init_schema.up.sql      (Create all tables)
│   ├── 001_init_schema.down.sql    (Drop all tables)
│   ├── 002_add_audit_logs.up.sql   (Future: Add audit columns)
│   ├── 002_add_audit_logs.down.sql
│   └── 003_*.up.sql                (Future migrations)
├── migration.go                     (Migration executor)
└── README.md                        (This file)
```

---

## How It Works

### Database Schema

Migrations are tracked in `schema_migrations` table:

```sql
CREATE TABLE schema_migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    version INTEGER UNIQUE,           -- Migration version (001, 002, etc.)
    name VARCHAR(100),                -- Migration name (init_schema)
    checksum VARCHAR(64),             -- SQL file checksum
    applied_at TIMESTAMP              -- When migration was applied
);
```

### Migration Naming Convention

```
{VERSION}_{DESCRIPTION}.{DIRECTION}.sql

Examples:
  001_init_schema.up.sql       - Version 1, UP direction
  001_init_schema.down.sql     - Version 1, DOWN direction
  002_add_audit_logs.up.sql    - Version 2, UP direction
  003_add_indexes.up.sql       - Version 3, UP direction
```

### Execution Flow

```
1. Scan database/migrations/ directory
2. Get list of already applied migrations from schema_migrations table
3. Identify pending migrations (not in applied list)
4. Apply pending migrations in version order
5. Record each migration in schema_migrations
6. Support rollback by executing .down.sql files
```

---

## Usage

### Running Migrations Automatically (Development)

For development, use AutoMigrate fallback:

```bash
# Enable AutoMigrate (development only)
export RUN_AUTOMIGRATE=true
go run ./cmd/server/main.go
```

### Running Migrations Explicitly (Production)

```go
// In your migration script or CI/CD
sqlDB, _ := gormDB.DB()
manager := database.NewMigrationManager(sqlDB, "database/migrations")

// Apply all pending migrations
if err := manager.MigrateUp(); err != nil {
    log.Fatal(err)
}

// Check status
status, _ := manager.GetMigrationStatus()
fmt.Printf("Applied: %d, Pending: %d\n", 
    status["applied_count"], 
    status["pending_count"])

// Rollback last 1 migration
manager.MigrateDown(1)
```

### Docker Compose Integration

```yaml
# docker-compose.yml
services:
  app-migrate:
    image: alpine:latest
    volumes:
      - ./backend:/app
    working_dir: /app
    command: >
      sh -c "
        # This is a placeholder - run migrations before app starts
        echo 'Migrations should be run before app startup'
      "
    depends_on:
      - db
    profiles: ["migrate"]  # Optional init container

  app:
    image: sabda:latest
    depends_on:
      - app-migrate
    environment:
      - RUN_AUTOMIGRATE=false  # Always false in production
```

### CLI Commands (Future Enhancement)

```bash
# Apply all pending migrations
./sabda migrate up

# Rollback last 3 migrations
./sabda migrate down 3

# Get migration status
./sabda migrate status

# Seed initial data (future)
./sabda migrate seed
```

---

## Creating New Migrations

### Step 1: Create Migration Files

```bash
# Create new migration files
touch database/migrations/002_add_audit_logs.up.sql
touch database/migrations/002_add_audit_logs.down.sql
```

### Step 2: Write UP Migration

```sql
-- database/migrations/002_add_audit_logs.up.sql

-- Add encrypted_at column to audit_logs
ALTER TABLE audit_logs ADD COLUMN encrypted_at TIMESTAMP NULL;
ALTER TABLE audit_logs ADD COLUMN encryption_key VARCHAR(50);

-- Create index for encryption_key
CREATE INDEX idx_audit_logs_encrypted ON audit_logs(encrypted_at);

-- Drop old payload column (if replacing with encrypted)
-- ALTER TABLE audit_logs DROP COLUMN payload;
```

### Step 3: Write DOWN Migration

```sql
-- database/migrations/002_add_audit_logs.down.sql

-- Drop new columns
ALTER TABLE audit_logs DROP COLUMN IF EXISTS encrypted_at;
ALTER TABLE audit_logs DROP COLUMN IF EXISTS encryption_key;

-- Drop index
DROP INDEX IF EXISTS idx_audit_logs_encrypted;
```

### Step 4: Test Migration

```bash
# Development: Run migration
export RUN_AUTOMIGRATE=false
go run ./cmd/server

# Check migration applied
# SELECT * FROM schema_migrations;

# Rollback
# manager.RollbackMigration(2)
```

### Step 5: Commit to Git

```bash
git add database/migrations/002_*
git commit -m "feat: add encrypted audit log support"
```

---

## Best Practices

### ✅ DO

- **Keep migrations small and focused** - One feature per migration
  ```sql
  ✅ 001_init_schema.up.sql
  ✅ 002_add_audit_logs.up.sql
  ✅ 003_add_indexes.up.sql
  ```

- **Always provide rollback (DOWN) migration**
  ```sql
  -- If UP adds columns, DOWN must drop them
  -- If UP creates table, DOWN must drop it
  ```

- **Test rollback locally**
  ```bash
  manager.MigrateUp()
  manager.MigrateDown(1)  # Test rollback works
  manager.MigrateUp()     # Test re-apply works
  ```

- **Use explicit data types**
  ```sql
  ✅ VARCHAR(100)      - Explicit length
  ✅ TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ❌ VARCHAR          - Missing length
  ❌ DATETIME         - Ambiguous type
  ```

- **Add comments to complex migrations**
  ```sql
  -- This migration handles schema evolution from v0.9 to v1.0
  -- Must run AFTER customer profile refactoring is complete
  ALTER TABLE ...
  ```

- **Add indexes with migrations**
  ```sql
  -- Migration: 003_add_indexes.up.sql
  CREATE INDEX idx_activity_user_timestamp ON activity_logs(user_id, created_at DESC);
  CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
  ```

### ❌ DON'T

- **Modify old migrations** - Creates inconsistency
  ```sql
  ❌ Don't edit 001_init_schema.up.sql after it's applied
  ✅ Create new migration: 002_fix_user_table.up.sql
  ```

- **Mix DDL and DML** - Separate schema from data
  ```sql
  ❌ ALTER TABLE users ADD role VARCHAR(20);
     INSERT INTO roles VALUES ...
  
  ✅ Migration 1: ALTER TABLE users ADD role
     Migration 2: INSERT INTO roles
  ```

- **Add complex application logic** - Migrations run at DB level
  ```sql
  ❌ UPDATE users SET tokens_revoked_at = NOW() WHERE ...
  ✅ Handle in application code or separate data migration
  ```

- **Assume migration order** - Always verify explicit ordering
  ```bash
  ❌ Assume 002_* runs after 001_*
  ✅ Verify via schema_migrations table
  ```

---

## Handling Migration Failures

### Scenario 1: Migration Fails Mid-Execution

```
❌ ERROR: failed to execute migration 2: syntax error
Problem: SQL syntax error in migration file
Solution:
1. Fix the SQL in 002_*.up.sql
2. Rollback: manager.RollbackMigration(2)
3. Re-apply: manager.MigrateUp()
4. Test both UP and DOWN
```

### Scenario 2: Can't Rollback

```
❌ ERROR: down migration for version 2 not found
Problem: 002_init_schema.down.sql is missing
Solution:
1. Create the missing down file immediately
2. Include DROP statements for all tables/columns created in up
3. Test rollback: manager.RollbackMigration(2)
```

### Scenario 3: Production Data Loss

```
⚠️ WARNING: Migration altered important data
Prevention:
1. NEVER use DROP in production without backup
2. Use ALTER instead of DROP when possible
3. Always test on staging with production-like data
4. Review migration in code review BEFORE deployment
5. Have rollback plan ready
```

---

## Production Deployment Checklist

Before deploying to production:

- [ ] All migrations written and tested locally
- [ ] Both UP and DOWN migrations created
- [ ] Rolled back and re-applied successfully
- [ ] Code review completed (Gitreview all migrations)
- [ ] Tested on staging environment (24h validation)
- [ ] Backup of production database created
- [ ] Rollback procedure documented
- [ ] Team notified of deployment
- [ ] Monitoring in place post-deployment
- [ ] Post-deployment validation script ready

### Deployment Steps

```bash
# 1. Backup production database
mysqldump -u root production_db > backup_$(date +%s).sql

# 2. Apply migrations
sqlDB, _ := db.DB()
manager := database.NewMigrationManager(sqlDB, "database/migrations")
if err := manager.MigrateUp(); err != nil {
    // Rollback automatically
    manager.RollbackMigration(...)
    log.Fatal(err)
}

# 3. Verify migration success
status, _ := manager.GetMigrationStatus()
log.Printf("Applied %d migrations successfully", status["applied_count"])

# 4. Monitor application logs for 1 hour
# 5. Verify data integrity
# 6. Document applied migration version in release notes
```

---

## Monitoring & Troubleshooting

### Check Migration Status

```go
status, err := database.GetMigrationStatusGORM(gormDB, "database/migrations")
if err != nil {
    log.Fatal(err)
}

fmt.Println("Current version:", status["current_version"])
fmt.Println("Applied migrations:", status["applied_count"])
fmt.Println("Pending migrations:", status["pending_count"])

// Show all applied migrations
for _, mig := range status["applied_migrations"].([]interface{}) {
    fmt.Println(mig)
}
```

### Metrics to Monitor

```
✅ Total migrations applied
✅ Time to apply each migration
✅ Success/failure rate
✅ Rollback requests
✅ Database size growth
✅ Schema consistency checks
```

### Alerts to Setup

```
🚨 Migration failed (error in SQL)
🚨 Migration took > 5 minutes (hanging)
🚨 Database size increased > 20% (data bloat)
🚨 Migration version mismatch across instances
🚨 schema_migrations table corrupted
```

---

## Troubleshooting Guide

| Issue | Cause | Solution |
|-------|-------|----------|
| `migration already applied` | Duplicate version number | Use new version number |
| `down migration not found` | Missing .down.sql file | Create down file immediately |
| `syntax error` | Invalid SQL | Check SQL syntax in migration file |
| `foreign key constraint` | Table dependency order wrong | Execute migrations in version order |
| `lock timeout` | Migration takes too long | Optimize SQL, add PRAGMA directives |
| `version mismatch` | Partial migration applied | Rollback, fix, re-apply |

---

## Migration Examples

### Example 1: Adding a New Table

**File**: `002_add_payment_logs.up.sql`

```sql
CREATE TABLE payment_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_payment_logs_user_id ON payment_logs(user_id);
CREATE INDEX idx_payment_logs_status ON payment_logs(status);
```

**File**: `002_add_payment_logs.down.sql`

```sql
DROP TABLE IF EXISTS payment_logs;
```

### Example 2: Adding Column with Default

**File**: `003_add_user_phone.up.sql`

```sql
ALTER TABLE users ADD COLUMN phone_number VARCHAR(20) DEFAULT '';
CREATE INDEX idx_users_phone ON users(phone_number);
```

**File**: `003_add_user_phone.down.sql`

```sql
DROP INDEX IF EXISTS idx_users_phone;
ALTER TABLE users DROP COLUMN phone_number;
```

### Example 3: Data Migration

**File**: `004_migrate_customer_codes.up.sql`

```sql
-- Create new column
ALTER TABLE customer_profiles ADD COLUMN internal_code VARCHAR(50) UNIQUE;

-- Copy and transform data (application should validate this)
UPDATE customer_profiles 
SET internal_code = CONCAT('CUST_', id) 
WHERE internal_code IS NULL;

-- Ensure all rows have codes
ALTER TABLE customer_profiles MODIFY COLUMN internal_code VARCHAR(50) NOT NULL;

-- Create index
CREATE INDEX idx_customer_internal_code ON customer_profiles(internal_code);
```

---

## Resources

- [GORM Migrations Documentation](https://gorm.io/docs/migration.html)
- [Database Best Practices](../DATABASE_DESIGN.md)
- [Production Deployment Guide](../DEPLOYMENT.md)
- [Troubleshooting Guide](../TROUBLESHOOTING.md)

---

## Contact

For migration issues or questions:
- **Backend Team**: backend@sabda.local
- **DevOps**: devops@sabda.local
- **On-Call**: Check on-call rotation

---

**Last Updated**: 2026-06-20  
**Maintained by**: Database Engineering Team  
**Status**: ✅ Production-Ready
