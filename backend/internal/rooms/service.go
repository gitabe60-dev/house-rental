package rooms

import (
	"database/sql"
	"errors"
	"fmt"
)

func nilIfEmpty(s string) interface{} {
	if s == "" { return nil }
	return s
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) ListByProperty(propertyID string) ([]Room, error) {
	rows, err := s.db.Query(`
		SELECT r.id, r.property_id, p.title,
		       r.room_number, r.room_type::text,
		       r.floor_number, r.area_sqm,
		       r.monthly_price, r.currency,
		       r.max_occupants, r.is_furnished,
		       r.has_private_bathroom, r.has_balcony,
		       r.status::text, COALESCE(r.description,''),
		       COALESCE(r.available_from::text,''),
		       COALESCE(r.current_booking_id::text,''),
		       COALESCE(r.image_url,''),
		       r.created_at
		FROM apartment_rooms r
		JOIN properties p ON p.id = r.property_id
		WHERE r.property_id = $1
		ORDER BY r.floor_number ASC, r.room_number ASC`, propertyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []Room
	for rows.Next() {
		r := Room{}
		var floor sql.NullInt32
		var area sql.NullFloat64
		if err := rows.Scan(
			&r.ID, &r.PropertyID, &r.PropertyTitle,
			&r.RoomNumber, &r.RoomType,
			&floor, &area,
			&r.MonthlyPrice, &r.Currency,
			&r.MaxOccupants, &r.IsFurnished,
			&r.HasPrivateBathroom, &r.HasBalcony,
			&r.Status, &r.Description,
			&r.AvailableFrom, &r.CurrentBookingID,
			&r.ImageURL,
			&r.CreatedAt,
		); err != nil {
			continue
		}
		if floor.Valid {
			v := int(floor.Int32)
			r.FloorNumber = &v
		}
		if area.Valid {
			r.AreaSqm = &area.Float64
		}
		list = append(list, r)
	}
	return list, nil
}

func (s *Service) GetByID(id string) (*Room, error) {
	r := &Room{}
	var floor sql.NullInt32
	var area sql.NullFloat64
	err := s.db.QueryRow(`
		SELECT r.id, r.property_id, p.title,
		       r.room_number, r.room_type::text,
		       r.floor_number, r.area_sqm,
		       r.monthly_price, r.currency,
		       r.max_occupants, r.is_furnished,
		       r.has_private_bathroom, r.has_balcony,
		       r.status::text, COALESCE(r.description,''),
		       COALESCE(r.available_from::text,''),
		       COALESCE(r.current_booking_id::text,''),
		       COALESCE(r.image_url,''),
		       r.created_at
		FROM apartment_rooms r
		JOIN properties p ON p.id = r.property_id
		WHERE r.id = $1`, id,
	).Scan(
		&r.ID, &r.PropertyID, &r.PropertyTitle,
		&r.RoomNumber, &r.RoomType,
		&floor, &area,
		&r.MonthlyPrice, &r.Currency,
		&r.MaxOccupants, &r.IsFurnished,
		&r.HasPrivateBathroom, &r.HasBalcony,
		&r.Status, &r.Description,
		&r.AvailableFrom, &r.CurrentBookingID,
		&r.ImageURL,
		&r.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("room not found")
	}
	if err != nil {
		return nil, err
	}
	if floor.Valid {
		v := int(floor.Int32)
		r.FloorNumber = &v
	}
	if area.Valid {
		r.AreaSqm = &area.Float64
	}
	return r, nil
}

func (s *Service) Create(propertyID string, req CreateRoomRequest) (*Room, error) {
	// Verify property is apartment type
	var propType string
	err := s.db.QueryRow(`SELECT property_type::text FROM properties WHERE id=$1`, propertyID).Scan(&propType)
	if err == sql.ErrNoRows {
		return nil, errors.New("property not found")
	}
	if propType != "apartment" {
		return nil, errors.New("rooms can only be added to apartment type properties")
	}

	// Check room number unique within property
	var exists bool
	_ = s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM apartment_rooms WHERE property_id=$1 AND room_number=$2)`,
		propertyID, req.RoomNumber).Scan(&exists)
	if exists {
		return nil, fmt.Errorf("room number '%s' already exists in this apartment", req.RoomNumber)
	}

	maxOcc := req.MaxOccupants
	if maxOcc < 1 {
		maxOcc = 1
	}

	var availFrom interface{}
	if req.AvailableFrom != "" {
		availFrom = req.AvailableFrom
	}

	var id string
	err = s.db.QueryRow(`
		INSERT INTO apartment_rooms (
			property_id, room_number, room_type,
			floor_number, area_sqm, monthly_price, currency,
			max_occupants, is_furnished, has_private_bathroom,
			has_balcony, description, available_from, status, image_url
		) VALUES ($1,$2,$3,$4,$5,$6,'ETB',$7,$8,$9,$10,$11,$12,'available',$13)
		RETURNING id`,
		propertyID, req.RoomNumber, req.RoomType,
		req.FloorNumber, req.AreaSqm, req.MonthlyPrice,
		maxOcc, req.IsFurnished, req.HasPrivateBathroom,
		req.HasBalcony, req.Description, availFrom,
		nilIfEmpty(req.ImageURL),
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to create room: %w", err)
	}
	return s.GetByID(id)
}

func (s *Service) Update(id string, req UpdateRoomRequest) (*Room, error) {
	var status interface{}
	if req.Status != "" {
		status = req.Status
	}
	var availFrom interface{}
	if req.AvailableFrom != "" {
		availFrom = req.AvailableFrom
	}

	_, err := s.db.Exec(`
		UPDATE apartment_rooms SET
			room_number         = COALESCE(NULLIF($1,''), room_number),
			room_type           = COALESCE(NULLIF($2,'')::room_type, room_type),
			floor_number        = COALESCE($3, floor_number),
			area_sqm            = COALESCE($4, area_sqm),
			monthly_price       = COALESCE($5, monthly_price),
			max_occupants       = COALESCE($6, max_occupants),
			is_furnished        = COALESCE($7, is_furnished),
			has_private_bathroom= COALESCE($8, has_private_bathroom),
			has_balcony         = COALESCE($9, has_balcony),
			status              = COALESCE($10::room_status, status),
			description         = COALESCE(NULLIF($11,''), description),
			available_from      = COALESCE($12, available_from),
			image_url           = COALESCE(NULLIF($13,''), image_url)
		WHERE id = $14`,
		req.RoomNumber, req.RoomType,
		req.FloorNumber, req.AreaSqm, req.MonthlyPrice,
		req.MaxOccupants, req.IsFurnished, req.HasPrivateBathroom,
		req.HasBalcony, status, req.Description, availFrom,
		req.ImageURL, id,
	)
	if err != nil {
		return nil, err
	}
	return s.GetByID(id)
}

func (s *Service) Delete(id string) error {
	// Check no active bookings
	var count int
	_ = s.db.QueryRow(`
		SELECT COUNT(*) FROM bookings
		WHERE room_id=$1 AND status IN ('confirmed','checked_in','pending')`, id).Scan(&count)
	if count > 0 {
		return errors.New("cannot delete room with active bookings")
	}
	_, err := s.db.Exec(`DELETE FROM apartment_rooms WHERE id=$1`, id)
	return err
}

// ─── CheckOwnership — verify owner owns the property this room belongs to ─────

func (s *Service) CheckOwnership(roomID, ownerID string) error {
	var count int
	err := s.db.QueryRow(`
		SELECT COUNT(*) FROM apartment_rooms r
		JOIN properties p ON p.id = r.property_id
		WHERE r.id = $1 AND p.owner_id = $2`, roomID, ownerID,
	).Scan(&count)
	if err != nil || count == 0 {
		return errors.New("access denied")
	}
	return nil
}

// ─── Update Room Image ────────────────────────────────────────────────────────

func (s *Service) UpdateRoomImage(roomID, imageURL string) (*Room, error) {
	_, err := s.db.Exec(`UPDATE apartment_rooms SET image_url=$1 WHERE id=$2`, imageURL, roomID)
	if err != nil { return nil, err }
	return s.GetByID(roomID)
}

// ─── Summary counts per apartment ────────────────────────────────────────────
type RoomSummary struct {
	Total       int     `json:"total"`
	Available   int     `json:"available"`
	Booked      int     `json:"booked"`
	Maintenance int     `json:"maintenance"`
	MinPrice    float64 `json:"min_price"`
	MaxPrice    float64 `json:"max_price"`
}

func (s *Service) GetSummary(propertyID string) (*RoomSummary, error) {
	sum := &RoomSummary{}
	err := s.db.QueryRow(`
		SELECT
			COUNT(*),
			COUNT(*) FILTER (WHERE status='available'),
			COUNT(*) FILTER (WHERE status='booked'),
			COUNT(*) FILTER (WHERE status='maintenance'),
			COALESCE(MIN(monthly_price),0),
			COALESCE(MAX(monthly_price),0)
		FROM apartment_rooms
		WHERE property_id=$1`, propertyID,
	).Scan(&sum.Total, &sum.Available, &sum.Booked, &sum.Maintenance, &sum.MinPrice, &sum.MaxPrice)
	return sum, err
}
