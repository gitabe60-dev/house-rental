package bookings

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

// GET /bookings/calculate-price?property_id=&check_in=&check_out=
func (h *Handler) CalculatePrice(c *gin.Context) {
	calc, err := h.svc.CalculatePrice(
		c.Query("property_id"),
		c.Query("check_in"),
		c.Query("check_out"),
	)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Price calculated", calc)
}

// POST /bookings  — user
func (h *Handler) Create(c *gin.Context) {
	var req CreateBookingRequest
	if err := c.ShouldBindJSON(&req); err != nil { utils.BadRequest(c, err.Error()); return }
	userID := utils.SafeStr(c, middleware.CtxUserID)
	booking, err := h.svc.Create(req, userID)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Booking created successfully", booking)
}

// GET /bookings/:id
func (h *Handler) GetByID(c *gin.Context) {
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	booking, err := h.svc.GetByID(c.Param("id"), actorID, actorRole)
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "Booking fetched", booking)
}

// GET /bookings/my  — user's own bookings
func (h *Handler) MyBookings(c *gin.Context) {
	userID := utils.SafeStr(c, middleware.CtxUserID)
	page, perPage, _ := utils.PaginationParams(c)
	list, total, err := h.svc.List(BookingListFilter{
		UserID:  userID,
		Status:  c.Query("status"),
		Page:    page,
		PerPage: perPage,
	})
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch bookings")
		return
	}
	if list == nil {
		list = []Booking{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Bookings fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /bookings/owner  — owner's property bookings
func (h *Handler) OwnerBookings(c *gin.Context) {
	ownerID := utils.SafeStr(c, middleware.CtxUserID)
	page, perPage, _ := utils.PaginationParams(c)
	list, total, err := h.svc.List(BookingListFilter{
		OwnerID:    ownerID,
		PropertyID: c.Query("property_id"),
		Status:     c.Query("status"),
		Page:       page,
		PerPage:    perPage,
	})
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch bookings")
		return
	}
	if list == nil {
		list = []Booking{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Bookings fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /admin/bookings  — sub_admin / super_admin
func (h *Handler) AdminList(c *gin.Context) {
	actorID, _   := c.Get(middleware.CtxUserID)
	actorRole, _ := c.Get(middleware.CtxRole)
	cityIDCtx, _ := c.Get(middleware.CtxCityID)
	page, perPage, _ := utils.PaginationParams(c)

	role, _   := actorRole.(string)
	actor, _  := actorID.(string)
	cityID, _ := cityIDCtx.(string)

	f := BookingListFilter{
		PropertyID: c.Query("property_id"),
		Status:     c.Query("status"),
		Search:     c.Query("search"),
		Page:       page,
		PerPage:    perPage,
	}

	if role == "sub_admin" {
		f.SubAdminID = actor
		f.CityID = cityID
	}
	if qCity := c.Query("city_id"); qCity != "" && role == "super_admin" {
		f.CityID = qCity
	}

	list, total, err := h.svc.List(f)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch bookings")
		return
	}
	if list == nil {
		list = []Booking{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Bookings fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// PATCH /bookings/:id/status  — admin / owner
func (h *Handler) UpdateStatus(c *gin.Context) {
	var req UpdateStatusRequest
	if err := c.ShouldBindJSON(&req); err != nil { utils.BadRequest(c, err.Error()); return }
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	booking, err := h.svc.UpdateStatus(c.Param("id"), actorID, actorRole, req.Status, req.Reason)
	if err != nil {
		if err.Error() == "access denied" {
			utils.Forbidden(c, err.Error())
			return
		}
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Booking status updated", booking)
}

// POST /bookings/:id/cancel  — user
func (h *Handler) Cancel(c *gin.Context) {
	var req CancelBookingRequest
	if err := c.ShouldBindJSON(&req); err != nil { utils.BadRequest(c, err.Error()); return }
	userID := utils.SafeStr(c, middleware.CtxUserID)
	booking, err := h.svc.Cancel(c.Param("id"), userID, req.Reason)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Booking cancelled", booking)
}

// POST /bookings/:id/national-id  — user uploads national ID (front required, back optional)
func (h *Handler) UploadNationalID(c *gin.Context) {
	// ── Front side (required) ──
	frontFile, frontHeader, err := c.Request.FormFile("national_id")
	if err != nil {
		utils.BadRequest(c, "Front-side ID image is required (field: national_id)")
		return
	}
	defer frontFile.Close()

	frontPath, _, _, err := utils.SaveUploadedFile(frontFile, frontHeader)
	if err != nil {
		utils.BadRequest(c, "Failed to save front ID: "+err.Error())
		return
	}

	// ── Back side (optional — passport may have only one side) ──
	backPath := ""
	backFile, backHeader, backErr := c.Request.FormFile("national_id_back")
	if backErr == nil {
		defer backFile.Close()
		bp, _, _, err2 := utils.SaveUploadedFile(backFile, backHeader)
		if err2 == nil {
			backPath = bp
		}
	}

	idType := c.PostForm("id_type")
	if idType == "" {
		idType = "national_id"
	}

	userID := utils.SafeStr(c, middleware.CtxUserID)
	if err := h.svc.SaveNationalID(c.Param("id"), userID, frontPath, backPath, idType); err != nil {
		utils.InternalServerError(c, "Failed to save ID document")
		return
	}
	utils.OK(c, "Identity document uploaded successfully", gin.H{
		"url":      frontPath,
		"back_url": backPath,
		"type":     idType,
	})
}

// GET /bookings/:id/national-id  — owner/admin view both sides
func (h *Handler) GetNationalID(c *gin.Context) {
	info, err := h.svc.GetNationalIDInfo(c.Param("id"))
	if err != nil {
		utils.NotFound(c, "Booking not found")
		return
	}
	utils.OK(c, "National ID info", info)
}

// GET /bookings/:id/history
func (h *Handler) GetHistory(c *gin.Context) {
	history, err := h.svc.GetHistory(c.Param("id"))
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch history")
		return
	}
	if history == nil {
		history = []StatusHistoryEntry{}
	}
	utils.OK(c, "History fetched", history)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Public price calculator
	r.GET("/bookings/calculate-price", h.CalculatePrice)

	// Authenticated
	auth := r.Group("/bookings")
	auth.Use(middleware.Authenticate())
	{
		auth.POST("", middleware.RequireRoles("user"), h.Create)
		auth.GET("/my", middleware.RequireRoles("user"), h.MyBookings)
		auth.GET("/owner", middleware.RequireRoles("owner"), h.OwnerBookings)
		auth.GET("/:id", h.GetByID)
		auth.POST("/:id/cancel", middleware.RequireRoles("user"), h.Cancel)
		auth.PATCH("/:id/status",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.UpdateStatus)
		auth.GET("/:id/history", h.GetHistory)
		auth.POST("/:id/national-id", h.UploadNationalID)
		auth.GET("/:id/national-id", h.GetNationalID)
	}

	// Admin
	r.GET("/admin/bookings",
		middleware.Authenticate(),
		middleware.RequireRoles("super_admin", "sub_admin"),
		h.AdminList,
	)
}
