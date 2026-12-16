package properties

import (
	"database/sql"
	"errors"
	"fmt"
	"strings"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

// ─── Create ──────────────────────────────────────────────────────────────────

func (s *Service) Create(req CreatePropertyRequest, subAdminID string) (*Property, error) {
	// Verify city
	var cityExists bool
	_ = s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM cities WHERE id=$1 AND is_active=TRUE)`, req.CityID).Scan(&cityExists)
	if !cityExists {
		return nil, errors.New("city not found or inactive")
	}

	// If sub_admin, ensure the city matches their assigned city
	var availFrom interface{}
	if req.AvailableFrom != "" {
		availFrom = req.AvailableFrom
	}

	var ownerID interface{}
	if req.OwnerID != "" {
		ownerID = req.OwnerID
	}

	var id string
	err := s.db.QueryRow(`
		INSERT INTO properties (
			title, description, property_type, city_id, sub_admin_id, owner_id,
			address, sub_city, woreda, latitude, longitude,
			monthly_price, bedrooms, bathrooms, area_sqm,
			floor_number, total_floors, is_furnished, has_parking,
			has_water, has_electricity, has_internet,
			is_available, available_from
		) VALUES (
			$1,$2,$3,$4,$5,$6,
			$7,$8,$9,$10,$11,
			$12,$13,$14,$15,
			$16,$17,$18,$19,
			$20,$21,$22,
			TRUE,$23
		) RETURNING id`,
		req.Title, req.Description, req.PropertyType, req.CityID, subAdminID, ownerID,
		req.Address, req.SubCity, req.Woreda, req.Latitude, req.Longitude,
		req.MonthlyPrice, req.Bedrooms, req.Bathrooms, req.AreaSqm,
		req.FloorNumber, req.TotalFloors, req.IsFurnished, req.HasParking,
		req.HasWater, req.HasElectricity, req.HasInternet,
		availFrom,
	).Scan(&id)
	if err != nil {
		return nil, fmt.Errorf("failed to create property: %w", err)
	}

	// Attach amenities
	if len(req.AmenityIDs) > 0 {
		_ = s.syncAmenities(id, req.AmenityIDs)
	}

	return s.GetByID(id, "")
}

// ─── Get By ID ────────────────────────────────────────────────────────────────

func (s *Service) GetByID(id, viewerID string) (*Property, error) {
	p := &Property{}
	var (
		subCity, woreda, availFrom, ownerID, ownerName, ownerPhone sql.NullString
		lat, lon, areaSqm                                          sql.NullFloat64
		bedrooms, bathrooms, floorNum, totalFloors                 sql.NullInt32
		subAdminName                                               sql.NullString
	)

	err := s.db.QueryRow(`
		SELECT p.id, p.title, COALESCE(p.description,''), p.property_type::text,
		       p.city_id, c.name,
		       p.sub_admin_id, sa.full_name,
		       p.owner_id, u.full_name, u.phone,
		       p.address, p.sub_city, p.woreda, p.latitude, p.longitude,
		       p.monthly_price, p.currency,
		       p.bedrooms, p.bathrooms, p.area_sqm, p.floor_number, p.total_floors,
		       p.is_furnished, p.has_parking, p.has_water, p.has_electricity, p.has_internet,
		       p.is_available, p.available_from, p.is_verified, p.view_count,
		       p.created_at
		FROM properties p
		JOIN cities c ON c.id = p.city_id
		JOIN users sa ON sa.id = p.sub_admin_id
		LEFT JOIN users u ON u.id = p.owner_id
		WHERE p.id=$1 AND p.deleted_at IS NULL`, id,
	).Scan(
		&p.ID, &p.Title, &p.Description, &p.PropertyType,
		&p.CityID, &p.CityName,
		&p.SubAdminID, &subAdminName,
		&ownerID, &ownerName, &ownerPhone,
		&p.Address, &subCity, &woreda, &lat, &lon,
		&p.MonthlyPrice, &p.Currency,
		&bedrooms, &bathrooms, &areaSqm, &floorNum, &totalFloors,
		&p.IsFurnished, &p.HasParking, &p.HasWater, &p.HasElectricity, &p.HasInternet,
		&p.IsAvailable, &availFrom, &p.IsVerified, &p.ViewCount,
		&p.CreatedAt,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("property not found")
	}
	if err != nil {
		return nil, err
	}

	p.SubAdminName = subAdminName.String
	p.OwnerID = ownerID.String
	p.OwnerName = ownerName.String
	p.OwnerPhone = ownerPhone.String
	p.SubCity = subCity.String
	p.Woreda = woreda.String
	if lat.Valid {
		p.Latitude = &lat.Float64
	}
	if lon.Valid {
		p.Longitude = &lon.Float64
	}
	if areaSqm.Valid {
		p.AreaSqm = &areaSqm.Float64
	}
	if bedrooms.Valid {
		v := int(bedrooms.Int32)
		p.Bedrooms = &v
	}
	if bathrooms.Valid {
		v := int(bathrooms.Int32)
		p.Bathrooms = &v
	}
	if floorNum.Valid {
		v := int(floorNum.Int32)
		p.FloorNumber = &v
	}
	if totalFloors.Valid {
		v := int(totalFloors.Int32)
		p.TotalFloors = &v
	}
	if availFrom.Valid {
		p.AvailableFrom = &availFrom.String
	}

	// Increment view count (fire-and-forget)
	if viewerID != "" {
		_, _ = s.db.Exec(`UPDATE properties SET view_count=view_count+1 WHERE id=$1`, id)
	}

	// Load images
	p.Images, _ = s.GetImages(id)
	for _, img := range p.Images {
		if img.IsPrimary {
			p.PrimaryImage = img.ImageURL
			break
		}
	}

	// Load amenities
	p.Amenities, _ = s.GetAmenities(id)

	// Rating
	_ = s.db.QueryRow(
		`SELECT COALESCE(AVG(rating),0), COUNT(*) FROM reviews WHERE property_id=$1 AND is_published=TRUE`, id,
	).Scan(&p.AvgRating, &p.ReviewCount)

	return p, nil
}

// ─── List ─────────────────────────────────────────────────────────────────────

func (s *Service) List(f ListFilter) ([]Property, int, error) {
	conds := []string{"p.deleted_at IS NULL"}
	args := []interface{}{}
	idx := 1

	if f.CityID != "" {
		conds = append(conds, fmt.Sprintf("p.city_id=$%d", idx))
		args = append(args, f.CityID)
		idx++
	}
	if f.PropertyType != "" {
		conds = append(conds, fmt.Sprintf("p.property_type=$%d", idx))
		args = append(args, f.PropertyType)
		idx++
	}
	if f.OwnerID != "" {
		conds = append(conds, fmt.Sprintf("p.owner_id=$%d", idx))
		args = append(args, f.OwnerID)
		idx++
	}
	if f.SubAdminID != "" {
		conds = append(conds, fmt.Sprintf("p.sub_admin_id=$%d", idx))
		args = append(args, f.SubAdminID)
		idx++
	}
	if f.IsAvailable != nil {
		conds = append(conds, fmt.Sprintf("p.is_available=$%d", idx))
		args = append(args, *f.IsAvailable)
		idx++
	}
	if f.MinPrice != nil {
		conds = append(conds, fmt.Sprintf("p.monthly_price>=$%d", idx))
		args = append(args, *f.MinPrice)
		idx++
	}
	if f.MaxPrice != nil {
		conds = append(conds, fmt.Sprintf("p.monthly_price<=$%d", idx))
		args = append(args, *f.MaxPrice)
		idx++
	}
	if f.Bedrooms != nil {
		conds = append(conds, fmt.Sprintf("p.bedrooms>=$%d", idx))
		args = append(args, *f.Bedrooms)
		idx++
	}
	if f.IsFurnished != nil {
		conds = append(conds, fmt.Sprintf("p.is_furnished=$%d", idx))
		args = append(args, *f.IsFurnished)
		idx++
	}
	if f.Search != "" {
		conds = append(conds, fmt.Sprintf(
			"(p.title ILIKE $%d OR p.address ILIKE $%d OR c.name ILIKE $%d)", idx, idx, idx))
		args = append(args, "%"+f.Search+"%")
		idx++
	}

	where := "WHERE " + strings.Join(conds, " AND ")

	var total int
	err := s.db.QueryRow(fmt.Sprintf(`
		SELECT COUNT(*) FROM properties p
		JOIN cities c ON c.id=p.city_id %s`, where), args...).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	if f.Page < 1 {
		f.Page = 1
	}
	if f.PerPage < 1 {
		f.PerPage = 12
	}
	offset := (f.Page - 1) * f.PerPage
	args = append(args, f.PerPage, offset)

	rows, err := s.db.Query(fmt.Sprintf(`
		SELECT p.id, p.title, p.property_type::text,
		       p.city_id, c.name,
		       p.monthly_price, p.currency,
		       p.bedrooms, p.bathrooms, p.area_sqm,
		       p.is_furnished, p.is_available, p.is_verified,
		       p.address, p.view_count,
		       COALESCE(p.owner_id::text,'') AS owner_id,
		       u.full_name AS owner_name,
		       COALESCE(pi.image_url,'') AS primary_image,
		       COALESCE(p.latitude,0), COALESCE(p.longitude,0),
		       COALESCE(AVG(r.rating),0), COUNT(DISTINCT r.id)
		FROM properties p
		JOIN cities c ON c.id=p.city_id
		LEFT JOIN users u ON u.id=p.owner_id
		LEFT JOIN property_images pi ON pi.property_id=p.id AND pi.is_primary=TRUE
		LEFT JOIN reviews r ON r.property_id=p.id AND r.is_published=TRUE
		%s
		GROUP BY p.id, c.name, u.full_name, pi.image_url
		ORDER BY p.created_at DESC
		LIMIT $%d OFFSET $%d`, where, idx, idx+1), args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var props []Property
	for rows.Next() {
		prop := Property{}
		var ownerID, ownerName, primaryImage sql.NullString
		var bedrooms, bathrooms sql.NullInt32
		var areaSqm sql.NullFloat64
		var lat, lon float64
		if err := rows.Scan(
			&prop.ID, &prop.Title, &prop.PropertyType,
			&prop.CityID, &prop.CityName,
			&prop.MonthlyPrice, &prop.Currency,
			&bedrooms, &bathrooms, &areaSqm,
			&prop.IsFurnished, &prop.IsAvailable, &prop.IsVerified,
			&prop.Address, &prop.ViewCount,
			&ownerID, &ownerName, &primaryImage,
			&lat, &lon,
			&prop.AvgRating, &prop.ReviewCount,
		); err != nil {
			continue
		}
		prop.OwnerID   = ownerID.String
		prop.OwnerName = ownerName.String
		prop.PrimaryImage = primaryImage.String
		if lat != 0 { prop.Latitude = &lat }
		if lon != 0 { prop.Longitude = &lon }
		if bedrooms.Valid {
			v := int(bedrooms.Int32)
			prop.Bedrooms = &v
		}
		if bathrooms.Valid {
			v := int(bathrooms.Int32)
			prop.Bathrooms = &v
		}
		if areaSqm.Valid {
			prop.AreaSqm = &areaSqm.Float64
		}
		props = append(props, prop)
	}
	return props, total, nil
}

// ─── Grouped (for home page) ──────────────────────────────────────────────────

type GroupedProperties struct {
	Houses     []Property `json:"houses"`
	Apartments []Property `json:"apartments"`
	Offices    []Property `json:"offices"`
	Others     []Property `json:"others"`
}

func (s *Service) GetGrouped(cityID, search string) (*GroupedProperties, error) {
	types := []string{"house", "apartment", "office", "other"}
	result := &GroupedProperties{}

	for _, pt := range types {
		isAvail := true
		list, _, err := s.List(ListFilter{
			CityID:       cityID,
			PropertyType: pt,
			Search:       search,
			IsAvailable:  &isAvail,
			Page:         1,
			PerPage:      8,
		})
		if err != nil {
			continue
		}
		if list == nil {
			list = []Property{}
		}
		switch pt {
		case "house":
			result.Houses = list
		case "apartment":
			result.Apartments = list
		case "office":
			result.Offices = list
		case "other":
			result.Others = list
		}
	}
	return result, nil
}

// ─── Update ───────────────────────────────────────────────────────────────────

func (s *Service) Update(id string, req UpdatePropertyRequest, actorID, actorRole string) (*Property, error) {
	// Ownership check for owner role
	if actorRole == "owner" {
		var ownerID sql.NullString
		_ = s.db.QueryRow(`SELECT owner_id FROM properties WHERE id=$1`, id).Scan(&ownerID)
		if ownerID.String != actorID {
			return nil, errors.New("you do not own this property")
		}
	}

	var availFrom interface{}
	if req.AvailableFrom != "" {
		availFrom = req.AvailableFrom
	}

	var ownerID interface{}
	if req.OwnerID != "" {
		ownerID = req.OwnerID
	}

	_, err := s.db.Exec(`
		UPDATE properties SET
			title           = COALESCE(NULLIF($1,''), title),
			description     = COALESCE(NULLIF($2,''), description),
			owner_id        = COALESCE($3, owner_id),
			address         = COALESCE(NULLIF($4,''), address),
			sub_city        = COALESCE(NULLIF($5,''), sub_city),
			woreda          = COALESCE(NULLIF($6,''), woreda),
			latitude        = COALESCE($7, latitude),
			longitude       = COALESCE($8, longitude),
			monthly_price   = COALESCE($9, monthly_price),
			bedrooms        = COALESCE($10, bedrooms),
			bathrooms       = COALESCE($11, bathrooms),
			area_sqm        = COALESCE($12, area_sqm),
			floor_number    = COALESCE($13, floor_number),
			total_floors    = COALESCE($14, total_floors),
			is_furnished    = COALESCE($15, is_furnished),
			has_parking     = COALESCE($16, has_parking),
			has_water       = COALESCE($17, has_water),
			has_electricity = COALESCE($18, has_electricity),
			has_internet    = COALESCE($19, has_internet),
			is_available    = COALESCE($20, is_available),
			available_from  = COALESCE($21, available_from)
		WHERE id=$22 AND deleted_at IS NULL`,
		req.Title, req.Description, ownerID, req.Address, req.SubCity, req.Woreda,
		req.Latitude, req.Longitude, req.MonthlyPrice,
		req.Bedrooms, req.Bathrooms, req.AreaSqm, req.FloorNumber, req.TotalFloors,
		req.IsFurnished, req.HasParking, req.HasWater, req.HasElectricity, req.HasInternet,
		req.IsAvailable, availFrom, id,
	)
	if err != nil {
		return nil, err
	}

	if len(req.AmenityIDs) > 0 {
		_ = s.syncAmenities(id, req.AmenityIDs)
	}

	return s.GetByID(id, "")
}

// ─── Verify ───────────────────────────────────────────────────────────────────

func (s *Service) Verify(id, verifierID string) error {
	_, err := s.db.Exec(
		`UPDATE properties SET is_verified=TRUE, verified_by=$1, verified_at=NOW() WHERE id=$2`,
		verifierID, id,
	)
	return err
}

// ─── Update Status (owner/admin) ──────────────────────────────────────────────

func (s *Service) UpdateStatus(id, actorID, actorRole string, isAvailable *bool, maintenanceNote string) error {
	if actorRole == "owner" {
		var ownerID string
		_ = s.db.QueryRow(`SELECT COALESCE(owner_id::text,'') FROM properties WHERE id=$1`, id).Scan(&ownerID)
		if ownerID != actorID {
			return fmt.Errorf("you do not own this property")
		}
	}
	_, err := s.db.Exec(`
		UPDATE properties SET
			is_available     = COALESCE($1, is_available),
			maintenance_note = CASE WHEN $2 = '' THEN maintenance_note ELSE $2 END
		WHERE id = $3`,
		isAvailable, maintenanceNote, id,
	)
	return err
}

// ─── Soft Delete ──────────────────────────────────────────────────────────────

func (s *Service) Delete(id, actorID, actorRole string) error {
	if actorRole == "owner" {
		var ownerID sql.NullString
		_ = s.db.QueryRow(`SELECT owner_id FROM properties WHERE id=$1`, id).Scan(&ownerID)
		if ownerID.String != actorID {
			return errors.New("you do not own this property")
		}
	}
	_, err := s.db.Exec(`UPDATE properties SET deleted_at=NOW() WHERE id=$1`, id)
	return err
}

// ─── Images ───────────────────────────────────────────────────────────────────

func (s *Service) GetImages(propertyID string) ([]Image, error) {
	rows, err := s.db.Query(`
		SELECT id, image_url, COALESCE(thumbnail_url,''), COALESCE(caption,''), display_order, is_primary
		FROM property_images WHERE property_id=$1 ORDER BY display_order ASC`, propertyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var imgs []Image
	for rows.Next() {
		var img Image
		_ = rows.Scan(&img.ID, &img.ImageURL, &img.ThumbnailURL, &img.Caption, &img.DisplayOrder, &img.IsPrimary)
		imgs = append(imgs, img)
	}
	return imgs, nil
}

func (s *Service) AddImage(propertyID, imageURL, mimeType, uploaderID string, fileSizeKB int, isPrimary bool) (*Image, error) {
	// If first image, make it primary
	var count int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM property_images WHERE property_id=$1`, propertyID).Scan(&count)
	if count == 0 {
		isPrimary = true
	}

	// If setting as primary, unset existing
	if isPrimary {
		_, _ = s.db.Exec(`UPDATE property_images SET is_primary=FALSE WHERE property_id=$1`, propertyID)
	}

	var id string
	err := s.db.QueryRow(`
		INSERT INTO property_images (property_id, image_url, mime_type, file_size_kb, is_primary, display_order, uploaded_by)
		VALUES ($1,$2,$3,$4,$5,
			(SELECT COALESCE(MAX(display_order)+1,0) FROM property_images WHERE property_id=$1),
			$6)
		RETURNING id`,
		propertyID, imageURL, mimeType, fileSizeKB, isPrimary, uploaderID,
	).Scan(&id)
	if err != nil {
		return nil, err
	}

	var img Image
	_ = s.db.QueryRow(
		`SELECT id, image_url, COALESCE(thumbnail_url,''), COALESCE(caption,''), display_order, is_primary
		 FROM property_images WHERE id=$1`, id,
	).Scan(&img.ID, &img.ImageURL, &img.ThumbnailURL, &img.Caption, &img.DisplayOrder, &img.IsPrimary)
	return &img, nil
}

