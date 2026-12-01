package service

import (
	"compress/gzip"
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"system-sabda/internal/domain"
	"system-sabda/pkg/utils"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/s3"
	"github.com/glebarez/sqlite"
	"github.com/robfig/cron/v3"
	"go.uber.org/zap"
	"gorm.io/gorm"
)

type SchedulerService struct {
	cron *cron.Cron
}

func NewSchedulerService() *SchedulerService {
	c := cron.New(cron.WithLocation(time.Local))
	return &SchedulerService{cron: c}
}

func (s *SchedulerService) Start(ctx context.Context, dbType string, dbDSN string, db *gorm.DB) {
	if dbType != "sqlite" && dbType != "mysql" {
		utils.Log.Info("⚙️ Scheduler cron dinonaktifkan: Tipe database tidak didukung.")
		return
	}

	backupDir := strings.TrimSpace(os.Getenv("BACKUP_STORAGE_PATH"))
	if backupDir == "" {
		backupDir = "./backups"
	}
	retentionDays := 30
	if val := strings.TrimSpace(os.Getenv("BACKUP_RETENTION_DAYS")); val != "" {
		if parsed, err := strconv.Atoi(val); err == nil && parsed > 0 {
			retentionDays = parsed
		}
	}

	// Jalankan setiap jam 23:55 malam
	if _, err := s.cron.AddFunc("55 23 * * *", func() {
		utils.Log.Info("⚙️ Memulai Otomasi Snapshot Database...")
		backupPath, err := s.BackupDatabase(context.Background(), dbType, dbDSN)
		if err != nil {
			utils.Log.Error("Gagal menjalankan snapshot database terjadwal", zap.Error(err))
		} else {
			// Cleanup local retention
			if err := rotateBackupRetention(backupDir, retentionDays); err != nil {
				utils.Log.Error("Gagal membersihkan backup lama lokal", zap.Error(err))
			}

			// Upload to S3 if configured
			if err := uploadBackupToS3(context.Background(), backupPath); err != nil {
				utils.Log.Warn("S3 upload step gagal (backup tetap tersimpan lokal)", zap.Error(err))
			}

			// Cleanup old backups from S3 if configured
			if err := cleanupS3BackupRetention(context.Background(), retentionDays); err != nil {
				utils.Log.Warn("S3 cleanup retention gagal", zap.Error(err))
			}
		}
	}); err != nil {
		utils.Log.Error("Gagal mendaftarkan cron backup harian", zap.Error(err))
		return
	}

	s.cron.Start()
	utils.Log.Info("⏰ Layanan CronJob (Scheduler) diinisialisasi: Snapshot Harian Database Aktif [23:55 Lokal]")

	// Log Cleanup Job (Daily at 01:00 AM)
	if _, err := s.cron.AddFunc("0 1 * * *", func() {
		utils.Log.Info("🧹 Memulai Auto-Cleanup Audit Logs...")
		if db != nil {
			oneYearAgo := time.Now().AddDate(-1, 0, 0)
			res := db.Unscoped().Where("created_at < ?", oneYearAgo).Delete(&domain.ActivityLog{})
			if res.Error != nil {
				utils.Log.Error("Gagal membersihkan Audit Logs", zap.Error(res.Error))
			} else {
				utils.Log.Info(fmt.Sprintf("✅ Auto-Cleanup Selesai: %d log lama dihapus", res.RowsAffected))
			}

			// Cleanup Token Blacklist (yang sudah expired)
			resTokens := db.Unscoped().Where("expires_at < ?", time.Now()).Delete(&domain.RevokedToken{})
			if resTokens.Error == nil {
				utils.Log.Info(fmt.Sprintf("✅ Auto-Cleanup Selesai: %d token kadaluarsa dihapus", resTokens.RowsAffected))
			}

			// Cleanup Login Attempts lama (misal 30 hari)
			thirtyDaysAgo := time.Now().AddDate(0, 0, -30)
			resAttempts := db.Unscoped().Where("updated_at < ?", thirtyDaysAgo).Delete(&domain.LoginAttempt{})
			if resAttempts.Error == nil {
				utils.Log.Info(fmt.Sprintf("✅ Auto-Cleanup Selesai: %d login attempt lama dihapus", resAttempts.RowsAffected))
			}
		}
	}); err != nil {
		utils.Log.Error("Gagal mendaftarkan cron cleanup logs", zap.Error(err))
	}
}

func (s *SchedulerService) Stop(ctx context.Context) {
	s.cron.Stop()
}

