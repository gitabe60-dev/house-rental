package utils

import "github.com/gin-gonic/gin"

// SafeStr safely gets a string from gin context — never panics
func SafeStr(c *gin.Context, key string) string {
	val, _ := c.Get(key)
	str, _ := val.(string)
	return str
}
