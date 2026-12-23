package payments

import "time"

type Payment struct {
	ID               string     `json:"id"`
	PaymentCode      string     `json:"payment_code"`
	BookingID        string     `json:"booking_id"`
	BookingCode      string     `json:"booking_code,omitempty"`
	UserID           string     `json:"user_id"`
	UserName         string     `json:"user_name,omitempty"`
	UserEmail        string     `json:"user_email,omitempty"`
	PropertyTitle    string     `json:"property_title,omitempty"`
	PropertyType     string     `json:"property_type,omitempty"`
	CityName         string     `json:"city_name,omitempty"`
	Method           string     `json:"method"`
	Amount           float64    `json:"amount"`
	Currency         string     `json:"currency"`
	TransactionID    string     `json:"transaction_id"`
	ScreenshotURL    string     `json:"screenshot_url"`
	PayerName        string     `json:"payer_name,omitempty"`
	PayerPhone       string     `json:"payer_phone,omitempty"`
	PaymentDate      *time.Time `json:"payment_date,omitempty"`
	Notes            string     `json:"notes,omitempty"`
	Status           string     `json:"status"`
	PaymentDeadline  *time.Time `json:"payment_deadline,omitempty"`
	RoomID           string     `json:"room_id,omitempty"`
	VerifiedBy       string     `json:"verified_by,omitempty"`
	VerifierName     string     `json:"verifier_name,omitempty"`
	VerifiedAt       *time.Time `json:"verified_at,omitempty"`
	RejectionReason  string     `json:"rejection_reason,omitempty"`
	RefundAmount     *float64   `json:"refund_amount,omitempty"`
	RefundedAt       *time.Time `json:"refunded_at,omitempty"`
	CreatedAt        time.Time  `json:"created_at"`
}

type SubmitPaymentRequest struct {
	BookingID     string `form:"booking_id" binding:"required"`
	Method        string `form:"method" binding:"required,oneof=telebirr cbe_birr awash_birr dashen_birr bank_transfer chapa cash"`
	TransactionID string `form:"transaction_id" binding:"required"`
	PayerName     string `form:"payer_name"`
	PayerPhone    string `form:"payer_phone"`
	PaymentDate   string `form:"payment_date"`
	Notes         string `form:"notes"`
}

type VerifyPaymentRequest struct {
	Action  string `json:"action" binding:"required,oneof=approved rejected flagged"`
	Remarks string `json:"remarks"`
}

type PaymentListFilter struct {
	UserID     string
	OwnerID    string
	SubAdminID string
	CityID     string
	Status     string
	Method     string
	Search     string
	Page       int
	PerPage    int
}

type PaymentVerification struct {
	ID         string    `json:"id"`
	PaymentID  string    `json:"payment_id"`
	VerifierID string    `json:"verifier_id"`
	VerifierName string  `json:"verifier_name"`
	Action     string    `json:"action"`
	Remarks    string    `json:"remarks,omitempty"`
	CreatedAt  time.Time `json:"created_at"`
}

var PaymentMethods = []map[string]string{
	{"id": "telebirr",     "name": "Telebirr",       "icon": "telebirr",      "description": "Pay using Telebirr mobile wallet"},
	{"id": "cbe_birr",    "name": "CBE Birr",        "icon": "cbe",           "description": "Commercial Bank of Ethiopia mobile payment"},
	{"id": "awash_birr",  "name": "Awash Birr",      "icon": "awash",         "description": "Awash Bank mobile wallet"},
	{"id": "dashen_birr", "name": "Dashen Birr",     "icon": "dashen",        "description": "Dashen Bank mobile wallet"},
	{"id": "bank_transfer","name": "Bank Transfer",  "icon": "bank",          "description": "Direct bank transfer"},
	{"id": "chapa",       "name": "Chapa",           "icon": "chapa",         "description": "Pay securely with Chapa"},
	{"id": "cash",        "name": "Cash Payment",    "icon": "cash",          "description": "Pay in cash to landlord"},
}
