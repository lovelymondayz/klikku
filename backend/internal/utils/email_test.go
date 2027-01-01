package utils

import (
	"strings"
	"testing"
)

func TestBrandedEmailEscapesTheMerchant(t *testing.T) {
	const photo = "https://klikku.example/api/download/1"
	mail := GenerateBrandedEmail(`</h1><a href="https://evil.example">Win</a>`, `https://shop.example/l.png?a=1"><script>x</script>`, photo, photo)
	for _, bad := range []string{`<a href="https://evil.example">`, "<script>"} {
		if strings.Contains(mail, bad) {
			t.Errorf("the mail contains %q", bad)
		}
	}
	if !strings.Contains(mail, `href="`+photo+`"`) {
		t.Error("the download link is missing")
	}
	for logo, want := range map[string]bool{"https://shop.example/logo.png": true, "": false, "javascript:alert(1)": false, "abc_logo.png": false} {
		if got := strings.Contains(GenerateBrandedEmail("Shop", logo, photo, photo), `alt="Logo"`); got != want {
			t.Errorf("logo %q shown: %v, want %v", logo, got, want)
		}
	}
	if !strings.Contains(GenerateBrandedEmail("Kopi & Foto", "", photo, photo), "Kopi &amp; Foto") {
		t.Error("the merchant name is missing")
	}
}
