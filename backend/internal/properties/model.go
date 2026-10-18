package properties

import "time"

type Property struct {
	ID             string    `json:"id"`
	Title          string    `json:"title"`
	Description    string    `json:"description,omitempty"`
	PropertyType   string    `json:"property_type"`
	CityID         string    `json:"city_id"`
	CityName       string    `json:"city_name"`
	SubAdminID     string    `json:"sub_admin_id"`
	SubAdminName   string    `json:"sub_admin_name,omitempty"`
	OwnerID        string    `json:"owner_id,omitempty"`
	OwnerName      string    `json:"owner_name,omitempty"`
	OwnerPhone     string    `json:"owner_phone,omitempty"`
	Address        string    `json:"address"`
	SubCity        string    `json:"sub_city,omitempty"`
	Woreda         string    `json:"woreda,omitempty"`
	Latitude       *float64  `json:"latitude,omitempty"`
	Longitude      *float64  `json:"longitude,omitempty"`
	MonthlyPrice   float64   `json:"monthly_price"`
	Currency       string    `json:"currency"`
	Bedrooms       *int      `json:"bedrooms,omitempty"`
	Bathrooms      *int      `json:"bathrooms,omitempty"`
	AreaSqm        *float64  `json:"area_sqm,omitempty"`
	FloorNumber    *int      `json:"floor_number,omitempty"`
	TotalFloors    *int      `json:"total_floors,omitempty"`
	IsFurnished    bool      `json:"is_furnished"`
	HasParking     bool      `json:"has_parking"`
	HasWater       bool      `json:"has_water"`
	HasElectricity bool      `json:"has_electricity"`
	HasInternet    bool      `json:"has_internet"`
	IsAvailable    bool      `json:"is_available"`
	AvailableFrom  *string   `json:"available_from,omitempty"`
	IsVerified     bool      `json:"is_verified"`
	ViewCount      int       `json:"view_count"`
	PrimaryImage   string    `json:"primary_image,omitempty"`
	Images         []Image   `json:"images,omitempty"`
	Amenities      []Amenity `json:"amenities,omitempty"`
	AvgRating      float64   `json:"avg_rating"`
	ReviewCount    int       `json:"review_count"`
	CreatedAt      time.Time `json:"created_at"`
}

type Image struct {
	ID           string `json:"id"`
	ImageURL     string `json:"image_url"`
	ThumbnailURL string `json:"thumbnail_url,omitempty"`
	Caption      string `json:"caption,omitempty"`
	DisplayOrder int    `json:"display_order"`
	IsPrimary    bool   `json:"is_primary"`
}

type Amenity struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	IconName string `json:"icon_name,omitempty"`
	Category string `json:"category,omitempty"`
}

type CreatePropertyRequest struct {
	Title          string   `json:"title" binding:"required,min=3,max=200"`
	Description    string   `json:"description"`
	PropertyType   string   `json:"property_type" binding:"required,oneof=house apartment office other"`
	CityID         string   `json:"city_id" binding:"required"`
	OwnerID        string   `json:"owner_id"`
	Address        string   `json:"address" binding:"required"`
	SubCity        string   `json:"sub_city"`
	Woreda         string   `json:"woreda"`
	Latitude       *float64 `json:"latitude"`
	Longitude      *float64 `json:"longitude"`
	MonthlyPrice   float64  `json:"monthly_price" binding:"required,min=0"`
	Bedrooms       *int     `json:"bedrooms"`
	Bathrooms      *int     `json:"bathrooms"`
	AreaSqm        *float64 `json:"area_sqm"`
	FloorNumber    *int     `json:"floor_number"`
	TotalFloors    *int     `json:"total_floors"`
	IsFurnished    bool     `json:"is_furnished"`
	HasParking     bool     `json:"has_parking"`
	HasWater       bool     `json:"has_water"`
	HasElectricity bool     `json:"has_electricity"`
	HasInternet    bool     `json:"has_internet"`
	AvailableFrom  string   `json:"available_from"`
	AmenityIDs     []string `json:"amenity_ids"`
}

type UpdatePropertyRequest struct {
	Title          string   `json:"title"`
	Description    string   `json:"description"`
	OwnerID        string   `json:"owner_id"`
	Address        string   `json:"address"`
	SubCity        string   `json:"sub_city"`
	Woreda         string   `json:"woreda"`
	Latitude       *float64 `json:"latitude"`
	Longitude      *float64 `json:"longitude"`
	MonthlyPrice   *float64 `json:"monthly_price"`
	Bedrooms       *int     `json:"bedrooms"`
	Bathrooms      *int     `json:"bathrooms"`
	AreaSqm        *float64 `json:"area_sqm"`
	FloorNumber    *int     `json:"floor_number"`
	TotalFloors    *int     `json:"total_floors"`
	IsFurnished    *bool    `json:"is_furnished"`
	HasParking     *bool    `json:"has_parking"`
	HasWater       *bool    `json:"has_water"`
	HasElectricity *bool    `json:"has_electricity"`
	HasInternet    *bool    `json:"has_internet"`
	IsAvailable    *bool    `json:"is_available"`
	AvailableFrom  string   `json:"available_from"`
	AmenityIDs     []string `json:"amenity_ids"`
}

type ListFilter struct {
	CityID       string
	PropertyType string
	Search       string
	MinPrice     *float64
	MaxPrice     *float64
	Bedrooms     *int
	IsFurnished  *bool
	IsAvailable  *bool
	OwnerID      string
	SubAdminID   string
	Page         int
	PerPage      int
}
