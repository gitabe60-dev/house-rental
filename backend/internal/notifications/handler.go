package notifications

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

func (h *Handler) List(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	page, perPage, _ := utils.PaginationParams(c)
	unreadOnly := c.Query("unread") == "true"
	list, total, err := h.svc.List(userID.(string), unreadOnly, page, perPage)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch notifications")
		return
	}
	if list == nil {
		list = []Notification{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Notifications fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

func (h *Handler) UnreadCount(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	count, _ := h.svc.UnreadCount(userID.(string))
	utils.OK(c, "Unread count", gin.H{"count": count})
}

func (h *Handler) MarkRead(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	_ = h.svc.MarkRead(c.Param("id"), userID.(string))
	utils.OK(c, "Notification marked as read", nil)
}

func (h *Handler) MarkAllRead(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	_ = h.svc.MarkAllRead(userID.(string))
	utils.OK(c, "All notifications marked as read", nil)
}

func (h *Handler) Delete(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	_ = h.svc.Delete(c.Param("id"), userID.(string))
	utils.OK(c, "Notification deleted", nil)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	n := r.Group("/notifications")
	n.Use(middleware.Authenticate())
	{
		n.GET("", h.List)
		n.GET("/unread-count", h.UnreadCount)
		n.PATCH("/:id/read", h.MarkRead)
		n.POST("/mark-all-read", h.MarkAllRead)
		n.DELETE("/:id", h.Delete)
	}
}
