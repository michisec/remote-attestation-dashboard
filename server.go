package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/michisec/remote-attestation-verifier/client"
	"github.com/michisec/remote-attestation-verifier/device"
	"github.com/michisec/remote-attestation-verifier/esphome"
)

const maxFirmware = 17 << 20 // 16 MB flash and some reserve

func handler(verifier string, pages fs.FS, newest *updates) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/devices", overview(verifier, newest))
	// Everything else changes something or connects to a device and requires the admin token.
	admin := func(pattern string, handle func(client.Verifier, *http.Request) (any, error)) {
		mux.HandleFunc(pattern, func(w http.ResponseWriter, r *http.Request) {
			v := client.Verifier{URL: verifier, Token: strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")}
			if err := v.CheckToken(); err != nil {
				fail(w, err)
				return
			}
			r.Body = http.MaxBytesReader(w, r.Body, maxFirmware)
			answer, err := handle(v, r)
			if err != nil {
				fail(w, err)
				return
			}
			reply(w, answer)
		})
	}
	admin("POST /api/login", func(client.Verifier, *http.Request) (any, error) { return map[string]bool{"ok": true}, nil })
	admin("POST /api/enroll", enroll)
	admin("POST /api/check", check)
	admin("POST /api/learn", learn)
	admin("POST /api/firmware", putFirmware)
	admin("DELETE /api/firmware", removeFirmware)
	mux.Handle("GET /", http.FileServerFS(pages))
	return headers(mux)
}

// overview passes on the devices from the verifier and adds the versions.
func overview(verifier string, newest *updates) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var answer map[string]json.RawMessage
		if err := (client.Verifier{URL: verifier}).Do(http.MethodGet, "/devices", nil, &answer); err != nil {
			fail(w, err)
			return
		}
		// The verifier reports its own version. The two containers can be updated separately.
		answer["dashboard_version"], _ = json.Marshal(version)
		var server string
		json.Unmarshal(answer["version"], &server) // missing with an old verifier
		if server == "" {
			server = "0.0.0"
		}
		answer["update"], _ = json.Marshal(newest.available(version, server))
		reply(w, answer)
	}
}

func headers(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Everything comes from this container, there are no inline scripts or styles.
		w.Header().Set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "no-referrer")
		next.ServeHTTP(w, r)
	})
}

type target struct {
	Address string `json:"address"`
	APIKey  string `json:"api_key"`
	Replace bool   `json:"replace"`
}

func connect(r *http.Request) (*esphome.Client, target, error) {
	var t target
	if err := json.NewDecoder(r.Body).Decode(&t); err != nil || t.Address == "" {
		return nil, t, errors.New("device address is missing")
	}
	ctx, cancel := context.WithTimeout(r.Context(), 10*time.Second)
	defer cancel()
	c, err := esphome.Dial(ctx, strings.TrimSpace(t.Address), strings.TrimSpace(t.APIKey))
	if err != nil && !errors.Is(err, esphome.ErrKey) {
		slog.Info("connection", "err", err)
		err = errors.New("no connection to the device: " + err.Error())
	}
	return c, t, err
}

func enroll(v client.Verifier, r *http.Request) (any, error) {
	c, t, err := connect(r)
	if err != nil {
		return nil, err
	}
	defer c.Close()
	// Secure Boot cannot be proven remotely. That is reserved for attctl.
	if _, err := v.Enroll(c, false, t.Replace); err != nil {
		return nil, err
	}
	return map[string]string{"device_id": c.Name}, nil
}

func check(v client.Verifier, r *http.Request) (any, error) {
	c, _, err := connect(r)
	if err != nil {
		return nil, err
	}
	defer c.Close()
	return v.Check(c)
}

func learn(v client.Verifier, r *http.Request) (any, error) {
	c, _, err := connect(r)
	if err != nil {
		return nil, err
	}
	defer c.Close()
	return map[string]string{"device_id": c.Name}, v.LearnFirmware(c)
}

func putFirmware(v client.Verifier, r *http.Request) (any, error) {
	data, err := io.ReadAll(r.Body)
	if err != nil {
		return nil, errors.New("the file is too large or incomplete")
	}
	f, err := device.ParseFile(data)
	if err != nil {
		return nil, err
	}
	// When enrolling we know which device is meant. A file for another device must not allow anything then.
	if want := r.URL.Query().Get("device"); want != "" && want != f.DeviceID {
		return nil, fmt.Errorf("the firmware file belongs to %s, not to %s", f.DeviceID, want)
	}
	f.Replace = r.URL.Query().Get("replace") == "1"
	return f, v.PutFirmware(f)
}

func removeFirmware(v client.Verifier, r *http.Request) (any, error) {
	var request json.RawMessage
	if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
		return nil, errors.New("invalid request")
	}
	return map[string]bool{"ok": true}, v.Do(http.MethodDelete, "/reference-values", request, nil)
}

func reply(w http.ResponseWriter, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(body)
}

// fail passes on rejections by the verifier with their status, so the UI can tell them apart.
func fail(w http.ResponseWriter, err error) {
	status, text := http.StatusUnprocessableEntity, err.Error()
	var refused *client.Error
	if errors.As(err, &refused) {
		status, text = refused.Status, refused.Text
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": text})
}
