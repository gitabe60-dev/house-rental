package auth

import (
	"house-rental/middleware"
	"house-rental/utils"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

func (h *Handler) Register(c *gin.Context) {
	var req RegisterRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	resp, err := h.svc.Register(req, c.ClientIP(), c.GetHeader("User-Agent"))
	if err != nil {
		if err.Error() == "email already registered" {
			utils.Conflict(c, err.Error())
			return
		}
		utils.InternalServerError(c, "Registration failed")
		return
	}

	utils.Created(c, "Registration successful", resp)
}

func (h *Handler) Login(c *gin.Context) {
	var req LoginRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	resp, err := h.svc.Login(req, c.ClientIP(), c.GetHeader("User-Agent"))
	if err != nil {
		utils.Unauthorized(c, err.Error())
		return
	}

	utils.OK(c, "Login successful", resp)
}

func (h *Handler) Refresh(c *gin.Context) {
	var req RefreshRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	resp, err := h.svc.RefreshTokens(req.RefreshToken, c.ClientIP(), c.GetHeader("User-Agent"))
	if err != nil {
		utils.Unauthorized(c, err.Error())
		return
	}

	utils.OK(c, "Tokens refreshed", resp)
}

func (h *Handler) Logout(c *gin.Context) {
	var req RefreshRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	userID, _ := c.Get(middleware.CtxUserID)
	_ = h.svc.Logout(userID.(string), req.RefreshToken)
	utils.OK(c, "Logged out successfully", nil)
}

func (h *Handler) Me(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	role, _ := c.Get(middleware.CtxRole)
	email, _ := c.Get(middleware.CtxEmail)
	cityID, _ := c.Get(middleware.CtxCityID)
	utils.OK(c, "User info", gin.H{
		"user_id": userID,
		"role":    role,
		"email":   email,
		"city_id": cityID,
	})
}

func (h *Handler) ChangePassword(c *gin.Context) {
	var req ChangePasswordRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	userID, _ := c.Get(middleware.CtxUserID)
	if err := h.svc.ChangePassword(userID.(string), req.CurrentPassword, req.NewPassword); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	utils.OK(c, "Password changed successfully", nil)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	auth := r.Group("/auth")
	{
		auth.POST("/register", middleware.AuthRateLimit(), h.Register)
		auth.POST("/login",    middleware.AuthRateLimit(), h.Login)
		auth.POST("/refresh",  h.Refresh)
		auth.POST("/logout",   middleware.Authenticate(), h.Logout)
		auth.GET("/me",        middleware.Authenticate(), h.Me)
		auth.PUT("/change-password", middleware.Authenticate(), h.ChangePassword)
	}
}
