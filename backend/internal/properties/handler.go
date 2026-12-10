package properties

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

// GET /properties/grouped  — public (home page)
func (h *Handler) GetGrouped(c *gin.Context) {
	cityID := c.Query("city_id")
	search := c.Query("search")
	grouped, err := h.svc.GetGrouped(cityID, search)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch properties")
		return
	}
	utils.OK(c, "Properties fetched", grouped)
}

// GET /properties  — public with filters
func (h *Handler) List(c *gin.Context) {
	page, perPage, _ := utils.PaginationParams(c)

	f := ListFilter{
		CityID:       c.Query("city_id"),
		PropertyType: c.Query("type"),
		Search:       c.Query("search"),
		Page:         page,
		PerPage:      perPage,
	}

	if v := c.Query("min_price"); v != "" {
		if p, err := strconv.ParseFloat(v, 64); err == nil { f.MinPrice = &p }
	}
	if v := c.Query("max_price"); v != "" {
		if p, err := strconv.ParseFloat(v, 64); err == nil { f.MaxPrice = &p }
	}
	if v := c.Query("bedrooms"); v != "" {
		if b, err := strconv.Atoi(v); err == nil { f.Bedrooms = &b }
	}
	if v := c.Query("furnished"); v == "true" {
		t := true; f.IsFurnished = &t
	}

	role   := utils.SafeStr(c, middleware.CtxRole)
	actorID:= utils.SafeStr(c, middleware.CtxUserID)
	cityID := utils.SafeStr(c, middleware.CtxCityID)

	if role == "owner" { f.OwnerID = actorID }
	if role == "sub_admin" && f.CityID == "" { f.CityID = cityID }

	props, total, err := h.svc.List(f)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch properties")
		return
	}
	if props == nil {
		props = []Property{}
	}

	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Properties fetched", props, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /properties/:id  — public
func (h *Handler) GetByID(c *gin.Context) {
	viewerID := utils.SafeStr(c, middleware.CtxUserID)
	prop, err := h.svc.GetByID(c.Param("id"), viewerID)
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "Property fetched", prop)
}

// POST /properties  — sub_admin / super_admin
func (h *Handler) Create(c *gin.Context) {
	var req CreatePropertyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	cityID    := utils.SafeStr(c, middleware.CtxCityID)

	if actorRole == "sub_admin" { req.CityID = cityID }

	prop, err := h.svc.Create(req, actorID)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Property created", prop)
}

// PUT /properties/:id  — sub_admin / owner
func (h *Handler) Update(c *gin.Context) {
	var req UpdatePropertyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	prop, err := h.svc.Update(c.Param("id"), req, actorID, actorRole)
	if err != nil {
		if err.Error() == "you do not own this property" {
			utils.Forbidden(c, err.Error())
			return
		}
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Property updated", prop)
}

// PATCH /properties/:id/verify
func (h *Handler) Verify(c *gin.Context) {
	actorID := utils.SafeStr(c, middleware.CtxUserID)
	if err := h.svc.Verify(c.Param("id"), actorID); err != nil {
		utils.InternalServerError(c, "Failed to verify property")
		return
	}
	utils.OK(c, "Property verified", nil)
}

// DELETE /properties/:id
func (h *Handler) Delete(c *gin.Context) {
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	if err := h.svc.Delete(c.Param("id"), actorID, actorRole); err != nil {
		utils.Forbidden(c, err.Error())
		return
	}
	utils.OK(c, "Property deleted", nil)
}

// ─── Images ───────────────────────────────────────────────────────────────────

// POST /properties/:id/images  — sub_admin / owner (multipart file upload)
func (h *Handler) UploadImage(c *gin.Context) {
	file, header, err := c.Request.FormFile("image")
	if err != nil { utils.BadRequest(c, "image file is required"); return }
	defer file.Close()
	filePath, sizeBytes, mimeType, err := utils.SaveUploadedFile(file, header)
	if err != nil { utils.BadRequest(c, err.Error()); return }
	isPrimary := c.PostForm("is_primary") == "true"
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	sizeKB := int(sizeBytes / 1024)
	img, err := h.svc.AddImage(c.Param("id"), filePath, mimeType, actorID, sizeKB, isPrimary)
	if err != nil { utils.InternalServerError(c, "Failed to save image"); return }
	utils.Created(c, "Image uploaded", img)
}

// POST /properties/:id/images/url  — add image by URL
func (h *Handler) AddImageByURL(c *gin.Context) {
	var body struct {
		ImageURL  string `json:"image_url" binding:"required"`
		Caption   string `json:"caption"`
		IsPrimary bool   `json:"is_primary"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	actorID := utils.SafeStr(c, middleware.CtxUserID)
	img, err := h.svc.AddImage(c.Param("id"), body.ImageURL, "image/url", actorID, 0, body.IsPrimary)
	if err != nil { utils.InternalServerError(c, "Failed to save image URL"); return }
	utils.Created(c, "Image URL added", img)
}

// PATCH /properties/:id/images/:imgId/primary
func (h *Handler) SetPrimaryImage(c *gin.Context) {
	if err := h.svc.SetPrimaryImage(c.Param("id"), c.Param("imgId")); err != nil {
		utils.InternalServerError(c, "Failed to set primary image")
		return
	}
	utils.OK(c, "Primary image updated", nil)
}

// DELETE /properties/:id/images/:imgId
func (h *Handler) DeleteImage(c *gin.Context) {
	if err := h.svc.DeleteImage(c.Param("imgId"), c.Param("id")); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Image deleted", nil)
}

// GET /amenities  — public
func (h *Handler) ListAmenities(c *gin.Context) {
	amenities, err := h.svc.ListAllAmenities()
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch amenities")
		return
	}
	utils.OK(c, "Amenities fetched", amenities)
}

// PATCH /properties/:id/status  — owner can set maintenance/unavailable
func (h *Handler) UpdateStatus(c *gin.Context) {
	var body struct {
		IsAvailable     *bool  `json:"is_available"`
		MaintenanceNote string `json:"maintenance_note"`
	}
	if err := c.ShouldBindJSON(&body); err != nil { utils.BadRequest(c, err.Error()); return }
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)

	if err := h.svc.UpdateStatus(c.Param("id"), actorID, actorRole, body.IsAvailable, body.MaintenanceNote); err != nil {
		utils.BadRequest(c, err.Error()); return
	}
	utils.OK(c, "Property status updated", nil)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Public
	r.GET("/properties", middleware.OptionalAuth(), h.List)
	r.GET("/properties/grouped", h.GetGrouped)
	r.GET("/properties/:id", middleware.OptionalAuth(), h.GetByID)
	r.GET("/amenities", h.ListAmenities)

	// Authenticated admin/owner routes
	protected := r.Group("/properties")
	protected.Use(middleware.Authenticate())
	{
		protected.POST("",
			middleware.RequireRoles("super_admin", "sub_admin"), h.Create)
		protected.PUT("/:id",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.Update)
		protected.DELETE("/:id",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.Delete)
		protected.PATCH("/:id/verify",
			middleware.RequireRoles("super_admin", "sub_admin"), h.Verify)
		protected.PATCH("/:id/status",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.UpdateStatus)

		// Images
		protected.POST("/:id/images",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.UploadImage)
		protected.POST("/:id/images/url",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.AddImageByURL)
		protected.PATCH("/:id/images/:imgId/primary",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.SetPrimaryImage)
		protected.DELETE("/:id/images/:imgId",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.DeleteImage)
	}
}
