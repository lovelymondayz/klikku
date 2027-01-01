package routes

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"klikku/internal/config"
	"klikku/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

// shop is a merchant with one row in every table that belongs to merchants.
type shop struct {
	merchant, campaign, template, device, session, job, token string
}

// Only required columns are set, so every optional one is NULL or its default.
func newShop(t *testing.T, db *pgxpool.Pool, cfg *config.Config) shop {
	t.Helper()
	ctx := context.Background()
	insert := func(query string, args ...any) string {
		t.Helper()
		var id string
		if err := db.QueryRow(ctx, query+" RETURNING id", args...).Scan(&id); err != nil {
			t.Fatal(err)
		}
		return id
	}
	var s shop
	s.merchant = insert("INSERT INTO merchants (business_name, slug) VALUES ('Shop', $1)", uuid.NewString())
	t.Cleanup(func() { _, _ = db.Exec(ctx, "DELETE FROM merchants WHERE id = $1", s.merchant) })
	s.campaign = insert("INSERT INTO campaigns (merchant_id, name) VALUES ($1, 'Campaign')", s.merchant)
	s.template = insert("INSERT INTO templates (merchant_id, name) VALUES ($1, 'Template')", s.merchant)
	s.device = insert("INSERT INTO devices (merchant_id, name, device_token) VALUES ($1, 'Booth', $2)", s.merchant, uuid.NewString())
	s.session = insert("INSERT INTO photobooth_sessions (merchant_id, device_id) VALUES ($1, $2)", s.merchant, s.device)
	s.job = insert("INSERT INTO print_jobs (session_id, device_id) VALUES ($1, $2)", s.session, s.device)
	s.token = signIn(t, cfg, s.merchant, "MERCHANT_ADMIN")
	return s
}

func signIn(t *testing.T, cfg *config.Config, merchantID, role string) string {
	t.Helper()
	token, err := utils.GenerateToken(uuid.NewString(), merchantID, role, "test@example.invalid", cfg)
	if err != nil {
		t.Fatal(err)
	}
	return token
}

func call(r http.Handler, method, path, token, body string) (int, map[string]any) {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	var out map[string]any
	_ = json.Unmarshal(w.Body.Bytes(), &out)
	return w.Code, out
}

type request struct{ method, path, body string }

// byID is every merchant route that takes an id, deletions last.
func byID(s shop) []request {
	return []request{
		{"GET", "/api/campaigns/" + s.campaign, ""},
		{"PUT", "/api/campaigns/" + s.campaign, `{"name":"Changed"}`},
		{"GET", "/api/templates/" + s.template, ""},
		{"PUT", "/api/templates/" + s.template, `{"name":"Changed"}`},
		{"GET", "/api/devices/" + s.device, ""},
		{"PUT", "/api/devices/" + s.device, `{"name":"Changed"}`},
		{"GET", "/api/sessions/" + s.session + "/detail", ""},
		{"POST", "/api/sessions/" + s.session + "/print", `{}`},
		{"POST", "/api/sessions/" + s.session + "/reprint", ""},
		{"GET", "/api/print-jobs/" + s.job, ""},
		{"PUT", "/api/print-jobs/" + s.job + "/status", `{"status":"PRINTED"}`},
		{"GET", "/api/print-jobs/pending?device_id=" + s.device, ""},
		{"DELETE", "/api/templates/" + s.template, ""},
		{"DELETE", "/api/campaigns/" + s.campaign, ""},
		{"DELETE", "/api/sessions/" + s.session, ""},
		{"DELETE", "/api/devices/" + s.device, ""},
	}
}

func testRouter(db *pgxpool.Pool, cfg *config.Config) *gin.Engine {
	r := gin.New()
	Setup(r, db, nil, cfg)
	return r
}

