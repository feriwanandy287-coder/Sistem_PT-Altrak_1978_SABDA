package dashboard

import (
	"context"
)

type DashboardTopCustomer struct {
	CustomerName string `json:"customer_name" gorm:"column:customer_name"`
	Count        int64  `json:"count"`
}

type DashboardTrendPoint struct {
	Date      string `json:"date"`
	Label     string `json:"label"`
	Documents int    `json:"documents"`
	Verified  int    `json:"verified"`
}

type DashboardStatsResponse struct {
	ActiveCustomers int64                  `json:"active_customers"`
	PendingDocs     int64                  `json:"pending_docs"`
	VerifiedDocs    int64                  `json:"verified_docs"`
	TotalDocs       int64                  `json:"total_docs"`
	PoOverview      []DashboardTopCustomer `json:"po_overview"`
	ActivityTrend   []DashboardTrendPoint  `json:"activity_trend"`
}

type DashboardService interface {
	GetDashboardStats(ctx context.Context, branchID uint, role string) (DashboardStatsResponse, error)
	GetAlerts(ctx context.Context, branchID uint, role string) ([]map[string]interface{}, error)
}

type serviceImpl struct {
	repo DashboardRepository
}

func NewService(repo DashboardRepository) DashboardService {
	return &serviceImpl{repo: repo}
}

func (s *serviceImpl) GetDashboardStats(ctx context.Context, branchID uint, role string) (DashboardStatsResponse, error) {
	return s.repo.GetStats(ctx, branchID, role)
}

func (s *serviceImpl) GetAlerts(ctx context.Context, branchID uint, role string) ([]map[string]interface{}, error) {
	return s.repo.GetAlerts(ctx, branchID, role)
}
