package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"time"
)

// The published releases of the dashboard and of the verifier, tagged v1.2.3.
const (
	dashboardReleases = "https://api.github.com/repos/michisec/remote-attestation-dashboard/releases?per_page=100"
	serverReleases    = "https://api.github.com/repos/michisec/remote-attestation-verifier/releases?per_page=100"
)

const (
	checkEvery = 6 * time.Hour
	retryAfter = time.Hour
)

// updates remembers the newest released versions. A nil value never asks and never reports anything.
type updates struct {
	dashboardURL, serverURL string

	mu     sync.Mutex
	latest versions
	next   time.Time
}

// available returns the newer versions known so far, empty where there is none. It never waits for GitHub:
// an outdated answer is refreshed in the background and shows up with the next reload of the page.
func (u *updates) available(dashboard, server string) (out versions) {
	if u == nil {
		return out
	}
	u.mu.Lock()
	defer u.mu.Unlock()
	if now := time.Now(); now.After(u.next) {
		u.next = now.Add(retryAfter)
		go u.refresh()
	}
	if newer(u.latest.Dashboard, dashboard) {
		out.Dashboard = u.latest.Dashboard
	}
	if newer(u.latest.Server, server) {
		out.Server = u.latest.Server
	}
	return out
}

func (u *updates) refresh() {
	latest, err := u.fetch()
	if err != nil {
		slog.Info("Update check", "err", err)
		return
	}
	u.mu.Lock()
	defer u.mu.Unlock()
	u.latest, u.next = latest, time.Now().Add(checkEvery)
}

func (u *updates) fetch() (v versions, err error) {
	if v.Dashboard, err = highest(u.dashboardURL); err != nil {
		return v, err
	}
	v.Server, err = highest(u.serverURL)
	return v, err
}

// highest returns the highest stable version of a repository. Drafts and pre-releases do not count.
func highest(url string) (string, error) {
	request, err := http.NewRequest(http.MethodGet, url, nil)
	if err != nil {
		return "", err
	}
	request.Header.Set("Accept", "application/vnd.github+json")
	request.Header.Set("User-Agent", "attestation-dashboard")
	response, err := (&http.Client{Timeout: 10 * time.Second}).Do(request)
	if err != nil {
		return "", err
	}
	defer response.Body.Close()
	if response.StatusCode != http.StatusOK {
		return "", fmt.Errorf("HTTP %d", response.StatusCode)
	}
	var published []struct {
		Tag        string `json:"tag_name"`
		Draft      bool   `json:"draft"`
		Prerelease bool   `json:"prerelease"`
	}
	if err := json.NewDecoder(io.LimitReader(response.Body, 8<<20)).Decode(&published); err != nil {
		return "", err
	}
	found := "0.0.0"
	for _, p := range published {
		if p.Draft || p.Prerelease {
			continue
		}
		if number, ok := strings.CutPrefix(p.Tag, "v"); ok && newer(number, found) {
			found = number
		}
	}
	return found, nil
}
