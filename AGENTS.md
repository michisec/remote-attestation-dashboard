# AGENTS.md

Guide for coding agents and new contributors. The dashboard shows whether ESPHome devices run the expected firmware, enrolls devices and registers firmware. It is one of four parts, see [Remote Attestation for ESPHome](https://github.com/michisec/remote-attestation-for-esphome).

## Where to find what

See [docs/development.md](docs/development.md). Where new code belongs:

- **Go:** one file per task. Everything about tokens, firmware files and devices belongs in the [verifier](https://github.com/michisec/remote-attestation-verifier), not here.
- **Web UI:** one file per component, dialogs in `src/dialogs`, their shared parts in `form.tsx`. Texts and rules without markup belong in `model.ts`.

## Checking a change

| Changed | Run |
|---|---|
| Web UI | `cd web && npm ci && npm run build`. There are no UI tests, so look at it in a browser. |
| Go | `gofmt -l . && go vet ./... && go test ./...` |

- GitHub Actions runs the same checks and golangci-lint for every pull request and every push to `main`. It also builds and starts both images.
- Say which tests did not run.

## Rules

- **Fail closed.** Anything unknown, missing or broken must never be shown as trusted.
- The dashboard stores neither the admin token nor API keys. The verifier decides on every change.
- **Version:** never change the number in `version.go` by hand, the workflow "Create Release" does it.
- **Secrets:** never commit `verifier.env`.

## Style

- Code, comments, documentation and commit messages are in English and in short, plain sentences. Comments explain why, not what.
- Texts for users name the next step, for example "First run: attctl setup".
- Avoid new dependencies and abstractions with only one use.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), for example `fix(web): show the reason for a rejected token`. Types: `feat`, `fix`, `docs`, `test`, `refactor`, `build`, `chore`. The scope is optional and names the part, for example `web` or `app`. A change that breaks existing installations or needs a newer verifier gets a `!` and a `BREAKING CHANGE:` footer.
- The title is short and imperative, the body says why and how it was tested. One topic per commit.
