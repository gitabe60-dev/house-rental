package notifications

import (
	"database/sql"
	"fmt"
	"strings"
	"time"
)

type Notification struct {
	ID          string    `json:"id"`
	UserID      string    `json:"user_id"`
	Type        string    `json:"type"`
	Title       string    `json:"title"`
	Message     string    `json:"message"`
	LinkURL     string    `json:"link_url,omitempty"`
	ReferenceID string    `json:"reference_id,omitempty"`
	IsRead      bool      `json:"is_read"`
	ReadAt      *time.Time `json:"read_at,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) List(userID string, unreadOnly bool, page, perPage int) ([]Notification, int, error) {
	conds := []string{fmt.Sprintf("user_id='%s'", userID)}
	if unreadOnly {
		conds = append(conds, "is_read=FALSE")
	}
	where := "WHERE " + strings.Join(conds, " AND ")

	var total int
	_ = s.db.QueryRow(fmt.Sprintf(`SELECT COUNT(*) FROM notifications %s`, where)).Scan(&total)

	if page < 1 {
		page = 1
	}
	if perPage < 1 {
		perPage = 20
	}
	offset := (page - 1) * perPage

	rows, err := s.db.Query(fmt.Sprintf(`
		SELECT id, user_id, type::text, title, message,
		       COALESCE(link_url,''), COALESCE(reference_id::text,''),
		       is_read, read_at, created_at
		FROM notifications %s
		ORDER BY created_at DESC LIMIT $1 OFFSET $2`, where), perPage, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var list []Notification
	for rows.Next() {
		n := Notification{}
		var readAt sql.NullTime
		_ = rows.Scan(&n.ID, &n.UserID, &n.Type, &n.Title, &n.Message,
			&n.LinkURL, &n.ReferenceID, &n.IsRead, &readAt, &n.CreatedAt)
		if readAt.Valid {
			n.ReadAt = &readAt.Time
		}
		list = append(list, n)
	}
	return list, total, nil
}

func (s *Service) MarkRead(id, userID string) error {
	_, err := s.db.Exec(
		`UPDATE notifications SET is_read=TRUE, read_at=NOW() WHERE id=$1 AND user_id=$2`,
		id, userID)
	return err
}

func (s *Service) MarkAllRead(userID string) error {
	_, err := s.db.Exec(
		`UPDATE notifications SET is_read=TRUE, read_at=NOW() WHERE user_id=$1 AND is_read=FALSE`,
		userID)
	return err
}

func (s *Service) UnreadCount(userID string) (int, error) {
	var count int
	err := s.db.QueryRow(
		`SELECT COUNT(*) FROM notifications WHERE user_id=$1 AND is_read=FALSE`, userID,
	).Scan(&count)
	return count, err
}

func (s *Service) Delete(id, userID string) error {
	_, err := s.db.Exec(`DELETE FROM notifications WHERE id=$1 AND user_id=$2`, id, userID)
	return err
}
