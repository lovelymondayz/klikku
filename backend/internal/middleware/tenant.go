package middleware

import (
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"klikku/internal/utils"
)

func TenantMiddleware(c *gin.Context) {
	role, _ := c.Get("role")
	merchantID, _ := c.Get("merchant_id")

	// Super Admin bypasses tenant isolation
	if role == "SUPER_ADMIN" {
		c.Next()
		return
	}

	if merchantID == nil || merchantID.(string) == "" {
		utils.Error(c, 403, "no merchant context")
		c.Abort()
		return
	}

	c.Set("tenant_id", merchantID.(string))
	c.Next()
}

// UUIDParam answers 404 for an :id that no row can have, instead of a database error.
func UUIDParam(c *gin.Context) {
	if id := c.Param("id"); id != "" && uuid.Validate(id) != nil {
		utils.Error(c, 404, "not found")
		c.Abort()
		return
	}
	c.Next()
}
