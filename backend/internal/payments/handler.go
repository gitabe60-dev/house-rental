package payments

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

// GET /payments/methods  — public
func (h *Handler) GetMethods(c *gin.Context) {
	utils.OK(c, "Payment methods fetched", PaymentMethods)
}

// POST /payments  — user (multipart: screenshot file + form fields)
func (h *Handler) Submit(c *gin.Context) {
	var req SubmitPaymentRequest
	if err := c.ShouldBind(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	// Handle screenshot upload
	file, header, err := c.Request.FormFile("screenshot")
	if err != nil {
		utils.BadRequest(c, "Payment screenshot is required")
		return
	}
	defer file.Close()

	filePath, _, _, err := utils.SaveUploadedFile(file, header)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}

	// Read file bytes for hash
	file2, _, _ := c.Request.FormFile("screenshot")
	var fileBytes []byte
	if file2 != nil {
		defer file2.Close()
		buf := make([]byte, header.Size)
		n, _ := file2.Read(buf)
		fileBytes = buf[:n]
	}
	screenshotHash := utils.SHA256Hash(fileBytes)

	userID := utils.SafeStr(c, middleware.CtxUserID)
	payment, err := h.svc.Submit(req, filePath, screenshotHash, userID)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.Created(c, "Payment submitted successfully. Awaiting verification.", payment)
}

// GET /payments/my  — user
func (h *Handler) MyPayments(c *gin.Context) {
	userID := utils.SafeStr(c, middleware.CtxUserID)
	page, perPage, _ := utils.PaginationParams(c)
	list, total, err := h.svc.List(PaymentListFilter{
		UserID:  userID,
		Status:  c.Query("status"),
		Page:    page,
		PerPage: perPage,
	})
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch payments")
		return
	}
	if list == nil {
		list = []Payment{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Payments fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /payments/owner/pending-count  — owner: quick count of payments awaiting review
func (h *Handler) OwnerPendingCount(c *gin.Context) {
	ownerID := utils.SafeStr(c, middleware.CtxUserID)
	var count int
	_ = h.svc.DB().QueryRow(`
		SELECT COUNT(*) FROM payments pay
		JOIN bookings b ON b.id=pay.booking_id
		JOIN properties p ON p.id=b.property_id
		WHERE p.owner_id=$1 AND pay.status IN ('pending','under_review')`, ownerID,
	).Scan(&count)
	utils.OK(c, "Pending count", map[string]int{"count": count})
}

// GET /payments/owner  — owner
func (h *Handler) OwnerPayments(c *gin.Context) {
	ownerID := utils.SafeStr(c, middleware.CtxUserID)
	page, perPage, _ := utils.PaginationParams(c)
	list, total, err := h.svc.List(PaymentListFilter{
		OwnerID: ownerID,
		Status:  c.Query("status"),
		Method:  c.Query("method"),
		Page:    page,
		PerPage: perPage,
	})
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch payments")
		return
	}
	if list == nil {
		list = []Payment{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Payments fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /admin/payments  — sub_admin / super_admin
func (h *Handler) AdminList(c *gin.Context) {
	actorID  := utils.SafeStr(c, middleware.CtxUserID)
	actorRole:= utils.SafeStr(c, middleware.CtxRole)
	cityID   := utils.SafeStr(c, middleware.CtxCityID)
	page, perPage, _ := utils.PaginationParams(c)

	f := PaymentListFilter{
		Status:  c.Query("status"),
		Method:  c.Query("method"),
		Search:  c.Query("search"),
		Page:    page,
		PerPage: perPage,
	}

	if actorRole == "sub_admin" {
		f.SubAdminID = actorID
		f.CityID = cityID
	}
	if c.Query("city_id") != "" && actorRole == "super_admin" {
		f.CityID = c.Query("city_id")
	}

	list, total, err := h.svc.List(f)
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch payments")
		return
	}
	if list == nil {
		list = []Payment{}
	}
	pages := total / perPage
	if total%perPage != 0 {
		pages++
	}
	utils.OKWithMeta(c, "Payments fetched", list, utils.PaginationMeta{
		Total: total, Page: page, PerPage: perPage, Pages: pages,
	})
}

// GET /payments/:id
func (h *Handler) GetByID(c *gin.Context) {
	actorID   := utils.SafeStr(c, middleware.CtxUserID)
	actorRole := utils.SafeStr(c, middleware.CtxRole)
	pay, err := h.svc.GetByID(c.Param("id"), actorID, actorRole)
	if err != nil {
		utils.NotFound(c, err.Error())
		return
	}
	utils.OK(c, "Payment fetched", pay)
}

// PATCH /payments/:id/verify  — sub_admin / super_admin
func (h *Handler) Verify(c *gin.Context) {
	var req VerifyPaymentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	verifierID := utils.SafeStr(c, middleware.CtxUserID)
	pay, err := h.svc.Verify(c.Param("id"), verifierID, req)
	if err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Payment "+req.Action, pay)
}

// PATCH /payments/:id/owner-verify  — owner only
func (h *Handler) OwnerVerify(c *gin.Context) {
	var req VerifyPaymentRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		utils.BadRequest(c, err.Error())
		return
	}
	ownerID := utils.SafeStr(c, middleware.CtxUserID)
	pay, err := h.svc.OwnerVerify(c.Param("id"), ownerID, req)
	if err != nil {
		if err.Error() == "access denied" {
			utils.Forbidden(c, "This payment does not belong to your property")
			return
		}
		utils.BadRequest(c, err.Error())
		return
	}
	utils.OK(c, "Payment "+req.Action, pay)
}

// GET /payments/:id/verifications  — admin
func (h *Handler) GetVerifications(c *gin.Context) {
	list, err := h.svc.GetVerifications(c.Param("id"))
	if err != nil {
		utils.InternalServerError(c, "Failed to fetch verifications")
		return
	}
	if list == nil {
		list = []PaymentVerification{}
	}
	utils.OK(c, "Verifications fetched", list)
}

func RegisterRoutes(r *gin.RouterGroup, h *Handler) {
	r.GET("/payments/methods", h.GetMethods)

	auth := r.Group("/payments")
	auth.Use(middleware.Authenticate())
	{
		auth.POST("", middleware.RequireRoles("user"), h.Submit)
		auth.GET("/my", middleware.RequireRoles("user"), h.MyPayments)
		auth.GET("/owner", middleware.RequireRoles("owner"), h.OwnerPayments)
		auth.GET("/owner/pending-count", middleware.RequireRoles("owner"), h.OwnerPendingCount)
		auth.GET("/:id", h.GetByID)
		auth.PATCH("/:id/verify",
			middleware.RequireRoles("super_admin", "sub_admin"), h.Verify)
		auth.PATCH("/:id/owner-verify",
			middleware.RequireRoles("owner"), h.OwnerVerify)
		auth.GET("/:id/verifications",
			middleware.RequireRoles("super_admin", "sub_admin"), h.GetVerifications)
	}

	r.GET("/admin/payments",
		middleware.Authenticate(),
		middleware.RequireRoles("super_admin", "sub_admin"),
		h.AdminList,
	)
}
