package audit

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

func (h *Handler) Stats(c *gin.Context) {
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	cityID    := utils.SafeStr(c, middleware.CtxCityID)

	var stats interface{}
	var err error

	switch actorRole {
	case "super_admin":
		stats, err = h.svc.GetSuperAdminStats()
	case "sub_admin":
		stats, err = h.svc.GetSubAdminStats(actorID, cityID)
	case "owner":
		stats, err = h.svc.GetOwnerStats(actorID)
	default:
		utils.Forbidden(c, "Access denied")
		return
	}

	if err != nil {
		utils.InternalServerError(c, "Failed to fetch stats")
		return
	}
	utils.OK(c, "Dashboard stats", stats)
}

func (h *Handler) AuditLogs(c *gin.Context) {
	page, perPage, _ := utils.PaginationParams(c)
	list, total, err := h.svc.GetAuditLogs(page, perPage)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch audit logs")
		return
	}
	if list == nil {
		list = []LogEntry{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Audit logs fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	admin := r.Group("/admin")
	admin.Use(middleware.Authenticate())
	{
		admin.GET("/stats",
			middleware.RequireRoles("super_admin", "sub_admin", "owner"), h.Stats)
		admin.GET("/audit-logs",
			middleware.RequireRoles("super_admin"), h.AuditLogs)
	}
}
