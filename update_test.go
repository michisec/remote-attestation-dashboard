package main

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestUpdates(t *testing.T) {
	github := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/server" {
			w.Write([]byte(`[{"tag_name":"v0.4.0"}]`))
			return
		}
		w.Write([]byte(`[
			{"tag_name":"v0.9.0","prerelease":true},
			{"tag_name":"v0.8.0","draft":true},
			{"tag_name":"v0.4.2"},
			{"tag_name":"v0.5.0"},
			{"tag_name":"nightly"}
		]`))
	}))
	defer github.Close()

	u := &updates{dashboardURL: github.URL + "/dashboard", serverURL: github.URL + "/server"}
	want := versions{Dashboard: "0.5.0"} // the server is up to date
	for start := time.Now(); u.available("0.4.0", "0.4.0") != want; time.Sleep(10 * time.Millisecond) {
		if time.Since(start) > 5*time.Second {
			t.Fatalf("got %+v", u.available("0.4.0", "0.4.0"))
		}
	}
	if got := (*updates)(nil).available("0.0.1", "0.0.1"); got != (versions{}) {
		t.Fatalf("switched off, got %+v", got)
	}
}
