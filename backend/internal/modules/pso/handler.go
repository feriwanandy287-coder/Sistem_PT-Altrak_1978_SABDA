package pso

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"system-sabda/internal/config"
	"system-sabda/internal/middleware"
	"system-sabda/internal/modules/job"
	"system-sabda/pkg/utils"
	"time"

	"github.com/gofiber/fiber/v2"
	"go.uber.org/zap"
	"gorm.io/gorm"
)

type Handler struct {
	service PSOService
	job     job.JobService
}

func NewHandler(s PSOService, j job.JobService) *Handler {
	return &Handler{service: s, job: j}
}

type bulkIDsPayload struct {
	IDs []uint `json:"ids" validate:"required,min=1"`
}

func parseBulkIDsPayload(c *fiber.Ctx) ([]uint, bool) {
	var body bulkIDsPayload
	if err := c.BodyParser(&body); err != nil {
		_ = utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid JSON data structure format")
		return nil, false
	}

	result := utils.ValidateStructDetailed(body)
	if !result.IsValid {
		_ = utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
		return nil, false
	}

	ids := make([]uint, 0, len(body.IDs))
	seen := make(map[uint]struct{}, len(body.IDs))
	for _, id := range body.IDs {
		if id == 0 {
			continue
		}
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		ids = append(ids, id)
	}

	if len(ids) == 0 {
		_ = utils.ErrorResponse(c, fiber.StatusBadRequest, "No valid IDs provided")
		return nil, false
	}

	return ids, true
}

func mapPSOErrorToResponse(c *fiber.Ctx, err error, fallbackMessage string) error {
	switch {
	case errors.Is(err, gorm.ErrRecordNotFound):
		return utils.NotFoundResponse(c, "Operational Record")
	case errors.Is(err, ErrRecordLocked):
		return utils.ForbiddenResponse(c, "Authorized records cannot be modified")
	case errors.Is(err, ErrInvalidCutoffDate):
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid cutoff format, expected yyyy-mm-dd")
	case errors.Is(err, ErrInvalidExportSearch):
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Search query is too long")
	case errors.Is(err, ErrNoExportData):
		return utils.ErrorResponse(c, fiber.StatusNotFound, "No records found for export")
	case errors.Is(err, ErrPDFEngineUnavailable):
		return utils.ErrorResponse(c, fiber.StatusServiceUnavailable, "PDF engine is not available")
	default:
		return utils.InternalErrorResponse(c, fallbackMessage)
	}
}

func (h *Handler) GetRecord(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	branchID, _ := c.Locals("current_branch_id").(uint)
	// We need a GetRecordByID in service too, but serviceImpl just calls repository which already has it.
	// Wait, service implementation doesn't have GetRecordByID yet in the interface.
	// I'll use the repository directly if needed or update service.
	// Using service is better. I'll add GetByID to service.
	record, err := h.service.GetByID(c.UserContext(), id, branchID)
	if err != nil {
		return utils.NotFoundResponse(c, "Operational Record")
	}
	return utils.SuccessResponse(c, "Record retrieved", record)
}

func (h *Handler) ListOutstanding(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	q := c.Query("search", "")
	startDate := c.Query("start_date", "")
	endDate := c.Query("end_date", "")
	aging := c.Query("aging", "")
	page := c.QueryInt("page", 1)
	limit := c.QueryInt("limit", 100)

	list, total, err := h.service.ListOutstandingRecords(c.UserContext(), page, limit, q, branchID, startDate, endDate, aging)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to aggregate outstanding operational records")
	}

	pagination, err := utils.NewPagination(page, limit, total)
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, err.Error())
	}
	pagination.SetData(list)

	return utils.PaginatedSuccessResponse(c, "Success", list, pagination.GetMeta())
}

func (h *Handler) UpdateRecord(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	var data map[string]interface{}
	if err := c.BodyParser(&data); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid JSON payload")
	}

	data = middleware.SanitizeJSON(data)

	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	if err := h.service.UpdateRecord(c.UserContext(), id, data, branchID, role); err != nil {
		return mapPSOErrorToResponse(c, err, "Failed to update operational record")
	}

	return utils.SuccessResponse(c, "Operational record updated successfully", nil)
}

func (h *Handler) UpdateRemark(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	var body struct {
		Remark string `json:"remark" validate:"required,min=1,max=500"`
	}
	if err := c.BodyParser(&body); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid JSON data structure format")
	}

	middleware.SanitizeStruct(&body)

	// Use new detailed validation
	result := utils.ValidateStructDetailed(body)
	if !result.IsValid {
		return utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
	}

	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	if err := h.service.UpdateRemark(c.UserContext(), id, body.Remark, branchID, role); err != nil {
		return mapPSOErrorToResponse(c, err, "Failed to update operational remark")
	}
	return utils.SuccessResponse(c, "Operational remark synchronized successfully", nil)
}

