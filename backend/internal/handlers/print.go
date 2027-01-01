package handlers

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"klikku/internal/config"
	"klikku/internal/storage"
	"klikku/internal/utils"
)

func SendEmailDelivery(db *pgxpool.Pool, store storage.Storage, cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		sessionID := c.Param("id")

		var finalImageURL, customerEmail, merchantName, merchantLogo string
		err := db.QueryRow(context.Background(), `
			SELECT COALESCE(s.final_image_url, ''), COALESCE(s.email, ''), m.business_name, COALESCE(m.logo_url, '')
			FROM photobooth_sessions s
			JOIN merchants m ON m.id = s.merchant_id
			WHERE s.id = $1
		`, sessionID).Scan(&finalImageURL, &customerEmail, &merchantName, &merchantLogo)
		if err != nil {
			utils.Error(c, 404, "session not found")
			return
		}

		if finalImageURL == "" {
			utils.Error(c, 400, "final image not ready")
			return
		}

		if customerEmail == "" {
			var req struct {
				Email string `json:"email"`
			}
			if err := c.ShouldBindJSON(&req); err == nil && req.Email != "" {
				customerEmail = req.Email
				db.Exec(context.Background(), "UPDATE photobooth_sessions SET email = $1 WHERE id = $2", customerEmail, sessionID)
			} else {
				utils.Error(c, 400, "customer email required")
				return
			}
		}

		finalData, err := store.Download("finals", finalImageURL)
		if err != nil {
			utils.Error(c, 500, "failed to load final image")
			return
		}

		tempDir := filepath.Join(os.TempDir(), "klikku", "email")
		os.MkdirAll(tempDir, 0755)
		tempPath := filepath.Join(tempDir, sessionID+"_final.jpg")
		if err := os.WriteFile(tempPath, finalData, 0644); err != nil {
			utils.Error(c, 500, "failed to save temp image")
			return
		}
		defer os.Remove(tempPath)

		downloadURL := fmt.Sprintf("%s/api/download/%s", "https://klikku.arjism.com", sessionID)
		htmlContent := utils.GenerateBrandedEmail(merchantName, merchantLogo, downloadURL, downloadURL)

		brevo := utils.NewBrevoEmail(cfg.BrevoAPIKey, cfg.BrevoSender, cfg.BrevoSenderEmail)
		err = brevo.SendEmail(customerEmail, "", "Your photobooth memory is ready!", htmlContent)
		if err != nil {
			log.Printf("Email send failed: %v", err)
			db.Exec(context.Background(),
				"INSERT INTO email_deliveries (session_id, email, status) VALUES ($1, $2, 'FAILED')",
				sessionID, customerEmail)
			utils.Error(c, 500, "failed to send email")
			return
		}

		_, err = db.Exec(context.Background(),
			"INSERT INTO email_deliveries (session_id, email, status, sent_at) VALUES ($1, $2, 'SENT', NOW())",
			sessionID, customerEmail)
		if err != nil {
			log.Printf("Failed to record email delivery: %v", err)
		}

		utils.Message(c, "email sent successfully")
	}
}

func ResendEmail(db *pgxpool.Pool, store storage.Storage, cfg *config.Config) gin.HandlerFunc {
	return func(c *gin.Context) {
		SendEmailDelivery(db, store, cfg)(c)
	}
}

// queuePrint adds a print job for a session of merchant, or of any merchant when that is nil, and answers the request.
func queuePrint(c *gin.Context, db *pgxpool.Pool, merchant *string, printType string, copies int) {
	sessionID := c.Param("id")
	if _, err := uuid.Parse(sessionID); err != nil {
		utils.Error(c, 404, "session not found")
		return
	}

	var id string
	err := db.QueryRow(context.Background(),
		`INSERT INTO print_jobs (session_id, device_id, print_type, copies, status)
		 SELECT id, device_id, $2, $3, 'QUEUED' FROM photobooth_sessions
		 WHERE id = $1 AND ($4::uuid IS NULL OR merchant_id = $4)
		 RETURNING id`,
		sessionID, printType, copies, merchant).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		utils.Error(c, 404, "session not found")
		return
	}
	if err != nil {
		log.Printf("Failed to create print job: %v", err)
		utils.Error(c, 500, "failed to create print job")
		return
	}

	c.JSON(201, gin.H{
		"id":         id,
		"session_id": sessionID,
		"status":     "QUEUED",
	})
}

