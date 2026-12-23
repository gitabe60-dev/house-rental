package payments

import (
	"database/sql"
	"errors"
	"fmt"
	"house-rental/utils"
	"strings"
	"time"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

// DB exposes the database connection for direct queries in handler
func (s *Service) DB() *sql.DB { return s.db }

// ─── Submit Payment ───────────────────────────────────────────────────────────

func (s *Service) Submit(req SubmitPaymentRequest, screenshotURL, screenshotHash, userID string) (*Payment, error) {
	// Validate booking belongs to user and is in pending state
	var bookingUserID, bookingStatus string
	var totalAmount float64
	var currency string
	err := s.db.QueryRow(
		`SELECT user_id, status, total_amount, currency FROM bookings WHERE id=$1`,
		req.BookingID,
	).Scan(&bookingUserID, &bookingStatus, &totalAmount, &currency)
	if err == sql.ErrNoRows {
		return nil, errors.New("booking not found")
	}
	if bookingUserID != userID {
		return nil, errors.New("this booking does not belong to you")
	}
	if bookingStatus == "cancelled" || bookingStatus == "rejected" {
		return nil, fmt.Errorf("cannot pay for a %s booking", bookingStatus)
	}

	// Check for duplicate transaction ID on same booking
	var dupExists bool
	_ = s.db.QueryRow(
		`SELECT EXISTS(SELECT 1 FROM payments WHERE booking_id=$1 AND transaction_id=$2)`,
		req.BookingID, req.TransactionID,
	).Scan(&dupExists)
	if dupExists {
		return nil, errors.New("transaction ID already submitted for this booking")
	}

	// Check if a verified payment already exists
	var verifiedExists bool
	_ = s.db.QueryRow(
		`SELECT EXISTS(SELECT 1 FROM payments WHERE booking_id=$1 AND status='verified')`,
		req.BookingID,
	).Scan(&verifiedExists)
	if verifiedExists {
		return nil, errors.New("this booking already has a verified payment")
	}

	var paymentDate interface{}
	if req.PaymentDate != "" {
		if t, err := time.Parse("2006-01-02", req.PaymentDate); err == nil {
			paymentDate = t
		}
	}

	code := utils.GenerateCode("PAY")
	deadline := time.Now().Add(24 * time.Hour)

	var id string
	err = s.db.QueryRow(`
		INSERT INTO payments (
			payment_code, booking_id, user_id, method, amount, currency,
			transaction_id, screenshot_url, screenshot_hash,
			payer_name, payer_phone, payment_date, notes, status, payment_deadline
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,'pending',$14)
		RETURNING id`,
		code, req.BookingID, userID, req.Method, totalAmount, currency,
		req.TransactionID, screenshotURL, screenshotHash,
		req.PayerName, req.PayerPhone, paymentDate, req.Notes, deadline,
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to submit payment: %w", err)
	}

	// Notify admins AND property owner to review within 24 hours
	_, _ = s.db.Exec(`
		INSERT INTO notifications (user_id, type, title, message, reference_id)
		SELECT id, 'payment_submitted',
		       '💳 New Payment — Review within 24 hours',
		       'A payment screenshot has been submitted and requires your verification within 24 hours.',
		       $1::uuid
		FROM users WHERE role IN ('super_admin','sub_admin') AND is_active=TRUE
		LIMIT 5`, id)

	// Also notify the property owner
	_, _ = s.db.Exec(`
		INSERT INTO notifications (user_id, type, title, message, reference_id)
		SELECT p.owner_id, 'payment_submitted',
		       '💳 New Payment — Review within 24 hours',
		       'A tenant submitted a payment for your property. Please review and verify or reject within 24 hours.',
		       $1::uuid
		FROM bookings b
		JOIN properties p ON p.id = b.property_id
		WHERE b.id = $2 AND p.owner_id IS NOT NULL
		LIMIT 1`, id, req.BookingID)

	return s.GetByID(id, userID, "user")
}

// ─── Get By ID ────────────────────────────────────────────────────────────────

func (s *Service) GetByID(id, actorID, actorRole string) (*Payment, error) {
	p := &Payment{}
	var (
		userName, userEmail, bookingCode       sql.NullString
		propTitle, propType, cityName          sql.NullString
		payerName, payerPhone, notes           sql.NullString
		verifiedBy, verifierName, rejectReason sql.NullString
		paymentDate, verifiedAt, refundedAt    sql.NullTime
		deadlineTime                           sql.NullTime
		refundAmount                           sql.NullFloat64
	)

	err := s.db.QueryRow(`
		SELECT pay.id, pay.payment_code,
		       pay.booking_id, b.booking_code,
		       pay.user_id, u.full_name, u.email,
		       p.title, p.property_type::text, c.name,
		       pay.method::text, pay.amount, pay.currency,
		       pay.transaction_id, pay.screenshot_url,
		       pay.payer_name, pay.payer_phone, pay.payment_date, pay.notes,
		       pay.status::text,
		       pay.verified_by, vu.full_name,
		       pay.verified_at, pay.rejection_reason,
		       pay.refund_amount, pay.refunded_at,
		       pay.created_at, pay.payment_deadline
		FROM payments pay
		JOIN bookings b ON b.id=pay.booking_id
		JOIN users u ON u.id=pay.user_id
		JOIN properties p ON p.id=b.property_id
		JOIN cities c ON c.id=p.city_id
		LEFT JOIN users vu ON vu.id=pay.verified_by
		WHERE pay.id=$1`, id,
	).Scan(
		&p.ID, &p.PaymentCode,
		&p.BookingID, &bookingCode,
		&p.UserID, &userName, &userEmail,
		&propTitle, &propType, &cityName,
		&p.Method, &p.Amount, &p.Currency,
		&p.TransactionID, &p.ScreenshotURL,
		&payerName, &payerPhone, &paymentDate, &notes,
		&p.Status,
		&verifiedBy, &verifierName,
		&verifiedAt, &rejectReason,
		&refundAmount, &refundedAt,
		&p.CreatedAt, &deadlineTime,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("payment not found")
	}
	if err != nil {
		return nil, err
	}

	p.BookingCode = bookingCode.String
	p.UserName = userName.String
	p.UserEmail = userEmail.String
	p.PropertyTitle = propTitle.String
	p.PropertyType = propType.String
	p.CityName = cityName.String
	p.PayerName = payerName.String
	p.PayerPhone = payerPhone.String
	p.Notes = notes.String
	p.VerifiedBy = verifiedBy.String
	p.VerifierName = verifierName.String
	p.RejectionReason = rejectReason.String
	if paymentDate.Valid {
		p.PaymentDate = &paymentDate.Time
	}
	if verifiedAt.Valid {
		p.VerifiedAt = &verifiedAt.Time
	}
	if refundAmount.Valid {
		p.RefundAmount = &refundAmount.Float64
	}
	if refundedAt.Valid {
		p.RefundedAt = &refundedAt.Time
	}
	if deadlineTime.Valid {
		p.PaymentDeadline = &deadlineTime.Time
	}

	return p, nil
}

// ─── List ─────────────────────────────────────────────────────────────────────

func (s *Service) List(f PaymentListFilter) ([]Payment, int, error) {
	conds := []string{"pay.id IS NOT NULL"}
	args := []interface{}{}
	idx := 1

	if f.UserID != "" {
		conds = append(conds, fmt.Sprintf("pay.user_id=$%d", idx))
		args = append(args, f.UserID)
		idx++
	}
	if f.OwnerID != "" {
		conds = append(conds, fmt.Sprintf("b.owner_id=$%d", idx))
		args = append(args, f.OwnerID)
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
		conds = append(conds, fmt.Sprintf("pay.status=$%d", idx))
		args = append(args, f.Status)
		idx++
	}
	if f.Method != "" {
		conds = append(conds, fmt.Sprintf("pay.method=$%d", idx))
		args = append(args, f.Method)
		idx++
	}
	if f.Search != "" {
		conds = append(conds, fmt.Sprintf(
			`(u.full_name ILIKE $%d OR u.email ILIKE $%d OR pay.payment_code ILIKE $%d OR b.booking_code ILIKE $%d OR pay.transaction_id ILIKE $%d OR p.title ILIKE $%d)`,
			idx, idx, idx, idx, idx, idx))
		args = append(args, "%"+f.Search+"%")
		idx++
	}

	where := "WHERE " + strings.Join(conds, " AND ")

	var total int
	_ = s.db.QueryRow(fmt.Sprintf(`
		SELECT COUNT(*) FROM payments pay
		JOIN bookings b ON b.id=pay.booking_id
		JOIN properties p ON p.id=b.property_id
		%s`, where), args...).Scan(&total)

	if f.Page < 1 {
		f.Page = 1
	}
	if f.PerPage < 1 {
		f.PerPage = 10
	}
	offset := (f.Page - 1) * f.PerPage
	args = append(args, f.PerPage, offset)

	rows, err := s.db.Query(fmt.Sprintf(`
		SELECT pay.id, pay.payment_code,
		       pay.booking_id, b.booking_code,
		       pay.user_id, u.full_name, u.email,
		       p.title, p.property_type::text, c.name,
		       pay.method::text, pay.amount, pay.currency,
		       pay.transaction_id, pay.screenshot_url,
		       COALESCE(pay.payer_name,''), COALESCE(pay.payer_phone,''),
		       COALESCE(pay.rejection_reason,''),
		       pay.status::text, pay.created_at,
		       COALESCE(vu.full_name,'') AS verifier_name,
		       pay.payment_deadline,
		       COALESCE(b.room_id::text,'')
		FROM payments pay
		JOIN bookings b ON b.id=pay.booking_id
		JOIN users u ON u.id=pay.user_id
		JOIN properties p ON p.id=b.property_id
		JOIN cities c ON c.id=p.city_id
		LEFT JOIN users vu ON vu.id=pay.verified_by
		%s ORDER BY pay.created_at DESC
		LIMIT $%d OFFSET $%d`, where, idx, idx+1), args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var list []Payment
	for rows.Next() {
		pay := Payment{}
		var bookCode, uName, uEmail, pTitle, pType, cityName sql.NullString
		var payerName, payerPhone, rejReason, verifierName, roomID string
		var deadline sql.NullTime
		if err := rows.Scan(
			&pay.ID, &pay.PaymentCode,
			&pay.BookingID, &bookCode,
			&pay.UserID, &uName, &uEmail,
			&pTitle, &pType, &cityName,
			&pay.Method, &pay.Amount, &pay.Currency,
			&pay.TransactionID, &pay.ScreenshotURL,
			&payerName, &payerPhone, &rejReason,
			&pay.Status, &pay.CreatedAt,
			&verifierName,
			&deadline,
			&roomID,
		); err != nil {
			continue
		}
		pay.BookingCode     = bookCode.String
		pay.UserName        = uName.String
		pay.UserEmail       = uEmail.String
		pay.PropertyTitle   = pTitle.String
		pay.PropertyType    = pType.String
		pay.CityName        = cityName.String
		pay.PayerName       = payerName
		pay.PayerPhone      = payerPhone
		pay.RejectionReason = rejReason
		pay.VerifierName    = verifierName
		if deadline.Valid {
			pay.PaymentDeadline = &deadline.Time
		}
		pay.RoomID = roomID
		list = append(list, pay)
	}
	return list, total, nil
}

// ─── Verify / Reject ──────────────────────────────────────────────────────────

func (s *Service) Verify(paymentID, verifierID string, req VerifyPaymentRequest) (*Payment, error) {
	// Get payment
	var bookingID, currentStatus string
	err := s.db.QueryRow(
		`SELECT booking_id, status FROM payments WHERE id=$1`, paymentID,
	).Scan(&bookingID, &currentStatus)
	if err == sql.ErrNoRows {
		return nil, errors.New("payment not found")
	}
	if currentStatus == "verified" {
		return nil, errors.New("payment already verified")
	}

	newPayStatus := "verified"
	if req.Action == "rejected" {
		newPayStatus = "rejected"
	} else if req.Action == "flagged" {
		newPayStatus = "under_review"
	}

	now := time.Now()
	_, err = s.db.Exec(`
		UPDATE payments SET
			status=$1,
			verified_by=$2,
			verified_at=$3,
			rejection_reason=COALESCE(NULLIF($4,''), rejection_reason)
		WHERE id=$5`,
		newPayStatus, verifierID, now, req.Remarks, paymentID,
	)
	if err != nil {
		return nil, err
	}

	// Log verification
	_, _ = s.db.Exec(`
		INSERT INTO payment_verifications (payment_id, verifier_id, action, remarks)
		VALUES ($1,$2,$3,$4)`,
		paymentID, verifierID, req.Action, req.Remarks,
	)

	// If approved → confirm booking, mark property + room reserved, notify user
	if req.Action == "approved" {
		_, _ = s.db.Exec(`
			UPDATE bookings SET status='confirmed', confirmed_at=NOW()
			WHERE id=$1`, bookingID)

		// Mark property as unavailable (reserved)
		_, _ = s.db.Exec(`
			UPDATE properties SET is_available=FALSE
			WHERE id = (SELECT property_id FROM bookings WHERE id=$1)`, bookingID)

		// Mark apartment room as booked (if this is a room booking)
		_, _ = s.db.Exec(`
			UPDATE apartment_rooms SET status='booked'
			WHERE current_booking_id=$1`, bookingID)

		var bookerID, bookerEmail, propTitle, bookCode string
		_ = s.db.QueryRow(`
			SELECT b.user_id, u.email, p.title, b.booking_code
			FROM bookings b
			JOIN users u ON u.id=b.user_id
			JOIN properties p ON p.id=b.property_id
			WHERE b.id=$1`, bookingID,
		).Scan(&bookerID, &bookerEmail, &propTitle, &bookCode)

		_, _ = s.db.Exec(`
			INSERT INTO notifications (user_id, type, title, message, reference_id)
			VALUES ($1,'payment_verified',
			        '✅ Payment Verified — Booking Confirmed!',
			        $2, $3::uuid)`,
			bookerID,
			fmt.Sprintf("🎉 Great news! Your payment for '%s' (Booking: %s) has been verified. Your booking is now CONFIRMED. You may move in on your check-in date. The property is now reserved for you.", propTitle, bookCode),
			paymentID,
		)
		_, _ = s.db.Exec(`
			INSERT INTO notifications (user_id, type, title, message, reference_id)
			VALUES ($1,'payment_verified','✅ Payment Approved',$2,$3::uuid)`,
			verifierID,
			fmt.Sprintf("You approved the payment for '%s' (Booking: %s). The property is now reserved.", propTitle, bookCode),
			paymentID,
		)
	}

	// If rejected → release room, keep booking pending so user can resubmit, notify user
	if req.Action == "rejected" {
		// Release the apartment room so it can be booked by others
		_, _ = s.db.Exec(`
			UPDATE apartment_rooms SET status='available', current_booking_id=NULL
			WHERE current_booking_id=$1`, bookingID)

		var bookerID, propTitle, bookCode string
		_ = s.db.QueryRow(`
			SELECT b.user_id, p.title, b.booking_code
			FROM bookings b
			JOIN properties p ON p.id=b.property_id
			WHERE b.id=$1`, bookingID,
		).Scan(&bookerID, &propTitle, &bookCode)

		reason := req.Remarks
		if reason == "" {
			reason = "Payment details could not be verified. Please resubmit with the correct screenshot and transaction ID."
		}

		_, _ = s.db.Exec(`
			INSERT INTO notifications (user_id, type, title, message, reference_id)
			VALUES ($1,'payment_rejected',
			        '❌ Payment Rejected — Action Required',
			        $2, $3::uuid)`,
			bookerID,
			fmt.Sprintf("Your payment for '%s' (Booking: %s) was rejected.\n\nReason: %s\n\nWhat to do: Please check your payment screenshot and transaction ID, then resubmit. Your booking remains open.", propTitle, bookCode, reason),
			paymentID,
		)
	}

	// If flagged → keep room, notify user under review
	if req.Action == "flagged" {
		var bookerID, propTitle, bookCode string
		_ = s.db.QueryRow(`
			SELECT b.user_id, p.title, b.booking_code
			FROM bookings b JOIN properties p ON p.id=b.property_id
			WHERE b.id=$1`, bookingID,
		).Scan(&bookerID, &propTitle, &bookCode)

		_, _ = s.db.Exec(`
			INSERT INTO notifications (user_id, type, title, message, reference_id)
			VALUES ($1,'payment_submitted',
			        '🔍 Payment Under Review',
			        $2, $3::uuid)`,
			bookerID,
			fmt.Sprintf("Your payment for '%s' (Booking: %s) is under additional review. We may contact you for more information. Please wait — no action needed from you right now.", propTitle, bookCode),
			paymentID,
		)
	}

	return s.GetByID(paymentID, verifierID, "owner")
}

// ─── Owner Verify (checks ownership first) ───────────────────────────────────

func (s *Service) OwnerVerify(paymentID, ownerID string, req VerifyPaymentRequest) (*Payment, error) {
	// Confirm the payment belongs to a property owned by this owner
	var count int
	err := s.db.QueryRow(`
		SELECT COUNT(*) FROM payments pay
		JOIN bookings b ON b.id = pay.booking_id
		JOIN properties p ON p.id = b.property_id
		WHERE pay.id=$1 AND p.owner_id=$2`, paymentID, ownerID,
	).Scan(&count)
	if err != nil || count == 0 {
		return nil, errors.New("access denied")
	}
	return s.Verify(paymentID, ownerID, req)
}

// ─── Verifications Log ────────────────────────────────────────────────────────

func (s *Service) GetVerifications(paymentID string) ([]PaymentVerification, error) {
	rows, err := s.db.Query(`
		SELECT pv.id, pv.payment_id, pv.verifier_id, u.full_name, pv.action,
		       COALESCE(pv.remarks,''), pv.created_at
		FROM payment_verifications pv
		JOIN users u ON u.id=pv.verifier_id
		WHERE pv.payment_id=$1 ORDER BY pv.created_at DESC`, paymentID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []PaymentVerification
	for rows.Next() {
		v := PaymentVerification{}
		_ = rows.Scan(&v.ID, &v.PaymentID, &v.VerifierID, &v.VerifierName, &v.Action, &v.Remarks, &v.CreatedAt)
		list = append(list, v)
	}
	return list, nil
}