func TestMerchantsCannotReachEachOther(t *testing.T) {
	db, cfg := testDB(t)
	r := testRouter(db, cfg)
	mine, other := newShop(t, db, cfg), newShop(t, db, cfg)

	for _, req := range byID(other) {
		if code, out := call(r, req.method, req.path, mine.token, req.body); code != 404 {
			t.Errorf("foreign %s %s: got %d, want 404: %v", req.method, req.path, code, out)
		}
	}
	var left, renamed, jobs int
	err := db.QueryRow(context.Background(), `
		SELECT (SELECT COUNT(*) FROM campaigns WHERE merchant_id = $1) + (SELECT COUNT(*) FROM templates WHERE merchant_id = $1)
		     + (SELECT COUNT(*) FROM devices WHERE merchant_id = $1) + (SELECT COUNT(*) FROM photobooth_sessions WHERE merchant_id = $1),
		       (SELECT COUNT(*) FROM campaigns WHERE merchant_id = $1 AND name = 'Changed') + (SELECT COUNT(*) FROM templates WHERE merchant_id = $1 AND name = 'Changed')
		     + (SELECT COUNT(*) FROM devices WHERE merchant_id = $1 AND name = 'Changed'),
		       (SELECT COUNT(*) FROM print_jobs WHERE session_id = $2 AND status = 'QUEUED')`,
		other.merchant, other.session).Scan(&left, &renamed, &jobs)
	if err != nil {
		t.Fatal(err)
	}
	if left != 4 || renamed != 0 || jobs != 1 {
		t.Errorf("the other merchant has %d rows, %d renamed, %d queued jobs; want 4, 0, 1", left, renamed, jobs)
	}

	// The query parameter of the super admin must not widen a merchant's view.
	for _, path := range []string{"/api/campaigns", "/api/templates", "/api/devices", "/api/sessions", "/api/print-jobs"} {
		code, out := call(r, "GET", path+"?merchant_id="+other.merchant, mine.token, "")
		rows, _ := out["data"].([]any)
		if code != 200 || len(rows) != 1 {
			t.Errorf("list %s: got %d with %d rows, want 200 with the merchant's own row", path, code, len(rows))
			continue
		}
		id := rows[0].(map[string]any)["id"]
		if id != mine.campaign && id != mine.template && id != mine.device && id != mine.session && id != mine.job {
			t.Errorf("list %s: got a row of another merchant", path)
		}
	}

	super := signIn(t, cfg, "", "SUPER_ADMIN")
	for _, owner := range []struct{ name, token string }{{"own", mine.token}, {"super admin", super}} {
		s := mine
		if owner.name == "super admin" {
			s = other
		}
		for _, req := range byID(s) {
			if code, out := call(r, req.method, req.path, owner.token, req.body); code != 200 && code != 201 {
				t.Errorf("%s %s %s: got %d: %v", owner.name, req.method, req.path, code, out)
			}
		}
	}
}

func TestForeignCampaignInBody(t *testing.T) {
	db, cfg := testDB(t)
	r := testRouter(db, cfg)
	mine, other := newShop(t, db, cfg), newShop(t, db, cfg)
	super := signIn(t, cfg, "", "SUPER_ADMIN")

	for _, token := range []string{mine.token, super} {
		if code, _ := call(r, "PUT", "/api/devices/"+mine.device, token, `{"current_campaign_id":"`+other.campaign+`"}`); code != 404 {
			t.Errorf("foreign campaign on a device: got %d, want 404", code)
		}
	}
	if code, _ := call(r, "POST", "/api/templates", mine.token, `{"name":"T","campaign_id":"`+other.campaign+`"}`); code != 404 {
		t.Errorf("foreign campaign on a template: got %d, want 404", code)
	}
	if code, _ := call(r, "POST", "/api/templates", mine.token, `{"name":"T","campaign_id":"`+mine.campaign+`"}`); code != 201 {
		t.Errorf("own campaign on a template: got %d, want 201", code)
	}
}

// A fresh merchant has NULL in most optional columns. Nothing may fail or vanish because of that.
func TestFreshMerchant(t *testing.T) {
	db, cfg := testDB(t)
	r := testRouter(db, cfg)
	s := newShop(t, db, cfg)

	if code, out := call(r, "GET", "/api/branding", s.token, ""); code != 200 {
		t.Errorf("branding: got %d %v, want 200", code, out)
	}
	if code, out := call(r, "PUT", "/api/devices/"+s.device, s.token, `{"current_campaign_id":"`+s.campaign+`"}`); code != 200 {
		t.Fatalf("assign campaign: got %d %v, want 200", code, out)
	}
	_, out := call(r, "GET", "/api/devices/"+s.device, s.token, "")
	device, _ := out["data"].(map[string]any)
	if device["current_campaign_id"] != s.campaign || device["name"] != "Booth" || device["last_seen_at"] != nil || device["printer_config"] == nil {
		t.Errorf("device after the update: %v", device)
	}
	if code, _ := call(r, "PUT", "/api/branding", s.token, `{"business_name":"New"}`); code != 200 {
		t.Errorf("save branding: got %d, want 200", code)
	}
	_, out = call(r, "GET", "/api/branding", s.token, "")
	if b, _ := out["data"].(map[string]any); b["business_name"] != "New" || b["email_design"] == nil {
		t.Errorf("branding after the update: %v", b)
	}

	// A session outlives its device.
	if code, _ := call(r, "DELETE", "/api/devices/"+s.device, s.token, ""); code != 200 {
		t.Fatalf("delete device: got %d", code)
	}
	if code, _ := call(r, "POST", "/api/sessions/"+s.session+"/auto-print", "", ""); code != 201 {
		t.Errorf("auto-print without a device: got %d, want 201", code)
	}
	_, out = call(r, "GET", "/api/print-jobs", s.token, "")
	if jobs, _ := out["data"].([]any); len(jobs) != 2 {
		t.Errorf("print jobs: got %d, want 2", len(jobs))
	}
}