func (s *Service) SetPrimaryImage(propertyID, imageID string) error {
	_, _ = s.db.Exec(`UPDATE property_images SET is_primary=FALSE WHERE property_id=$1`, propertyID)
	_, err := s.db.Exec(`UPDATE property_images SET is_primary=TRUE WHERE id=$1 AND property_id=$2`, imageID, propertyID)
	return err
}

func (s *Service) DeleteImage(imageID, propertyID string) error {
	// Don't delete if it's the only image
	var count int
	_ = s.db.QueryRow(`SELECT COUNT(*) FROM property_images WHERE property_id=$1`, propertyID).Scan(&count)
	if count <= 1 {
		return errors.New("cannot delete the only image")
	}

	var wasPrimary bool
	_ = s.db.QueryRow(`SELECT is_primary FROM property_images WHERE id=$1`, imageID).Scan(&wasPrimary)

	_, err := s.db.Exec(`DELETE FROM property_images WHERE id=$1 AND property_id=$2`, imageID, propertyID)
	if err != nil {
		return err
	}

	// Promote next image to primary if needed
	if wasPrimary {
		_, _ = s.db.Exec(`
			UPDATE property_images SET is_primary=TRUE
			WHERE id=(SELECT id FROM property_images WHERE property_id=$1 ORDER BY display_order LIMIT 1)`,
			propertyID)
	}
	return nil
}

