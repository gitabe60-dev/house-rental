package users

import (
	"database/sql"
	"errors"
	"fmt"
	"house-rental/utils"
	"strings"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

// CreateSubAdmin — only super_admin can call this
func (s *Service) CreateSubAdmin(req CreateSubAdminRequest, createdBy string) (*User, error) {
	// Verify city exists
	var cityExists bool
	_ = s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM cities WHERE id=$1 AND is_active=TRUE)`, req.CityID).Scan(&cityExists)
	if !cityExists {
		return nil, errors.New("city not found or inactive")
	}

	// Check email uniqueness
	var emailExists bool
	_ = s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(email)=LOWER($1))`, req.Email).Scan(&emailExists)
	if emailExists {
		return nil, errors.New("email already in use")
	}

	hash, err := utils.HashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	var userID string
	err = s.db.QueryRow(`
		INSERT INTO users (full_name, email, phone, password_hash, role, city_id, created_by, is_active, is_email_verified)
		VALUES ($1, $2, $3, $4, 'sub_admin', $5, $6, TRUE, TRUE)
		RETURNING id`,
		req.FullName, req.Email, req.Phone, hash, req.CityID, createdBy,
	).Scan(&userID)
	if err != nil {
		return nil, fmt.Errorf("failed to create sub-admin: %w", err)
	}

	return s.GetByID(userID)
}

// CreateOwner — sub_admin or super_admin can call this
func (s *Service) CreateOwner(req CreateOwnerRequest, createdBy, cityID string) (*User, error) {
	var emailExists bool
	_ = s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(email)=LOWER($1))`, req.Email).Scan(&emailExists)
	if emailExists {
		return nil, errors.New("email already in use")
	}

	hash, err := utils.HashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	var ownerCityID interface{}
	if cityID != "" {
		ownerCityID = cityID
	}

	var userID string
	err = s.db.QueryRow(`
		INSERT INTO users (full_name, email, phone, password_hash, role, city_id, created_by, is_active, is_email_verified)
		VALUES ($1, $2, $3, $4, 'owner', $5, $6, TRUE, TRUE)
		RETURNING id`,
		req.FullName, req.Email, req.Phone, hash, ownerCityID, createdBy,
	).Scan(&userID)
	if err != nil {
		return nil, fmt.Errorf("failed to create owner: %w", err)
	}

	return s.GetByID(userID)
}

func (s *Service) GetByID(id string) (*User, error) {
	u := &User{}
	var phone, cityID, cityName, profileURL, createdBy, createdByName, lastLogin sql.NullString
	err := s.db.QueryRow(`
		SELECT u.id, u.full_name, u.email, u.phone, u.role,
		       u.city_id, c.name, u.profile_image_url,
		       u.is_active, u.is_email_verified, u.last_login_at,
		       u.created_at, u.created_by, cb.full_name
		FROM users u
		LEFT JOIN cities c ON c.id = u.city_id
		LEFT JOIN users cb ON cb.id = u.created_by
		WHERE u.id = $1`, id,
	).Scan(
		&u.ID, &u.FullName, &u.Email, &phone, &u.Role,
		&cityID, &cityName, &profileURL,
		&u.IsActive, &u.IsEmailVerified, &lastLogin,
		&u.CreatedAt, &createdBy, &createdByName,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("user not found")
	}
	if err != nil {
		return nil, err
	}

	u.Phone = phone.String
	u.CityID = cityID.String
	u.CityName = cityName.String
	u.ProfileImageURL = profileURL.String
	u.CreatedBy = createdBy.String
	u.CreatedByName = createdByName.String
	return u, nil
}

func (s *Service) UpdateProfile(userID string, req UpdateUserRequest) (*User, error) {
	_, err := s.db.Exec(`
		UPDATE users SET full_name=COALESCE(NULLIF($1,''), full_name),
		                 phone=COALESCE(NULLIF($2,''), phone),
		                 profile_image_url=COALESCE(NULLIF($3,''), profile_image_url)
		WHERE id=$4`,
		req.FullName, req.Phone, req.ProfileImageURL, userID,
	)
	if err != nil {
		return nil, err
	}
	return s.GetByID(userID)
}

func (s *Service) SetUserStatus(id string, isActive bool, actorRole string) error {
	// Cannot deactivate super admin
	var role string
	_ = s.db.QueryRow(`SELECT role FROM users WHERE id=$1`, id).Scan(&role)
	if role == "super_admin" {
		return errors.New("cannot modify super admin status")
	}
	_, err := s.db.Exec(`UPDATE users SET is_active=$1 WHERE id=$2`, isActive, id)
	return err
}

func (s *Service) ResetPassword(id, newPassword string) error {
	hash, err := utils.HashPassword(newPassword)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(`UPDATE users SET password_hash=$1 WHERE id=$2`, hash, id)
	return err
}

func (s *Service) ListUsers(f ListUsersFilter) ([]User, int, error) {
	conditions := []string{"u.id IS NOT NULL"}
	args := []interface{}{}
	idx := 1

	if f.Role != "" {
		conditions = append(conditions, fmt.Sprintf("u.role=$%d", idx))
		args = append(args, f.Role)
		idx++
	}
	if f.CityID != "" {
		conditions = append(conditions, fmt.Sprintf("u.city_id=$%d", idx))
		args = append(args, f.CityID)
		idx++
	}
	if f.Search != "" {
		conditions = append(conditions, fmt.Sprintf("(u.full_name ILIKE $%d OR u.email ILIKE $%d)", idx, idx))
		args = append(args, "%"+f.Search+"%")
		idx++
	}

	where := "WHERE " + strings.Join(conditions, " AND ")

	var total int
	err := s.db.QueryRow(fmt.Sprintf(`SELECT COUNT(*) FROM users u %s`, where), args...).Scan(&total)
	if err != nil {
		return nil, 0, err
	}

	offset := (f.Page - 1) * f.PerPage
	args = append(args, f.PerPage, offset)
	rows, err := s.db.Query(fmt.Sprintf(`
		SELECT u.id, u.full_name, u.email, u.phone, u.role,
		       u.city_id, c.name, u.profile_image_url,
		       u.is_active, u.is_email_verified, u.last_login_at, u.created_at
		FROM users u
		LEFT JOIN cities c ON c.id = u.city_id
		%s ORDER BY u.created_at DESC LIMIT $%d OFFSET $%d`,
		where, idx, idx+1,
	), args...)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var users []User
	for rows.Next() {
		u := User{}
		var phone, cityID, cityName, profileURL sql.NullString
		var lastLogin sql.NullTime
		if err := rows.Scan(
			&u.ID, &u.FullName, &u.Email, &phone, &u.Role,
			&cityID, &cityName, &profileURL,
			&u.IsActive, &u.IsEmailVerified, &lastLogin, &u.CreatedAt,
		); err != nil {
			continue
		}
		u.Phone = phone.String
		u.CityID = cityID.String
		u.CityName = cityName.String
		u.ProfileImageURL = profileURL.String
		if lastLogin.Valid {
			t := lastLogin.Time
			u.LastLoginAt = &t
		}
		users = append(users, u)
	}
	return users, total, nil
}

func (s *Service) DeleteUser(id, actorRole string) error {
	var role string
	_ = s.db.QueryRow(`SELECT role FROM users WHERE id=$1`, id).Scan(&role)
	if role == "super_admin" {
		return errors.New("cannot delete super admin")
	}
	_, err := s.db.Exec(`UPDATE users SET is_active=FALSE WHERE id=$1`, id)
	return err
}
