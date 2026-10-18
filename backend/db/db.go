package db

import (
	"database/sql"
	"fmt"
	"house-rental/config"
	"log"
	"time"

	_ "github.com/lib/pq"
)

var DB *sql.DB

func Connect(cfg *config.Config) (*sql.DB, error) {
	db, err := sql.Open("postgres", cfg.DB.DSN())
	if err != nil {
		return nil, fmt.Errorf("failed to open db: %w", err)
	}

	db.SetMaxOpenConns(25)
	db.SetMaxIdleConns(10)
	db.SetConnMaxLifetime(5 * time.Minute)

	if err := db.Ping(); err != nil {
		return nil, fmt.Errorf("failed to ping db: %w", err)
	}

	log.Println("✅ Database connected successfully")
	DB = db
	return db, nil
}
