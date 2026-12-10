package rooms

import "time"

type Room struct {
	ID                 string    `json:"id"`
	PropertyID         string    `json:"property_id"`
	PropertyTitle      string    `json:"property_title,omitempty"`
	RoomNumber         string    `json:"room_number"`
	RoomType           string    `json:"room_type"`
	FloorNumber        *int      `json:"floor_number,omitempty"`
	AreaSqm            *float64  `json:"area_sqm,omitempty"`
	MonthlyPrice       float64   `json:"monthly_price"`
	Currency           string    `json:"currency"`
	MaxOccupants       int       `json:"max_occupants"`
	IsFurnished        bool      `json:"is_furnished"`
	HasPrivateBathroom bool      `json:"has_private_bathroom"`
	HasBalcony         bool      `json:"has_balcony"`
	Status             string    `json:"status"`
	Description        string    `json:"description,omitempty"`
	AvailableFrom      string    `json:"available_from,omitempty"`
	CurrentBookingID   string    `json:"current_booking_id,omitempty"`
	ImageURL           string    `json:"image_url,omitempty"`
	CreatedAt          time.Time `json:"created_at"`
}

type CreateRoomRequest struct {
	RoomNumber         string   `json:"room_number" binding:"required"`
	RoomType           string   `json:"room_type" binding:"required,oneof=studio one_bedroom two_bedroom three_bedroom four_bedroom shared other"`
	FloorNumber        *int     `json:"floor_number"`
	AreaSqm            *float64 `json:"area_sqm"`
	MonthlyPrice       float64  `json:"monthly_price" binding:"required,min=0"`
	MaxOccupants       int      `json:"max_occupants" binding:"min=1"`
	IsFurnished        bool     `json:"is_furnished"`
	HasPrivateBathroom bool     `json:"has_private_bathroom"`
	HasBalcony         bool     `json:"has_balcony"`
	Description        string   `json:"description"`
	AvailableFrom      string   `json:"available_from"`
	ImageURL           string   `json:"image_url"`
}

type UpdateRoomRequest struct {
	RoomNumber         string   `json:"room_number"`
	RoomType           string   `json:"room_type"`
	FloorNumber        *int     `json:"floor_number"`
	AreaSqm            *float64 `json:"area_sqm"`
	MonthlyPrice       *float64 `json:"monthly_price"`
	MaxOccupants       *int     `json:"max_occupants"`
	IsFurnished        *bool    `json:"is_furnished"`
	HasPrivateBathroom *bool    `json:"has_private_bathroom"`
	HasBalcony         *bool    `json:"has_balcony"`
	Status             string   `json:"status"`
	Description        string   `json:"description"`
	AvailableFrom      string   `json:"available_from"`
	ImageURL           string   `json:"image_url"`
}
