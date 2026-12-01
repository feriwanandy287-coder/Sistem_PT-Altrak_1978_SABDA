package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"gorm.io/gorm"
)

// MigrationInfo holds information about a migration
type MigrationInfo struct {
	Version   int
	Name      string
	Checksum  string
	AppliedAt *time.Time
}

// MigrationManager manages database migrations
type MigrationManager struct {
	db            *sql.DB
	migrationsDir string
	appliedMutex  sync.Mutex
}

// NewMigrationManager creates a new migration manager
func NewMigrationManager(db *sql.DB, migrationsDir string) *MigrationManager {
	return &MigrationManager{
		db:            db,
		migrationsDir: migrationsDir,
	}
}

// InitMigrationsTable creates the migrations tracking table
func (m *MigrationManager) InitMigrationsTable() error {
	createTableSQL := `
	CREATE TABLE IF NOT EXISTS schema_migrations (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		version INTEGER NOT NULL UNIQUE,
		name VARCHAR(100) NOT NULL,
		checksum VARCHAR(64) NOT NULL,
		applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
	);
	`

	if _, err := m.db.Exec(createTableSQL); err != nil {
		return fmt.Errorf("failed to create schema_migrations table: %w", err)
	}

	log.Println("✅ Schema migrations table initialized")
	return nil
}

// GetAppliedMigrations returns list of already applied migrations
func (m *MigrationManager) GetAppliedMigrations() ([]MigrationInfo, error) {
	m.appliedMutex.Lock()
	defer m.appliedMutex.Unlock()

	query := `
	SELECT version, name, checksum, applied_at 
	FROM schema_migrations 
	ORDER BY version ASC
	`

	rows, err := m.db.Query(query)
	if err != nil {
		// Table might not exist yet, that's OK
		return []MigrationInfo{}, nil
	}
	defer rows.Close()

	var migrations []MigrationInfo
	for rows.Next() {
		var m MigrationInfo
		if err := rows.Scan(&m.Version, &m.Name, &m.Checksum, &m.AppliedAt); err != nil {
			return nil, fmt.Errorf("failed to scan migration: %w", err)
		}
		migrations = append(migrations, m)
	}

	return migrations, rows.Err()
}

// GetPendingMigrations returns list of migrations not yet applied
func (m *MigrationManager) GetPendingMigrations() ([]string, error) {
	applied, err := m.GetAppliedMigrations()
	if err != nil {
		return nil, err
	}

	appliedMap := make(map[int]bool)
	for _, mig := range applied {
		appliedMap[mig.Version] = true
	}

	migrationFiles, err := m.getMigrationFiles()
	if err != nil {
		return nil, err
	}

	var pending []string
	for _, file := range migrationFiles {
		version := extractVersionFromFilename(file)
		if !appliedMap[version] && strings.HasSuffix(file, ".up.sql") {
			pending = append(pending, file)
		}
	}

	return pending, nil
}

// ApplyMigration applies a single migration
func (m *MigrationManager) ApplyMigration(filename string) error {
	m.appliedMutex.Lock()
	defer m.appliedMutex.Unlock()

	// Read migration file
	filePath := filepath.Join(m.migrationsDir, filename)
	content, err := os.ReadFile(filePath)
	if err != nil {
		return fmt.Errorf("failed to read migration file %s: %w", filename, err)
	}

	sql := string(content)
	version := extractVersionFromFilename(filename)
	name := extractNameFromFilename(filename)

	// Begin transaction
	tx, err := m.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Check if already applied (race condition protection)
	var count int
	err = tx.QueryRow("SELECT COUNT(*) FROM schema_migrations WHERE version = ?", version).Scan(&count)
	if err == nil && count > 0 {
		return fmt.Errorf("migration %d (%s) already applied", version, name)
	}

	// Execute migration
	if _, err := tx.Exec(sql); err != nil {
		return fmt.Errorf("failed to execute migration %d (%s): %w", version, name, err)
	}

	// Record migration
	checksum := calculateChecksum(sql)
	insertSQL := `
	INSERT INTO schema_migrations (version, name, checksum, applied_at)
	VALUES (?, ?, ?, CURRENT_TIMESTAMP)
	`
	if _, err := tx.Exec(insertSQL, version, name, checksum); err != nil {
		return fmt.Errorf("failed to record migration: %w", err)
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("failed to commit migration: %w", err)
	}

	log.Printf("✅ Applied migration %d: %s", version, name)
	return nil
}

// RollbackMigration rolls back a single migration
func (m *MigrationManager) RollbackMigration(version int) error {
	m.appliedMutex.Lock()
	defer m.appliedMutex.Unlock()

	// Find corresponding down migration
	migrations, err := m.getMigrationFiles()
	if err != nil {
		return err
	}

	var downFile string
	for _, file := range migrations {
		if extractVersionFromFilename(file) == version && strings.HasSuffix(file, ".down.sql") {
			downFile = file
			break
		}
	}

	if downFile == "" {
		return fmt.Errorf("down migration for version %d not found", version)
	}

	// Read down migration file
	filePath := filepath.Join(m.migrationsDir, downFile)
	content, err := os.ReadFile(filePath)
	if err != nil {
		return fmt.Errorf("failed to read down migration file: %w", err)
	}

	sql := string(content)

	// Begin transaction
	tx, err := m.db.Begin()
	if err != nil {
		return fmt.Errorf("failed to begin transaction: %w", err)
	}
	defer tx.Rollback()

	// Execute rollback
	if _, err := tx.Exec(sql); err != nil {
		return fmt.Errorf("failed to execute rollback for version %d: %w", version, err)
	}

	// Delete migration record
	deleteSQL := "DELETE FROM schema_migrations WHERE version = ?"
	if _, err := tx.Exec(deleteSQL, version); err != nil {
		return fmt.Errorf("failed to delete migration record: %w", err)
	}

	// Commit transaction
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("failed to commit rollback: %w", err)
	}

	log.Printf("✅ Rolled back migration %d", version)
	return nil
}

