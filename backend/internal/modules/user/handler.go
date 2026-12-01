package user

import (
	"system-sabda/internal/config"
	"system-sabda/internal/domain"
	"system-sabda/internal/dto"
	"system-sabda/internal/middleware"
	"system-sabda/pkg/utils"

	"gorm.io/gorm"

	"github.com/gofiber/fiber/v2"
)

type Handler struct {
	service UserService
}

func NewHandler(s UserService) *Handler {
	return &Handler{service: s}
}

func (h *Handler) List(c *fiber.Ctx) error {
	users, err := h.service.List(c.UserContext())
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to aggregate authorized personnel registry")
	}
	return utils.SuccessResponse(c, "Success", users)
}

func (h *Handler) Create(c *fiber.Ctx) error {
	var req dto.UserCreateRequest
	if err := c.BodyParser(&req); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid JSON data structure format")
	}

	middleware.SanitizeStruct(&req)

	// Use new detailed validation
	result := utils.ValidateStructDetailed(req)
	if !result.IsValid {
		return utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
	}

	user := domain.User{
		FullName:     req.FullName,
		Username:     req.Username,
		PasswordHash: req.Password, // Service will hash it
		Role:         req.Role,
		IsActive:     true,
		BranchID:     req.BranchID,
	}
	if req.IsActive != nil {
		user.IsActive = *req.IsActive
	}

	// ✅ PERBAIKAN: Safe branch ID extraction dengan explicit validation
	if user.BranchID == 0 {
		currentBranchID := middleware.GetLocalUint(c, "branch_id")
		if currentBranchID > 0 {
			user.BranchID = currentBranchID
		} else {
			user.BranchID = 1
		}
	}

	if err := h.service.Create(c.UserContext(), &user, c.IP(), c.Get("User-Agent")); err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}

	user.PasswordHash = ""
	return utils.SuccessResponse(c, "Personnel credentials successfully initialized", user)
}

func (h *Handler) Update(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	var req dto.UserUpdateRequest
	if err := c.BodyParser(&req); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid JSON data structure format")
	}

	middleware.SanitizeStruct(&req)

	// Use new detailed validation
	result := utils.ValidateStructDetailed(req)
	if !result.IsValid {
		return utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
	}

	user := domain.User{
		BaseModel: domain.BaseModel{ID: id},
		FullName:  req.FullName,
		Username:  req.Username,
		Role:      req.Role,
		BranchID:  req.BranchID,
	}

	// ✅ PERBAIKAN: Safe branch ID extraction dengan explicit validation
	if user.BranchID == 0 {
		currentBranchID := middleware.GetLocalUint(c, "branch_id")
		if currentBranchID > 0 {
			user.BranchID = currentBranchID
		}
	}

	user.PasswordHash = req.Password

	if err := h.service.Update(c.UserContext(), &user, req.IsActive, c.IP(), c.Get("User-Agent")); err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}

	return utils.SuccessResponse(c, "Personnel profile successfully updated in matrix", nil)
}

func (h *Handler) Delete(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	// ✅ PERBAIKAN: Safe user ID extraction dengan explicit validation
	actorID := middleware.GetLocalUint(c, "user_id")
	if actorID == 0 {
		return utils.InternalErrorResponse(c, "User context missing - auth middleware may not be applied")
	}

	if actorID == id {
		return utils.ErrorResponse(c, fiber.StatusForbidden, "Akun aktif tidak dapat menghapus dirinya sendiri")
	}

	if err := h.service.Delete(c.UserContext(), id, actorID, c.IP(), c.Get("User-Agent")); err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}

	return utils.SuccessResponse(c, "Personnel profile removed from authorization matrix", nil)
}

func (h *Handler) RegisterRoutes(api fiber.Router, protected fiber.Router, db *gorm.DB, cfg *config.Config) {
	protected.Get("/admin/users", middleware.SuperadminRequired(), h.List)
	protected.Post("/admin/users", middleware.SuperadminRequired(), h.Create)
	protected.Put("/admin/users/:id", middleware.SuperadminRequired(), h.Update)
	protected.Delete("/admin/users/:id", middleware.SuperadminRequired(), h.Delete)
}
