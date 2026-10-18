package cities

import (
	"strconv"
	"time"
)

type City struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	Region    string    `json:"region"`
	Country   string    `json:"country"`
	Latitude  *float64  `json:"latitude,omitempty"`
	Longitude *float64  `json:"longitude,omitempty"`
	IsActive  bool      `json:"is_active"`
	CreatedAt time.Time `json:"created_at"`
}

// FlexFloat accepts both number and string JSON values for lat/lon
type FlexFloat struct {
	Value *float64
}

func (f *FlexFloat) UnmarshalJSON(data []byte) error {
	// Remove quotes if string
	s := string(data)
	if len(s) >= 2 && s[0] == '"' && s[len(s)-1] == '"' {
		s = s[1 : len(s)-1]
	}
	if s == "" || s == "null" {
		f.Value = nil
		return nil
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil {
		f.Value = nil
		return nil // silently ignore invalid values
	}
	f.Value = &v
	return nil
}

type CreateCityRequest struct {
	Name      string    `json:"name"    binding:"required,min=2,max=100"`
	Region    string    `json:"region"  binding:"required,min=2,max=100"`
	Country   string    `json:"country"`
	Latitude  FlexFloat `json:"latitude"`
	Longitude FlexFloat `json:"longitude"`
}

type UpdateCityRequest struct {
	Name      string    `json:"name"`
	Region    string    `json:"region"`
	IsActive  *bool     `json:"is_active"`
	Latitude  FlexFloat `json:"latitude"`
	Longitude FlexFloat `json:"longitude"`
}
