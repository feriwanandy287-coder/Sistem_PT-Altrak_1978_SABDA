package servicekalibrasi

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

type ServiceKalibrasiService interface {
	CreateAuthorization(ctx context.Context, kalibrasi *domain.MemoServiceKalibrasi, branchID uint) error
	UpdateAuthorization(ctx context.Context, kalibrasi *domain.MemoServiceKalibrasi, branchID uint, role string) error
	GetServiceKalibrasi(ctx context.Context, id uint, branchID uint, role string) (*domain.MemoServiceKalibrasi, error)
	ListServiceKalibrasi(ctx context.Context, branchID uint, role string) ([]domain.MemoServiceKalibrasi, error)
	ExportSRToExcel(ctx context.Context, branchID uint, role string, tab string, search string) (io.Reader, error)
	GeneratePDF(ctx context.Context, id uint, branchID uint, role string) ([]byte, string, error)
	DeleteServiceKalibrasi(ctx context.Context, id uint, branchID uint, role string) error
}

type serviceImpl struct {
	repo    ServiceKalibrasiRepository
	pdf     *utils.PdfGenerator
	setting setModule.SettingService
}

func NewService(repo ServiceKalibrasiRepository, pdf *utils.PdfGenerator, setting ...setModule.SettingService) ServiceKalibrasiService {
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

func (s *serviceImpl) CreateAuthorization(ctx context.Context, kalibrasi *domain.MemoServiceKalibrasi, branchID uint) error {
	now := time.Now()
	nextSeq, err := s.repo.GetNextSequence(ctx, "MEMO_KALIBRASI", now.Year(), int(now.Month()))
	if err != nil {
		return fmt.Errorf("failed to generate requisition sequence: %w", err)
	}
	kalibrasi.Ref = utils.GenerateDocRef("{INC}/IOM-BJM/{ROM}/{YY}", nextSeq, now)
	kalibrasi.Date = now
	if kalibrasi.To == "" {
		if val, err := s.getSettingValue(ctx, "memo_kalibrasi_default_to"); err == nil && val != "" {
			kalibrasi.To = val
		} else {
			kalibrasi.To = "Service Dept – PT.A Banjarmasin"
		}
	}
	if kalibrasi.From == "" {
		if val, err := s.getSettingValue(ctx, "memo_kalibrasi_default_from"); err == nil && val != "" {
			kalibrasi.From = val
		} else {
			kalibrasi.From = "Parts Dept – PT.A Banjarmasin"
		}
	}
	kalibrasi.Status = "draft"
	kalibrasi.BranchID = branchID

	return s.repo.Create(ctx, kalibrasi)
}

func (s *serviceImpl) UpdateAuthorization(ctx context.Context, kalibrasi *domain.MemoServiceKalibrasi, branchID uint, role string) error {
	if kalibrasi.ID == 0 {
		return fmt.Errorf("invalid service requisition id")
	}
	if kalibrasi.Status == "" {
		kalibrasi.Status = "draft"
	} else {
		kalibrasi.Status = utils.NormalizeStatus("servicekalibrasi", kalibrasi.Status)
	}
	return s.repo.Update(ctx, kalibrasi, branchID, role)
}

func (s *serviceImpl) GetServiceKalibrasi(ctx context.Context, id uint, branchID uint, role string) (*domain.MemoServiceKalibrasi, error) {
	return s.repo.GetByID(ctx, id, branchID, role)
}

func (s *serviceImpl) ListServiceKalibrasi(ctx context.Context, branchID uint, role string) ([]domain.MemoServiceKalibrasi, error) {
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
	return utils.NormalizeStatus("servicekalibrasi", status)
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

func matchesSRSearch(kalibrasi domain.MemoServiceKalibrasi, keyword string) bool {
	if keyword == "" {
		return true
	}

	needle := strings.ToLower(strings.TrimSpace(keyword))
	if needle == "" {
		return true
	}

	fields := []string{
		kalibrasi.Ref,
		kalibrasi.Customer,
		kalibrasi.Description,
		kalibrasi.ChargeTo,
		kalibrasi.Status,
		kalibrasi.Date.Format("2006-01-02"),
		fmt.Sprintf("%d", kalibrasi.ID),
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
	filtered := make([]domain.MemoServiceKalibrasi, 0, len(srs))
	for _, kalibrasi := range srs {
		if !matchesSRTab(kalibrasi.Status, normalizedTab) {
			continue
		}

		if !matchesSRSearch(kalibrasi, search) {
			continue
		}

		filtered = append(filtered, kalibrasi)
	}

	sort.SliceStable(filtered, func(i, j int) bool {
		return filtered[i].Date.After(filtered[j].Date)
	})

	f := excelize.NewFile()
	defer f.Close()

	sheet := "Service Requisition"
	index, _ := f.NewSheet(sheet)
	f.SetActiveSheet(index)
	f.DeleteSheet("Sheet1")

	headers := []string{"No", "Date", "No Dokumen", "Customer", "Category", "Remark"}
	headerStyle, _ := f.NewStyle(&excelize.Style{
		Font:      &excelize.Font{Bold: true, Size: 11, Color: "#FFFFFF"},
		Fill:      excelize.Fill{Type: "pattern", Color: []string{"#0F766E"}, Pattern: 1},
		Alignment: &excelize.Alignment{Horizontal: "center", Vertical: "center"},
		Border: []excelize.Border{
			{Type: "left", Color: "#FFFFFF", Style: 1},
			{Type: "top", Color: "#FFFFFF", Style: 1},
			{Type: "bottom", Color: "#FFFFFF", Style: 1},
			{Type: "right", Color: "#FFFFFF", Style: 1},
		},
	})

	for i, h := range headers {
		cell, _ := excelize.CoordinatesToCellName(i+1, 1)
		f.SetCellValue(sheet, cell, h)
		f.SetCellStyle(sheet, cell, cell, headerStyle)
	}
	f.SetRowHeight(sheet, 1, 24)

	f.SetColWidth(sheet, "A", "A", 8)
	f.SetColWidth(sheet, "B", "B", 14)
	f.SetColWidth(sheet, "C", "C", 24)
	f.SetColWidth(sheet, "D", "D", 36)
	f.SetColWidth(sheet, "E", "E", 32)
	f.SetColWidth(sheet, "F", "F", 42)

	dataStyle, _ := f.NewStyle(&excelize.Style{
		Border: []excelize.Border{
			{Type: "left", Color: "#E2E8F0", Style: 1},
			{Type: "top", Color: "#E2E8F0", Style: 1},
			{Type: "bottom", Color: "#E2E8F0", Style: 1},
			{Type: "right", Color: "#E2E8F0", Style: 1},
		},
		Alignment: &excelize.Alignment{Vertical: "top", WrapText: true},
	})

	rowIdx := 2
	for index, kalibrasi := range filtered {
		displayDate := "-"
		if !kalibrasi.Date.IsZero() {
			displayDate = kalibrasi.Date.Format("02/01/2006")
		}

		docNo := strings.TrimSpace(kalibrasi.Ref)
		if docNo == "" {
			fallbackDate := kalibrasi.Date
			if fallbackDate.IsZero() {
				fallbackDate = time.Now()
			}
			docNo = fmt.Sprintf("%03d/IOM-BJM/%s/%02d", kalibrasi.ID, utils.GetRomanMonth(int(fallbackDate.Month())), fallbackDate.Year()%100)
		}

		remark := strings.TrimSpace(kalibrasi.Description)
		if remark == "" {
			remark = strings.TrimSpace(kalibrasi.ChargeTo)
		}
		if remark == "" {
			remark = "-"
		}

		f.SetCellValue(sheet, fmt.Sprintf("A%d", rowIdx), fmt.Sprintf("%03d", index+1))
		f.SetCellValue(sheet, fmt.Sprintf("B%d", rowIdx), displayDate)
		f.SetCellValue(sheet, fmt.Sprintf("C%d", rowIdx), docNo)
		f.SetCellValue(sheet, fmt.Sprintf("D%d", rowIdx), kalibrasi.Customer)
		f.SetCellValue(sheet, fmt.Sprintf("E%d", rowIdx), "MEMO SERVICE KALIBRASI")
		f.SetCellValue(sheet, fmt.Sprintf("F%d", rowIdx), remark)

		for col := 'A'; col <= 'F'; col++ {
			cell := fmt.Sprintf("%c%d", col, rowIdx)
			f.SetCellStyle(sheet, cell, cell, dataStyle)
		}
		f.SetRowHeight(sheet, rowIdx, 32)
		rowIdx++
	}

	f.AutoFilter(sheet, fmt.Sprintf("A1:F%d", len(filtered)+1), nil)
	f.SetPanes(sheet, &excelize.Panes{Freeze: true, YSplit: 1})

	return f.WriteToBuffer()
}

func (s *serviceImpl) GeneratePDF(ctx context.Context, id uint, branchID uint, role string) ([]byte, string, error) {
	kalibrasi, err := s.repo.GetByID(ctx, id, branchID, role)
	if err != nil {
		return nil, "", err
	}

	if kalibrasi.Checklist == nil {
		kalibrasi.Checklist = &domain.MemoServiceKalibrasiChecklist{}
	}
	if kalibrasi.Equipments == nil {
		kalibrasi.Equipments = []domain.MemoServiceKalibrasiEquipment{}
	}

	dateStr := kalibrasi.Date.Format("02 January 2006")

	var eq1, eq2 []domain.MemoServiceKalibrasiEquipment
	for _, eq := range kalibrasi.Equipments {
		if eq.TableBlock == 2 {
			eq2 = append(eq2, eq)
		} else {
			eq1 = append(eq1, eq)
		}
	}
	kalibrasi.Equipments = eq1

	data := map[string]interface{}{
		"Header": map[string]interface{}{
			"Title":    "INTER OFFICE MEMORANDUM",
			"Subtitle": "Inventory Assets – Spareparts Division",
			"Ref":      kalibrasi.Ref,
		},
		"SR":      kalibrasi,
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

	return buf, kalibrasi.Ref, nil
}

func (s *serviceImpl) DeleteServiceKalibrasi(ctx context.Context, id uint, branchID uint, role string) error {
	return s.repo.Delete(ctx, id, branchID, role)
}
