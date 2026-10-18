package main

import (
	"fmt"
	"house-rental/config"
	dbpkg "house-rental/db"
	"house-rental/internal/audit"
	"house-rental/internal/auth"
	"house-rental/internal/bookings"
	"house-rental/internal/cities"
	"house-rental/internal/notifications"
	"house-rental/internal/payments"
	"house-rental/internal/pricing"
	"house-rental/internal/properties"
	"house-rental/internal/reviews"
	"house-rental/internal/rooms"
	"house-rental/internal/support"
	"house-rental/internal/users"
	"house-rental/middleware"
	"log"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	// ── Load config ──────────────────────────────────────────────────────────
	cfg := config.Load()

	// ── Connect to DB ────────────────────────────────────────────────────────
	database, err := dbpkg.Connect(cfg)
	if err != nil {
		log.Fatalf("❌ DB connection failed: %v", err)
	}
	defer database.Close()

	// ── Verify DB is reachable (migrations applied manually via psql) ────────
	var dbVersion string
	if err := database.QueryRow("SELECT version()").Scan(&dbVersion); err != nil {
		log.Fatalf("❌ DB health check failed: %v", err)
	}
	log.Printf("✅ Connected to: %s", dbVersion[:40])

	// ── Ensure uploads dir ───────────────────────────────────────────────────
	if err := os.MkdirAll(cfg.UploadDir, 0755); err != nil {
		log.Printf("Warning: could not create upload dir: %v", err)
	}

	// ── Gin setup ────────────────────────────────────────────────────────────
	if cfg.AppEnv == "production" {
		gin.SetMode(gin.ReleaseMode)
	}

	router := gin.New()
	router.Use(gin.Logger())
	router.Use(gin.Recovery())

	// ── CORS ─────────────────────────────────────────────────────────────────
	origins := strings.Split(cfg.AllowedOrigins, ",")
	router.Use(cors.New(cors.Config{
		AllowOrigins:     origins,
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization", "Accept"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	// ── Global rate limiter ───────────────────────────────────────────────────
	router.Use(middleware.RateLimit())

	// ── Static file serving for uploads ──────────────────────────────────────
	router.Static("/uploads", cfg.UploadDir)

	// ── Health check ─────────────────────────────────────────────────────────
	router.GET("/health", func(c *gin.Context) {
		if err := database.Ping(); err != nil {
			c.JSON(http.StatusServiceUnavailable, gin.H{
				"status":  "unhealthy",
				"db":      "unreachable",
				"message": err.Error(),
			})
			return
		}
		c.JSON(http.StatusOK, gin.H{
			"status":  "healthy",
			"service": cfg.AppName,
			"version": "1.0.0",
			"time":    time.Now().UTC(),
		})
	})

	// ── API v1 router ────────────────────────────────────────────────────────
	api := router.Group("/api/v1")

	// Apply stricter rate limiting to auth endpoints only via route registration
	// (done per-handler, not global middleware)

	// ── Wire up all modules ───────────────────────────────────────────────────

	// Auth
	authSvc := auth.NewService(database)
	authHandler := auth.NewHandler(authSvc)
	auth.RegisterRoutes(api, authHandler)

	// Cities
	citiesSvc := cities.NewService(database)
	citiesHandler := cities.NewHandler(citiesSvc)
	cities.RegisterRoutes(api, citiesHandler)

	// Users / Admin
	usersSvc := users.NewService(database)
	usersHandler := users.NewHandler(usersSvc)
	users.RegisterRoutes(api, usersHandler)

	// Properties
	propsSvc := properties.NewService(database)
	propsHandler := properties.NewHandler(propsSvc)
	properties.RegisterRoutes(api, propsHandler)

	// Bookings
	bookingsSvc := bookings.NewService(database)
	bookingsHandler := bookings.NewHandler(bookingsSvc)
	bookings.RegisterRoutes(api, bookingsHandler)

	// Payments
	paymentsSvc := payments.NewService(database)
	paymentsHandler := payments.NewHandler(paymentsSvc)
	payments.RegisterRoutes(api, paymentsHandler)

	// Pricing
	pricingSvc := pricing.NewService(database)
	pricingHandler := pricing.NewHandler(pricingSvc)
	pricing.RegisterRoutes(api, pricingHandler)

	// Notifications
	notifSvc := notifications.NewService(database)
	notifHandler := notifications.NewHandler(notifSvc)
	notifications.RegisterRoutes(api, notifHandler)

	// Support
	supportSvc := support.NewService(database)
	supportHandler := support.NewHandler(supportSvc)
	support.RegisterRoutes(api, supportHandler)

	// Reviews & Favorites
	reviewsSvc := reviews.NewService(database)
	reviewsHandler := reviews.NewHandler(reviewsSvc)
	reviews.RegisterRoutes(api, reviewsHandler)

	// Apartment Rooms
	roomsSvc := rooms.NewService(database)
	roomsHandler := rooms.NewHandler(roomsSvc)
	rooms.RegisterRoutes(api, roomsHandler)

	// Dashboard Stats & Audit
	auditSvc := audit.NewService(database)
	auditHandler := audit.NewHandler(auditSvc)
	audit.RegisterRoutes(api, auditHandler)

	// ── 404 handler ──────────────────────────────────────────────────────────
	router.NoRoute(func(c *gin.Context) {
		c.JSON(http.StatusNotFound, gin.H{
			"success": false,
			"error":   fmt.Sprintf("Route %s %s not found", c.Request.Method, c.Request.URL.Path),
		})
	})

	// ── Start server ─────────────────────────────────────────────────────────
	addr := ":" + cfg.AppPort
	log.Printf("🚀 %s API running on http://localhost%s", cfg.AppName, addr)
	log.Printf("📁 Uploads served from %s → /uploads", cfg.UploadDir)
	log.Printf("🌍 Allowed origins: %s", cfg.AllowedOrigins)

	srv := &http.Server{
		Addr:         addr,
		Handler:      router,
		ReadTimeout:  30 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		log.Fatalf("❌ Server failed: %v", err)
	}
}
