package bookings

import (
	"database/sql"
	"errors"
	"fmt"
	"house-rental/utils"
	"math"
	"strings"
	"time"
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

// ─── Price Calculation ────────────────────────────────────────────────────────

func (s *Service) CalculatePrice(propertyID, checkIn, checkOut string) (*PriceCalculation, error) {
	var monthlyPrice float64
	var currency string
	err := s.db.QueryRow(
		`SELECT monthly_price, currency FROM properties WHERE id=$1 AND deleted_at IS NULL AND is_available=TRUE`,
		propertyID,
	).Scan(&monthlyPrice, &currency)
	if err == sql.ErrNoRows {
		return nil, errors.New("property not found or unavailable")
	}
	if err != nil {
		return nil, err
	}

	in, err := time.Parse("2006-01-02", checkIn)
	if err != nil {
		return nil, errors.New("invalid check_in_date format (YYYY-MM-DD)")
	}
	out, err := time.Parse("2006-01-02", checkOut)
	if err != nil {
		return nil, errors.New("invalid check_out_date format (YYYY-MM-DD)")
	}
	if !out.After(in) {
		return nil, errors.New("check_out_date must be after check_in_date")
	}

	days := out.Sub(in).Hours() / 24
	months := math.Max(1, math.Ceil(days/30))
	numMonths := int(months)

	subtotal := monthlyPrice * months
	serviceFee := subtotal * 0.02  // 2% service fee
	taxAmount := subtotal * 0.0    // 0% VAT (configurable)
	total := subtotal + serviceFee + taxAmount

	return &PriceCalculation{
		MonthlyPrice:   monthlyPrice,
		NumberOfMonths: numMonths,
		Subtotal:       math.Round(subtotal*100) / 100,
		ServiceFee:     math.Round(serviceFee*100) / 100,
		TaxAmount:      math.Round(taxAmount*100) / 100,
		TotalAmount:    math.Round(total*100) / 100,
		Currency:       currency,
	}, nil
}

// ─── Create ───────────────────────────────────────────────────────────────────

func (s *Service) Create(req CreateBookingRequest, userID string) (*Booking, error) {
	// Validate property
	var prop struct {
		OwnerID    sql.NullString
		SubAdminID string
		IsAvail    bool
		PropType   string
	}
	err := s.db.QueryRow(
		`SELECT owner_id, sub_admin_id, is_available, property_type::text FROM properties WHERE id=$1 AND deleted_at IS NULL`,
		req.PropertyID,
	).Scan(&prop.OwnerID, &prop.SubAdminID, &prop.IsAvail, &prop.PropType)
	if err == sql.ErrNoRows {
		return nil, errors.New("property not found")
	}
	if err != nil {
		return nil, err
	}
	if !prop.IsAvail {
		return nil, errors.New("property is not available for booking")
	}

	// If room booking — validate room is available and get its price
	var roomMonthlyPrice float64
	var roomID interface{}
	if req.RoomID != "" {
		var roomStatus string
		var roomPrice float64
		err := s.db.QueryRow(
			`SELECT status::text, monthly_price FROM apartment_rooms WHERE id=$1 AND property_id=$2`,
			req.RoomID, req.PropertyID,
		).Scan(&roomStatus, &roomPrice)
		if err == sql.ErrNoRows {
			return nil, errors.New("room not found in this apartment")
		}
		if err != nil {
			return nil, err
		}
		if roomStatus != "available" {
			return nil, fmt.Errorf("room is %s and cannot be booked", roomStatus)
		}
		roomMonthlyPrice = roomPrice
		roomID = req.RoomID
	}

	// Calculate price
	calc, err := s.CalculatePrice(req.PropertyID, req.CheckInDate, req.CheckOutDate)
	if err != nil {
		return nil, err
	}

	// Override price with room price if room booking
	if roomMonthlyPrice > 0 {
		months   := float64(calc.NumberOfMonths)
		subtotal := roomMonthlyPrice * months
		svcFee   := subtotal * 0.02
		calc.MonthlyPrice   = roomMonthlyPrice
		calc.Subtotal        = math.Round(subtotal*100) / 100
		calc.ServiceFee      = math.Round(svcFee*100) / 100
		calc.TaxAmount       = 0
		calc.TotalAmount     = math.Round((subtotal+svcFee)*100) / 100
	}

	guests := req.NumberOfGuests
	if guests < 1 {
		guests = 1
	}

	code := utils.GenerateCode("BK")
	var ownerID interface{}
	if prop.OwnerID.Valid {
		ownerID = prop.OwnerID.String
	}

	var id string
	err = s.db.QueryRow(`
		INSERT INTO bookings (
			booking_code, user_id, property_id, owner_id, sub_admin_id,
			room_id,
			check_in_date, check_out_date, number_of_guests, number_of_months,
			monthly_price, subtotal, service_fee, tax_amount, total_amount,
			currency, status, special_requests, national_id_url, national_id_type
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'pending',$17,$18,$19)
		RETURNING id`,
		code, userID, req.PropertyID, ownerID, prop.SubAdminID,
		roomID,
		req.CheckInDate, req.CheckOutDate, guests, calc.NumberOfMonths,
		calc.MonthlyPrice, calc.Subtotal, calc.ServiceFee, calc.TaxAmount, calc.TotalAmount,
		calc.Currency, req.SpecialRequests,
		nilIfEmpty(req.NationalIDURL), nilIfEmpty(req.NationalIDType),
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to create booking: %w", err)
	}

	// Status history
	_, _ = s.db.Exec(`
		INSERT INTO booking_status_history (booking_id, new_status, changed_by, reason)
		VALUES ($1,'pending',$2,'Booking created')`, id, userID)

	// Mark room as booked if room booking
	if req.RoomID != "" {
		_, _ = s.db.Exec(
			`UPDATE apartment_rooms SET status='booked', current_booking_id=$1 WHERE id=$2`,
			id, req.RoomID,
		)
	}

	return s.GetByID(id, userID, "user")
}

// ─── Get By ID ────────────────────────────────────────────────────────────────

func (s *Service) GetByID(id, actorID, actorRole string) (*Booking, error) {
	b := &Booking{}
	var (
		userName, userEmail, userPhone sql.NullString
		propTitle, propType, propImage sql.NullString
		cityName, ownerID, ownerName   sql.NullString
		specialReqs, cancelReason      sql.NullString
		confirmedAt, cancelledAt       sql.NullTime
		payStatus                      sql.NullString
	)

	err := s.db.QueryRow(`
		SELECT b.id, b.booking_code,
		       b.user_id, u.full_name, u.email, u.phone,
		       b.property_id, p.title, p.property_type::text,
		       COALESCE(pi.image_url,''),
		       c.name,
		       b.owner_id, ou.full_name,
		       b.check_in_date::text, b.check_out_date::text,
		       b.number_of_guests, b.number_of_months,
		       b.monthly_price, b.subtotal, b.service_fee, b.tax_amount,
		       b.discount_amount, b.total_amount, b.currency,
		       b.status::text, b.special_requests, b.cancellation_reason,
		       b.confirmed_at, b.cancelled_at, b.created_at,
		       pay.status
		FROM bookings b
		JOIN users u ON u.id=b.user_id
		JOIN properties p ON p.id=b.property_id
		JOIN cities c ON c.id=p.city_id
		LEFT JOIN property_images pi ON pi.property_id=p.id AND pi.is_primary=TRUE
		LEFT JOIN users ou ON ou.id=b.owner_id
		LEFT JOIN payments pay ON pay.booking_id=b.id
		WHERE b.id=$1`, id,
	).Scan(
		&b.ID, &b.BookingCode,
		&b.UserID, &userName, &userEmail, &userPhone,
		&b.PropertyID, &propTitle, &propType, &propImage,
		&cityName,
		&ownerID, &ownerName,
		&b.CheckInDate, &b.CheckOutDate,
		&b.NumberOfGuests, &b.NumberOfMonths,
		&b.MonthlyPrice, &b.Subtotal, &b.ServiceFee, &b.TaxAmount,
		&b.DiscountAmount, &b.TotalAmount, &b.Currency,
		&b.Status, &specialReqs, &cancelReason,
		&confirmedAt, &cancelledAt, &b.CreatedAt,
		&payStatus,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("booking not found")
	}
	if err != nil {
		return nil, err
	}

	b.UserName = userName.String
	b.UserEmail = userEmail.String
	b.UserPhone = userPhone.String
	b.PropertyTitle = propTitle.String
	b.PropertyType = propType.String
	b.PropertyImage = propImage.String
	b.CityName = cityName.String
	b.OwnerID = ownerID.String
	b.OwnerName = ownerName.String
	b.SpecialRequests = specialReqs.String
	b.CancellationReason = cancelReason.String
	if confirmedAt.Valid {
		b.ConfirmedAt = &confirmedAt.Time
	}
	if cancelledAt.Valid {
		b.CancelledAt = &cancelledAt.Time
	}
	if payStatus.Valid {
		b.HasPayment = true
		b.PaymentStatus = payStatus.String
	}

	return b, nil
}

// ─── List ─────────────────────────────────────────────────────────────────────

func (s *Service) List(f BookingListFilter) ([]Booking, int, error) {
	conds := []string{"b.id IS NOT NULL"}
	args := []interface{}{}
	idx := 1

	if f.UserID != "" {
		conds = append(conds, fmt.Sprintf("b.user_id=$%d", idx))
		args = append(args, f.UserID)
		idx++
	}
	if f.OwnerID != "" {
		conds = append(conds, fmt.Sprintf("b.owner_id=$%d", idx))
		args = append(args, f.OwnerID)
		idx++
	}
	if f.PropertyID != "" {
		conds = append(conds, fmt.Sprintf("b.property_id=$%d", idx))
		args = append(args, f.PropertyID)
		idx++
	}
	if f.SubAdminID != "" {
		conds = append(conds, fmt.Sprintf("b.sub_admin_id=$%d", idx))
		args = append(args, f.SubAdminID)
		idx++
	}
	if f.CityID != "" {
		conds = append(conds, fmt.Sprintf("p.city_id=$%d", idx))
		args = append(args, f.CityID)
		idx++
	}
	if f.Status != "" {
		conds = append(conds, fmt.Sprintf("b.status=$%d", idx))
		args = append(args, f.Status)
		idx++
	}
	if f.Search != "" {
		conds = append(conds, fmt.Sprintf(
			`(u.full_name ILIKE $%d OR u.email ILIKE $%d OR b.booking_code ILIKE $%d OR p.title ILIKE $%d)`,
			idx, idx, idx, idx))
		args = append(args, "%"+f.Search+"%")
		idx++
	}

	where := "WHERE " + strings.Join(conds, " AND ")

	var total int
	_ = s.db.QueryRow(fmt.Sprintf(`
		SELECT COUNT(*) FROM bookings b
		JOIN properties p ON p.id=b.property_id %s`, where), args...).Scan(&total)

	if f.Page < 1 {
		f.Page = 1
	}
	if f.PerPage < 1 {
		f.PerPage = 10
	}
	offset := (f.Page - 1) * f.PerPage
	args = append(args, f.PerPage, offset)

	rows, err := s.db.Query(fmt.Sprintf(`
		SELECT b.id, b.booking_code,
		       b.user_id, u.full_name, u.email,
		       b.property_id, p.title, p.property_type::text, c.name,
		       COALESCE(pi.image_url,''),
		       b.owner_id,
		       COALESCE(ou.full_name,'') AS owner_name,
		       COALESCE(sa.full_name,'') AS sub_admin_name,
		       b.check_in_date::text, b.check_out_date::text,
		       b.number_of_months, b.monthly_price, b.total_amount, b.currency,
		       b.status::text, b.created_at,
		       COALESCE(pay.status::text,'') AS pay_status
		FROM bookings b
		JOIN users u ON u.id=b.user_id
		JOIN properties p ON p.id=b.property_id
		JOIN cities c ON c.id=p.city_id
		LEFT JOIN property_images pi ON pi.property_id=p.id AND pi.is_primary=TRUE
		LEFT JOIN users ou ON ou.id=b.owner_id
		LEFT JOIN users sa ON sa.id=b.sub_admin_id
		LEFT JOIN payments pay ON pay.booking_id=b.id
		%s ORDER BY b.created_at DESC
		LIMIT $%d OFFSET $%d`, where, idx, idx+1), args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var list []Booking
	for rows.Next() {
		b := Booking{}
		var ownerID sql.NullString
		if err := rows.Scan(
			&b.ID, &b.BookingCode,
			&b.UserID, &b.UserName, &b.UserEmail,
			&b.PropertyID, &b.PropertyTitle, &b.PropertyType, &b.CityName,
			&b.PropertyImage,
			&ownerID,
			&b.OwnerName,
			&b.SubAdminName,
			&b.CheckInDate, &b.CheckOutDate,
			&b.NumberOfMonths, &b.MonthlyPrice, &b.TotalAmount, &b.Currency,
			&b.Status, &b.CreatedAt,
			&b.PaymentStatus,
		); err != nil {
			continue
		}
		b.OwnerID = ownerID.String
		if b.PaymentStatus != "" {
			b.HasPayment = true
		}
		list = append(list, b)
	}
	return list, total, nil
}

// ─── Update Status ────────────────────────────────────────────────────────────

func (s *Service) UpdateStatus(id, actorID, actorRole, newStatus, reason string) (*Booking, error) {
	// Fetch current booking
	var currentStatus, userID, ownerID, subAdminID sql.NullString
	err := s.db.QueryRow(
		`SELECT status, user_id, owner_id, sub_admin_id FROM bookings WHERE id=$1`, id,
	).Scan(&currentStatus, &userID, &ownerID, &subAdminID)
	if err == sql.ErrNoRows {
		return nil, errors.New("booking not found")
	}

	// Ownership checks
	switch actorRole {
	case "user":
		if userID.String != actorID {
			return nil, errors.New("access denied")
		}
		if newStatus != "cancelled" {
			return nil, errors.New("users can only cancel bookings")
		}
	case "owner":
		if ownerID.String != actorID {
			return nil, errors.New("access denied")
		}
	case "sub_admin":
		if subAdminID.String != actorID {
			return nil, errors.New("access denied")
		}
	}

	var confirmedAt, cancelledAt interface{}
	if newStatus == "confirmed" {
		confirmedAt = time.Now()
	}
	if newStatus == "cancelled" {
		cancelledAt = time.Now()
	}

	_, err = s.db.Exec(`
		UPDATE bookings SET
			status=$1,
			cancellation_reason=COALESCE(NULLIF($2,''), cancellation_reason),
			cancelled_by=CASE WHEN $1='cancelled' THEN $3::uuid ELSE cancelled_by END,
			cancelled_at=COALESCE($4, cancelled_at),
			confirmed_at=COALESCE($5, confirmed_at)
		WHERE id=$6`,
		newStatus, reason, actorID, cancelledAt, confirmedAt, id,
	)
	if err != nil {
		return nil, err
	}

	// If cancelled, free the room
	if newStatus == "cancelled" || newStatus == "rejected" || newStatus == "checked_out" {
		_, _ = s.db.Exec(`
			UPDATE apartment_rooms SET status='available', current_booking_id=NULL
			WHERE current_booking_id=$1`, id)
	}
	// If confirmed, room stays booked
	if newStatus == "confirmed" {
		_, _ = s.db.Exec(`
			UPDATE apartment_rooms SET status='booked'
			WHERE current_booking_id=$1`, id)
	}

	// Record history
	_, _ = s.db.Exec(`
		INSERT INTO booking_status_history (booking_id, old_status, new_status, changed_by, reason)
		VALUES ($1,$2,$3,$4,$5)`,
		id, currentStatus.String, newStatus, actorID, reason,
	)

	return s.GetByID(id, actorID, actorRole)
}

// ─── Cancel ───────────────────────────────────────────────────────────────────

func (s *Service) Cancel(id, userID, reason string) (*Booking, error) {
	return s.UpdateStatus(id, userID, "user", "cancelled", reason)
}

// ─── National ID helpers used by handler ─────────────────────────────────────

func (s *Service) SaveNationalID(bookingID, userID, frontPath, backPath, idType string) error {
	_, err := s.db.Exec(
		`UPDATE bookings
		 SET national_id_url=$1, national_id_back_url=NULLIF($2,''), national_id_type=$3
		 WHERE id=$4`,
		frontPath, backPath, idType, bookingID,
	)
	return err
}

type NationalIDInfo struct {
	FrontURL string `json:"url"`       // kept as "url" for backward compat
	BackURL  string `json:"back_url"`
	Type     string `json:"type"`
}

func (s *Service) GetNationalIDInfo(bookingID string) (*NationalIDInfo, error) {
	var front, back, idType sql.NullString
	err := s.db.QueryRow(
		`SELECT national_id_url, national_id_back_url, national_id_type FROM bookings WHERE id=$1`,
		bookingID,
	).Scan(&front, &back, &idType)
	if err != nil {
		return nil, err
	}
	return &NationalIDInfo{
		FrontURL: front.String,
		BackURL:  back.String,
		Type:     idType.String,
	}, nil
}

type StatusHistoryEntry struct {
	ID         string     `json:"id"`
	OldStatus  string     `json:"old_status"`
	NewStatus  string     `json:"new_status"`
	ChangedBy  string     `json:"changed_by,omitempty"`
	ChangerName string    `json:"changer_name,omitempty"`
	Reason     string     `json:"reason,omitempty"`
	CreatedAt  time.Time  `json:"created_at"`
}

func (s *Service) GetHistory(bookingID string) ([]StatusHistoryEntry, error) {
	rows, err := s.db.Query(`
		SELECT h.id, COALESCE(h.old_status::text,''), h.new_status::text,
		       COALESCE(h.changed_by::text,''), COALESCE(u.full_name,''),
		       COALESCE(h.reason,''), h.created_at
		FROM booking_status_history h
		LEFT JOIN users u ON u.id=h.changed_by
		WHERE h.booking_id=$1 ORDER BY h.created_at ASC`, bookingID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var history []StatusHistoryEntry
	for rows.Next() {
		e := StatusHistoryEntry{}
		_ = rows.Scan(&e.ID, &e.OldStatus, &e.NewStatus, &e.ChangedBy, &e.ChangerName, &e.Reason, &e.CreatedAt)
		history = append(history, e)
	}
	return history, nil
}
