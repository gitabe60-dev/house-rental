package auth

import (
	"database/sql"
	"errors"
	"fmt"
	"house-rental/utils"
	"time"
)

type Service struct {
	db *sql.DB
}

func NewService(db *sql.DB) *Service {
	return &Service{db: db}
}

func (s *Service) Register(req RegisterRequest, ip, ua string) (*TokenResponse, error) {
	// Check existing email
	var exists bool
	err := s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(email)=LOWER($1))`, req.Email).Scan(&exists)
	if err != nil {
		return nil, err
	}
	if exists {
		return nil, errors.New("email already registered")
	}

	hash, err := utils.HashPassword(req.Password)
	if err != nil {
		return nil, err
	}

	var userID, role string
	var cityID sql.NullString
	err = s.db.QueryRow(`
		INSERT INTO users (full_name, email, phone, password_hash, role, is_active, is_email_verified)
		VALUES ($1, $2, $3, $4, 'user', TRUE, FALSE)
		RETURNING id, role, city_id`,
		req.FullName, req.Email, req.Phone, hash,
	).Scan(&userID, &role, &cityID)
	if err != nil {
		return nil, fmt.Errorf("failed to create user: %w", err)
	}

	return s.buildTokenResponse(userID, req.Email, role, cityID.String, req.FullName, req.Phone, "", false, ip, ua)
}

func (s *Service) Login(req LoginRequest, ip, ua string) (*TokenResponse, error) {
	var user struct {
		ID               string
		FullName         string
		Email            string
		Phone            sql.NullString
		PasswordHash     string
		Role             string
		CityID           sql.NullString
		CityName         sql.NullString
		ProfileImageURL  sql.NullString
		IsEmailVerified  bool
		IsActive         bool
		FailedLoginCount int
		LockedUntil      sql.NullTime
	}

	err := s.db.QueryRow(`
		SELECT u.id, u.full_name, u.email, u.phone, u.password_hash, u.role,
		       u.city_id, c.name, u.profile_image_url, u.is_email_verified,
		       u.is_active, u.failed_login_count, u.locked_until
		FROM users u
		LEFT JOIN cities c ON c.id = u.city_id
		WHERE LOWER(u.email) = LOWER($1)`, req.Email,
	).Scan(
		&user.ID, &user.FullName, &user.Email, &user.Phone, &user.PasswordHash,
		&user.Role, &user.CityID, &user.CityName, &user.ProfileImageURL,
		&user.IsEmailVerified, &user.IsActive, &user.FailedLoginCount, &user.LockedUntil,
	)
	if err == sql.ErrNoRows {
		return nil, errors.New("invalid email or password")
	}
	if err != nil {
		return nil, err
	}

	if !user.IsActive {
		return nil, errors.New("account is deactivated. Contact support")
	}

	// Check account lock
	if user.LockedUntil.Valid && time.Now().Before(user.LockedUntil.Time) {
		return nil, fmt.Errorf("account locked until %s", user.LockedUntil.Time.Format("2006-01-02 15:04"))
	}

	if !utils.CheckPassword(user.PasswordHash, req.Password) {
		// Increment failed count
		_, _ = s.db.Exec(`
			UPDATE users SET failed_login_count = failed_login_count + 1,
			locked_until = CASE WHEN failed_login_count >= 9 THEN NOW() + INTERVAL '15 minutes' ELSE locked_until END
			WHERE id = $1`, user.ID)
		return nil, errors.New("invalid email or password")
	}

	// Reset failed login count
	_, _ = s.db.Exec(`
		UPDATE users SET failed_login_count=0, locked_until=NULL, last_login_at=NOW()
		WHERE id=$1`, user.ID)

	return s.buildTokenResponse(
		user.ID, user.Email, user.Role, user.CityID.String,
		user.FullName, user.Phone.String, user.ProfileImageURL.String,
		user.IsEmailVerified, ip, ua,
	)
}

func (s *Service) RefreshTokens(refreshToken, ip, ua string) (*TokenResponse, error) {
	claims, err := utils.ValidateToken(refreshToken)
	if err != nil {
		return nil, errors.New("invalid or expired refresh token")
	}

	// Check session is still active
	var sessionID string
	err = s.db.QueryRow(`
		SELECT id FROM sessions
		WHERE refresh_token=$1 AND user_id=$2 AND revoked_at IS NULL AND expires_at > NOW()`,
		refreshToken, claims.UserID,
	).Scan(&sessionID)
	if err != nil {
		return nil, errors.New("session expired or revoked")
	}

	// Fetch user info
	var user struct {
		FullName        string
		Email           string
		Phone           sql.NullString
		Role            string
		CityID          sql.NullString
		ProfileImageURL sql.NullString
		IsEmailVerified bool
	}
	err = s.db.QueryRow(`
		SELECT full_name, email, phone, role, city_id, profile_image_url, is_email_verified
		FROM users WHERE id=$1 AND is_active=TRUE`, claims.UserID,
	).Scan(&user.FullName, &user.Email, &user.Phone, &user.Role, &user.CityID, &user.ProfileImageURL, &user.IsEmailVerified)
	if err != nil {
		return nil, errors.New("user not found")
	}

	// Revoke old session
	_, _ = s.db.Exec(`UPDATE sessions SET revoked_at=NOW() WHERE id=$1`, sessionID)

	return s.buildTokenResponse(
		claims.UserID, user.Email, user.Role, user.CityID.String,
		user.FullName, user.Phone.String, user.ProfileImageURL.String,
		user.IsEmailVerified, ip, ua,
	)
}

func (s *Service) Logout(userID, refreshToken string) error {
	_, err := s.db.Exec(`
		UPDATE sessions SET revoked_at=NOW()
		WHERE user_id=$1 AND refresh_token=$2`, userID, refreshToken)
	return err
}

func (s *Service) ChangePassword(userID, currentPwd, newPwd string) error {
	var hash string
	err := s.db.QueryRow(`SELECT password_hash FROM users WHERE id=$1`, userID).Scan(&hash)
	if err != nil {
		return errors.New("user not found")
	}
	if !utils.CheckPassword(hash, currentPwd) {
		return errors.New("current password is incorrect")
	}
	newHash, err := utils.HashPassword(newPwd)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(`UPDATE users SET password_hash=$1 WHERE id=$2`, newHash, userID)
	return err
}

func (s *Service) buildTokenResponse(
	userID, email, role, cityID, fullName, phone, profileURL string,
	isEmailVerified bool, ip, ua string,
) (*TokenResponse, error) {

	accessToken, err := utils.GenerateAccessToken(userID, email, role, cityID)
	if err != nil {
		return nil, err
	}

	refreshToken, err := utils.GenerateRefreshToken(userID)
	if err != nil {
		return nil, err
	}

	// Save session (30 days)
	_, err = s.db.Exec(`
		INSERT INTO sessions (user_id, refresh_token, ip_address, user_agent, expires_at)
		VALUES ($1, $2, $3, $4, NOW() + INTERVAL '30 days')`,
		userID, refreshToken, ip, ua,
	)
	if err != nil {
		return nil, fmt.Errorf("session error: %w", err)
	}

	// Get city name if needed
	cityName := ""
	if cityID != "" {
		_ = s.db.QueryRow(`SELECT name FROM cities WHERE id=$1`, cityID).Scan(&cityName)
	}

	return &TokenResponse{
		AccessToken:  accessToken,
		RefreshToken: refreshToken,
		User: UserInfo{
			ID:              userID,
			FullName:        fullName,
			Email:           email,
			Phone:           phone,
			Role:            role,
			CityID:          cityID,
			CityName:        cityName,
			ProfileImageURL: profileURL,
			IsEmailVerified: isEmailVerified,
		},
	}, nil
}
