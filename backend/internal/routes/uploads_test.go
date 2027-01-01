package routes

import (
	"bytes"
	"context"
	"image/color"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"testing"

	"klikku/internal/utils"

	"github.com/gin-gonic/gin"
)

// multipartCall sends files under field, plus an optional bucket.
func multipartCall(t *testing.T, r http.Handler, path, token, field, bucket string, files ...[]byte) int {
	t.Helper()
	var form bytes.Buffer
	mw := multipart.NewWriter(&form)
	if bucket != "" {
		_ = mw.WriteField("bucket", bucket)
	}
	for _, data := range files {
		part, err := mw.CreateFormFile(field, "photo.jpg")
		if err != nil {
			t.Fatal(err)
		}
		_, _ = part.Write(data)
	}
	mw.Close()
	req := httptest.NewRequest("POST", path, &form)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w.Code
}

func TestUploadsStayInTheirBucket(t *testing.T) {
	db, cfg := testDB(t)
	root := t.TempDir()
	store, err := utils.NewStorage(filepath.Join(root, "storage"))
	if err != nil {
		t.Fatal(err)
	}
	r := gin.New()
	Setup(r, db, store, cfg)
	s := newShop(t, db, cfg)

	for bucket, want := range map[string]int{"": 200, "assets": 200, "templates": 200, "../outside": 400, "finals": 400, "/etc": 400} {
		if code := multipartCall(t, r, "/api/upload", s.token, "file", bucket, []byte("x")); code != want {
			t.Errorf("upload to bucket %q: got %d, want %d", bucket, code, want)
		}
	}
	if _, err := os.Stat(filepath.Join(root, "outside")); err == nil {
		t.Error("the upload left the storage directory")
	}
	if code := multipartCall(t, r, "/api/sessions/../capture", "", "photos", "", []byte("x")); code == 200 {
		t.Error("photos stored for a session that does not exist")
	}
	if files, _ := filepath.Glob(filepath.Join(root, "storage", "*.jpg")); len(files) != 0 {
		t.Errorf("files outside any bucket: %v", files)
	}
}

func TestFinalizeFailsOnAMissingPhoto(t *testing.T) {
	db, cfg := testDB(t)
	dir := t.TempDir()
	store, err := utils.NewStorage(dir)
	if err != nil {
		t.Fatal(err)
	}
	r := gin.New()
	Setup(r, db, store, cfg)
	good := solidJPEG(t, color.RGBA{200, 0, 0, 255})

	tests := map[string]struct {
		second []byte
		damage func(session string)
	}{
		"lost file":  {good, func(session string) { _ = os.Remove(filepath.Join(dir, "originals", session, "original_1.jpg")) }},
		"not a jpeg": {[]byte("broken"), func(string) {}},
	}
	for name, tt := range tests {
		t.Run(name, func(t *testing.T) {
			s := newShop(t, db, cfg)
			base := "/api/sessions/" + s.session
			if code := multipartCall(t, r, base+"/capture", "", "photos", "", good, tt.second); code != 200 {
				t.Fatalf("capture: got %d", code)
			}
			tt.damage(s.session)
			if code, _ := call(r, "POST", base+"/finalize", "", ""); code != 500 {
				t.Errorf("finalize: got %d, want 500", code)
			}
			var finished bool
			_ = db.QueryRow(context.Background(), "SELECT status = 'COMPLETED' OR final_image_url IS NOT NULL FROM photobooth_sessions WHERE id = $1", s.session).Scan(&finished)
			if finished {
				t.Error("the session counts as finished without all its photos")
			}
		})
	}
}

// nginx and the tunnel append the real address; whatever the client sent comes before it.
func TestForgedAddressDoesNotResetTheLoginLimit(t *testing.T) {
	db, cfg := testDB(t)
	r := testRouter(db, cfg)
	code := 0
	for i := 1; i <= 6; i++ {
		req := httptest.NewRequest("POST", "/api/auth/login", nil)
		req.RemoteAddr = "172.18.0.5:1234"
		req.Header.Set("X-Forwarded-For", "9.9.9."+strconv.Itoa(i)+", 203.0.113.7, 172.18.0.1")
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		code = w.Code
	}
	if code != 429 {
		t.Errorf("6th login attempt: got %d, want 429", code)
	}
}