// ─── Amenities ────────────────────────────────────────────────────────────────

func (s *Service) GetAmenities(propertyID string) ([]Amenity, error) {
	rows, err := s.db.Query(`
		SELECT a.id, a.name, COALESCE(a.icon_name,''), COALESCE(a.category,'')
		FROM amenities a
		JOIN property_amenities pa ON pa.amenity_id=a.id
		WHERE pa.property_id=$1 ORDER BY a.name`, propertyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var amenities []Amenity
	for rows.Next() {
		var a Amenity
		_ = rows.Scan(&a.ID, &a.Name, &a.IconName, &a.Category)
		amenities = append(amenities, a)
	}
	return amenities, nil
}

func (s *Service) ListAllAmenities() ([]Amenity, error) {
	rows, err := s.db.Query(
		`SELECT id, name, COALESCE(icon_name,''), COALESCE(category,'') FROM amenities ORDER BY category, name`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var amenities []Amenity
	for rows.Next() {
		var a Amenity
		_ = rows.Scan(&a.ID, &a.Name, &a.IconName, &a.Category)
		amenities = append(amenities, a)
	}
	return amenities, nil
}

func (s *Service) syncAmenities(propertyID string, amenityIDs []string) error {
	_, _ = s.db.Exec(`DELETE FROM property_amenities WHERE property_id=$1`, propertyID)
	for _, aid := range amenityIDs {
		_, _ = s.db.Exec(`
			INSERT INTO property_amenities (property_id, amenity_id) VALUES ($1,$2)
			ON CONFLICT DO NOTHING`, propertyID, aid)
	}
	return nil
}