func (s *SchedulerService) BackupDatabase(ctx context.Context, dbType string, dbDSN string) (string, error) {
	backupDir := strings.TrimSpace(os.Getenv("BACKUP_STORAGE_PATH"))
	if backupDir == "" {
		backupDir = "./backups"
	}
	if err := os.MkdirAll(backupDir, os.ModePerm); err != nil {
		utils.Log.Error("Gagal membuat direktori backup", zap.Error(err), zap.String("path", backupDir))
		return "", err
	}

	timestamp := time.Now().Format("20060102-150405")

	switch dbType {
	case "sqlite":
		backupPath := filepath.Join(backupDir, fmt.Sprintf("snapshot_%s.sqlite", timestamp))
		if err := backupSQLiteSnapshot(dbDSN, backupPath); err != nil {
			utils.Log.Error("Backup Cron Gagal: Snapshot SQLite gagal dibuat", zap.Error(err))
			return "", err
		}
		utils.Log.Info("✅ Backup Cron Sukses: Snapshot SQLite Disimpan", zap.String("path", backupPath))
		return backupPath, nil

	case "mysql":
		user := os.Getenv("DB_USER")
		if user == "" {
			user = "root"
		}
		pass := os.Getenv("DB_PASSWORD")
		host := os.Getenv("DB_HOST")
		if host == "" {
			host = "127.0.0.1"
		}
		port := os.Getenv("DB_PORT")
		if port == "" {
			port = "3306"
		}
		dbName := os.Getenv("DB_NAME")
		if dbName == "" {
			dbName = "spareparts"
		}

		dumpCmd := "mysqldump"
		// Cek folder XAMPP di Windows secara manual untuk portabilitas penuh
		if _, err := os.Stat("C:\\xampp\\mysql\\bin\\mysqldump.exe"); err == nil {
			dumpCmd = "C:\\xampp\\mysql\\bin\\mysqldump.exe"
		}

		backupPath := filepath.Join(backupDir, fmt.Sprintf("snapshot_%s.sql.gz", timestamp))
		args := []string{
			fmt.Sprintf("--user=%s", user),
			fmt.Sprintf("--host=%s", host),
			fmt.Sprintf("--port=%s", port),
		}
		// KEAMANAN: Jangan pernah oper password sebagai argument CLI karena
		// akan terlihat oleh siapapun yang menjalankan `ps aux` di server.
		// Gunakan environment variable MYSQL_PWD yang tidak terekspos di process list.
		args = append(args, dbName)

		cmd := exec.Command(dumpCmd, args...)

		// Set MYSQL_PWD via environment — aman dari process list snooping
		if pass != "" {
			cmd.Env = append(os.Environ(), fmt.Sprintf("MYSQL_PWD=%s", pass))
		} else {
			cmd.Env = os.Environ()
		}

		// Open output file
		outFile, err := os.Create(backupPath)
		if err != nil {
			utils.Log.Error("Backup Cron Gagal: Gagal membuat file backup", zap.Error(err))
			return "", err
		}
		defer outFile.Close()

		gzipWriter := gzip.NewWriter(outFile)
		defer gzipWriter.Close()

		cmd.Stdout = gzipWriter

		var errBuf strings.Builder
		cmd.Stderr = &errBuf

		err = cmd.Run()
		if err != nil {
			// clean up file in case of error
			os.Remove(backupPath)
			utils.Log.Error("Backup Cron Gagal: mysqldump gagal", zap.Error(err), zap.String("stderr", errBuf.String()))
			return "", fmt.Errorf("mysqldump failed: %w (stderr: %s)", err, errBuf.String())
		}

		utils.Log.Info("✅ Backup Cron Sukses: Snapshot MySQL Disimpan (Gzipped)", zap.String("path", backupPath))
		return backupPath, nil

	default:
		utils.Log.Error("Tipe database tidak didukung untuk backup otomatis", zap.String("db_type", dbType))
		return "", fmt.Errorf("tipe database %s tidak didukung", dbType)
	}
}

func rotateBackupRetention(backupDir string, retentionDays int) error {
	files, err := os.ReadDir(backupDir)
	if err != nil {
		return err
	}
	threshold := time.Now().AddDate(0, 0, -retentionDays)
	for _, file := range files {
		if file.IsDir() {
			continue
		}
		info, err := file.Info()
		if err != nil {
			continue
		}
		if info.ModTime().Before(threshold) {
			path := filepath.Join(backupDir, file.Name())
			if err := os.Remove(path); err != nil {
				utils.Log.Warn("Gagal menghapus backup lama", zap.String("file", path), zap.Error(err))
			}
		}
	}
	return nil
}

