package routes

import (
	"context"
	"fmt"
	"sync"
	"testing"

	"klikku/internal/utils"

	"github.com/gin-gonic/gin"
)

// No mail key is set here, so allowed attempts answer 500 and refused ones 429.
func TestMailLimits(t *testing.T) {
	db, cfg := testDB(t)
	store, err := utils.NewStorage(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	if _, err := store.Upload("finals", "done.jpg", []byte("x"), "image/jpeg"); err != nil {
		t.Fatal(err)
	}
	r := gin.New()
	Setup(r, db, store, cfg)
	finished := func() string {
		s := newShop(t, db, cfg)
		if _, err := db.Exec(context.Background(), "UPDATE photobooth_sessions SET final_image_url = 'done.jpg' WHERE id = $1", s.session); err != nil {
			t.Fatal(err)
		}
		return s.session
	}
	send := func(session, email string) int {
		code, _ := call(r, "POST", "/api/sessions/"+session+"/send-email", "", fmt.Sprintf(`{"email":%q}`, email))
		return code
	}

	// Parallel requests must not pass the session limit together.
	session := finished()
	var wg sync.WaitGroup
	codes := make(chan int, 12)
	for range 12 {
		wg.Add(1)
		go func() {
			defer wg.Done()
			codes <- send(session, "one@example.invalid")
		}()
	}
	wg.Wait()
	close(codes)
	count := map[int]int{}
	for code := range codes {
		count[code]++
	}
	if count[500] != 5 || count[429] != 7 {
		t.Errorf("12 sends for one session: %v, want 5 attempts and 7 refused", count)
	}

	// The same person in different sessions, written differently.
	for i := 1; i <= 11; i++ {
		email, want := "two@example.invalid", 500
		if i%2 == 0 {
			email = "TWO@example.invalid"
		}
		if i == 11 {
			want = 429
		}
		if code := send(finished(), email); code != want {
			t.Errorf("mail %d to one address: got %d, want %d", i, code, want)
		}
	}

	for _, email := range []string{"", "nobody", "A <a@example.invalid>", "a@example.invalid, b@example.invalid"} {
		if code := send(finished(), email); code != 400 {
			t.Errorf("address %q: got %d, want 400", email, code)
		}
	}
}