func (h *Handler) VerifyItem(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	userID, _ := c.Locals("user_id").(uint)
	branchID, _ := c.Locals("current_branch_id").(uint)
	if err := h.service.Verify(c.UserContext(), id, branchID, userID); err != nil {
		return mapPSOErrorToResponse(c, err, "Failed to verify operational record")
	}
	return utils.SuccessResponse(c, "Operational node verified and authorized", nil)
}

func (h *Handler) BulkVerify(c *fiber.Ctx) error {
	ids, ok := parseBulkIDsPayload(c)
	if !ok {
		return nil
	}

	userID, _ := c.Locals("user_id").(uint)
	branchID, _ := c.Locals("current_branch_id").(uint)
	if err := h.service.BulkVerify(c.UserContext(), ids, branchID, userID); err != nil {
		return mapPSOErrorToResponse(c, err, "Failed to bulk verify operational records")
	}
	return utils.SuccessResponse(c, fmt.Sprintf("%d operational nodes successfully authorized", len(ids)), nil)
}

func (h *Handler) BulkDelete(c *fiber.Ctx) error {
	ids, ok := parseBulkIDsPayload(c)
	if !ok {
		return nil
	}

	branchID, _ := c.Locals("current_branch_id").(uint)
	deletedCount := 0
	for _, id := range ids {
		if err := h.service.Delete(c.UserContext(), id, branchID); err != nil {
			return mapPSOErrorToResponse(c, err, "Failed to bulk delete operational records")
		}
		deletedCount++
	}

	return utils.SuccessResponse(c, fmt.Sprintf("%d operational nodes successfully deleted", deletedCount), nil)
}

func (h *Handler) ImportPSO(c *fiber.Ctx) error {
	file, err := c.FormFile("file")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "No document packet received")
	}

	// Strict Validation: Extension
	ext := strings.ToLower(filepath.Ext(file.Filename))
	if ext != ".xlsx" && ext != ".xls" && ext != ".pdf" {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid file format. Only Excel or PDF files (.xlsx, .xls, .pdf) are allowed.")
	}

	// Strict Validation: MIME Type via Magic Bytes
	f, err := file.Open()
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusInternalServerError, "Failed to read file stream")
	}
	buffer := make([]byte, 512)
	n, readErr := f.Read(buffer)
	f.Close()
	if readErr != nil && readErr != io.EOF {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Failed to inspect file signature")
	}
	mimeType := http.DetectContentType(buffer[:n])

	// .xlsx files are detected as application/zip, .xls as application/octet-stream or similar compound obj
	if ext == ".pdf" {
		if !strings.Contains(mimeType, "application/pdf") {
			return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid magic byte signature detected")
		}
	} else if !strings.Contains(mimeType, "application/zip") && !strings.Contains(mimeType, "application/octet-stream") && !strings.Contains(mimeType, "application/vnd.ms-excel") {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid magic byte signature detected")
	}

	tempFile := filepath.Join(os.TempDir(), fmt.Sprintf("temp_pso_%d%s", time.Now().UnixNano(), ext))
	if err := c.SaveFile(file, tempFile); err != nil {
		return utils.InternalErrorResponse(c, "Failed to cache upload stream: "+err.Error())
	}
	defer os.Remove(tempFile)

	branchID, _ := c.Locals("current_branch_id").(uint)
	userID, _ := c.Locals("user_id").(uint)

	var jobID uint
	if h.job != nil {
		// Sanitize file.Filename to prevent XSS / Log injection in job list
		safeFilename := filepath.Base(file.Filename)
		safeFilename = strings.ReplaceAll(safeFilename, "\n", "")
		safeFilename = strings.ReplaceAll(safeFilename, "\r", "")
		safeFilename = strings.ReplaceAll(safeFilename, "<", "&lt;")
		safeFilename = strings.ReplaceAll(safeFilename, ">", "&gt;")
		safeFilename = strings.ReplaceAll(safeFilename, `"`, "&quot;")
		safeFilename = strings.ReplaceAll(safeFilename, `'`, "&#x27;")

		bgJob, _ := h.job.CreateJob(c.UserContext(), "IMPORT_PSO", "Importing PSO from "+safeFilename, 0, branchID, userID)
		if bgJob != nil {
			jobID = bgJob.ID
		}
	}

	summary, err := h.service.ImportExcel(c.UserContext(), tempFile, branchID, jobID)
	if err != nil {
		// Specific handling for unsupported/corrupted .xls files
		if errors.Is(err, ErrUnsupportedXLS) {
			utils.Log.Warn("Unsupported or corrupted .xls file", zap.Error(err), zap.String("file", file.Filename))
			return utils.ErrorResponse(c, fiber.StatusBadRequest, "File .xls tidak didukung atau rusak, gunakan format .xlsx")
		}
		utils.Log.Error("Import PO Status gagal", zap.Error(err), zap.String("file", file.Filename))
		return mapPSOErrorToResponse(c, err, "Failed to import operational records")
	}

	message := fmt.Sprintf(
		"Import selesai: %d data diproses, %d data baru, %d data diperbarui, %d data dilewati.",
		summary.Processed,
		summary.Inserted,
		summary.Updated,
		summary.Skipped,
	)
	return utils.SuccessResponse(c, message, summary)
}

