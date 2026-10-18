package users

import (
	"house-rental/middleware"
	"house-rental/utils"
	"strconv"

	"github.com/gin-gonic/gin"
)

type Handler struct {
	svc *Service
}

func NewHandler(svc *Service) *Handler {
	return &Handler{svc: svc}
}

// POST /admin/sub-admins  (super_admin only)
func (h *Handler) CreateSubAdmin(c *gin.Context) {
	var req CreateSubAdminRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	creatorID, _ := c.Get(middleware.CtxUserID)
	user, err := h.svc.CreateSubAdmin(req, creatorID.(string))
	if err != nil {
		if err.Error() == "email already in use" {
			utils.Conflict(c, err.Error())
			return
		}
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Sub-admin created successfully", user)
}

// POST /admin/owners  (sub_admin / super_admin)
func (h *Handler) CreateOwner(c *gin.Context) {
	var req CreateOwnerRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	creatorID, _ := c.Get(middleware.CtxUserID)
	cityID, _ := c.Get(middleware.CtxCityID)
	user, err := h.svc.CreateOwner(req, creatorID.(string), cityID.(string))
	if err != nil {
		if err.Error() == "email already in use" {
			utils.Conflict(c, err.Error())
			return
		}
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Owner created successfully", user)
}

// GET /admin/users
func (h *Handler) ListUsers(c *gin.Context) {
	page, perPage, _ := utils.PaginationParams(c)
	role, _ := c.Get(middleware.CtxRole)
	cityID, _ := c.Get(middleware.CtxCityID)

	filterCityID := c.Query("city_id")
	// Sub-admin can only see users in their city
	if role == "sub_admin" {
		filterCityID = cityID.(string)
	}

	f := ListUsersFilter{
		Role:    c.Query("role"),
		CityID:  filterCityID,
		Search:  c.Query("search"),
		Page:    page,
		PerPage: perPage,
	}

	users, total, err := h.svc.ListUsers(f)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch users")
		return
	}

	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Users fetched", users, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /admin/users/:id
func (h *Handler) GetUser(c *gin.Context) {
	user, err := h.svc.GetByID(c.Param("id"))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "User fetched", user)
}

// PUT /users/profile  (any authenticated user)
func (h *Handler) UpdateProfile(c *gin.Context) {
	var req UpdateUserRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	userID, _ := c.Get(middleware.CtxUserID)
	user, err := h.svc.UpdateProfile(userID.(string), req)
	if err != nil {
		utils.InternalServerError(c, "Failed to update profile")
		return
	}
	utils.OK(c, "Profile updated", user)
}

// PATCH /admin/users/:id/status
func (h *Handler) SetUserStatus(c *gin.Context) {
	var req UpdateStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	role, _ := c.Get(middleware.CtxRole)
	if err := h.svc.SetUserStatus(c.Param("id"), req.IsActive, role.(string)); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	msg := "User activated"
	if !req.IsActive {
		msg = "User deactivated"
	}
	utils.OK(c, msg, nil)
}

// POST /admin/users/:id/reset-password
func (h *Handler) ResetPassword(c *gin.Context) {
	var body struct {
		NewPassword string `json:"new_password" binding:"required,min=6"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	if err := h.svc.ResetPassword(c.Param("id"), body.NewPassword); err != nil {
		utils.InternalServerError(c, "Failed to reset password")
		return
	}
	utils.OK(c, "Password reset successfully", nil)
}

// DELETE /admin/users/:id
func (h *Handler) DeleteUser(c *gin.Context) {
	role, _ := c.Get(middleware.CtxRole)
	if err := h.svc.DeleteUser(c.Param("id"), role.(string)); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "User deactivated", nil)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Profile (any authenticated)
	r.PUT("/users/profile", middleware.Authenticate(), h.UpdateProfile)
	r.GET("/users/:id", middleware.Authenticate(), h.GetUser)

	// Admin routes
	admin := r.Group("/admin")
	admin.Use(middleware.Authenticate())
	{
		// Super admin only
		admin.POST("/sub-admins", middleware.RequireRoles("super_admin"), h.CreateSubAdmin)
		admin.GET("/users", middleware.RequireRoles("super_admin", "sub_admin"), h.ListUsers)
		admin.GET("/users/:id", middleware.RequireRoles("super_admin", "sub_admin"), h.GetUser)
		admin.PATCH("/users/:id/status",
			middleware.RequireRoles("super_admin", "sub_admin"), h.SetUserStatus)
		admin.POST("/users/:id/reset-password",
			middleware.RequireRoles("super_admin", "sub_admin"), h.ResetPassword)
		admin.DELETE("/users/:id",
			middleware.RequireRoles("super_admin"), h.DeleteUser)

		// Sub-admin + super admin
		admin.POST("/owners",
			middleware.RequireRoles("super_admin", "sub_admin"), h.CreateOwner)
	}
	_ = strconv.Itoa // suppress unused import
}