func backupSQLiteSnapshot(dbDSN, backupPath string) error {
	if strings.HasPrefix(dbDSN, ":memory:") {
		return fmt.Errorf("sqlite in-memory database is not eligible for snapshot backup")
	}

	db, err := gorm.Open(sqlite.Open(dbDSN), &gorm.Config{})
	if err != nil {
		return fmt.Errorf("open sqlite: %w", err)
	}

	sqlDB, err := db.DB()
	if err != nil {
		return fmt.Errorf("open sql db handle: %w", err)
	}
	defer sqlDB.Close()

	if err := db.Exec("PRAGMA wal_checkpoint(FULL)").Error; err != nil {
		return fmt.Errorf("checkpoint wal: %w", err)
	}

	escapedPath := strings.ReplaceAll(filepath.Clean(backupPath), "'", "''")
	stmt := fmt.Sprintf("VACUUM INTO '%s'", escapedPath)
	if err := db.Exec(stmt).Error; err != nil {
		return fmt.Errorf("vacuum into snapshot: %w", err)
	}

	return nil
}

// ============================================================
// S3 BACKUP SUPPORT (Optional Off-Site Storage)
// ============================================================

func uploadBackupToS3(ctx context.Context, localPath string) error {
	// Check if S3 is configured
	bucket := strings.TrimSpace(os.Getenv("S3_BACKUP_BUCKET"))
	if bucket == "" {
		// S3 not configured, skip upload
		return nil
	}

	region := strings.TrimSpace(os.Getenv("AWS_REGION"))
	if region == "" {
		region = "us-east-1"
	}

	// Create S3 client with AWS SDK v2
	client, err := getS3Client(ctx, region)
	if err != nil {
		utils.Log.Warn("Gagal membuat S3 client (backup akan disimpan lokal saja)", zap.Error(err))
		return nil // Non-fatal: backup masih tersimpan lokal
	}

	// Open local file
	file, err := os.Open(localPath)
	if err != nil {
		utils.Log.Warn("Gagal membuka file backup untuk S3 upload", zap.String("path", localPath), zap.Error(err))
		return nil
	}
	defer file.Close()

	// Generate S3 object key (path)
	fileName := filepath.Base(localPath)
	s3Key := fmt.Sprintf("sabda-backups/%s/%s", time.Now().Format("2006-01"), fileName)

	// Upload to S3
	_, err = client.PutObject(ctx, &s3.PutObjectInput{
		Bucket: aws.String(bucket),
		Key:    aws.String(s3Key),
		Body:   file,
	})
	if err != nil {
		utils.Log.Warn("Gagal upload backup ke S3 (akan disimpan lokal saja)", zap.String("key", s3Key), zap.Error(err))
		return nil // Non-fatal: backup masih tersimpan lokal
	}

	utils.Log.Info("✅ Backup berhasil diupload ke S3", zap.String("bucket", bucket), zap.String("key", s3Key))
	return nil
}

func getS3Client(ctx context.Context, region string) (*s3.Client, error) {
	cfg, err := config.LoadDefaultConfig(ctx, config.WithRegion(region))
	if err != nil {
		return nil, fmt.Errorf("load AWS config: %w", err)
	}
	return s3.NewFromConfig(cfg), nil
}

// Optional: cleanup old backups from S3 based on retention
func cleanupS3BackupRetention(ctx context.Context, retentionDays int) error {
	bucket := strings.TrimSpace(os.Getenv("S3_BACKUP_BUCKET"))
	if bucket == "" {
		return nil // S3 not configured
	}

	region := strings.TrimSpace(os.Getenv("AWS_REGION"))
	if region == "" {
		region = "us-east-1"
	}

	client, err := getS3Client(ctx, region)
	if err != nil {
		utils.Log.Warn("Gagal membuat S3 client untuk cleanup retention", zap.Error(err))
		return nil
	}

	// List objects in S3 under sabda-backups/ prefix
	result, err := client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
		Bucket: aws.String(bucket),
		Prefix: aws.String("sabda-backups/"),
	})
	if err != nil {
		utils.Log.Warn("Gagal list objects dari S3", zap.Error(err))
		return nil
	}

	threshold := time.Now().AddDate(0, 0, -retentionDays)
	deleted := 0

	for _, obj := range result.Contents {
		if obj.LastModified != nil && obj.LastModified.Before(threshold) {
			_, err := client.DeleteObject(ctx, &s3.DeleteObjectInput{
				Bucket: aws.String(bucket),
				Key:    obj.Key,
			})
			if err == nil {
				deleted++
			}
		}
	}

	if deleted > 0 {
		utils.Log.Info(fmt.Sprintf("✅ S3 Cleanup Selesai: %d backup lama dihapus dari S3", deleted))
	}

	return nil
}
