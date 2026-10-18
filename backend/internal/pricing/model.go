package pricing

import "time"

type PriceSetting struct {
	ID            string    `json:"id"`
	CityID        string    `json:"city_id"`
	CityName      string    `json:"city_name"`
	PropertyType  string    `json:"property_type"`
	MonthlyPrice  float64   `json:"monthly_price"`
	Currency      string    `json:"currency"`
	EffectiveFrom string    `json:"effective_from"`
	EffectiveTo   string    `json:"effective_to,omitempty"`
	SetBy         string    `json:"set_by"`
	SetByName     string    `json:"set_by_name,omitempty"`
	Notes         string    `json:"notes,omitempty"`
	CreatedAt     time.Time `json:"created_at"`
}

type SetPriceRequest struct {
	CityID        string  `json:"city_id" binding:"required"`
	PropertyType  string  `json:"property_type" binding:"required,oneof=house apartment office other"`
	MonthlyPrice  float64 `json:"monthly_price" binding:"required,min=0"`
	EffectiveFrom string  `json:"effective_from"`
	EffectiveTo   string  `json:"effective_to"`
	Notes         string  `json:"notes"`
}

type ServiceFee struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	FeeType   string    `json:"fee_type"`
	Value     float64   `json:"value"`
	AppliesTo string    `json:"applies_to,omitempty"`
	CityID    string    `json:"city_id,omitempty"`
	CityName  string    `json:"city_name,omitempty"`
	IsActive  bool      `json:"is_active"`
	CreatedAt time.Time `json:"created_at"`
}

type SetServiceFeeRequest struct {
	Name      string  `json:"name" binding:"required"`
	FeeType   string  `json:"fee_type" binding:"required,oneof=percentage fixed"`
	Value     float64 `json:"value" binding:"required,min=0"`
	AppliesTo string  `json:"applies_to"`
	CityID    string  `json:"city_id"`
}
