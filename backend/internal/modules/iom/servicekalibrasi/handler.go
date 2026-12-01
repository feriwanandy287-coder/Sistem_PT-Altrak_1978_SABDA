package servicekalibrasi

import (
	"gorm.io/gorm"
	"system-sabda/internal/config"
	"fmt"
	"strconv"
	"strings"
	"system-sabda/internal/domain"
	"system-sabda/internal/dto"
	"system-sabda/internal/middleware"
	"system-sabda/pkg/utils"

	"github.com/gofiber/fiber/v2"
)

type Handler struct {
	service ServiceKalibrasiService
}

func NewHandler(s ServiceKalibrasiService) *Handler {
	return &Handler{service: s}
}

func (h *Handler) CreateServiceKalibrasi(c *fiber.Ctx) error {
	var req dto.MemoServiceKalibrasiRequest
	if err := c.BodyParser(&req); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid requisition data structure format")
	}

	middleware.SanitizeStruct(&req)

	result := utils.ValidateStructDetailed(req)
	if !result.IsValid {
		return utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
	}

	kalibrasi := buildMemoServiceKalibrasi(req)

	branchID, _ := c.Locals("current_branch_id").(uint)
	if err := h.service.CreateAuthorization(c.UserContext(), &kalibrasi, branchID); err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}
	return utils.SuccessResponse(c, "Service Kalibrasi synchronized successfully", kalibrasi)
}

func (h *Handler) UpdateServiceKalibrasi(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	var req dto.MemoServiceKalibrasiRequest
	if err := c.BodyParser(&req); err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid requisition data structure format")
	}

	middleware.SanitizeStruct(&req)

	result := utils.ValidateStructDetailed(req)
	if !result.IsValid {
		return utils.ValidationErrorResponse(c, "Validation failed", result.Errors)
	}

	kalibrasi := buildMemoServiceKalibrasi(req)
	kalibrasi.ID = id

	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	if err := h.service.UpdateAuthorization(c.UserContext(), &kalibrasi, branchID, role); err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}
	return utils.SuccessResponse(c, "Service Kalibrasi updated successfully", kalibrasi)
}

func (h *Handler) ListServiceKalibrasi(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	list, err := h.service.ListServiceKalibrasi(c.UserContext(), branchID, role)
	if err != nil {
		return utils.InternalErrorResponse(c, "Failed to load SR list")
	}
	return utils.SuccessResponse(c, "OK", list)
}

func (h *Handler) GetServiceKalibrasi(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	kalibrasi, err := h.service.GetServiceKalibrasi(c.UserContext(), id, branchID, role)
	if err != nil {
		return utils.NotFoundResponse(c, "Service Kalibrasi")
	}
	return utils.SuccessResponse(c, "Service Kalibrasi localized successfully", kalibrasi)
}

func (h *Handler) ExportExcel(c *fiber.Ctx) error {
	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)

	tab := utils.NormalizeTab("servicekalibrasi", c.Query("tab", "all"), "all")
	if tab != "all" && tab != "draft" && tab != "completed" {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid tab filter. Allowed values: all, draft, completed (or verified alias)")
	}

	search := strings.TrimSpace(c.Query("search", ""))

	reader, err := h.service.ExportSRToExcel(c.UserContext(), branchID, role, tab, search)
	if err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}

	c.Set("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	c.Set("Content-Disposition", "attachment; filename=Service_Kalibrasi_List.xlsx")
	return c.SendStream(reader)
}

