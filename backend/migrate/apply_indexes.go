package main

import (
	"fmt"
	"log"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"system-sabda/internal/config"

	"gorm.io/gorm"
)

func ApplyIndexesSQL(db *gorm.DB, cfg *config.Config) error {
	if db == nil {
		return fmt.Errorf("database connection is nil")
	}
	if cfg == nil {
		return fmt.Errorf("config is nil")
	}

	log.Println("🔧 Starting index creation...")

	// Read SQL file with resilient path resolution
	sqlFile := resolveSQLFilePath()
	sqlContent, err := os.ReadFile(sqlFile)
	if err != nil {
		return fmt.Errorf("failed to read SQL file (%s): %w", sqlFile, err)
	}

	// Split and execute statements one by one
	statements := strings.Split(string(sqlContent), ";")
	for _, stmt := range statements {
		stmt = strings.TrimSpace(stmt)
		if stmt == "" || strings.HasPrefix(stmt, "--") {
			continue
		}

		// MySQL 8.0 does not support 'IF NOT EXISTS' on CREATE INDEX.
		// Strip it out when DBType is mysql.
		if cfg.DBType == "mysql" {
			if strings.Contains(strings.ToUpper(stmt), "IF NOT EXISTS") {
				// Case insensitive replace
				stmtLower := strings.ToLower(stmt)
				idx := strings.Index(stmtLower, "if not exists ")
				if idx != -1 {
					stmt = stmt[:idx] + stmt[idx+len("if not exists "):]
				}
			}
		}

		if err := db.Exec(stmt).Error; err != nil {
			errMsg := strings.ToLower(err.Error())
			// Gracefully ignore duplicate key or index already exists errors
			if strings.Contains(errMsg, "duplicate key") ||
				strings.Contains(errMsg, "already exists") ||
				strings.Contains(errMsg, "duplicate class") ||
				strings.Contains(errMsg, "duplicate index") {
				continue
			}
			return fmt.Errorf("failed to execute statement [%s]: %w", stmt, err)
		}
	}

	log.Println("✅ All indexes created successfully!")

	// Verify indexes
	var count int
	switch cfg.DBType {
	case "mysql":
		err = db.Raw("SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE()").Scan(&count).Error
	case "sqlite":
		err = db.Raw("SELECT COUNT(*) FROM sqlite_master WHERE type = 'index'").Scan(&count).Error
	default:
		err = fmt.Errorf("unsupported database type for index verification: %s", cfg.DBType)
	}
	if err != nil {
		log.Printf("⚠️  Could not verify indexes: %v", err)
	} else {
		fmt.Printf("📊 Total indexes in database: %d\n", count)
	}

	log.Println("🎉 Index migration completed!")
	return nil
}

func resolveSQLFilePath() string {
	// Temukan path relatif terhadap file source code ini
	_, currentFile, _, ok := runtime.Caller(0)
	if ok {
		// apply_indexes.go berada di cmd/migrate/apply_indexes.go
		// Naik 2 level untuk mencapai root direktori proyek
		rootDir := filepath.Clean(filepath.Join(filepath.Dir(currentFile), "..", ".."))
		absPath := filepath.Join(rootDir, "database", "sql", "add_indexes.sql")
		if _, err := os.Stat(absPath); err == nil {
			return absPath
		}
	}

	// Fallback ke relative path candidates
	candidates := []string{
		filepath.Join("database", "sql", "add_indexes.sql"),
		filepath.Join("..", "..", "database", "sql", "add_indexes.sql"),
	}

	for _, p := range candidates {
		if _, err := os.Stat(p); err == nil {
			return p
		}
	}

	return candidates[0]
}
