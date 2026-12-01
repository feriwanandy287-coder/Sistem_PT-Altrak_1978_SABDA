package sr

import (
	"context"
	"fmt"
	"io"
	"sort"
	"strings"
	"system-sabda/internal/domain"
	setModule "system-sabda/internal/modules/setting"
	"system-sabda/pkg/utils"
	"time"

	"github.com/xuri/excelize/v2"
)

type SRService interface {
	CreateAuthorization(ctx context.Context, sr *domain.ServiceRequisition, branchID uint) error
	UpdateAuthorization(ctx context.Context, sr *domain.ServiceRequisition, branchID uint, role string) error
	GetSR(ctx context.Context, id uint, branchID uint, role string) (*domain.ServiceRequisition, error)
	ListSRs(ctx context.Context, branchID uint, role string) ([]domain.ServiceRequisition, error)
	ExportSRToExcel(ctx context.Context, branchID uint, role string, tab string, search string) (io.Reader, error)
	GeneratePDF(ctx context.Context, id uint, branchID uint, role string) ([]byte, string, error)
	DeleteSR(ctx context.Context, id uint, branchID uint, role string) error
}

type serviceImpl struct {
	repo    SRRepository
	pdf     *utils.PdfGenerator
	setting setModule.SettingService
}

func NewService(repo SRRepository, pdf *utils.PdfGenerator, setting ...setModule.SettingService) SRService {
	var resolvedSetting setModule.SettingService
	if len(setting) > 0 {
		resolvedSetting = setting[0]
	}

	return &serviceImpl{repo: repo, pdf: pdf, setting: resolvedSetting}
}

func (s *serviceImpl) getSettingValue(ctx context.Context, key string) (string, error) {
	if s.setting == nil {
		return "", fmt.Errorf("setting service is nil")
	}
	return s.setting.Get(ctx, key)
}

func (s *serviceImpl) CreateAuthorization(ctx context.Context, sr *domain.ServiceRequisition, branchID uint) error {
	now := time.Now()
	nextSeq, err := s.repo.GetNextSequence(ctx, "ISR-BJM", now.Year(), int(now.Month()))
	if err != nil {
		return fmt.Errorf("failed to generate requisition sequence: %w", err)
	}
	sr.Ref = utils.GenerateDocRef("{INC}/ISR-BJM/{ROM}/{YY}", nextSeq, now)
	sr.Date = now
	if sr.To == "" {
		if val, err := s.getSettingValue(ctx, "memo_sr_default_to"); err == nil && val != "" {
			sr.To = val
		} else {
			sr.To = "Service Operations – PT.A Banjarmasin Hub"
		}
	}
	if sr.From == "" {
		if val, err := s.getSettingValue(ctx, "memo_sr_default_from"); err == nil && val != "" {
			sr.From = val
		} else {
			sr.From = "Inventory Assets – PT.A Banjarmasin Hub"
		}
	}
	sr.Status = "draft"
	sr.BranchID = branchID

	return s.repo.Create(ctx, sr)
}

func (s *serviceImpl) UpdateAuthorization(ctx context.Context, sr *domain.ServiceRequisition, branchID uint, role string) error {
	if sr.ID == 0 {
		return fmt.Errorf("invalid service requisition id")
	}
	if sr.Status == "" {
		sr.Status = "draft"
	} else {
		sr.Status = utils.NormalizeStatus("sr", sr.Status)
	}
	return s.repo.Update(ctx, sr, branchID, role)
}

func (s *serviceImpl) GetSR(ctx context.Context, id uint, branchID uint, role string) (*domain.ServiceRequisition, error) {
	return s.repo.GetByID(ctx, id, branchID, role)
}

func (s *serviceImpl) ListSRs(ctx context.Context, branchID uint, role string) ([]domain.ServiceRequisition, error) {
	return s.repo.List(ctx, branchID, role)
}

func normalizeSRTab(tab string) string {
	switch strings.ToLower(strings.TrimSpace(tab)) {
	case "draft":
		return "draft"
	case "completed":
		return "completed"
	case "verified":
		return "completed"
	default:
		return "all"
	}
}

func normalizeSRStatus(status string) string {
	return utils.NormalizeStatus("sr", status)
}

func matchesSRTab(status string, tab string) bool {
	status = normalizeSRStatus(status)

	switch tab {
	case "draft":
		return status == "" || status == "draft"
	case "completed":
		return status == "submitted" || status == "approved" || status == "archived"
	default:
		return true
	}
}

