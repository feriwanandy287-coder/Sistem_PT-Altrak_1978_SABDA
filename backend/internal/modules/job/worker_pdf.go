package job

import (
	"context"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"system-sabda/internal/domain"
)

type PdfExportService interface {
	ExportPdf(ctx context.Context, search string, cutoffStr string, branchID uint) ([]byte, error)
}

func NewExportPdfProcessor(pdfService PdfExportService) JobProcessor {
	return func(ctx context.Context, job *domain.BackgroundJob) error {
		payload, err := ParseExportPdfPayload(job.Payload)
		if err != nil {
			return fmt.Errorf("invalid export pdf payload: %w", err)
		}

		if payload.Module != "pso" {
			return fmt.Errorf("unsupported export pdf module: %s", payload.Module)
		}

		buf, err := pdfService.ExportPdf(ctx, payload.Search, payload.Cutoff, job.BranchID)
		if err != nil {
			return fmt.Errorf("export pdf render failed: %w", err)
		}

		storageDir := filepath.Join("./backups/exports")
		if err := os.MkdirAll(storageDir, os.ModePerm); err != nil {
			return fmt.Errorf("failed to create export storage: %w", err)
		}

		fileName := filepath.Base(payload.FileName)
		if fileName == "" {
			fileName = fmt.Sprintf("job_%d.pdf", job.ID)
		}
		resultPath := filepath.Join(storageDir, fileName)

		if err := os.WriteFile(resultPath, buf, 0o644); err != nil {
			return fmt.Errorf("failed to persist pdf file: %w", err)
		}

		job.ResultPath = resultPath
		job.ResultUrl = fmt.Sprintf("/api/jobs/%d/download", job.ID)
		job.FileName = fileName
		job.FileType = "application/pdf"
		job.FileSize = int64(len(buf))
		job.ExpiresAt = func() *time.Time { t := time.Now().Add(24 * time.Hour); return &t }()

		return nil
	}
}
