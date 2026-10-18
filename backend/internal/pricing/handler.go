package pricing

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

// GET /pricing  — public (current prices per city/type)
func (h *Handler) List(c *gin.Context) {
	list, err := h.svc.ListByCityAndType(c.Query("city_id"), c.Query("type"))
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch prices")
		return
	}
	if list == nil {
		list = []PriceSetting{}
	}
	utils.OK(c, "Prices fetched", list)
}

// GET /pricing/current?city_id=&type=  — public
func (h *Handler) GetCurrent(c *gin.Context) {
	ps, err := h.svc.GetCurrentPrice(c.Query("city_id"), c.Query("type"))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "Current price fetched", ps)
}

// POST /admin/pricing  — super_admin
func (h *Handler) SetPrice(c *gin.Context) {
	var req SetPriceRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	setBy, _ := c.Get(middleware.CtxUserID)
	ps, err := h.svc.SetPrice(req, setBy.(string))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Price set successfully", ps)
}

// DELETE /admin/pricing/:id  — super_admin
func (h *Handler) DeletePrice(c *gin.Context) {
	if err := h.svc.DeletePrice(c.Param("id")); err != nil {
		utils.InternalServerError(c, "Failed to delete price")
		return
	}
	utils.OK(c, "Price deleted", nil)
}

// GET /admin/service-fees
func (h *Handler) ListServiceFees(c *gin.Context) {
	list, err := h.svc.ListServiceFees()
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch service fees")
		return
	}
	if list == nil {
		list = []ServiceFee{}
	}
	utils.OK(c, "Service fees fetched", list)
}

// POST /admin/service-fees
func (h *Handler) CreateServiceFee(c *gin.Context) {
	var req SetServiceFeeRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	sf, err := h.svc.CreateServiceFee(req)
	if err != nil {
		utils.InternalServerError(c, "Failed to create service fee")
		return
	}
	utils.Created(c, "Service fee created", sf)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Public
	r.GET("/pricing", h.List)
	r.GET("/pricing/current", h.GetCurrent)

	// Super admin only
	admin := r.Group("/admin")
	admin.Use(middleware.Authenticate(), middleware.RequireRoles("super_admin"))
	{
		admin.POST("/pricing", h.SetPrice)
		admin.DELETE("/pricing/:id", h.DeletePrice)
		admin.GET("/service-fees", h.ListServiceFees)
		admin.POST("/service-fees", h.CreateServiceFee)
	}
}