func CreatePrintJob(db *pgxpool.Pool, store storage.Storage) gin.HandlerFunc {
	return func(c *gin.Context) {
		var req struct {
			PrintType string `json:"print_type"`
			Copies    int    `json:"copies"`
		}
		_ = c.ShouldBindJSON(&req)

		printType := req.PrintType
		if printType == "" {
			printType = "4x6"
		}
		copies := req.Copies
		if copies == 0 {
			copies = 1
		}

		queuePrint(c, db, tenant(c), printType, copies)
	}
}

const printJobColumns = `p.id, p.session_id, COALESCE(p.device_id::text, ''), COALESCE(p.print_type, ''), COALESCE(p.copies, 1), COALESCE(p.status, ''),
	COALESCE(p.printer_name, ''), COALESCE(p.error_message, ''), p.created_at, p.printed_at`

func scanPrintJob(row pgx.Row) (gin.H, error) {
	var id, sessionID, deviceID, printType, status, printerName, errorMessage string
	var copies int
	var createdAt, printedAt *time.Time
	if err := row.Scan(&id, &sessionID, &deviceID, &printType, &copies, &status, &printerName, &errorMessage, &createdAt, &printedAt); err != nil {
		return nil, err
	}
	return gin.H{
		"id":            id,
		"session_id":    sessionID,
		"device_id":     deviceID,
		"print_type":    printType,
		"copies":        copies,
		"status":        status,
		"printer_name":  printerName,
		"error_message": errorMessage,
		"created_at":    createdAt,
		"printed_at":    printedAt,
	}, nil
}

func GetPrintJob(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		job, err := scanPrintJob(db.QueryRow(context.Background(),
			"SELECT "+printJobColumns+` FROM print_jobs p
			 JOIN photobooth_sessions s ON s.id = p.session_id
			 WHERE p.id = $1 AND ($2::uuid IS NULL OR s.merchant_id = $2)`,
			c.Param("id"), tenant(c)))
		if err != nil {
			utils.Error(c, 404, "print job not found")
			return
		}

		utils.Success(c, job)
	}
}

func UpdatePrintJobStatus(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		id := c.Param("id")

		var req struct {
			Status       string `json:"status" binding:"required"`
			PrinterName  string `json:"printer_name"`
			ErrorMessage string `json:"error_message"`
		}
		if err := c.ShouldBindJSON(&req); err != nil {
			utils.Error(c, 400, "invalid request body")
			return
		}

		result, err := db.Exec(context.Background(),
			`UPDATE print_jobs p SET
				status = $1::text,
				printer_name = $2,
				error_message = CASE WHEN $1::text = 'PRINTED' THEN p.error_message ELSE $3 END,
				printed_at = CASE WHEN $1::text = 'PRINTED' THEN NOW() ELSE p.printed_at END
			 FROM photobooth_sessions s
			 WHERE p.id = $4 AND s.id = p.session_id AND ($5::uuid IS NULL OR s.merchant_id = $5)`,
			req.Status, req.PrinterName, req.ErrorMessage, id, tenant(c))
		if err != nil {
			utils.Error(c, 500, "failed to update")
			return
		}
		if result.RowsAffected() == 0 {
			utils.Error(c, 404, "print job not found")
			return
		}

		utils.Message(c, "print job updated")
	}
}

func ListPrintJobs(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		merchantID := getMerchantID(c)
		if merchantID == "" {
			utils.Error(c, 400, "merchant_id required")
			return
		}

		listRows(c, db, "print jobs", scanPrintJob,
			"SELECT "+printJobColumns+` FROM print_jobs p
			 JOIN photobooth_sessions s ON s.id = p.session_id
			 WHERE s.merchant_id = $1
			 ORDER BY p.created_at DESC LIMIT 50`, merchantID)
	}
}

func Reprint(db *pgxpool.Pool, store storage.Storage) gin.HandlerFunc {
	return func(c *gin.Context) {
		queuePrint(c, db, tenant(c), "4x6", 1)
	}
}