func matchesSRSearch(sr domain.ServiceRequisition, keyword string) bool {
	if keyword == "" {
		return true
	}

	needle := strings.ToLower(strings.TrimSpace(keyword))
	if needle == "" {
		return true
	}

	fields := []string{
		sr.Ref,
		sr.Customer,
		sr.Description,
		sr.ChargeTo,
		sr.Status,
		sr.Date.Format("2006-01-02"),
		fmt.Sprintf("%d", sr.ID),
	}

	for _, field := range fields {
		if strings.Contains(strings.ToLower(field), needle) {
			return true
		}
	}

	return false
}

func (s *serviceImpl) ExportSRToExcel(ctx context.Context, branchID uint, role string, tab string, search string) (io.Reader, error) {
	srs, err := s.repo.List(ctx, branchID, role)
	if err != nil {
		return nil, err
	}

	normalizedTab := normalizeSRTab(tab)
	filtered := make([]domain.ServiceRequisition, 0, len(srs))
	for _, sr := range srs {
		if !matchesSRTab(sr.Status, normalizedTab) {
			continue
		}

		if !matchesSRSearch(sr, search) {
			continue
		}

		filtered = append(filtered, sr)
	}

	sort.SliceStable(filtered, func(i, j int) bool {
		return filtered[i].Date.After(filtered[j].Date)
	})

	f := excelize.NewFile()
	defer f.Close()

	sheet := "Service_Requisition"
	index, _ := f.NewSheet(sheet)
	f.SetActiveSheet(index)
	f.DeleteSheet("Sheet1")

	headers := []string{"No", "Date", "No Dokumen", "Customer", "Category", "Remark"}
	for i, h := range headers {
		cell, _ := excelize.CoordinatesToCellName(i+1, 1)
		f.SetCellValue(sheet, cell, h)
	}

	rowIdx := 2
	for index, sr := range filtered {
		displayDate := "-"
		if !sr.Date.IsZero() {
			displayDate = sr.Date.Format("02/01/2006")
		}

		docNo := strings.TrimSpace(sr.Ref)
		if docNo == "" {
			fallbackDate := sr.Date
			if fallbackDate.IsZero() {
				fallbackDate = time.Now()
			}
			docNo = fmt.Sprintf("%03d/ISR-BJM/%s/%d", sr.ID, utils.GetRomanMonth(int(fallbackDate.Month())), fallbackDate.Year())
		}

		remark := strings.TrimSpace(sr.Description)
		if remark == "" {
			remark = strings.TrimSpace(sr.ChargeTo)
		}
		if remark == "" {
			remark = "-"
		}

		f.SetCellValue(sheet, fmt.Sprintf("A%d", rowIdx), fmt.Sprintf("%03d", index+1))
		f.SetCellValue(sheet, fmt.Sprintf("B%d", rowIdx), displayDate)
		f.SetCellValue(sheet, fmt.Sprintf("C%d", rowIdx), docNo)
		f.SetCellValue(sheet, fmt.Sprintf("D%d", rowIdx), sr.Customer)
		f.SetCellValue(sheet, fmt.Sprintf("E%d", rowIdx), "INTERNAL SERVICE REQUISITION")
		f.SetCellValue(sheet, fmt.Sprintf("F%d", rowIdx), remark)
		rowIdx++
	}

	return f.WriteToBuffer()
}

func (s *serviceImpl) GeneratePDF(ctx context.Context, id uint, branchID uint, role string) ([]byte, string, error) {
	sr, err := s.repo.GetByID(ctx, id, branchID, role)
	if err != nil {
		return nil, "", err
	}

	if sr.Checklist == nil {
		sr.Checklist = &domain.ServiceRequisitionChecklist{}
	}
	if sr.Equipments == nil {
		sr.Equipments = []domain.ServiceRequisitionEquipment{}
	}

	dateStr := sr.Date.Format("02 January 2006")

	var eq1, eq2 []domain.ServiceRequisitionEquipment
	for _, eq := range sr.Equipments {
		if eq.TableBlock == 2 {
			eq2 = append(eq2, eq)
		} else {
			eq1 = append(eq1, eq)
		}
	}
	sr.Equipments = eq1

	data := map[string]interface{}{
		"Header": map[string]interface{}{
			"Title":    "INTERNAL SERVICE REQUISITION",
			"Subtitle": "Inventory Assets – Spareparts Division",
			"Ref":      sr.Ref,
		},
		"SR":      sr,
		"DateStr": dateStr,
	}

	if len(eq2) > 0 {
		data["SR2"] = map[string]interface{}{"Equipments": eq2}
	}

	helper := utils.NewExportHelper(s.pdf, s.setting)
	buf, err := helper.GenerateStandardPDF("isf/service_requisition_pdf.html", data)
	if err != nil {
		return nil, "", err
	}

	return buf, sr.Ref, nil
}

func (s *serviceImpl) DeleteSR(ctx context.Context, id uint, branchID uint, role string) error {
	return s.repo.Delete(ctx, id, branchID, role)
}
