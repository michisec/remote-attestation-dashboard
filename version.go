package main

import (
	"strconv"
	"strings"
)

// version of the dashboard. The workflow "Create Release" sets it.
const version = "0.0.1-alpha.1"

// versions of the two programs that run side by side.
type versions struct {
	Dashboard string `json:"dashboard"`
	Server    string `json:"server"`
}

// newer reports whether the stable version a is above version b. Anything that is not MAJOR.MINOR.PATCH is never newer.
// Only b can be a pre-release like 1.2.3-rc.1, which is below 1.2.3.
func newer(a, b string) bool {
	base, _, preRelease := strings.Cut(b, "-")
	x, okA := parse(a)
	y, okB := parse(base)
	if !okA || !okB {
		return false
	}
	for i := range x {
		if x[i] != y[i] {
			return x[i] > y[i]
		}
	}
	return preRelease
}

func parse(v string) (out [3]int, ok bool) {
	parts := strings.Split(v, ".")
	if len(parts) != len(out) {
		return out, false
	}
	for i, part := range parts {
		n, err := strconv.Atoi(part)
		if err != nil || n < 0 {
			return out, false
		}
		out[i] = n
	}
	return out, true
}
