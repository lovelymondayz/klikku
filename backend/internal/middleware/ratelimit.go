package middleware

import (
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

type rateWindow struct {
	start time.Time
	count int
}

// rateLimiter is an in-memory fixed-window counter keyed by client IP.
type rateLimiter struct {
	mu     sync.Mutex
	limit  int
	period time.Duration
	hits   map[string]*rateWindow
}

func newRateLimiter(limit int, period time.Duration) *rateLimiter {
	return &rateLimiter{limit: limit, period: period, hits: make(map[string]*rateWindow)}
}

// allow reports whether key may proceed and how long until its window resets.
func (r *rateLimiter) allow(key string, limit int) (bool, time.Duration) {
	now := time.Now()
	r.mu.Lock()
	defer r.mu.Unlock()

	if len(r.hits) > 10000 { // bound memory: drop expired windows
		for k, w := range r.hits {
			if now.Sub(w.start) >= r.period {
				delete(r.hits, k)
			}
		}
	}
	w, ok := r.hits[key]
	if !ok || now.Sub(w.start) >= r.period {
		r.hits[key] = &rateWindow{start: now, count: 1}
		return true, 0
	}
	if w.count >= limit {
		return false, r.period - now.Sub(w.start)
	}
	w.count++
	return true, 0
}

func rejectRateLimited(c *gin.Context, retry time.Duration) {
	c.Header("Retry-After", strconv.Itoa(int(retry.Seconds())+1))
	c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{"error": gin.H{
		"code":    "RATE_LIMITED",
		"message": "Too many requests, please slow down",
	}})
}

// RateLimit applies per-IP limits per minute: anon for unauthenticated requests,
// authed for requests carrying an Authorization header. Paths with a prefix in skip are exempt.
func RateLimit(anon, authed int, skip ...string) gin.HandlerFunc {
	rl := newRateLimiter(anon, time.Minute)
	return func(c *gin.Context) {
		for _, p := range skip {
			if strings.HasPrefix(c.Request.URL.Path, p) {
				c.Next()
				return
			}
		}
		limit := anon
		if c.GetHeader("Authorization") != "" {
			limit = authed
		}
		if ok, retry := rl.allow(c.ClientIP(), limit); !ok {
			rejectRateLimited(c, retry)
			return
		}
		c.Next()
	}
}

// AuthRateLimit is a strict per-IP limit (max requests per minute) for login/register endpoints.
func AuthRateLimit(max int) gin.HandlerFunc {
	rl := newRateLimiter(max, time.Minute)
	return func(c *gin.Context) {
		if ok, retry := rl.allow(c.ClientIP(), max); !ok {
			rejectRateLimited(c, retry)
			return
		}
		c.Next()
	}
}