func (h *Handler) DownloadExport(c *fiber.Ctx) error {
	idRaw := strings.TrimSpace(c.Query("id"))
	if idRaw == "" {
		idRaw = strings.TrimSpace(c.Params("id"))
	}
	if idRaw == "" {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}

	parsedID, err := strconv.ParseUint(idRaw, 10, 32)
	if err != nil || parsedID == 0 {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	id := uint(parsedID)

	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	buf, ref, err := h.service.GeneratePDF(c.UserContext(), id, branchID, role)
	if err != nil {
		return utils.InternalErrorResponse(c, err.Error())
	}

	c.Set("Content-Type", "application/pdf")
	c.Set("Content-Disposition", fmt.Sprintf("attachment; filename=REQ-%s.pdf", ref))
	return c.Send(buf)
}

func (h *Handler) DeleteServiceKalibrasi(c *fiber.Ctx) error {
	id, err := utils.ParseParamID(c, "id")
	if err != nil {
		return utils.ErrorResponse(c, fiber.StatusBadRequest, "Invalid ID parameter")
	}
	branchID, _ := c.Locals("current_branch_id").(uint)
	role, _ := c.Locals("role").(string)
	if err := h.service.DeleteServiceKalibrasi(c.UserContext(), id, branchID, role); err != nil {
		return utils.InternalErrorResponse(c, "Failed to purge service requisition")
	}
	return utils.SuccessResponse(c, "Service Kalibrasi purged successfully", nil)
}

func buildMemoServiceKalibrasi(req dto.MemoServiceKalibrasiRequest) domain.MemoServiceKalibrasi {
	return domain.MemoServiceKalibrasi{
		DocumentHeader: domain.DocumentHeader{
			ChargeTo:          req.ChargeTo,
			CC:                req.CC,
			Customer:          req.Customer,
			EquipmentLocation: req.EquipmentLocation,
			SalesAgreementNo:  req.SalesAgreementNo,
			Description:       req.Description,
			Status:            req.Status,
			To:                req.To,
			From:              req.From,
		},
		EngineUnit:    req.EngineUnit,
		ESNNumber:     req.ESNNumber,
		ComponentName: req.ComponentName,
		SpvName:       req.SpvName,
		SpvPosition:   req.SpvPosition,
		Subject:       req.Subject,
		Checklist:     buildMemoServiceKalibrasiChecklist(req.Checklist),
		Equipments:    buildMemoServiceKalibrasiEquipments(req.Equipments),
	}
}

func buildMemoServiceKalibrasiChecklist(req *dto.MemoServiceKalibrasiChecklistRequest) *domain.MemoServiceKalibrasiChecklist {
	if req == nil {
		return nil
	}

	return &domain.MemoServiceKalibrasiChecklist{
		ChecklistFields: domain.ChecklistFields{
			PreDeliveryCheck:    req.PreDeliveryCheck,
			DeliveryCheck:       req.DeliveryCheck,
			PeriodicMaintenance: req.PeriodicMaintenance,
			Repair:              req.Repair,
			Assemble:            req.Assemble,
			Recondition:         req.Recondition,
			Training:            req.Training,
			Other:               req.Other,
			Unit:                req.Unit,
			PanelCabel:          req.PanelCabel,
			FuelTank:            req.FuelTank,
			ExhaustSystem:       req.ExhaustSystem,
			FrontAttachment:     req.FrontAttachment,
			RearAttachment:      req.RearAttachment,
			Manuals:             req.Manuals,
			Others:              req.Others,
		},
	}
}

func buildMemoServiceKalibrasiEquipments(req []dto.MemoServiceKalibrasiEquipmentRequest) []domain.MemoServiceKalibrasiEquipment {
	if len(req) == 0 {
		return nil
	}

	equipments := make([]domain.MemoServiceKalibrasiEquipment, 0, len(req))
	for _, item := range req {
		equipments = append(equipments, domain.MemoServiceKalibrasiEquipment{
			EquipmentFields: domain.EquipmentFields{
				No:           item.No,
				Brand:        item.Brand,
				Model:        item.Model,
				SerialNumber: item.SerialNumber,
				Qty:          item.Qty,
				MHPNo:        item.MHPNo,
				TableBlock:   item.TableBlock,
			},
		})
	}

	return equipments
}

func (h *Handler) RegisterRoutes(api fiber.Router, protected fiber.Router, db *gorm.DB, cfg *config.Config) {
	protected.Post("/service-kalibrasi", middleware.CreateEditModuleRequired("iom"), h.CreateServiceKalibrasi)
	protected.Put("/service-kalibrasi/:id", middleware.CreateEditModuleRequired("iom"), h.UpdateServiceKalibrasi)
	protected.Get("/service-kalibrasi", middleware.ViewExportRequired("iom_management"), h.ListServiceKalibrasi)
	protected.Get("/service-kalibrasi/export", middleware.ViewExportRequired("iom_management"), middleware.ExportRateLimitMiddleware(), h.ExportExcel)
	protected.Get("/service-kalibrasi/download", middleware.ViewExportRequired("iom_management"), middleware.ExportRateLimitMiddleware(), h.DownloadExport)
	protected.Get("/service-kalibrasi/:id", middleware.ViewExportRequired("iom_management"), h.GetServiceKalibrasi)
	protected.Delete("/service-kalibrasi/:id", middleware.SuperadminRequired(), h.DeleteServiceKalibrasi)
}
