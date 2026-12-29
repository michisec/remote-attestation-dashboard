package main

import "testing"

func TestNewer(t *testing.T) {
	for _, c := range []struct {
		a, b string
		want bool
	}{
		{"0.5.0", "0.4.0", true}, {"0.10.0", "0.9.9", true}, {"1.0.0", "0.9.0", true},
		{"0.4.0", "0.4.0", false}, {"0.3.9", "0.4.0", false}, {"", "0.4.0", false}, {"0.5", "0.4.0", false},
		{"0.4.0", "0.4.0-rc.1", true}, {"0.5.0", "0.4.0-rc.1", true}, {"0.3.9", "0.4.0-rc.1", false},
		{"0.5.0-rc.1", "0.4.0", false}, {"0.5.0", "nightly", false},
	} {
		if got := newer(c.a, c.b); got != c.want {
			t.Errorf("newer(%q, %q) = %v", c.a, c.b, got)
		}
	}
	if !newer("999.0.0", version) {
		t.Errorf("version is invalid: %q", version)
	}
}
