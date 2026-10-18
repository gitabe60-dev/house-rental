package middleware

import (
	"house-rental/utils"
	"strings"

	"github.com/gin-gonic/gin"
)

const (
	CtxUserID = "userID"
	CtxEmail  = "email"
	CtxRole   = "role"
	CtxCityID = "cityID"
)

// Authenticate validates the JWT access token
func Authenticate() gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if header == "" {
			utils.Unauthorized(c, "Authorization header missing")
			c.Abort()
			return
		}

		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || strings.ToLower(parts[0]) != "bearer" {
			utils.Unauthorized(c, "Invalid authorization format")
			c.Abort()
			return
		}

		claims, err := utils.ValidateToken(parts[1])
		if err != nil {
			utils.Unauthorized(c, "Invalid or expired token")
			c.Abort()
			return
		}

		c.Set(CtxUserID, claims.UserID)
		c.Set(CtxEmail, claims.Email)
		c.Set(CtxRole, claims.Role)
		c.Set(CtxCityID, claims.CityID)
		c.Next()
	}
}

// RequireRoles enforces role-based access control
func RequireRoles(roles ...string) gin.HandlerFunc {
	allowed := make(map[string]bool)
	for _, r := range roles {
		allowed[r] = true
	}
	return func(c *gin.Context) {
		role, exists := c.Get(CtxRole)
		if !exists {
			utils.Unauthorized(c, "Not authenticated")
			c.Abort()
			return
		}
		if !allowed[role.(string)] {
			utils.Forbidden(c, "Access denied: insufficient permissions")
			c.Abort()
			return
		}
		c.Next()
	}
}

// OptionalAuth populates context if token present but does not block
func OptionalAuth() gin.HandlerFunc {
	return func(c *gin.Context) {
		header := c.GetHeader("Authorization")
		if header != "" {
			parts := strings.SplitN(header, " ", 2)
			if len(parts) == 2 && strings.ToLower(parts[0]) == "bearer" {
				if claims, err := utils.ValidateToken(parts[1]); err == nil {
					c.Set(CtxUserID, claims.UserID)
					c.Set(CtxEmail, claims.Email)
					c.Set(CtxRole, claims.Role)
					c.Set(CtxCityID, claims.CityID)
				}
			}
		}
		c.Next()
	}
}
