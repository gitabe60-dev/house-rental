package pricing

import (
	"database/sql"
	"errors"
	"fmt"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) SetPrice(req SetPriceRequest, setBy string) (*PriceSetting, error) {
	effectiveFrom := req.EffectiveFrom
	if effectiveFrom == "" {
		effectiveFrom = "CURRENT_DATE"
	}

	var effectiveTo interface{}
	if req.EffectiveTo != "" {
		effectiveTo = req.EffectiveTo
	}

	var id string
	err := s.db.QueryRow(`
		INSERT INTO price_settings (city_id, property_type, monthly_price, effective_from, effective_to, set_by, notes)
		VALUES ($1,$2,$3,
			COALESCE(NULLIF($4,'')::date, CURRENT_DATE),
			$5,$6,$7)
		ON CONFLICT (city_id, property_type, effective_from)
		DO UPDATE SET monthly_price=$3, effective_to=$5, notes=$7
		RETURNING id`,
		req.CityID, req.PropertyType, req.MonthlyPrice,
		req.EffectiveFrom, effectiveTo, setBy, req.Notes,
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to set price: %w", err)
	}
	return s.GetByID(id)
}

func (s *Service) GetByID(id string) (*PriceSetting, error) {
	ps := &PriceSetting{}
	var cityName, setByName, notes, effectiveTo sql.NullString
	err := s.db.QueryRow(`
		SELECT ps.id, ps.city_id, c.name, ps.property_type::text,
		       ps.monthly_price, ps.currency,
		       ps.effective_from::text, ps.effective_to::text,
		       ps.set_by, u.full_name, ps.notes, ps.created_at
		FROM price_settings ps
		JOIN cities c ON c.id=ps.city_id
		JOIN users u ON u.id=ps.set_by
		WHERE ps.id=$1`, id,
	).Scan(
		&ps.ID, &ps.CityID, &cityName, &ps.PropertyType,
		&ps.MonthlyPrice, &ps.Currency,
		&ps.EffectiveFrom, &effectiveTo,
		&ps.SetBy, &setByName, &notes, &ps.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("price setting not found")
	}
	if err != nil {
		return nil, err
	}
	ps.CityName = cityName.String
	ps.SetByName = setByName.String
	ps.Notes = notes.String
	ps.EffectiveTo = effectiveTo.String
	return ps, nil
}

