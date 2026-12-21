package bookings

import "time"

type Booking struct {
	ID                 string     `json:"id"`
	BookingCode        string     `json:"booking_code"`
	UserID             string     `json:"user_id"`
	UserName           string     `json:"user_name,omitempty"`
	UserEmail          string     `json:"user_email,omitempty"`
	UserPhone          string     `json:"user_phone,omitempty"`
	PropertyID         string     `json:"property_id"`
	PropertyTitle      string     `json:"property_title,omitempty"`
	PropertyType       string     `json:"property_type,omitempty"`
	PropertyImage      string     `json:"property_image,omitempty"`
	CityName           string     `json:"city_name,omitempty"`
	OwnerID            string     `json:"owner_id,omitempty"`
	OwnerName          string     `json:"owner_name,omitempty"`
	SubAdminName       string     `json:"sub_admin_name,omitempty"`
	CheckInDate        string     `json:"check_in_date"`
	CheckOutDate       string     `json:"check_out_date"`
	NumberOfGuests     int        `json:"number_of_guests"`
	NumberOfMonths     int        `json:"number_of_months"`
	MonthlyPrice       float64    `json:"monthly_price"`
	Subtotal           float64    `json:"subtotal"`
	ServiceFee         float64    `json:"service_fee"`
	TaxAmount          float64    `json:"tax_amount"`
	DiscountAmount     float64    `json:"discount_amount"`
	TotalAmount        float64    `json:"total_amount"`
	Currency           string     `json:"currency"`
	Status             string     `json:"status"`
	SpecialRequests    string     `json:"special_requests,omitempty"`
	CancellationReason string     `json:"cancellation_reason,omitempty"`
	ConfirmedAt        *time.Time `json:"confirmed_at,omitempty"`
	CancelledAt        *time.Time `json:"cancelled_at,omitempty"`
	CreatedAt          time.Time  `json:"created_at"`
	HasPayment         bool       `json:"has_payment"`
	PaymentStatus      string     `json:"payment_status,omitempty"`
	RoomID             string     `json:"room_id,omitempty"`
	RoomNumber         string     `json:"room_number,omitempty"`
	RoomType           string     `json:"room_type,omitempty"`
	NationalIDURL      string     `json:"national_id_url,omitempty"`
	NationalIDType     string     `json:"national_id_type,omitempty"`
}

type CreateBookingRequest struct {
	PropertyID      string `json:"property_id" binding:"required"`
	RoomID          string `json:"room_id"`
	CheckInDate     string `json:"check_in_date" binding:"required"`
	CheckOutDate    string `json:"check_out_date" binding:"required"`
	NumberOfGuests  int    `json:"number_of_guests" binding:"min=1"`
	SpecialRequests string `json:"special_requests"`
	NationalIDURL   string `json:"national_id_url"`
	NationalIDType  string `json:"national_id_type"`
}

type CancelBookingRequest struct {
	Reason string `json:"reason" binding:"required"`
}

type UpdateStatusRequest struct {
	Status string `json:"status" binding:"required,oneof=confirmed rejected cancelled checked_in checked_out expired"`
	Reason string `json:"reason"`
}

type BookingListFilter struct {
	UserID     string
	OwnerID    string
	PropertyID string
	SubAdminID string
	CityID     string
	Status     string
	Search     string
	Page       int
	PerPage    int
}

type PriceCalculation struct {
	MonthlyPrice   float64 `json:"monthly_price"`
	NumberOfMonths int     `json:"number_of_months"`
	Subtotal       float64 `json:"subtotal"`
	ServiceFee     float64 `json:"service_fee"`
	TaxAmount      float64 `json:"tax_amount"`
	TotalAmount    float64 `json:"total_amount"`
	Currency       string  `json:"currency"`
}
