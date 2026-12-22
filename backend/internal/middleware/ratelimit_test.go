package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/gin-gonic/gin"
)

func newLimitedRouter(mw gin.HandlerFunc) *gin.Engine {
	gin.SetMode(gin.TestMode)
	r := gin.New()
	r.Use(mw)
	r.GET("/x", func(c *gin.Context) { c.Status(http.StatusOK) })
	r.GET("/skip/y", func(c *gin.Context) { c.Status(http.StatusOK) })
	return r
}

func hit(r *gin.Engine, path, auth string) int {
	req := httptest.NewRequest(http.MethodGet, path, nil)
	req.RemoteAddr = "10.0.0.1:1234"
	if auth != "" {
		req.Header.Set("Authorization", auth)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w.Code
}

func TestAuthRateLimitBlocksAfterMax(t *testing.T) {
	r := newLimitedRouter(AuthRateLimit(5))
	for i := 0; i < 5; i++ {
		if code := hit(r, "/x", ""); code != http.StatusOK {
			t.Fatalf("request %d: got %d, want 200", i+1, code)
		}
	}
	if code := hit(r, "/x", ""); code != http.StatusTooManyRequests {
		t.Fatalf("6th request: got %d, want 429", code)
	}
}

func TestRateLimitAuthenticatedGetsHigherLimit(t *testing.T) {
	r := newLimitedRouter(RateLimit(2, 4))
	for i := 0; i < 2; i++ {
		hit(r, "/x", "")
	}
	if code := hit(r, "/x", ""); code != http.StatusTooManyRequests {
		t.Fatalf("anon 3rd request: got %d, want 429", code)
	}
	r2 := newLimitedRouter(RateLimit(2, 4))
	for i := 0; i < 4; i++ {
		if code := hit(r2, "/x", "Bearer t"); code != http.StatusOK {
			t.Fatalf("authed request %d: got %d, want 200", i+1, code)
		}
	}
	if code := hit(r2, "/x", "Bearer t"); code != http.StatusTooManyRequests {
		t.Fatalf("authed 5th request: got %d, want 429", code)
	}
}

func TestRateLimitSkipPrefix(t *testing.T) {
	r := newLimitedRouter(RateLimit(1, 1, "/skip/"))
	for i := 0; i < 5; i++ {
		if code := hit(r, "/skip/y", ""); code != http.StatusOK {
			t.Fatalf("skipped path request %d: got %d, want 200", i+1, code)
		}
	}
}
