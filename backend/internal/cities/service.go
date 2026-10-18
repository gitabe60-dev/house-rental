package cities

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

func (s *Service) List(activeOnly bool) ([]City, error) {
	q := `SELECT id, name, region, country, latitude, longitude, is_active, created_at FROM cities`
	if activeOnly {
		q += ` WHERE is_active = TRUE`
	}
	q += ` ORDER BY name ASC`

	rows, err := s.db.Query(q)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var cities []City
	for rows.Next() {
		var c City
		var lat, lon sql.NullFloat64
		if err := rows.Scan(&c.ID, &c.Name, &c.Region, &c.Country, &lat, &lon, &c.IsActive, &c.CreatedAt); err != nil {
			continue
		}
		if lat.Valid { c.Latitude  = &lat.Float64 }
		if lon.Valid { c.Longitude = &lon.Float64 }
		cities = append(cities, c)
	}
	return cities, nil
}

func (s *Service) GetByID(id string) (*City, error) {
	c := &City{}
	var lat, lon sql.NullFloat64
	err := s.db.QueryRow(
		`SELECT id, name, region, country, latitude, longitude, is_active, created_at FROM cities WHERE id=$1`, id,
	).Scan(&c.ID, &c.Name, &c.Region, &c.Country, &lat, &lon, &c.IsActive, &c.CreatedAt)
	if err == sql.ErrNoRows {
		return nil, errors.New("city not found")
	}
	if err != nil {
		return nil, err
	}
	if lat.Valid { c.Latitude  = &lat.Float64 }
	if lon.Valid { c.Longitude = &lon.Float64 }
	return c, nil
}

func (s *Service) Create(req CreateCityRequest) (*City, error) {
	var exists bool
	_ = s.db.QueryRow(
		`SELECT EXISTS(SELECT 1 FROM cities WHERE LOWER(name)=LOWER($1) AND LOWER(region)=LOWER($2))`,
		req.Name, req.Region,
	).Scan(&exists)
	if exists {
		return nil, errors.New("city already exists in that region")
	}

	country := req.Country
	if country == "" {
		country = "Ethiopia"
	}

	var id string
	err := s.db.QueryRow(
		`INSERT INTO cities (name, region, country, latitude, longitude) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
		req.Name, req.Region, country, req.Latitude.Value, req.Longitude.Value,
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to create city: %w", err)
	}
	return s.GetByID(id)
}

func (s *Service) Update(id string, req UpdateCityRequest) (*City, error) {
	_, err := s.db.Exec(`
		UPDATE cities SET
			name      = COALESCE(NULLIF($1,''), name),
			region    = COALESCE(NULLIF($2,''), region),
			is_active = COALESCE($3, is_active),
			latitude  = COALESCE($4, latitude),
			longitude = COALESCE($5, longitude)
		WHERE id=$6`,
		req.Name, req.Region, req.IsActive, req.Latitude.Value, req.Longitude.Value, id,
	)
	if err != nil {
		return nil, err
	}
	return s.GetByID(id)
}

func (s *Service) Delete(id string) error {
	var count int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM users WHERE city_id=$1 AND is_active=TRUE AND role='sub_admin'`, id).Scan(&count)
	if count > 0 {
		return errors.New("cannot delete city with active sub-admins")
	}
	_, err := s.db.Exec(`UPDATE cities SET is_active=FALSE WHERE id=$1`, id)
	return err
}