// MigrateUp applies all pending migrations in order
func (m *MigrationManager) MigrateUp() error {
	if err := m.InitMigrationsTable(); err != nil {
		return err
	}

	pending, err := m.GetPendingMigrations()
	if err != nil {
		return err
	}

	if len(pending) == 0 {
		log.Println("✅ No pending migrations")
		return nil
	}

	// Sort pending migrations by version
	sort.Strings(pending)

	for _, file := range pending {
		if err := m.ApplyMigration(file); err != nil {
			return err
		}
	}

	log.Printf("✅ All %d pending migrations applied successfully", len(pending))
	return nil
}

// MigrateDown rolls back the last N migrations
func (m *MigrationManager) MigrateDown(steps int) error {
	applied, err := m.GetAppliedMigrations()
	if err != nil {
		return err
	}

	if len(applied) == 0 {
		log.Println("⚠️ No migrations to rollback")
		return nil
	}

	// Rollback in reverse order
	for i := len(applied) - 1; i >= 0 && steps > 0; i-- {
		if err := m.RollbackMigration(applied[i].Version); err != nil {
			return err
		}
		steps--
	}

	return nil
}

// GetCurrentVersion returns the current schema version
func (m *MigrationManager) GetCurrentVersion() (int, error) {
	applied, err := m.GetAppliedMigrations()
	if err != nil {
		return 0, err
	}

	if len(applied) == 0 {
		return 0, nil
	}

	return applied[len(applied)-1].Version, nil
}

// GetMigrationStatus returns detailed status of all migrations
func (m *MigrationManager) GetMigrationStatus() (map[string]interface{}, error) {
	applied, err := m.GetAppliedMigrations()
	if err != nil {
		return nil, err
	}

	currentVersion := 0
	if len(applied) > 0 {
		currentVersion = applied[len(applied)-1].Version
	}

	pending, err := m.GetPendingMigrations()
	if err != nil {
		return nil, err
	}

	return map[string]interface{}{
		"current_version":    currentVersion,
		"applied_count":      len(applied),
		"pending_count":      len(pending),
		"applied_migrations": applied,
		"pending_migrations": pending,
	}, nil
}

// Private helper functions

func (m *MigrationManager) getMigrationFiles() ([]string, error) {
	entries, err := os.ReadDir(m.migrationsDir)
	if err != nil {
		return nil, fmt.Errorf("failed to read migrations directory: %w", err)
	}

	var files []string
	for _, entry := range entries {
		if !entry.IsDir() && (strings.HasSuffix(entry.Name(), ".sql")) {
			files = append(files, entry.Name())
		}
	}

	// Sort by filename (which includes version number)
	sort.Strings(files)

	return files, nil
}

func extractVersionFromFilename(filename string) int {
	// Format: 001_init_schema.up.sql
	parts := strings.Split(filename, "_")
	if len(parts) > 0 {
		var version int
		fmt.Sscanf(parts[0], "%d", &version)
		return version
	}
	return 0
}

func extractNameFromFilename(filename string) string {
	// Format: 001_init_schema.up.sql → init_schema
	filename = strings.TrimSuffix(filename, ".up.sql")
	filename = strings.TrimSuffix(filename, ".down.sql")
	parts := strings.Split(filename, "_")
	if len(parts) > 1 {
		return strings.Join(parts[1:], "_")
	}
	return filename
}

func calculateChecksum(content string) string {
	// Simple checksum - in production use SHA256
	hash := 5381
	for _, char := range content {
		hash = ((hash << 5) + hash) + int(char)
	}
	return fmt.Sprintf("%x", hash)
}

// ============================================================
// GORM Integration Helpers
// ============================================================

// RunMigrationsGORM runs migrations with GORM connection
func RunMigrationsGORM(gormDB *gorm.DB, migrationsDir string) error {
	sqlDB, err := gormDB.DB()
	if err != nil {
		return fmt.Errorf("failed to get SQL database from GORM: %w", err)
	}

	manager := NewMigrationManager(sqlDB, migrationsDir)
	return manager.MigrateUp()
}

// GetMigrationStatusGORM returns migration status with GORM connection
func GetMigrationStatusGORM(gormDB *gorm.DB, migrationsDir string) (map[string]interface{}, error) {
	sqlDB, err := gormDB.DB()
	if err != nil {
		return nil, fmt.Errorf("failed to get SQL database from GORM: %w", err)
	}

	manager := NewMigrationManager(sqlDB, migrationsDir)
	return manager.GetMigrationStatus()
}