func (s *Service) ListByCityAndType(cityID, propertyType string) ([]PriceSetting, error) {
	q := `
		SELECT ps.id, ps.city_id, c.name, ps.property_type::text,
		       ps.monthly_price, ps.currency,
		       ps.effective_from::text, COALESCE(ps.effective_to::text,''),
		       ps.set_by, u.full_name, COALESCE(ps.notes,''), ps.created_at
		FROM price_settings ps
		JOIN cities c ON c.id=ps.city_id
		JOIN users u ON u.id=ps.set_by
		WHERE 1=1`
	args := []interface{}{}
	idx := 1

	if cityID != "" {
		q += fmt.Sprintf(" AND ps.city_id=$%d", idx)
		args = append(args, cityID)
		idx++
	}
	if propertyType != "" {
		q += fmt.Sprintf(" AND ps.property_type=$%d", idx)
		args = append(args, propertyType)
		idx++
	}
	q += " ORDER BY c.name, ps.property_type, ps.effective_from DESC"

	rows, err := s.db.Query(q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []PriceSetting
	for rows.Next() {
		ps := PriceSetting{}
		_ = rows.Scan(
			&ps.ID, &ps.CityID, &ps.CityName, &ps.PropertyType,
			&ps.MonthlyPrice, &ps.Currency,
			&ps.EffectiveFrom, &ps.EffectiveTo,
			&ps.SetBy, &ps.SetByName, &ps.Notes, &ps.CreatedAt,
		)
		list = append(list, ps)
	}
	return list, nil
}

func (s *Service) GetCurrentPrice(cityID, propertyType string) (*PriceSetting, error) {
	ps := &PriceSetting{}
	var cityName, setByName, notes, effectiveTo sql.NullString
	err := s.db.QueryRow(`
		SELECT ps.id, ps.city_id, c.name, ps.property_type::text,
		       ps.monthly_price, ps.currency,
		       ps.effective_from::text, ps.effective_to::text,
		       ps.set_by, u.full_name, ps.notes, ps.created_at
		FROM price_settings ps
		JOIN cities c ON c.id=ps.city_id
		JOIN users u ON u.id=ps.set_by
		WHERE ps.city_id=$1 AND ps.property_type=$2
		  AND ps.effective_from <= CURRENT_DATE
		  AND (ps.effective_to IS NULL OR ps.effective_to >= CURRENT_DATE)
		ORDER BY ps.effective_from DESC
		LIMIT 1`, cityID, propertyType,
	).Scan(
		&ps.ID, &ps.CityID, &cityName, &ps.PropertyType,
		&ps.MonthlyPrice, &ps.Currency,
		&ps.EffectiveFrom, &effectiveTo,
		&ps.SetBy, &setByName, &notes, &ps.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("no price set for this city and property type")
	}
	if err != nil {
		return nil, err
	}
	ps.CityName = cityName.String
	ps.SetByName = setByName.String
	ps.Notes = notes.String
	ps.EffectiveTo = effectiveTo.String
	return ps, nil
}

func (s *Service) DeletePrice(id string) error {
	_, err := s.db.Exec(`DELETE FROM price_settings WHERE id=$1`, id)
	return err
}

// ─── Service Fees ─────────────────────────────────────────────────────────────

func (s *Service) ListServiceFees() ([]ServiceFee, error) {
	rows, err := s.db.Query(`
		SELECT sf.id, sf.name, sf.fee_type, sf.value,
		       COALESCE(sf.applies_to::text,''), COALESCE(sf.city_id::text,''),
		       COALESCE(c.name,''), sf.is_active, sf.created_at
		FROM service_fees sf
		LEFT JOIN cities c ON c.id=sf.city_id
		ORDER BY sf.name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var list []ServiceFee
	for rows.Next() {
		sf := ServiceFee{}
		_ = rows.Scan(&sf.ID, &sf.Name, &sf.FeeType, &sf.Value,
			&sf.AppliesTo, &sf.CityID, &sf.CityName, &sf.IsActive, &sf.CreatedAt)
		list = append(list, sf)
	}
	return list, nil
}

func (s *Service) CreateServiceFee(req SetServiceFeeRequest) (*ServiceFee, error) {
	var cityID interface{}
	if req.CityID != "" {
		cityID = req.CityID
	}
	var appliesTo interface{}
	if req.AppliesTo != "" {
		appliesTo = req.AppliesTo
	}

	var id string
	err := s.db.QueryRow(`
		INSERT INTO service_fees (name, fee_type, value, applies_to, city_id)
		VALUES ($1,$2,$3,$4,$5) RETURNING id`,
		req.Name, req.FeeType, req.Value, appliesTo, cityID,
	).Scan(&id)
	if err != nil {
		return nil, err
	}

	sf := &ServiceFee{}
	_ = s.db.QueryRow(`
		SELECT sf.id, sf.name, sf.fee_type, sf.value,
		       COALESCE(sf.applies_to::text,''), COALESCE(sf.city_id::text,''),
		       COALESCE(c.name,''), sf.is_active, sf.created_at
		FROM service_fees sf LEFT JOIN cities c ON c.id=sf.city_id WHERE sf.id=$1`, id,
	).Scan(&sf.ID, &sf.Name, &sf.FeeType, &sf.Value,
		&sf.AppliesTo, &sf.CityID, &sf.CityName, &sf.IsActive, &sf.CreatedAt)
	return sf, nil
}
