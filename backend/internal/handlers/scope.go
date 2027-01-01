package handlers

import (
	"context"
	"log"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"klikku/internal/models"
	"klikku/internal/utils"
)

// tenant is the merchant a query is limited to, or nil for a super admin. Use it as
// ($n::uuid IS NULL OR merchant_id = $n): a row of another merchant then does not exist for the caller.
func tenant(c *gin.Context) *string {
	if c.GetString("role") == models.RoleSuperAdmin {
		return nil
	}
	merchantID := c.GetString("merchant_id")
	return &merchantID
}

// ownsCampaign guards campaign ids in request bodies. An id that is not a uuid is not owned either.
func ownsCampaign(db *pgxpool.Pool, campaignID, merchantID string) bool {
	var owned bool
	err := db.QueryRow(context.Background(),
		"SELECT EXISTS(SELECT 1 FROM campaigns WHERE id = $1 AND merchant_id = $2)",
		campaignID, merchantID).Scan(&owned)
	return err == nil && owned
}

// deleteOwned runs query with the id from the path and the caller's tenant.
func deleteOwned(db *pgxpool.Pool, what, query string) gin.HandlerFunc {
	return func(c *gin.Context) {
		result, err := db.Exec(context.Background(), query, c.Param("id"), tenant(c))
		if err != nil {
			utils.Error(c, 500, "failed to delete "+what)
			return
		}
		if result.RowsAffected() == 0 {
			utils.Error(c, 404, what+" not found")
			return
		}

		utils.Message(c, what+" deleted")
	}
}

// listRows answers with every row. A row that cannot be read is an error, not a shorter list.
func listRows(c *gin.Context, db *pgxpool.Pool, what string, scan func(pgx.Row) (gin.H, error), query string, args ...interface{}) {
	rows, err := db.Query(context.Background(), query, args...)
	if err != nil {
		log.Printf("Failed to fetch %s: %v", what, err)
		utils.Error(c, 500, "failed to fetch "+what)
		return
	}
	items, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (gin.H, error) { return scan(row) })
	if err != nil {
		log.Printf("Failed to read %s: %v", what, err)
		utils.Error(c, 500, "failed to fetch "+what)
		return
	}

	utils.Success(c, items)
}
