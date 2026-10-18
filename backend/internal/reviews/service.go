package reviews

import (
	"database/sql"
	"errors"
	"fmt"
	"time"
)

type Review struct {
	ID          string    `json:"id"`
	BookingID   string    `json:"booking_id"`
	PropertyID  string    `json:"property_id"`
	UserID      string    `json:"user_id"`
	UserName    string    `json:"user_name"`
	Rating      int       `json:"rating"`
	Title       string    `json:"title,omitempty"`
	Comment     string    `json:"comment,omitempty"`
	IsPublished bool      `json:"is_published"`
	CreatedAt   time.Time `json:"created_at"`
}

type CreateReviewRequest struct {
	BookingID  string `json:"booking_id" binding:"required"`
	PropertyID string `json:"property_id" binding:"required"`
	Rating     int    `json:"rating" binding:"required,min=1,max=5"`
	Title      string `json:"title"`
	Comment    string `json:"comment"`
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) Create(req CreateReviewRequest, userID string) (*Review, error) {
	// Verify booking belongs to user and is completed
	var bookingUserID, bookingStatus string
	err := s.db.QueryRow(
		`SELECT user_id, status FROM bookings WHERE id=$1`, req.BookingID,
	).Scan(&bookingUserID, &bookingStatus)
	if err == sql.ErrNoRows {
		return nil, errors.New("booking not found")
	}
	if bookingUserID != userID {
		return nil, errors.New("this booking does not belong to you")
	}
	if bookingStatus != "checked_out" && bookingStatus != "confirmed" {
		return nil, errors.New("you can only review after completing a stay")
	}

	// One review per booking
	var exists bool
	_ = s.db.QueryRow(
		`SELECT EXISTS(SELECT 1 FROM reviews WHERE booking_id=$1)`, req.BookingID,
	).Scan(&exists)
	if exists {
		return nil, errors.New("you have already reviewed this booking")
	}

	var id string
	err = s.db.QueryRow(`
		INSERT INTO reviews (booking_id, property_id, user_id, rating, title, comment, is_published)
		VALUES ($1,$2,$3,$4,$5,$6,TRUE)
		RETURNING id`,
		req.BookingID, req.PropertyID, userID, req.Rating, req.Title, req.Comment,
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to create review: %w", err)
	}

	return s.GetByID(id)
}

func (s *Service) GetByID(id string) (*Review, error) {
	r := &Review{}
	var title, comment sql.NullString
	err := s.db.QueryRow(`
		SELECT r.id, r.booking_id, r.property_id, r.user_id, u.full_name,
		       r.rating, r.title, r.comment, r.is_published, r.created_at
		FROM reviews r JOIN users u ON u.id=r.user_id
		WHERE r.id=$1`, id,
	).Scan(&r.ID, &r.BookingID, &r.PropertyID, &r.UserID, &r.UserName,
		&r.Rating, &title, &comment, &r.IsPublished, &r.CreatedAt)
	if err == sql.ErrNoRows {
		return nil, errors.New("review not found")
	}
	if err != nil {
		return nil, err
	}
	r.Title = title.String
	r.Comment = comment.String
	return r, nil
}

func (s *Service) ListByProperty(propertyID string, page, perPage int) ([]Review, int, error) {
	var total int
	_ = s.db.QueryRow(
		`SELECT COUNT(*) FROM reviews WHERE property_id=$1 AND is_published=TRUE`, propertyID,
	).Scan(&total)

	if page < 1 {
		page = 1
	}
	if perPage < 1 {
		perPage = 10
	}
	offset := (page - 1) * perPage

	rows, err := s.db.Query(`
		SELECT r.id, r.booking_id, r.property_id, r.user_id, u.full_name,
		       r.rating, COALESCE(r.title,''), COALESCE(r.comment,''),
		       r.is_published, r.created_at
		FROM reviews r JOIN users u ON u.id=r.user_id
		WHERE r.property_id=$1 AND r.is_published=TRUE
		ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`,
		propertyID, perPage, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var list []Review
	for rows.Next() {
		r := Review{}
		_ = rows.Scan(&r.ID, &r.BookingID, &r.PropertyID, &r.UserID, &r.UserName,
			&r.Rating, &r.Title, &r.Comment, &r.IsPublished, &r.CreatedAt)
		list = append(list, r)
	}
	return list, total, nil
}

func (s *Service) Delete(id, actorID, actorRole string) error {
	var userID string
	_ = s.db.QueryRow(`SELECT user_id FROM reviews WHERE id=$1`, id).Scan(&userID)
	if actorRole == "user" && userID != actorID {
		return errors.New("cannot delete another user's review")
	}
	_, err := s.db.Exec(`UPDATE reviews SET is_published=FALSE WHERE id=$1`, id)
	return err
}

func (s *Service) GetFavorites(userID string) ([]string, error) {
	rows, err := s.db.Query(
		`SELECT property_id FROM favorites WHERE user_id=$1 ORDER BY created_at DESC`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var ids []string
	for rows.Next() {
		var id string
		_ = rows.Scan(&id)
		ids = append(ids, id)
	}
	return ids, nil
}

func (s *Service) ToggleFavorite(userID, propertyID string) (bool, error) {
	var exists bool
	_ = s.db.QueryRow(
		`SELECT EXISTS(SELECT 1 FROM favorites WHERE user_id=$1 AND property_id=$2)`,
		userID, propertyID,
	).Scan(&exists)

	if exists {
		_, err := s.db.Exec(`DELETE FROM favorites WHERE user_id=$1 AND property_id=$2`, userID, propertyID)
		return false, err
	}
	_, err := s.db.Exec(`INSERT INTO favorites (user_id, property_id) VALUES ($1,$2)`, userID, propertyID)
	return true, err
}
