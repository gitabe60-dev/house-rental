package middleware

import (
	"database/sql"
	"encoding/json"
	"log"

	"github.com/gin-gonic/gin"
)

type AuditEntry struct {
	ActorID    string
	ActorRole  string
	Action     string
	EntityType string
	EntityID   string
	OldValues  interface{}
	NewValues  interface{}
	IPAddress  string
	UserAgent  string
}

func LogAudit(db *sql.DB, entry AuditEntry) {
	oldJSON, _ := json.Marshal(entry.OldValues)
	newJSON, _ := json.Marshal(entry.NewValues)

	var actorID, entityID interface{}
	if entry.ActorID != "" {
		actorID = entry.ActorID
	}
	if entry.EntityID != "" {
		entityID = entry.EntityID
	}

	_, err := db.Exec(`
		INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
		actorID, entry.ActorRole, entry.Action, entry.EntityType, entityID,
		string(oldJSON), string(newJSON), entry.IPAddress, entry.UserAgent,
	)
	if err != nil {
		log.Printf("audit log error: %v", err)
	}
}

func AuditFromContext(c *gin.Context) (string, string) {
	userID, _ := c.Get(CtxUserID)
	role, _ := c.Get(CtxRole)
	uid, _ := userID.(string)
	r, _ := role.(string)
	return uid, r
}
