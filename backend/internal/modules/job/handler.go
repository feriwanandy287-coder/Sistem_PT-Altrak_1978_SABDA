package job

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"gorm.io/gorm"
	"github.com/gofiber/fiber/v2"
	"system-sabda/internal/config"
	"system-sabda/internal/middleware"
	"system-sabda/pkg/utils"
)

type Handler struct {
	service JobService
}

func NewHandler(s JobService) *Handler {
	return &Handler{service: s}
}

func (h *Handler) GetActiveJobs(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	jobs, err := h.service.GetActiveJobs(c.UserContext(), branchID)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to retrieve active intelligence tasks")
	}
	return utils.SuccessResponse(c, "Active background tasks synchronized", jobs)
}

func (h *Handler) ListHistoricalJobs(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	page := c.QueryInt("page", 1)
	limit := c.QueryInt("limit", 20)

	jobs, total, err := h.service.ListJobs(c.UserContext(), page, limit, branchID)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to aggregate task history")
	}

	pagination, _ := utils.NewPagination(page, limit, total)
	pagination.SetData(jobs)

	return utils.PaginatedSuccessResponse(c, "Intelligence Task Ledger", jobs, pagination.GetMeta())
}

func (h *Handler) DownloadJobFile(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	job, err := h.service.GetJobByID(c.UserContext(), id)
	if err != nil {
		return utils.NotFoundResponse(c, "Job")
	}

	role, _ := c.Locals("current_role").(string)
	branchID, _ := c.Locals("current_branch_id").(uint)

	if role != "superadmin" && job.BranchID != branchID {
		return utils.ErrorResponse(c, fiber.StatusForbidden, "You do not have permission to download this file")
	}

	if job.Status != "COMPLETED" {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Job has not completed yet")
	}

	var ext string
	var contentType string
	switch job.JobType {
	case "EXPORT_EXCEL":
		ext = ".xlsx"
		contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
	case "EXPORT_PDF":
		ext = ".pdf"
		contentType = "application/pdf"
	default:
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Job type does not support file download")
	}

	filePath := job.ResultPath
	if strings.TrimSpace(filePath) == "" {
		filePath = filepath.Join("./backups/exports", fmt.Sprintf("job_%d%s", job.ID, ext))
	}
	if _, err := os.Stat(filePath); err != nil {
		return utils.NotFoundResponse(c, "Export file")
	}

	c.Set("Content-Type", contentType)
	c.Set("Content-Disposition", fmt.Sprintf(`attachment; filename="Export-%s%s"`, job.JobType, ext))
	return c.SendFile(filePath)
}

func (h *Handler) RegisterRoutes(api fiber.Router, protected fiber.Router, db *gorm.DB, cfg *config.Config) {
	protected.Get("/jobs", middleware.ViewExportRequired("audit_logs"), h.GetActiveJobs)
	protected.Get("/jobs/history", middleware.ViewExportRequired("audit_logs"), h.ListHistoricalJobs)
	protected.Get("/jobs/:id/download", middleware.ViewExportRequired("audit_logs"), h.DownloadJobFile)
}
