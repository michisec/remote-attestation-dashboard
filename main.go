// Dashboard for the verifier. Shows results, enrolls devices and registers firmware.
//
// It knows neither the database nor the admin token. Whoever wants to change something sends the token
// with every request, and the verifier decides.
package main

import (
	"embed"
	"io/fs"
	"log/slog"
	"net"
	"net/http"
	"os"
	"time"
)

//go:embed all:web/dist
var files embed.FS

func env(name, fallback string) string {
	if v := os.Getenv(name); v != "" {
		return v
	}
	return fallback
}

func main() {
	address := env("DASH_LISTEN", ":8081")
	if len(os.Args) > 1 && os.Args[1] == "healthcheck" {
		_, port, _ := net.SplitHostPort(address)
		response, err := (&http.Client{Timeout: 3 * time.Second}).Get("http://127.0.0.1:" + port + "/")
		if err != nil || response.StatusCode != http.StatusOK {
			os.Exit(1)
		}
		return
	}
	pages, err := fs.Sub(files, "web/dist")
	if err != nil {
		panic(err)
	}
	newest := &updates{dashboardURL: dashboardReleases, serverURL: serverReleases}
	if env("DASH_UPDATE_CHECK", "on") == "off" {
		newest = nil
	}
	server := &http.Server{Addr: address, Handler: handler(env("DASH_VERIFIER", "http://verifier:8080"), pages, newest),
		ReadTimeout: time.Minute, WriteTimeout: 2 * time.Minute}
	slog.Info("Dashboard is running", "addr", address)
	slog.Error("Stopped", "err", server.ListenAndServe())
	os.Exit(1)
}