func scanPendingJob(row pgx.Row) (gin.H, error) {
	var id, sessionID, printType, finalImageURL string
	var copies int
	if err := row.Scan(&id, &sessionID, &printType, &copies, &finalImageURL); err != nil {
		return nil, err
	}
	return gin.H{
		"id":              id,
		"session_id":      sessionID,
		"print_type":      printType,
		"copies":          copies,
		"final_image_url": finalImageURL,
	}, nil
}

func GetPendingPrintJobs(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		deviceID := c.Query("device_id")
		if deviceID == "" {
			utils.Error(c, 400, "device_id required")
			return
		}

		var owned bool
		err := db.QueryRow(context.Background(),
			"SELECT EXISTS(SELECT 1 FROM devices WHERE id = $1 AND ($2::uuid IS NULL OR merchant_id = $2))",
			deviceID, tenant(c)).Scan(&owned)
		if err != nil || !owned {
			utils.Error(c, 404, "device not found")
			return
		}

		listRows(c, db, "print jobs", scanPendingJob,
			`SELECT p.id, p.session_id, COALESCE(p.print_type, ''), COALESCE(p.copies, 1), COALESCE(s.final_image_url, '')
			 FROM print_jobs p
			 JOIN photobooth_sessions s ON s.id = p.session_id
			 WHERE p.device_id = $1 AND p.status = 'QUEUED'
			 ORDER BY p.created_at LIMIT 10`, deviceID)
	}
}

// AutoPrintJob is for the booth, which has no login: knowing the session id is enough.
func AutoPrintJob(db *pgxpool.Pool, store storage.Storage) gin.HandlerFunc {
	return func(c *gin.Context) {
		queuePrint(c, db, nil, "4x6", 1)
	}
}

func GenerateSecureDownloadURL(db *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		sessionID := c.Param("id")

		var finalImageURL string
		err := db.QueryRow(context.Background(),
			"SELECT COALESCE(final_image_url, '') FROM photobooth_sessions WHERE id = $1",
			sessionID).Scan(&finalImageURL)
		if err != nil {
			utils.Error(c, 404, "session not found")
			return
		}

		if finalImageURL == "" {
			utils.Error(c, 404, "final image not ready")
			return
		}

		token := uuid.New().String()
		expiresAt := time.Now().Add(24 * time.Hour)

		_, err = db.Exec(context.Background(),
			"INSERT INTO download_tokens (token, session_id, expires_at) VALUES ($1, $2, $3)",
			token, sessionID, expiresAt)
		if err != nil {
			utils.Error(c, 500, "failed to generate token")
			return
		}

		baseURL := "https://klikku.arjism.com"
		utils.Success(c, gin.H{
			"download_url": fmt.Sprintf("%s/api/download/%s/secure?token=%s", baseURL, sessionID, token),
			"expires_at":   expiresAt,
		})
	}
}

func ValidateDownloadToken(db *pgxpool.Pool, store storage.Storage) gin.HandlerFunc {
	return func(c *gin.Context) {
		sessionID := c.Param("id")
		token := c.Query("token")

		if token == "" {
			utils.Error(c, 401, "download token required")
			return
		}

		var expiresAt time.Time
		err := db.QueryRow(context.Background(),
			"SELECT expires_at FROM download_tokens WHERE token = $1 AND session_id = $2",
			token, sessionID).Scan(&expiresAt)
		if err != nil {
			utils.Error(c, 401, "invalid token")
			return
		}

		if time.Now().After(expiresAt) {
			utils.Error(c, 401, "download link expired")
			return
		}

		var finalImageURL string
		err = db.QueryRow(context.Background(),
			"SELECT COALESCE(final_image_url, '') FROM photobooth_sessions WHERE id = $1",
			sessionID).Scan(&finalImageURL)
		if err != nil {
			utils.Error(c, 404, "session not found")
			return
		}

		data, err := store.Download("finals", finalImageURL)
		if err != nil {
			utils.Error(c, 404, "image not found")
			return
		}

		c.Header("Content-Type", "image/jpeg")
		c.Header("Content-Disposition", "inline; filename=\"photobooth.jpg\"")
		c.Data(200, "image/jpeg", data)
	}
}
