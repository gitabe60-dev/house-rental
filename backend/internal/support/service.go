package support

import (
	"database/sql"
	"errors"
	"fmt"
	"house-rental/utils"
	"time"
)

type Ticket struct {
	ID         string    `json:"id"`
	TicketCode string    `json:"ticket_code"`
	UserID     string    `json:"user_id"`
	UserName   string    `json:"user_name,omitempty"`
	UserEmail  string    `json:"user_email,omitempty"`
	Subject    string    `json:"subject"`
	Category   string    `json:"category,omitempty"`
	Priority   string    `json:"priority"`
	Status     string    `json:"status"`
	AssignedTo string    `json:"assigned_to,omitempty"`
	AssigneeName string  `json:"assignee_name,omitempty"`
	BookingID  string    `json:"booking_id,omitempty"`
	PaymentID  string    `json:"payment_id,omitempty"`
	Messages   []Message `json:"messages,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
	ResolvedAt *time.Time `json:"resolved_at,omitempty"`
}

type Message struct {
	ID            string    `json:"id"`
	TicketID      string    `json:"ticket_id"`
	SenderID      string    `json:"sender_id"`
	SenderName    string    `json:"sender_name"`
	SenderRole    string    `json:"sender_role"`
	Message       string    `json:"message"`
	AttachmentURL string    `json:"attachment_url,omitempty"`
	IsInternal    bool      `json:"is_internal"`
	CreatedAt     time.Time `json:"created_at"`
}

type CreateTicketRequest struct {
	Subject   string `json:"subject" binding:"required,min=5,max=200"`
	Category  string `json:"category"`
	Priority  string `json:"priority" binding:"oneof=low medium high urgent"`
	Message   string `json:"message" binding:"required"`
	BookingID string `json:"booking_id"`
	PaymentID string `json:"payment_id"`
}

type ReplyRequest struct {
	Message       string `json:"message" binding:"required"`
	AttachmentURL string `json:"attachment_url"`
	IsInternal    bool   `json:"is_internal"`
}

type UpdateTicketRequest struct {
	Status     string `json:"status" binding:"oneof=open in_progress resolved closed"`
	AssignedTo string `json:"assigned_to"`
}

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) Create(req CreateTicketRequest, userID string) (*Ticket, error) {
	code := utils.GenerateCode("TK")
	priority := req.Priority
	if priority == "" {
		priority = "medium"
	}

	var bookingID, paymentID interface{}
	if req.BookingID != "" {
		bookingID = req.BookingID
	}
	if req.PaymentID != "" {
		paymentID = req.PaymentID
	}

	var id string
	err := s.db.QueryRow(`
		INSERT INTO support_tickets (ticket_code, user_id, subject, category, priority, status, booking_id, payment_id)
		VALUES ($1,$2,$3,$4,$5,'open',$6,$7)
		RETURNING id`,
		code, userID, req.Subject, req.Category, priority, bookingID, paymentID,
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to create ticket: %w", err)
	}

	// Add first message
	_, _ = s.db.Exec(`
		INSERT INTO support_messages (ticket_id, sender_id, message)
		VALUES ($1,$2,$3)`, id, userID, req.Message)

	return s.GetByID(id, userID, "user")
}

func (s *Service) GetByID(id, actorID, actorRole string) (*Ticket, error) {
	t := &Ticket{}
	var (
		userName, userEmail, category sql.NullString
		assignedTo, assigneeName      sql.NullString
		bookingID, paymentID          sql.NullString
		resolvedAt                    sql.NullTime
	)

	err := s.db.QueryRow(`
		SELECT t.id, t.ticket_code, t.user_id, u.full_name, u.email,
		       t.subject, t.category, t.priority::text, t.status::text,
		       t.assigned_to, au.full_name,
		       COALESCE(t.booking_id::text,''), COALESCE(t.payment_id::text,''),
		       t.created_at, t.resolved_at
		FROM support_tickets t
		JOIN users u ON u.id=t.user_id
		LEFT JOIN users au ON au.id=t.assigned_to
		WHERE t.id=$1`, id,
	).Scan(
		&t.ID, &t.TicketCode, &t.UserID, &userName, &userEmail,
		&t.Subject, &category, &t.Priority, &t.Status,
		&assignedTo, &assigneeName,
		&bookingID, &paymentID,
		&t.CreatedAt, &resolvedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("ticket not found")
	}
	if err != nil {
		return nil, err
	}

	t.UserName = userName.String
	t.UserEmail = userEmail.String
	t.Category = category.String
	t.AssignedTo = assignedTo.String
	t.AssigneeName = assigneeName.String
	t.BookingID = bookingID.String
	t.PaymentID = paymentID.String
	if resolvedAt.Valid {
		t.ResolvedAt = &resolvedAt.Time
	}

	// Load messages
	msgs, _ := s.GetMessages(id, actorRole == "sub_admin" || actorRole == "super_admin")
	t.Messages = msgs

	return t, nil
}

func (s *Service) GetMessages(ticketID string, includeInternal bool) ([]Message, error) {
	q := `
		SELECT m.id, m.ticket_id, m.sender_id, u.full_name, u.role::text,
		       m.message, COALESCE(m.attachment_url,''), m.is_internal, m.created_at
		FROM support_messages m
		JOIN users u ON u.id=m.sender_id
		WHERE m.ticket_id=$1`
	if !includeInternal {
		q += " AND m.is_internal=FALSE"
	}
	q += " ORDER BY m.created_at ASC"

	rows, err := s.db.Query(q, ticketID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var msgs []Message
	for rows.Next() {
		m := Message{}
		_ = rows.Scan(&m.ID, &m.TicketID, &m.SenderID, &m.SenderName, &m.SenderRole,
			&m.Message, &m.AttachmentURL, &m.IsInternal, &m.CreatedAt)
		msgs = append(msgs, m)
	}
	return msgs, nil
}

func (s *Service) Reply(ticketID, senderID, actorRole, message, attachURL string, isInternal bool) (*Message, error) {
	// Non-admins cannot send internal notes
	if isInternal && actorRole != "sub_admin" && actorRole != "super_admin" {
		isInternal = false
	}

	var id string
	var attachInterface interface{}
	if attachURL != "" {
		attachInterface = attachURL
	}
	err := s.db.QueryRow(`
		INSERT INTO support_messages (ticket_id, sender_id, message, attachment_url, is_internal)
		VALUES ($1,$2,$3,$4,$5) RETURNING id`,
		ticketID, senderID, message, attachInterface, isInternal,
	).Scan(&id)
	if err != nil {
		return nil, err
	}

	// Re-open ticket if closed/resolved and user replies
	if actorRole == "user" {
		_, _ = s.db.Exec(
			`UPDATE support_tickets SET status='open' WHERE id=$1 AND status IN ('resolved','closed')`,
			ticketID)
	}

	m := &Message{}
	_ = s.db.QueryRow(`
		SELECT m.id, m.ticket_id, m.sender_id, u.full_name, u.role::text,
		       m.message, COALESCE(m.attachment_url,''), m.is_internal, m.created_at
		FROM support_messages m JOIN users u ON u.id=m.sender_id
		WHERE m.id=$1`, id,
	).Scan(&m.ID, &m.TicketID, &m.SenderID, &m.SenderName, &m.SenderRole,
		&m.Message, &m.AttachmentURL, &m.IsInternal, &m.CreatedAt)
	return m, nil
}

func (s *Service) UpdateStatus(id string, req UpdateTicketRequest) error {
	var resolvedAt interface{}
	if req.Status == "resolved" || req.Status == "closed" {
		resolvedAt = time.Now()
	}
	var assignedTo interface{}
	if req.AssignedTo != "" {
		assignedTo = req.AssignedTo
	}
	_, err := s.db.Exec(`
		UPDATE support_tickets SET
			status=COALESCE(NULLIF($1,'')::ticket_status, status),
			assigned_to=COALESCE($2, assigned_to),
			resolved_at=COALESCE($3, resolved_at)
		WHERE id=$4`,
		req.Status, assignedTo, resolvedAt, id)
	return err
}

func (s *Service) List(userID, actorRole, cityID, status string, page, perPage int) ([]Ticket, int, error) {
	args := []interface{}{}
	conds := []string{"1=1"}
	idx := 1

	if userID != "" && actorRole == "user" {
		conds = append(conds, fmt.Sprintf("t.user_id=$%d", idx))
		args = append(args, userID)
		idx++
	}
	if status != "" {
		conds = append(conds, fmt.Sprintf("t.status=$%d", idx))
		args = append(args, status)
		idx++
	}

	where := fmt.Sprintf("WHERE %s", joinConds(conds))

	var total int
	_ = s.db.QueryRow(fmt.Sprintf(`SELECT COUNT(*) FROM support_tickets t %s`, where), args...).Scan(&total)

	if page < 1 {
		page = 1
	}
	if perPage < 1 {
		perPage = 10
	}
	offset := (page - 1) * perPage
	args = append(args, perPage, offset)

	rows, err := s.db.Query(fmt.Sprintf(`
		SELECT t.id, t.ticket_code, t.user_id, u.full_name, u.email,
		       t.subject, COALESCE(t.category,''), t.priority::text, t.status::text,
		       COALESCE(t.assigned_to::text,''), t.created_at
		FROM support_tickets t
		JOIN users u ON u.id=t.user_id
		%s ORDER BY t.created_at DESC
		LIMIT $%d OFFSET $%d`, where, idx, idx+1), args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var list []Ticket
	for rows.Next() {
		t := Ticket{}
		var uName, uEmail, assignedTo sql.NullString
		_ = rows.Scan(&t.ID, &t.TicketCode, &t.UserID, &uName, &uEmail,
			&t.Subject, &t.Category, &t.Priority, &t.Status,
			&assignedTo, &t.CreatedAt)
		t.UserName = uName.String
		t.UserEmail = uEmail.String
		t.AssignedTo = assignedTo.String
		list = append(list, t)
	}
	return list, total, nil
}

func joinConds(conds []string) string {
	result := ""
	for i, c := range conds {
		if i > 0 {
			result += " AND "
		}
		result += c
	}
	return result
}
