package routes

import (
	"bytes"
	"context"
	"encoding/json"
	"image"
	"image/color"
	"image/draw"
	"image/jpeg"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	"klikku/internal/config"
	"klikku/internal/storage"
	"klikku/internal/utils"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

// fakeImmich serves assets by the id it returned on upload, as Immich does.
func fakeImmich(t *testing.T) storage.Storage {
	t.Helper()
	assets := map[string][]byte{}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			file, _, err := r.FormFile("assetData")
			if err != nil {
				http.Error(w, err.Error(), 400)
				return
			}
			data, _ := io.ReadAll(file)
			id := uuid.New().String()
			assets[id] = data
			w.WriteHeader(201)
			_ = json.NewEncoder(w).Encode(map[string]string{"id": id})
			return
		}
		id := strings.TrimSuffix(strings.TrimPrefix(r.URL.Path, "/api/assets/"), "/original")
		data, ok := assets[id]
		if !ok {
			http.Error(w, "not found", 400)
			return
		}
		_, _ = w.Write(data)
	}))
	t.Cleanup(srv.Close)
	return storage.NewImmich("key", srv.URL)
}

func solidJPEG(t *testing.T, c color.Color) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, 1280, 960))
	draw.Draw(img, img.Bounds(), &image.Uniform{C: c}, image.Point{}, draw.Src)
	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, img, nil); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

// testDB needs a throwaway PostgreSQL: TEST_DB_PORT on 127.0.0.1, user postgres, password test, database klikku.
func testDB(t *testing.T) (*pgxpool.Pool, *config.Config) {
	t.Helper()
	if os.Getenv("TEST_DB_PORT") == "" {
		t.Skip("TEST_DB_PORT not set")
	}
	t.Setenv("DB_HOST", "127.0.0.1")
	t.Setenv("DB_PORT", os.Getenv("TEST_DB_PORT"))
	t.Setenv("DB_USER", "postgres")
	t.Setenv("DB_PASSWORD", "test")
	t.Setenv("DB_NAME", "klikku")
	t.Setenv("JWT_SECRET", "test")
	t.Setenv("SUPER_ADMIN_PASSWORD", "test")
	t.Setenv("BREVO_API_KEY", "")
	t.Chdir("../..")

	cfg, err := config.Load()
	if err != nil {
		t.Fatal(err)
	}
	db, err := utils.InitDB(cfg)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(db.Close)
	if err := utils.RunMigrations(db, cfg.DBName); err != nil {
		t.Fatal(err)
	}
	gin.SetMode(gin.TestMode)
	return db, cfg
}

// The customer's path: start a session, upload four photos, get one picture back through the QR link.
func TestPhotoDelivery(t *testing.T) {
	db, cfg := testDB(t)
	local, err := utils.NewStorage(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}

	for name, store := range map[string]storage.Storage{"local": local, "immich": fakeImmich(t)} {
		t.Run(name, func(t *testing.T) {
			ctx := context.Background()
			token := uuid.New().String()
			var merchantID string
			if err := db.QueryRow(ctx, "INSERT INTO merchants (business_name, slug) VALUES ('Test', $1) RETURNING id", token).Scan(&merchantID); err != nil {
				t.Fatal(err)
			}
			t.Cleanup(func() { _, _ = db.Exec(ctx, "DELETE FROM merchants WHERE id = $1", merchantID) })
			// No campaign and no logo: the state of every new merchant and device.
			if _, err := db.Exec(ctx, "INSERT INTO devices (merchant_id, name, device_token) VALUES ($1, 'Booth', $2)", merchantID, token); err != nil {
				t.Fatal(err)
			}

			r := gin.New()
			Setup(r, db, store, cfg)
			do := func(method, path, contentType string, body []byte, want int) []byte {
				t.Helper()
				req := httptest.NewRequest(method, path, bytes.NewReader(body))
				req.Header.Set("Content-Type", contentType)
				w := httptest.NewRecorder()
				r.ServeHTTP(w, req)
				if w.Code != want {
					t.Fatalf("%s %s: got %d, want %d: %.200s", method, path, w.Code, want, w.Body.String())
				}
				return w.Body.Bytes()
			}

			do("GET", "/api/device/"+token+"/attract", "", nil, 200)
			var session struct {
				ID string `json:"session_id"`
			}
			if err := json.Unmarshal(do("POST", "/api/device/"+token+"/session", "", nil, 201), &session); err != nil {
				t.Fatal(err)
			}

			colors := []color.RGBA{{200, 0, 0, 255}, {0, 200, 0, 255}, {0, 0, 200, 255}, {200, 200, 0, 255}}
			var form bytes.Buffer
			mw := multipart.NewWriter(&form)
			for _, c := range colors {
				part, err := mw.CreateFormFile("photos", "photo.jpg")
				if err != nil {
					t.Fatal(err)
				}
				_, _ = part.Write(solidJPEG(t, c))
			}
			mw.Close()

			base := "/api/sessions/" + session.ID
			do("GET", "/api/download/"+session.ID, "", nil, 404)
			do("POST", base+"/capture", mw.FormDataContentType(), form.Bytes(), 200)
			do("POST", base+"/finalize", "", nil, 200)

			final, err := jpeg.Decode(bytes.NewReader(do("GET", "/api/download/"+session.ID, "", nil, 200)))
			if err != nil {
				t.Fatal(err)
			}
			if size := final.Bounds().Size(); size != image.Pt(1200, 1800) {
				t.Errorf("final picture is %v, want 1200x1800", size)
			}
			// Each photo must fill its own quarter, corner to corner.
			for i, want := range colors {
				x, y := (i%2)*600, (i/2)*900
				for _, p := range []image.Point{{x + 30, y + 30}, {x + 300, y + 450}, {x + 570, y + 870}} {
					got := color.RGBAModel.Convert(final.At(p.X, p.Y)).(color.RGBA)
					if !near(got.R, want.R) || !near(got.G, want.G) || !near(got.B, want.B) {
						t.Errorf("photo %d at %v: got %v, want %v", i, p, got, want)
					}
				}
			}

			// Without a mail key the customer must see a failure, not a false success.
			do("POST", base+"/send-email", "application/json", []byte(`{"email":"test@example.invalid"}`), 500)
		})
	}
}

func near(a, b uint8) bool {
	d := int(a) - int(b)
	return d > -12 && d < 12
}
