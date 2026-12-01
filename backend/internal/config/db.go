package config

import (
	"fmt"
	"log"
	"os"
	"strconv"
	"strings"
	"system-sabda/internal/domain"
	"system-sabda/internal/migration"
	"system-sabda/pkg/utils"
	"time"

	"github.com/glebarez/sqlite"
	mysql "github.com/go-sql-driver/mysql"
	mysqlgorm "gorm.io/driver/mysql"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func InitDB(cfg *Config) *gorm.DB {
	if cfg.DBType == "mysql" {
		if err := ensureMySQLDatabaseExists(cfg); err != nil {
			log.Fatalf("FATAL: gagal membuat atau memverifikasi database MySQL: %v", err)
		}
	}

	// Konfigurasi GORM Logger untuk mengabaikan ErrRecordNotFound agar terminal log tidak flooded
	gormLogger := logger.New(
		log.New(os.Stdout, "\r\n", log.LstdFlags),
		logger.Config{
			SlowThreshold:             200 * time.Millisecond,
			LogLevel:                  logger.Warn,
			IgnoreRecordNotFoundError: true,
			Colorful:                  true,
		},
	)
	gormConfig := &gorm.Config{
		Logger: gormLogger,
	}

	var db *gorm.DB
	var err error
	maxRetries := 5

	for i := 1; i <= maxRetries; i++ {
		if cfg.DBType == "sqlite" {
			db, err = gorm.Open(sqlite.Open(cfg.DBDSN), gormConfig)
		} else {
			db, err = gorm.Open(mysqlgorm.Open(cfg.DBDSN), gormConfig)
		}

		if err == nil {
			break
		}

		if i < maxRetries {
			log.Printf("⚠️ Hubungan ke database gagal (Percobaan %d/%d): %v. Mencoba lagi dalam 3 detik...", i, maxRetries, err)
			time.Sleep(3 * time.Second)
		} else {
			log.Fatalf("❌ Gagal terhubung ke database setelah %d percobaan: %v", maxRetries, err)
		}
	}

	// ============================================================
	// CRITICAL FIX #2: Versioned Database Migrations (NOT AutoMigrate)
	// ============================================================
	// AutoMigrate is DISABLED in production to prevent:
	// - Race conditions (multiple instances running migrations)
	// - Schema corruption (concurrent schema modifications)
	// - No version control (can't track what changed)
	// - No rollback capability (can't undo bad migrations)
	//
	// Instead: Use versioned SQL migrations (database/migrations/)
	// ============================================================

	// For development: Optional AutoMigrate fallback (requires explicit env var)
	runAutoMigrate := os.Getenv("RUN_AUTOMIGRATE") == "true"
	if runAutoMigrate {
		if cfg.Environment == "production" {
			log.Fatalf("❌ FATAL: RUN_AUTOMIGRATE=true is not allowed in production. Use versioned migrations instead.")
		}
		log.Println("⚠️ WARNING: Running AutoMigrate (development mode only)")
		migration.ApplyLegacyTransforms(db)

		silentDB := db.Session(&gorm.Session{Logger: db.Logger.LogMode(0)})

		tableModels := []interface{}{
			&domain.User{},
			&domain.OperationalRecord{},
			&domain.ServiceRequisition{},
			&domain.ServiceRequisitionChecklist{},
			&domain.ServiceRequisitionEquipment{},
			&domain.Memorandum{},
			&domain.CreditLimit{},
			&domain.SerialSequence{},
			&domain.RefreshToken{},
			&domain.LoginAttempt{},
			&domain.RevokedToken{},
			&domain.ActivityLog{},
			&domain.AuditLog{},
			&domain.Role{},
			&domain.ServiceAuthorization{},
			&domain.CustomerProfile{},
			&domain.CustomerDecisionMaker{},
			&domain.CustomerEquipment{},
			&domain.CustomerAffiliation{},
			&domain.SystemSetting{},
			&domain.BackgroundJob{},
			&domain.MemoServiceParts{},
			&domain.MemoServicePartsChecklist{},
			&domain.MemoServicePartsEquipment{},
			&domain.MemoServiceKalibrasi{},
			&domain.MemoServiceKalibrasiChecklist{},
			&domain.MemoServiceKalibrasiEquipment{},
			&domain.RolePermission{},
		}

		for _, model := range tableModels {
			if err := silentDB.AutoMigrate(model); err != nil {
				log.Printf("⚠️ AutoMigrate warning for %T: %v", model, err)
			}
		}
		log.Println("✅ AutoMigrate completed (development mode)")
	} else if cfg.Environment == "production" {
		log.Println("✅ Production mode: AutoMigrate disabled (use versioned migrations)")
	}

	// Post-migration seeding and index ensuring
	silentDB := db.Session(&gorm.Session{Logger: db.Logger.LogMode(0)})
	ensureLoginAttemptIndexes(silentDB)
	seedDefaultSystemSettings(silentDB)
	seedDefaultRolePermissions(silentDB)
	synchronizeCustomerProfileDocumentNumbers(silentDB)
	SeedDB(silentDB, cfg)

	// Konfigurasi connection pooling
	// ✅ PERBAIKAN #5: Reduce pool size untuk 1GB RAM safety
	// Original: MaxOpenConns=100 (100×5MB=500MB) → Dangerous
	// New: MaxOpenConns=25 (25×5MB=125MB) → Safe
	if sqlDB, err := db.DB(); err == nil {
		if cfg.Environment == "production" {
			// Conservative settings untuk production/cPanel dengan RAM terbatas
			sqlDB.SetMaxIdleConns(4)                   // Reduce dari 10
			sqlDB.SetMaxOpenConns(15)                  // Reduce from 25 to preserve cPanel entry process budget
			sqlDB.SetConnMaxLifetime(20 * time.Minute) // Reduce dari 1 hour
			sqlDB.SetConnMaxIdleTime(3 * time.Minute)  // Reduce dari 15 min
			log.Println("Database connection pool (PRODUCTION): MaxOpenConns=15, MaxIdleConns=4, Lifetime=20m, IdleTime=3m")
		} else {
			// More relaxed untuk development
			sqlDB.SetMaxIdleConns(10)
			sqlDB.SetMaxOpenConns(50)
			sqlDB.SetConnMaxLifetime(1 * time.Hour)
			sqlDB.SetConnMaxIdleTime(15 * time.Minute)
			log.Println("Database connection pool (DEVELOPMENT): MaxOpenConns=50, MaxIdleConns=10, Lifetime=1h, IdleTime=15m")
		}
	} else {
		log.Printf("⚠️ Gagal mendapatkan sql.DB untuk konfigurasi connection pool: %v", err)
	}

	registerAuditCallbacks(db)

	return db
}

func ensureMySQLDatabaseExists(cfg *Config) error {
	if cfg.DBType != "mysql" {
		return nil
	}

	dsnConfig, err := mysql.ParseDSN(cfg.DBDSN)
	if err != nil {
		return fmt.Errorf("gagal parse DSN MySQL: %w", err)
	}

	if strings.TrimSpace(dsnConfig.DBName) == "" {
		return nil
	}

	dbName := dsnConfig.DBName
	dsnConfig.DBName = ""

	// Remove database-specific query options that may be invalid without a database
	if dsnConfig.Params == nil {
		dsnConfig.Params = map[string]string{}
	}
	if _, ok := dsnConfig.Params["parseTime"]; !ok {
		dsnConfig.Params["parseTime"] = "true"
	}
	if _, ok := dsnConfig.Params["loc"]; !ok {
		dsnConfig.Params["loc"] = "Local"
	}

	adminDSN := dsnConfig.FormatDSN()

	adminDB, err := gorm.Open(mysqlgorm.Open(adminDSN), &gorm.Config{
		Logger: logger.Default.LogMode(logger.Silent),
	})
	if err != nil {
		return fmt.Errorf("gagal terhubung ke server MySQL untuk membuat database: %w", err)
	}

	if err := adminDB.Exec(fmt.Sprintf("CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci", dbName)).Error; err != nil {
		return fmt.Errorf("gagal membuat database %s: %w", dbName, err)
	}

	return nil
}

// runSchemaEvolution ensures critical data integrity before AutoMigrate execution.
func runSchemaEvolution(db *gorm.DB) {
	m := db.Migrator()

	if !m.HasTable("users") {
		return
	}

	// Sanitize empty/invalid dates that crash Go SQLite driver
	db.Exec("UPDATE operational_records SET verified_at = NULL WHERE verified_at = '0000-00-00 00:00:00' OR verified_at = '' OR verified_at = 'now()'")
	db.Exec("UPDATE operational_records SET pso_date = NULL WHERE pso_date = '0000-00-00 00:00:00' OR pso_date = '' OR pso_date = 'now()'")
	log.Println("Database Evolution: Date sanitization completed.")

	// Sanitize empty password hashes to prevent migration failures
	db.Exec("UPDATE users SET password_hash = 'ACCOUNT_LOCKED_SECURE' WHERE password_hash IS NULL OR password_hash = ''")
	db.Exec("UPDATE users SET is_active = 0 WHERE password_hash = 'ACCOUNT_LOCKED_SECURE'")
	log.Println("Database Evolution: Pre-migration cleanup completed.")
}

func ensureLoginAttemptIndexes(db *gorm.DB) {
	m := db.Migrator()
	if !m.HasTable(&domain.LoginAttempt{}) {
		return
	}

	if !m.HasIndex(&domain.LoginAttempt{}, "idx_login_attempts_expires_at") {
		_ = m.CreateIndex(&domain.LoginAttempt{}, "ExpiresAt")
	}
}

func synchronizeCustomerProfileDocumentNumbers(db *gorm.DB) {
	m := db.Migrator()
	if !m.HasTable(&domain.CustomerProfile{}) || !m.HasColumn(&domain.CustomerProfile{}, "document_number") {
		return
	}

	var profiles []domain.CustomerProfile
	if err := db.Order("created_at asc, id asc").Find(&profiles).Error; err != nil {
		log.Printf("Database Evolution: Failed to load customer profiles for numbering sync: %v", err)
		return
	}

	maxNumber := 0
	for _, profile := range profiles {
		parsedNumber, ok := customerProfileSequenceNumber(profile.DocumentNumber)
		if !ok {
			continue
		}
		if parsedNumber > maxNumber {
			maxNumber = parsedNumber
		}
	}

	updated := false
	if err := db.Transaction(func(tx *gorm.DB) error {
		for _, profile := range profiles {
			if strings.TrimSpace(profile.DocumentNumber) != "" {
				continue
			}

			maxNumber++
			documentNumber := fmt.Sprintf("%03d", maxNumber)
			if err := tx.Model(&domain.CustomerProfile{}).Where("id = ?", profile.ID).Update("document_number", documentNumber).Error; err != nil {
				return err
			}
			updated = true
		}

		sequence := domain.SerialSequence{}
		seed := domain.SerialSequence{DocType: domain.CustomerProfileSequenceDocType, Year: 0, Month: 0}
		if err := tx.Where(seed).FirstOrCreate(&sequence, seed).Error; err != nil {
			return err
		}
		sequence.CurrentNumber = maxNumber
		return tx.Save(&sequence).Error
	}); err != nil {
		log.Printf("Database Evolution: Failed to synchronize customer profile numbering: %v", err)
		return
	}

	if updated {
		log.Println("Database Evolution: Customer Profile document numbers synchronized.")
	}
}

func seedDefaultSystemSettings(db *gorm.DB) {
	if db == nil {
		return
	}

	defaults := []domain.SystemSetting{
		{Key: "cp_format", Value: domain.CustomerProfileDefaultNumberFormat},
		{Key: "cp_reset", Value: domain.CustomerProfileDefaultResetMode},
		{Key: "ui_visual_transitions", Value: "true"},
		{Key: "ui_dynamic_sidebar", Value: "false"},
		{Key: "security_mfa_enabled", Value: "false"},
		{Key: "security_auto_logout", Value: "true"},
		// IOM Service Parts Defaults
		{Key: "memo_parts_default_to", Value: "Service Dept – PT.A Banjarmasin"},
		{Key: "memo_parts_default_from", Value: "Parts Dept – PT.A Banjarmasin"},
		// IOM Service Kalibrasi Defaults
		{Key: "memo_kalibrasi_default_to", Value: "Service Dept – PT.A Banjarmasin"},
		{Key: "memo_kalibrasi_default_from", Value: "Parts Dept – PT.A Banjarmasin"},
		// SJR Defaults
		{Key: "memo_sjr_default_to", Value: "Service Operations – PT.A Banjarmasin Hub"},
		{Key: "memo_sjr_default_from", Value: "Inventory Assets – PT.A Banjarmasin Hub"},
		// ISR Defaults
		{Key: "memo_sr_default_to", Value: "Service Operations – PT.A Banjarmasin Hub"},
		{Key: "memo_sr_default_from", Value: "Inventory Assets – PT.A Banjarmasin Hub"},
	}

	// Wrap seeding in transaction to ensure atomicity
	err := db.Transaction(func(txDB *gorm.DB) error {
		for _, defaultSetting := range defaults {
			var existing domain.SystemSetting
			tx := txDB.Where("`key` = ?", defaultSetting.Key).Limit(1).Find(&existing)
			if tx.Error != nil {
				log.Printf("Database Evolution: Failed to check default system setting %q: %v", defaultSetting.Key, tx.Error)
				return tx.Error
			}

			if tx.RowsAffected > 0 {
				if defaultSetting.Key == "cp_format" {
					trimmedValue := strings.TrimSpace(existing.Value)
					if trimmedValue == "" || trimmedValue == domain.CustomerProfileLegacyNumberFormat {
						if err := txDB.Model(&existing).Update("value", defaultSetting.Value).Error; err != nil {
							log.Printf("Database Evolution: Failed to migrate default system setting %q: %v", defaultSetting.Key, err)
							return err
						}
					}
				}
				continue
			}

			if err := txDB.Create(&defaultSetting).Error; err != nil {
				log.Printf("Database Evolution: Failed to seed default system setting %q: %v", defaultSetting.Key, err)
				return err
			}
		}
		return nil
	})

	if err != nil {
		log.Printf("Database Evolution: System settings seeding transaction failed: %v", err)
	}
}

func customerProfileSequenceNumber(raw string) (int, bool) {
	normalized := strings.TrimSpace(raw)
	if normalized == "" {
		return 0, false
	}

	digits := strings.Builder{}
	foundDigit := false
	for _, r := range normalized {
		if r >= '0' && r <= '9' {
			digits.WriteRune(r)
			foundDigit = true
			continue
		}

		if foundDigit {
			break
		}
	}

	if !foundDigit {
		return 0, false
	}

	parsedNumber, err := strconv.Atoi(digits.String())
	if err != nil || parsedNumber <= 0 {
		return 0, false
	}

	return parsedNumber, true
}

func SeedDB(db *gorm.DB, cfg *Config) {
	var superAdmin domain.User
	err := db.Where("LOWER(username) = LOWER(?)", "super_spareparts").First(&superAdmin).Error
	if err != nil {
		// CRITICAL FIX #3: Use getter method to access encrypted SuperAdmin password
		initialPassword, err := cfg.GetSuperAdminPassword()
		if err != nil {
			initialPassword = ""
		}
		if initialPassword == "" {
			if cfg.Environment == "production" {
				log.Fatal("❌ FATAL: SUPERADMIN_PASSWORD wajib diatur pada environment production.")
			}

			generated, genErr := GenerateSecureSecret(32)
			if genErr != nil {
				log.Printf("❌ Gagal menghasilkan password SuperAdmin: %v", genErr)
				return
			}
			initialPassword = generated
			log.Printf("⚠️  SUPERADMIN_PASSWORD tidak disediakan. Password sementara dibuat otomatis (development only). Silakan set env SUPERADMIN_PASSWORD dan reset password segera.")
		}

		hashedPassword, hashErr := utils.HashPassword(initialPassword)
		if hashErr != nil {
			log.Printf("❌ Gagal hash password SuperAdmin: %v", hashErr)
			return
		}

		superAdmin = domain.User{
			FullName:     "SuperAdmin",
			Username:     "super_spareparts",
			PasswordHash: hashedPassword,
			Role:         "superadmin",
			IsActive:     true,
		}
		if createErr := db.Create(&superAdmin).Error; createErr != nil {
			log.Printf("❌ Gagal membuat SuperAdmin: %v", createErr)
			return
		}
		log.Printf("✅ SuperAdmin '%s' berhasil dibuat.", superAdmin.Username)
	} else {
		// If a SuperAdmin password is configured in development, keep the existing account in sync.
		// This avoids a stale SuperAdmin password when the DB was seeded earlier with a different value.
		if cfg.Environment != "production" {
			currentSuperAdminPassword, err := cfg.GetSuperAdminPassword()
			if err == nil && currentSuperAdminPassword != "" {
				if !utils.CheckPasswordHash(currentSuperAdminPassword, superAdmin.PasswordHash) {
					hashedPassword, hashErr := utils.HashPassword(currentSuperAdminPassword)
					if hashErr == nil {
						superAdmin.PasswordHash = hashedPassword
						if updateErr := db.Model(&domain.User{}).
							Where("id = ?", superAdmin.ID).
							Update("password_hash", hashedPassword).Error; updateErr != nil {
							log.Printf("⚠️ Gagal memperbarui password SuperAdmin: %v", updateErr)
						} else {
							log.Printf("✅ SuperAdmin '%s' password disinkronkan dari env SUPERADMIN_PASSWORD.", superAdmin.Username)
						}
					}
				}
			}
		}
		log.Printf("ℹ️  SuperAdmin '%s' exists.", superAdmin.Username)
	}
}


func seedDefaultRolePermissions(db *gorm.DB) {
	if db == nil {
		return
	}

	modules := []string{
		"customer_profile",
		"iom_management",
		"isr_management",
		"po_status",
		"daily_reports",
		"audit_logs",
		"settings",
		"user_management",
	}

	roles := []string{"superadmin", "admin", "staff"}

	// Wrap seeding in transaction to ensure atomicity
	err := db.Transaction(func(txDB *gorm.DB) error {
		for _, role := range roles {
			for _, module := range modules {
				var existing domain.RolePermission
				tx := txDB.Where("role_name = ? AND module = ?", role, module).First(&existing)

				// Defaults
				isSuper := role == "superadmin"
				perm := domain.RolePermission{
					RoleName:  role,
					Module:    module,
					CanView:   true,
					CanCreate: isSuper,
					CanEdit:   isSuper,
					CanDelete: isSuper,
					CanExport: isSuper,
				}

				// Staff can view/create/export operasional, but cannot edit/delete/admin
				if role == "staff" {
					switch module {
					case "customer_profile", "iom_management", "isr_management", "po_status", "daily_reports":
						perm.CanView = true
						perm.CanCreate = true
						perm.CanExport = true
						perm.CanEdit = false
						perm.CanDelete = false
					case "audit_logs", "settings", "user_management":
						perm.CanView = false
						perm.CanCreate = false
						perm.CanEdit = false
						perm.CanDelete = false
						perm.CanExport = false
					}
				}

				// Admin can do all on operasional, but blocked on admin modules
				if role == "admin" {
					switch module {
					case "customer_profile", "iom_management", "isr_management", "po_status", "daily_reports":
						perm.CanView = true
						perm.CanCreate = true
						perm.CanEdit = true
						perm.CanDelete = true
						perm.CanExport = true
					case "audit_logs", "settings", "user_management":
						perm.CanView = false
						perm.CanCreate = false
						perm.CanEdit = false
						perm.CanDelete = false
						perm.CanExport = false
					}
				}

				if tx.RowsAffected > 0 {
					existing.CanView = perm.CanView
					existing.CanCreate = perm.CanCreate
					existing.CanEdit = perm.CanEdit
					existing.CanDelete = perm.CanDelete
					existing.CanExport = perm.CanExport
					if err := txDB.Save(&existing).Error; err != nil {
						log.Printf("Database Evolution: Failed to update role permission for %s:%s: %v", role, module, err)
						return err
					}
				} else {
					if err := txDB.Create(&perm).Error; err != nil {
						log.Printf("Database Evolution: Failed to create role permission for %s:%s: %v", role, module, err)
						return err
					}
				}
			}
		}
		return nil
	})

	if err != nil {
		log.Printf("Database Evolution: Role permissions seeding transaction failed: %v", err)
	}
}
