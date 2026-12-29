# docker build -t att-dashboard .
# Builds for amd64 and arm64. The build stages run on the build machine
# and cross-compile, so --platform needs no emulation.
# Home Assistant builds the app from this folder too, see config.yaml.

# Home Assistant cannot choose a target, so it takes the last stage. It is the
# only builder that sets BUILD_ARCH: then the last stage is the app, else the dashboard.
ARG BUILD_ARCH
ARG APP=${BUILD_ARCH:+app}
ARG LAST=${APP:-dashboard}

# The web UI is the same for every platform.
FROM --platform=$BUILDPLATFORM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web ./
RUN npm run build

FROM --platform=$BUILDPLATFORM golang:1.27.5-alpine@sha256:8a75a689dd0c842764e6df05ff6d8a06fd2c2824f3668352f747bef28e6b39fa AS go
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
ENV CGO_ENABLED=0
# Set by the builder to the platform of the image.
ARG TARGETOS TARGETARCH

FROM go AS go-dashboard
COPY --from=web /web/dist web/dist
RUN GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags "-s -w" -o /dashboard .

# Only for the app. The version is the one in go.mod.
FROM go AS go-verifier
RUN GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags "-s -w" -o /verifier github.com/michisec/remote-attestation-verifier

FROM scratch AS dashboard
COPY --from=go-dashboard /dashboard /dashboard
# Root certificates for the update check against GitHub.
COPY --from=go-dashboard /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
USER 65532:65532
EXPOSE 8081
ENV GOMEMLIMIT=64MiB
HEALTHCHECK --interval=60s --timeout=5s CMD ["/dashboard", "healthcheck"]
ENTRYPOINT ["/dashboard"]

# Home Assistant app: both programs and a shell to start them. No packages to download.
FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e AS app
ARG BUILD_ARCH BUILD_VERSION
LABEL io.hass.type="app" io.hass.arch="${BUILD_ARCH}" io.hass.version="${BUILD_VERSION}"
RUN adduser -D -H -u 65532 att
COPY --from=go-verifier /verifier /verifier
COPY --from=go-dashboard /dashboard /dashboard
COPY --chmod=755 app.sh /app.sh
EXPOSE 8080 8081
HEALTHCHECK --interval=60s --timeout=5s CMD /verifier healthcheck && /dashboard healthcheck
CMD ["/app.sh"]

# Must stay last, see above.
FROM ${LAST}
