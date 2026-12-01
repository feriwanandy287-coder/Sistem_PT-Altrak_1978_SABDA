package middleware

import (
	"strings"
	"system-sabda/internal/domain"
	"system-sabda/internal/dto"

	"github.com/gofiber/fiber/v2"
	"gorm.io/gorm"
)

const (
	roleAdmin      = "admin"
	roleStaff      = "staff"
	roleSuperadmin = "superadmin"
)

var dbInstance *gorm.DB

// InitDB initializes the database instance for middleware permission checks
func InitDB(db *gorm.DB) {
	dbInstance = db
}

var adminCreateEditModules = map[string]struct{}{
	"customer-profile": {},
	"customer_profile": {},
	"iom":              {},
	"isr":              {},
	"sr":               {},
}

func RoleRequired(roles ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userRole, ok := c.Locals("role").(string)
		if !ok || userRole == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(dto.APIResponse{
				Success: false,
				Message: "Autentikasi diperlukan",
			})
		}
		userRole = normalizeRole(userRole)
		if userRole == roleSuperadmin {
			return c.Next()
		}

		roleMap := make(map[string]bool)
		for _, r := range roles {
			normalizedRole := normalizeRole(r)
			if normalizedRole == "" {
				continue
			}
			roleMap[normalizedRole] = true
		}

		if !roleMap[userRole] {
			return c.Status(fiber.StatusForbidden).JSON(dto.APIResponse{
				Success: false,
				Message: "Anda tidak memiliki akses ke fitur ini",
			})
		}

		return c.Next()
	}
}

func normalizeRole(role string) string {
	normalized := strings.TrimSpace(strings.ToLower(role))
	switch normalized {
	case "manager":
		return roleAdmin
	case "staff", "user":
		return roleStaff
	default:
		return normalized
	}
}

func getModuleFromPath(path string) string {
	parts := strings.Split(strings.Trim(path, "/"), "/")
	if len(parts) < 2 {
		return ""
	}

	module := parts[1]
	switch module {
	case "customer-profile", "customer_profile":
		return "customer_profile"
	case "iom", "service-job-iom":
		return "iom_management"
	case "sr":
		return "isr_management"
	case "service-parts", "service-kalibrasi":
		return "iom_management"
	case "outstanding", "pso":
		return "po_status"
	case "history", "daily-reports", "daily_reports":
		return "daily_reports"
	case "audit-logs", "audit_logs":
		return "audit_logs"
	case "settings":
		return "settings"
	case "user", "users", "user-management":
		return "user_management"
	default:
		return ""
	}
}

func mapModuleToDBName(module string) string {
	normalized := strings.TrimSpace(strings.ToLower(module))
	switch normalized {
	case "customer-profile", "customer_profile":
		return "customer_profile"
	case "iom":
		return "iom_management"
	case "isr", "sr":
		return "isr_management"
	case "settings":
		return "settings"
	case "user-management", "user_management":
		return "user_management"
	default:
		return normalized
	}
}

func checkDbPermission(role, module, action string) (bool, error) {
	if dbInstance == nil {
		// Fallback for tests or when DB is not initialized:
		// Map back to static behavior
		return fallbackStaticCheck(role, module, action), nil
	}

	var perm domain.RolePermission
	err := dbInstance.Where("role_name = ? AND module = ?", role, module).First(&perm).Error
	if err != nil {
		if err == gorm.ErrRecordNotFound {
			return false, nil
		}
		return false, err
	}

	switch action {
	case "view":
		return perm.CanView, nil
	case "create":
		return perm.CanCreate, nil
	case "edit":
		return perm.CanEdit, nil
	case "delete":
		return perm.CanDelete, nil
	case "export":
		return perm.CanExport, nil
	}
	return false, nil
}

func fallbackStaticCheck(role, module, action string) bool {
	if role == roleSuperadmin {
		return true
	}
	if role == roleAdmin {
		// Admin cannot access audit_logs, settings, or user_management
		if module == "audit_logs" || module == "settings" || module == "user_management" {
			return false
		}
		return true
	}
	if role == roleStaff {
		// Staff cannot access audit_logs, settings, or user_management
		if module == "audit_logs" || module == "settings" || module == "user_management" {
			return false
		}
		// Staff cannot edit or delete
		if action == "edit" || action == "delete" {
			return false
		}
		return true
	}
	return false
}

