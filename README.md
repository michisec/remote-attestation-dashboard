# Remote Attestation Dashboard

Web page that shows whether your ESPHome devices run the expected firmware, enrolls devices and registers firmware. It is one part of [Remote Attestation for ESPHome](https://github.com/michisec/remote-attestation-for-esphome). **Start there** if you want to set everything up. The dashboard needs the [verifier](https://github.com/michisec/remote-attestation-verifier), which checks and stores everything.

This is an independent community project, not affiliated with or endorsed by ESPHome or the Open Home Foundation.

## Running it

This starts the dashboard and the verifier:

```bash
echo "ATT_ADMIN_TOKEN=$(openssl rand -hex 24)" > verifier.env
```

```bash
docker compose up -d --build
```

The dashboard is now at `http://localhost:8081`. Sign in with the token from the file `verifier.env`. On Windows without Docker, use [these commands](docs/windows.md).

The **verifier** (18 MB) uses port 8080, the **dashboard** (8 MB) port 8081. Both start by themselves after the computer restarts.

| Variable | Meaning |
|---|---|
| `DASH_VERIFIER`, `DASH_LISTEN` | default `http://verifier:8080` and `:8081` |
| `DASH_UPDATE_CHECK` | `off` stops the dashboard from asking GitHub for newer releases (every 6 hours) |

The variables of the verifier are in [its README](https://github.com/michisec/remote-attestation-verifier#running-it).

Both only speak HTTP and are meant for the home network, otherwise put a TLS proxy in front. **Anyone on the network can view the results, changes need the token.** The dashboard stores neither the token nor API keys.

## As a Home Assistant app

On Home Assistant OS, verifier and dashboard can run as an app (formerly add-on) instead, without Docker on another computer. In the app store, open the menu at the top right, choose **Repositories** and add `https://github.com/michisec/remote-attestation-dashboard`. Then install **ESPHome Attestation**, its documentation tab has the next steps. **Not tested on Home Assistant yet.**

## Without Compose

```bash
docker build -t att-verifier https://github.com/michisec/remote-attestation-verifier.git
```

```bash
docker build -t att-dashboard .
```

The images build for `amd64` and `arm64`, for example on a Raspberry Pi. To build for the other one, add `--platform linux/arm64` or `--platform linux/amd64`. This needs BuildKit, the default builder of Docker.

```bash
docker network create att
```

```bash
docker run -d --name verifier --network att --restart unless-stopped -p 8080:8080 -v att-data:/data --env-file verifier.env att-verifier
```

```bash
docker run -d --name dashboard --network att --restart unless-stopped -p 8081:8081 -e DASH_VERIFIER=http://verifier:8080 att-dashboard
```

## Development

See [docs/development.md](docs/development.md).

## License

[Apache License 2.0](LICENSE)
