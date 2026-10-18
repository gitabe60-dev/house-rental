package cities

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

// GET /cities  — public
func (h *Handler) List(c *gin.Context) {
	activeOnly := c.Query("all") != "true"
	cities, err := h.svc.List(activeOnly)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch cities")
		return
	}
	utils.OK(c, "Cities fetched", cities)
}

// GET /cities/:id  — public
func (h *Handler) GetByID(c *gin.Context) {
	city, err := h.svc.GetByID(c.Param("id"))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "City fetched", city)
}

// POST /admin/cities  — super_admin
func (h *Handler) Create(c *gin.Context) {
	var req CreateCityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	city, err := h.svc.Create(req)
	if err != nil {
		utils.Conflict(c, err.Error())
		return
	}
	utils.Created(c, "City created", city)
}

// PUT /admin/cities/:id  — super_admin
func (h *Handler) Update(c *gin.Context) {
	var req UpdateCityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	city, err := h.svc.Update(c.Param("id"), req)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "City updated", city)
}

// DELETE /admin/cities/:id  — super_admin
func (h *Handler) Delete(c *gin.Context) {
	if err := h.svc.Delete(c.Param("id")); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "City deactivated", nil)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Public
	r.GET("/cities", h.List)
	r.GET("/cities/:id", h.GetByID)

	// Admin
	admin := r.Group("/admin/cities")
	admin.Use(middleware.Authenticate(), middleware.RequireRoles("super_admin"))
	{
		admin.POST("", h.Create)
		admin.PUT("/:id", h.Update)
		admin.DELETE("/:id", h.Delete)
	}
}
