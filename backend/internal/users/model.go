package users

import "time"

type User struct {
	ID              string     `json:"id"`
	FullName        string     `json:"full_name"`
	Email           string     `json:"email"`
	Phone           string     `json:"phone,omitempty"`
	Role            string     `json:"role"`
	CityID          string     `json:"city_id,omitempty"`
	CityName        string     `json:"city_name,omitempty"`
	ProfileImageURL string     `json:"profile_image_url,omitempty"`
	IsActive        bool       `json:"is_active"`
	IsEmailVerified bool       `json:"is_email_verified"`
	LastLoginAt     *time.Time `json:"last_login_at,omitempty"`
	CreatedAt       time.Time  `json:"created_at"`
	CreatedBy       string     `json:"created_by,omitempty"`
	CreatedByName   string     `json:"created_by_name,omitempty"`
}

type CreateSubAdminRequest struct {
	FullName string `json:"full_name" binding:"required,min=2,max=150"`
	Email    string `json:"email" binding:"required,email"`
	Phone    string `json:"phone"`
	Password string `json:"password" binding:"required,min=6"`
	CityID   string `json:"city_id" binding:"required"`
}

type CreateOwnerRequest struct {
	FullName string `json:"full_name" binding:"required,min=2,max=150"`
	Email    string `json:"email" binding:"required,email"`
	Phone    string `json:"phone"`
	Password string `json:"password" binding:"required,min=6"`
}

type UpdateUserRequest struct {
	FullName        string `json:"full_name"`
	Phone           string `json:"phone"`
	ProfileImageURL string `json:"profile_image_url"`
}

type UpdateStatusRequest struct {
	IsActive bool `json:"is_active"`
}

type ListUsersFilter struct {
	Role    string
	CityID  string
	Search  string
	Page    int
	PerPage int
}