func reverseMapModule(dbModule string) string {
	switch dbModule {
	case "customer_profile":
		return "customer-profile"
	case "iom_management":
		return "iom"
	case "isr_management":
		return "isr"
	default:
		return dbModule
	}
}

// ViewExportRequired allows read/export operations based on database permissions.
func ViewExportRequired(moduleOpt ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userRole, ok := c.Locals("role").(string)
		if !ok || userRole == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(dto.APIResponse{
				Success: false,
				Message: "Autentikasi diperlukan",
			})
		}
		userRole = normalizeRole(userRole)
		if userRole == roleSuperadmin {
			return c.Next()
		}

		module := ""
		if len(moduleOpt) > 0 {
			module = moduleOpt[0]
		} else {
			module = getModuleFromPath(c.Path())
		}

		if module == "" {
			return c.Status(fiber.StatusForbidden).JSON(dto.APIResponse{
				Success: false,
				Message: "Konfigurasi keamanan tidak valid: modul tidak ditentukan",
			})
		}

		action := "view"
		pathLower := strings.ToLower(c.Path())
		if strings.Contains(pathLower, "export") || strings.Contains(pathLower, "download") || strings.Contains(pathLower, "pdf") || strings.Contains(pathLower, "excel") {
			action = "export"
		}

		allowed, err := checkDbPermission(userRole, module, action)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(dto.APIResponse{
				Success: false,
				Message: "Gagal memeriksa izin akses",
			})
		}

		if !allowed {
			return c.Status(fiber.StatusForbidden).JSON(dto.APIResponse{
				Success: false,
				Message: "Anda tidak memiliki akses untuk melakukan tindakan ini pada modul " + module,
			})
		}

		return c.Next()
	}
}

// ViewAuthorizeImportExportRequired allows authorize/import/verification operations based on database edit permissions.
func ViewAuthorizeImportExportRequired(moduleOpt ...string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userRole, ok := c.Locals("role").(string)
		if !ok || userRole == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(dto.APIResponse{
				Success: false,
				Message: "Autentikasi diperlukan",
			})
		}
		userRole = normalizeRole(userRole)
		if userRole == roleSuperadmin {
			return c.Next()
		}

		module := ""
		if len(moduleOpt) > 0 {
			module = moduleOpt[0]
		} else {
			module = getModuleFromPath(c.Path())
		}

		if module == "" {
			return c.Status(fiber.StatusForbidden).JSON(dto.APIResponse{
				Success: false,
				Message: "Konfigurasi keamanan tidak valid: modul tidak ditentukan",
			})
		}

		allowed, err := checkDbPermission(userRole, module, "edit")
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(dto.APIResponse{
				Success: false,
				Message: "Gagal memeriksa izin akses",
			})
		}

		if !allowed {
			return c.Status(fiber.StatusForbidden).JSON(dto.APIResponse{
				Success: false,
				Message: "Anda tidak memiliki akses untuk melakukan tindakan ini pada modul " + module,
			})
		}

		return c.Next()
	}
}

// SuperadminRequired allows only superadmin operations.
func SuperadminRequired() fiber.Handler {
	return RoleRequired(roleSuperadmin)
}

// CreateEditModuleRequired allows admin create/edit based on database permissions.
func CreateEditModuleRequired(module string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		userRole, ok := c.Locals("role").(string)
		if !ok || userRole == "" {
			return c.Status(fiber.StatusUnauthorized).JSON(dto.APIResponse{
				Success: false,
				Message: "Autentikasi diperlukan",
			})
		}
		userRole = normalizeRole(userRole)
		if userRole == roleSuperadmin {
			return c.Next()
		}

		dbModule := mapModuleToDBName(module)
		action := "edit"
		switch c.Method() {
		case fiber.MethodPost:
			action = "create"
		case fiber.MethodDelete:
			action = "delete"
		}

		allowed, err := checkDbPermission(userRole, dbModule, action)
		if err != nil {
			return c.Status(fiber.StatusInternalServerError).JSON(dto.APIResponse{
				Success: false,
				Message: "Gagal memeriksa izin akses",
			})
		}

		if !allowed {
			return c.Status(fiber.StatusForbidden).JSON(dto.APIResponse{
				Success: false,
				Message: "Anda tidak memiliki akses untuk melakukan tindakan ini pada modul " + dbModule,
			})
		}

		return c.Next()
	}
}
