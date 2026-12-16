package rooms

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

// GET /properties/:id/rooms  — public
func (h *Handler) ListByProperty(c *gin.Context) {
	list, err := h.svc.ListByProperty(c.Param("id"))
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch rooms")
		return
	}
	if list == nil {
		list = []Room{}
	}
	utils.OK(c, "Rooms fetched", list)
}

// GET /properties/:id/rooms/summary  — public
func (h *Handler) GetSummary(c *gin.Context) {
	sum, err := h.svc.GetSummary(c.Param("id"))
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch summary")
		return
	}
	utils.OK(c, "Room summary", sum)
}

// GET /rooms/:roomId  — public
func (h *Handler) GetByID(c *gin.Context) {
	room, err := h.svc.GetByID(c.Param("roomId"))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "Room fetched", room)
}

// POST /properties/:id/rooms  — sub_admin / super_admin
func (h *Handler) Create(c *gin.Context) {
	var req CreateRoomRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	room, err := h.svc.Create(c.Param("id"), req)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Room created", room)
}

// PUT /rooms/:roomId  — sub_admin / super_admin
func (h *Handler) Update(c *gin.Context) {
	var req UpdateRoomRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	room, err := h.svc.Update(c.Param("roomId"), req)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Room updated", room)
}

// DELETE /rooms/:roomId  — sub_admin / super_admin
func (h *Handler) Delete(c *gin.Context) {
	if err := h.svc.Delete(c.Param("roomId")); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Room deleted", nil)
}

// PATCH /rooms/:roomId/status  — owner can change room status (their own apartment rooms)
func (h *Handler) UpdateStatus(c *gin.Context) {
	var body struct {
		Status string `json:"status" binding:"required,oneof=available maintenance unavailable"`
	}
	if err := c.ShouldBindJSON(&body); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	ownerID := utils.SafeStr(c, middleware.CtxUserID)
	role    := utils.SafeStr(c, middleware.CtxRole)
	roomID  := c.Param("roomId")

	// If owner role, verify they own the property this room belongs to
	if role == "owner" {
		if err := h.svc.CheckOwnership(roomID, ownerID); err != nil {
			utils.Forbidden(c, "You do not own this room's property")
			return
		}
	}

	room, err := h.svc.Update(roomID, UpdateRoomRequest{Status: body.Status})
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Room status updated to "+body.Status, room)
}

// POST /properties/:id/rooms/upload-image  — upload image for a room
func (h *Handler) UploadRoomImage(c *gin.Context) {
	roomId := c.Query("room_id")
	if roomId == "" { utils.BadRequest(c, "room_id query param required"); return }

	file, header, err := c.Request.FormFile("image")
	if err != nil { utils.BadRequest(c, "image file is required"); return }
	defer file.Close()

	filePath, _, _, err := utils.SaveUploadedFile(file, header)
	if err != nil { utils.BadRequest(c, err.Error()); return }

	_, err = h.svc.UpdateRoomImage(roomId, filePath)
	if err != nil { utils.InternalServerError(c, "Failed to save image"); return }
	utils.OK(c, "Room image uploaded", gin.H{"url": filePath})
}

// POST /rooms/:roomId/image-url  — add image by URL
func (h *Handler) SetRoomImageURL(c *gin.Context) {
	var body struct {
		ImageURL string `json:"image_url" binding:"required"`
	}
	if err := c.ShouldBindJSON(&body); err != nil { utils.BadRequest(c, err.Error()); return }
	_, err := h.svc.UpdateRoomImage(c.Param("roomId"), body.ImageURL)
	if err != nil { utils.InternalServerError(c, "Failed to save image URL"); return }
	utils.OK(c, "Room image URL saved", gin.H{"url": body.ImageURL})
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Public
	r.GET("/properties/:id/rooms", h.ListByProperty)
	r.GET("/properties/:id/rooms/summary", h.GetSummary)
	r.GET("/rooms/:roomId", h.GetByID)

	// Admin
	admin := r.Group("")
	admin.Use(middleware.Authenticate(), middleware.RequireRoles("super_admin", "sub_admin"))
	{
		admin.POST("/properties/:id/rooms", h.Create)
		admin.PUT("/rooms/:roomId", h.Update)
		admin.DELETE("/rooms/:roomId", h.Delete)
		admin.POST("/properties/:id/rooms/upload-image", h.UploadRoomImage)
		admin.POST("/rooms/:roomId/image-url", h.SetRoomImageURL)
	}

	// Owner: can update room status for their own apartment rooms
	ownerGroup := r.Group("")
	ownerGroup.Use(middleware.Authenticate(), middleware.RequireRoles("owner", "super_admin", "sub_admin"))
	{
		ownerGroup.PATCH("/rooms/:roomId/status", h.UpdateStatus)
	}
}
