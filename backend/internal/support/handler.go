package support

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

func (h *Handler) Create(c *gin.Context) {
	var req CreateTicketRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	userID, _ := c.Get(middleware.CtxUserID)
	ticket, err := h.svc.Create(req, userID.(string))
	if err != nil {
		utils.InternalServerError(c, "Failed to create ticket")
		return
	}
	utils.Created(c, "Support ticket created", ticket)
}

func (h *Handler) GetByID(c *gin.Context) {
	actorID, _ := c.Get(middleware.CtxUserID)
	actorRole, _ := c.Get(middleware.CtxRole)
	ticket, err := h.svc.GetByID(c.Param("id"), actorID.(string), actorRole.(string))
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "Ticket fetched", ticket)
}

func (h *Handler) Reply(c *gin.Context) {
	var req ReplyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	actorID, _ := c.Get(middleware.CtxUserID)
	actorRole, _ := c.Get(middleware.CtxRole)
	msg, err := h.svc.Reply(
		c.Param("id"), actorID.(string), actorRole.(string),
		req.Message, req.AttachmentURL, req.IsInternal,
	)
	if err != nil {
		utils.InternalServerError(c, "Failed to send reply")
		return
	}
	utils.Created(c, "Reply sent", msg)
}

func (h *Handler) UpdateStatus(c *gin.Context) {
	var req UpdateTicketRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	if err := h.svc.UpdateStatus(c.Param("id"), req); err != nil {
		utils.InternalServerError(c, "Failed to update ticket")
		return
	}
	utils.OK(c, "Ticket updated", nil)
}

func (h *Handler) List(c *gin.Context) {
	actorID, _ := c.Get(middleware.CtxUserID)
	actorRole, _ := c.Get(middleware.CtxRole)
	cityIDCtx, _ := c.Get(middleware.CtxCityID)
	page, perPage, _ := utils.PaginationParams(c)

	userIDFilter := ""
	if actorRole == "user" {
		userIDFilter = actorID.(string)
	}

	list, total, err := h.svc.List(
		userIDFilter, actorRole.(string),
		cityIDCtx.(string), c.Query("status"),
		page, perPage,
	)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch tickets")
		return
	}
	if list == nil {
		list = []Ticket{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Tickets fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	s := r.Group("/support")
	s.Use(middleware.Authenticate())
	{
		s.POST("/tickets", h.Create)
		s.GET("/tickets", h.List)
		s.GET("/tickets/:id", h.GetByID)
		s.POST("/tickets/:id/reply", h.Reply)
		s.PATCH("/tickets/:id/status",
			middleware.RequireRoles("super_admin", "sub_admin"), h.UpdateStatus)
	}
}
