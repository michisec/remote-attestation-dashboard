# Development

Pinned: Go 1.27.5, Node 22.

## Where to find what

| Folder | Content |
|---|---|
| `main.go`, `server.go` | web server, passes changes on to the verifier |
| `update.go`, `version.go` | version number and the check for newer releases |
| `web` | web UI (Preact, Tailwind) |
| `config.yaml`, `app.sh`, `DOCS.md`, `repository.yaml` | Home Assistant app with the verifier and the dashboard in one container |

The packages `client`, `device` and `esphome` come from the [verifier](https://github.com/michisec/remote-attestation-verifier). `go.mod` decides on its version, also for the Home Assistant app. `compose.yaml` uses the latest stable release of the verifier instead, so raise the version in `go.mod` before a release.

To use a local copy of the verifier while developing, clone it next to this repository and create a workspace in the folder above. It is not part of any repository:

```bash
cd .. && go work init ./remote-attestation-dashboard ./remote-attestation-verifier
```

## Building and testing

Build the web UI first, the Go program contains it:

```bash
cd web && npm ci && npm run build
```

```bash
go vet . && go test .
```

For work on the web UI, start `DASH_VERIFIER=http://localhost:8080 go run .` and `npm run dev` in `web` next to it.

There are no tests for the UI, so look at it in a browser. The tests of the whole dashboard with a virtual device are in [remote-attestation-for-esphome](https://github.com/michisec/remote-attestation-for-esphome/blob/main/docs/development.md#tests).

## Releases

The footer of the dashboard shows its own version and the one of the verifier, with an arrow when a newer stable release exists.

To release, raise the number in [version.go](../version.go), merge, then publish a GitHub release with the tag `v1.2.3`. Drafts and pre-releases are ignored. The Home Assistant app has its own number in [config.yaml](../config.yaml). Raise it when users of the app should get the change.