func (h *Handler) ExportExcel(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	search := c.Query("search", "")
	cutoff := c.Query("cutoff", "")
	buf, err := h.service.ExportExcel(c.UserContext(), search, cutoff, branchID)
	if err != nil {
		utils.Log.Warn("PO excel export failed", zap.Error(err), zap.Uint("branch_id", branchID))
		return mapPSOErrorToResponse(c, err, "Failed to compile dataset")
	}

	c.Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	c.Set("Content-Disposition", `attachment; filename="PO-Status-Intelligence.xlsx"`)
	return c.Send(buf)
}

func (h *Handler) ExportPdf(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	userID, _ := c.Locals("user_id").(uint)
	search := c.Query("search", "")
	cutoff := c.Query("cutoff", "")
	fileName := fmt.Sprintf("PO-Status-Intelligence-%d.pdf", time.Now().Unix())

	payloadData := map[string]string{
		"module":    "pso",
		"search":    search,
		"cutoff":    cutoff,
		"file_name": fileName,
	}
	payloadBytes, err := json.Marshal(payloadData)
	if err != nil {
		utils.Log.Error("Failed to marshal export pdf payload", zap.Error(err))
		return utils.InternalErrorResponse(c, "Failed to enqueue export job")
	}

	job, err := h.job.CreateJobWithPayload(c.UserContext(), "EXPORT_PDF", "Generate PO status PDF", string(payloadBytes), 1, branchID, userID)
	if err != nil {
		utils.Log.Error("Failed to create export pdf job", zap.Error(err), zap.Uint("branch_id", branchID))
		return utils.InternalErrorResponse(c, "Failed to enqueue export job")
	}

	return utils.SuccessResponse(c, "Export job created", fiber.Map{
		"job_id":     job.ID,
		"status":     job.Status,
		"result_url": fmt.Sprintf("/api/jobs/%d/download", job.ID),
	})
}
func (h *Handler) DeleteRecord(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	branchID, _ := c.Locals("current_branch_id").(uint)
	if err := h.service.Delete(c.UserContext(), id, branchID); err != nil {
		return mapPSOErrorToResponse(c, err, "Failed to delete operational record")
	}
	return utils.SuccessResponse(c, "Operational record permanently deleted", nil)
}

func (h *Handler) RegisterRoutes(api fiber.Router, protected fiber.Router, db *gorm.DB, cfg *config.Config) {
	protected.Get("/pso", middleware.ViewExportRequired("po_status"), h.ListOutstanding)
	protected.Get("/outstanding", middleware.ViewExportRequired("po_status"), h.ListOutstanding)
	protected.Get("/pso/:id", middleware.ViewExportRequired("po_status"), h.GetRecord)
	protected.Post("/pso/:id/verify", middleware.ViewAuthorizeImportExportRequired("po_status"), h.VerifyItem)
	protected.Post("/po/:id/verify", middleware.ViewAuthorizeImportExportRequired("po_status"), h.VerifyItem)
	protected.Post("/pso/bulk-verify", middleware.ViewAuthorizeImportExportRequired("po_status"), middleware.BulkVerifyLimiter(), h.BulkVerify)
	protected.Delete("/pso/bulk-delete", middleware.SuperadminRequired(), middleware.BulkVerifyLimiter(), h.BulkDelete)
	protected.Put("/pso/:id", middleware.ViewAuthorizeImportExportRequired("po_status"), h.UpdateRecord)
	protected.Put("/docs/:id", middleware.ViewAuthorizeImportExportRequired("po_status"), h.UpdateRemark)
	protected.Post("/import/po-status", middleware.ViewAuthorizeImportExportRequired("po_status"), middleware.ImportLimiter(), h.ImportPSO)
	protected.Get("/export/po/excel", middleware.ViewExportRequired("po_status"), middleware.ExportRateLimitMiddleware(), h.ExportExcel)
	protected.Get("/export/po/pdf", middleware.ViewExportRequired("po_status"), middleware.ExportRateLimitMiddleware(), h.ExportPdf)
	protected.Delete("/pso/:id", middleware.SuperadminRequired(), h.DeleteRecord)
}
