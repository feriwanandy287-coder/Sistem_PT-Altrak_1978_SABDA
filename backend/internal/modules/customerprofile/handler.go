package customerprofile

import (
	"errors"
	"fmt"
	"strings"
	"system-sabda/internal/config"
	"system-sabda/internal/domain"
	"system-sabda/internal/middleware"
	"system-sabda/pkg/utils"
	"time"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

type Handler struct {
	service CustomerProfileService
}

func NewHandler(s CustomerProfileService) *Handler {
	return &Handler{service: s}
}

func (h *Handler) SaveProfile(c *fiber.Ctx) error {
	var body domain.CustomerProfile
	if err := c.BodyParser(&body); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid JSON format")
	}

	middleware.SanitizeStruct(&body)
	normalizeCustomerProfilePayload(&body)

	mode := strings.ToLower(strings.TrimSpace(c.Query("mode", "locked")))
	if mode == "completed" {
		mode = "locked"
	}

	if normalizedStatus := strings.ToLower(strings.TrimSpace(body.Status)); normalizedStatus == "completed" {
		body.Status = "locked"
	} else if normalizedStatus == "" {
		body.Status = mode
	}

	// Use new detailed validation for both draft and locked saves so blank names
	// never reach the database and violate the unique customer_name constraint.
	result := utils.ValidateStructDetailed(body)
	if !result.IsValid {
		// Log a sanitized summary instead of echoing the submitted customer data.
		fmt.Printf("[customer-profile] Validation failed for customer=%q\n", strings.TrimSpace(body.CustomerName))
		return utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
	}

	if c.Params("id") != "" {
		id, err := utils.ParseParamID(c, "id")
		if err != nil {
			return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
		}
		body.ID = id
	}

	// ✅ PERBAIKAN: Safe locals extraction dengan explicit validation
	branchID := middleware.GetLocalUint(c, "current_branch_id")
	role := middleware.GetLocalString(c, "role")

	var err error
	if mode == "draft" {
		err = h.service.SaveDraft(c.UserContext(), &body, branchID, role)
	} else {
		err = h.service.SaveLocked(c.UserContext(), &body, branchID, role)
	}

	if err != nil {
		if errors.Is(err, errCustomerProfileNameRequired) {
			return utils.ErrorResponse(c, fiber.StatusBadRequest, "Customer Name is required")
		}
		if errors.Is(err, errCustomerProfileNameConflict) {
			return utils.ConflictResponse(c, "Customer Profile dengan nama yang sama sudah ada")
		}
		fmt.Printf("[customer-profile] unexpected save error: %v\n", err)
		return utils.InternalErrorResponse(c, "Gagal memproses Customer Profile")
	}
	return utils.SuccessResponse(c, "Customer Profile synchronization complete", body)
}

func (h *Handler) GetProfile(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	// ✅ PERBAIKAN: Safe locals extraction dengan explicit validation
	branchID := middleware.GetLocalUint(c, "current_branch_id")
	role := middleware.GetLocalString(c, "role")

	doc, err := h.service.GetProfile(c.UserContext(), id, branchID, role)
	if err != nil {
		return utils.NotFoundResponse(c, "Customer record")
	}
	return utils.SuccessResponse(c, "Customer Profile localized successfully", doc)
}

func (h *Handler) DeleteProfile(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	// ✅ PERBAIKAN: Safe locals extraction dengan explicit validation
	branchID := middleware.GetLocalUint(c, "current_branch_id")
	role := middleware.GetLocalString(c, "role")
	userID := middleware.GetLocalUint(c, "user_id")
	username := middleware.GetLocalString(c, "username")

	if err := h.service.DeleteProfile(c.UserContext(), id, branchID, role, userID, username); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return utils.NotFoundResponse(c, "Customer record")
		}
		return utils.InternalErrorResponse(c, "Failed to purge customer profile")
	}
	return utils.SuccessResponse(c, "Profile purged successfully", nil)
}

func (h *Handler) ListProfiles(c *fiber.Ctx) error {
	page := c.QueryInt("page", 1)
	limit := c.QueryInt("limit", 10)
	search := c.Query("search", "")
	tab := c.Query("tab", "all")

	// ✅ PERBAIKAN: Safe locals extraction dengan explicit validation
	branchID := middleware.GetLocalUint(c, "current_branch_id")
	role := middleware.GetLocalString(c, "role")

	profiles, total, err := h.service.ListProfiles(c.UserContext(), page, limit, search, tab, branchID, role)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to load profiles")
	}

	// Ensure total is non-negative to avoid pagination error 400
	if total < 0 {
		total = 0
	}

	pagination, err := utils.NewPagination(page, limit, total)
	if err != nil {
		// Fallback to basic pagination if utility fails
		return utils.PaginatedSuccessResponse(c, "List Customer Profile (fallback)", profiles, fiber.Map{
			"page":       page,
			"limit":      limit,
			"total_rows": total,
		})
	}
	pagination.SetData(profiles)

	return utils.PaginatedSuccessResponse(c, "List Customer Profile", profiles, pagination.GetMeta())
}

// ExportExcel exports customer profiles to Excel format
func (h *Handler) ExportExcel(c *fiber.Ctx) error {
	page := c.QueryInt("page", 1)
	limit := c.QueryInt("limit", 10)
	search := c.Query("search", "")
	tab := c.Query("tab", "all")
	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)

	profiles, _, err := h.service.ListProfiles(c.UserContext(), page, limit, search, tab, branchID, role)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to load profiles")
	}

	buf, err := h.service.ExportToExcel(c.UserContext(), profiles)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to generate Excel: "+err.Error())
	}

	c.Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	c.Set("Content-Disposition", fmt.Sprintf("attachment; filename=Customer-Profiles-%s.xlsx", time.Now().Format("20060102")))
	return c.Send(buf)
}

// ExportPDF exports customer profiles to PDF format
func (h *Handler) ExportPDF(c *fiber.Ctx) error {
	page := c.QueryInt("page", 1)
	limit := c.QueryInt("limit", 10)
	search := c.Query("search", "")
	tab := c.Query("tab", "all")
	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)

	profiles, _, err := h.service.ListProfiles(c.UserContext(), page, limit, search, tab, branchID, role)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to load profiles")
	}

	buf, err := h.service.ExportToPDF(c.UserContext(), profiles)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to generate PDF: "+err.Error())
	}

	c.Set("Content-Type", "application/pdf")
	c.Set("Content-Disposition", fmt.Sprintf("attachment; filename=Customer-Profiles-%s.pdf", time.Now().Format("20060102")))
	return c.Send(buf)
}

func (h *Handler) RegisterRoutes(api fiber.Router, protected fiber.Router, db *gorm.DB, cfg *config.Config) {
	protected.Post("/customer-profile", middleware.CreateEditModuleRequired("customer-profile"), h.SaveProfile)
	protected.Put("/customer-profile/:id", middleware.CreateEditModuleRequired("customer-profile"), h.SaveProfile)
	protected.Get("/customer-profile", middleware.ViewExportRequired("customer_profile"), h.ListProfiles)
	protected.Get("/customer-profile/export/excel", middleware.ViewExportRequired("customer_profile"), middleware.ExportRateLimitMiddleware(), h.ExportExcel)
	protected.Get("/customer-profile/export/pdf", middleware.ViewExportRequired("customer_profile"), middleware.ExportRateLimitMiddleware(), h.ExportPDF)
	protected.Get("/customer-profile/:id", middleware.ViewExportRequired("customer_profile"), h.GetProfile)
	protected.Delete("/customer-profile/:id", middleware.SuperadminRequired(), h.DeleteProfile)
}
