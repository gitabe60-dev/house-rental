package audit

import (
	"database/sql"
	"time"
)

type LogEntry struct {
	ID         int64      `json:"id"`
	ActorID    string     `json:"actor_id,omitempty"`
	ActorRole  string     `json:"actor_role,omitempty"`
	ActorName  string     `json:"actor_name,omitempty"`
	Action     string     `json:"action"`
	EntityType string     `json:"entity_type"`
	EntityID   string     `json:"entity_id,omitempty"`
	IPAddress  string     `json:"ip_address,omitempty"`
	CreatedAt  time.Time  `json:"created_at"`
}

type DashboardStats struct {
	TotalUsers       int     `json:"total_users"`
	TotalProperties  int     `json:"total_properties"`
	TotalBookings    int     `json:"total_bookings"`
	ActiveBookings   int     `json:"active_bookings"`
	PendingPayments  int     `json:"pending_payments"`
	TotalRevenue     float64 `json:"total_revenue_etb"`
	TotalCities      int     `json:"total_cities"`
	TotalSubAdmins   int     `json:"total_sub_admins"`
	TotalOwners      int     `json:"total_owners"`
	OpenTickets      int     `json:"open_tickets"`
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) GetSuperAdminStats() (*DashboardStats, error) {
	stats := &DashboardStats{}

	queries := map[string]*int{
		`SELECT COUNT(*) FROM users WHERE role='user' AND is_active=TRUE`:                         &stats.TotalUsers,
		`SELECT COUNT(*) FROM properties WHERE deleted_at IS NULL`:                                 &stats.TotalProperties,
		`SELECT COUNT(*) FROM bookings`:                                                             &stats.TotalBookings,
		`SELECT COUNT(*) FROM bookings WHERE status IN ('confirmed','checked_in')`:                 &stats.ActiveBookings,
		`SELECT COUNT(*) FROM payments WHERE status IN ('pending','under_review')`:                 &stats.PendingPayments,
		`SELECT COUNT(*) FROM cities WHERE is_active=TRUE`:                                         &stats.TotalCities,
		`SELECT COUNT(*) FROM users WHERE role='sub_admin' AND is_active=TRUE`:                     &stats.TotalSubAdmins,
		`SELECT COUNT(*) FROM users WHERE role='owner' AND is_active=TRUE`:                         &stats.TotalOwners,
		`SELECT COUNT(*) FROM support_tickets WHERE status IN ('open','in_progress')`:              &stats.OpenTickets,
	}

	for q, dest := range queries {
		_ = s.db.QueryRow(q).Scan(dest)
	}

	_ = s.db.QueryRow(
		`SELECT COALESCE(SUM(amount),0) FROM payments WHERE status='verified'`,
	).Scan(&stats.TotalRevenue)

	return stats, nil
}

func (s *Service) GetSubAdminStats(subAdminID, cityID string) (*DashboardStats, error) {
	stats := &DashboardStats{}

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM properties WHERE sub_admin_id=$1 AND deleted_at IS NULL`, subAdminID,
	).Scan(&stats.TotalProperties)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM bookings b
		 JOIN properties p ON p.id=b.property_id
		 WHERE p.sub_admin_id=$1`, subAdminID,
	).Scan(&stats.TotalBookings)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM bookings b
		 JOIN properties p ON p.id=b.property_id
		 WHERE p.sub_admin_id=$1 AND b.status IN ('confirmed','checked_in')`, subAdminID,
	).Scan(&stats.ActiveBookings)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM payments pay
		 JOIN bookings b ON b.id=pay.booking_id
		 JOIN properties p ON p.id=b.property_id
		 WHERE p.sub_admin_id=$1 AND pay.status IN ('pending','under_review')`, subAdminID,
	).Scan(&stats.PendingPayments)

	_ = s.db.QueryRow(
		`SELECT COALESCE(SUM(pay.amount),0) FROM payments pay
		 JOIN bookings b ON b.id=pay.booking_id
		 JOIN properties p ON p.id=b.property_id
		 WHERE p.sub_admin_id=$1 AND pay.status='verified'`, subAdminID,
	).Scan(&stats.TotalRevenue)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM users WHERE city_id=$1 AND role='owner' AND is_active=TRUE`, cityID,
	).Scan(&stats.TotalOwners)

	return stats, nil
}

func (s *Service) GetOwnerStats(ownerID string) (*DashboardStats, error) {
	stats := &DashboardStats{}

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM properties WHERE owner_id=$1 AND deleted_at IS NULL`, ownerID,
	).Scan(&stats.TotalProperties)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM bookings WHERE owner_id=$1`, ownerID,
	).Scan(&stats.TotalBookings)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM bookings WHERE owner_id=$1 AND status IN ('confirmed','checked_in')`, ownerID,
	).Scan(&stats.ActiveBookings)

	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM payments pay JOIN bookings b ON b.id=pay.booking_id
		 WHERE b.owner_id=$1 AND pay.status IN ('pending','under_review')`, ownerID,
	).Scan(&stats.PendingPayments)

	_ = s.db.QueryRow(
		`SELECT COALESCE(SUM(pay.amount),0) FROM payments pay
		 JOIN bookings b ON b.id=pay.booking_id
		 WHERE b.owner_id=$1 AND pay.status='verified'`, ownerID,
	).Scan(&stats.TotalRevenue)

	return stats, nil
}

func (s *Service) GetAuditLogs(page, perPage int) ([]LogEntry, int, error) {
	var total int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM audit_logs`).Scan(&total)

	if page < 1 {
		page = 1
	}
	if perPage < 1 {
		perPage = 20
	}
	offset := (page - 1) * perPage

	rows, err := s.db.Query(`
		SELECT al.id, COALESCE(al.actor_id::text,''), COALESCE(al.actor_role::text,''),
		       COALESCE(u.full_name,''), al.action, al.entity_type,
		       COALESCE(al.entity_id::text,''), COALESCE(al.ip_address::text,''),
		       al.created_at
		FROM audit_logs al
		LEFT JOIN users u ON u.id=al.actor_id
		ORDER BY al.created_at DESC LIMIT $1 OFFSET $2`, perPage, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var list []LogEntry
	for rows.Next() {
		e := LogEntry{}
		_ = rows.Scan(&e.ID, &e.ActorID, &e.ActorRole, &e.ActorName,
			&e.Action, &e.EntityType, &e.EntityID, &e.IPAddress, &e.CreatedAt)
		list = append(list, e)
	}
	return list, total, nil
}
