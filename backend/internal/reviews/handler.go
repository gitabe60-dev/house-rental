package reviews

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
	var req CreateReviewRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	userID, _ := c.Get(middleware.CtxUserID)
	review, err := h.svc.Create(req, userID.(string))
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Review submitted", review)
}

func (h *Handler) ListByProperty(c *gin.Context) {
	page, perPage, _ := utils.PaginationParams(c)
	list, total, err := h.svc.ListByProperty(c.Param("propertyId"), page, perPage)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch reviews")
		return
	}
	if list == nil {
		list = []Review{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Reviews fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

func (h *Handler) Delete(c *gin.Context) {
	actorID, _ := c.Get(middleware.CtxUserID)
	actorRole, _ := c.Get(middleware.CtxRole)
	if err := h.svc.Delete(c.Param("id"), actorID.(string), actorRole.(string)); err != nil {
		utils.Forbidden(c, err.Error())
		return
	}
	utils.OK(c, "Review removed", nil)
}

func (h *Handler) GetFavorites(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	ids, err := h.svc.GetFavorites(userID.(string))
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch favorites")
		return
	}
	if ids == nil {
		ids = []string{}
	}
	utils.OK(c, "Favorites fetched", ids)
}

func (h *Handler) ToggleFavorite(c *gin.Context) {
	userID, _ := c.Get(middleware.CtxUserID)
	added, err := h.svc.ToggleFavorite(userID.(string), c.Param("propertyId"))
	if err != nil {
		utils.InternalServerError(c, "Failed to update favorites")
		return
	}
	msg := "Removed from favorites"
	if added {
		msg = "Added to favorites"
	}
	utils.OK(c, msg, gin.H{"favorited": added})
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	// Public - use /reviews/by-property/:propertyId to avoid conflict with /properties/:id
	r.GET("/reviews/by-property/:propertyId", h.ListByProperty)

	// Auth
	auth := r.Group("")
	auth.Use(middleware.Authenticate())
	{
		auth.POST("/reviews", middleware.RequireRoles("user"), h.Create)
		auth.DELETE("/reviews/:id",
			middleware.RequireRoles("user", "sub_admin", "super_admin"), h.Delete)
		auth.GET("/favorites", middleware.RequireRoles("user"), h.GetFavorites)
		auth.POST("/favorites/:propertyId", middleware.RequireRoles("user"), h.ToggleFavorite)
	}
}
