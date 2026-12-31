<div align="center">

<img src="web/public/icon.svg" alt="" width="80">

# Remote Attestation Dashboard

**See at a glance whether your ESPHome devices run the firmware you approved.**

[![Release](https://img.shields.io/github/v/release/michisec/remote-attestation-dashboard?include_prereleases&label=release)](https://github.com/michisec/remote-attestation-dashboard/releases)
[![Test](https://img.shields.io/github/actions/workflow/status/michisec/remote-attestation-dashboard/test.yml?branch=main&label=test)](https://github.com/michisec/remote-attestation-dashboard/actions/workflows/test.yml)
[![Platforms](https://img.shields.io/badge/docker-amd64%20%7C%20arm64-2496ED?logo=docker&logoColor=white)](https://github.com/michisec/remote-attestation-dashboard/pkgs/container/remote-attestation-dashboard)
[![License](https://img.shields.io/github/license/michisec/remote-attestation-dashboard)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img src="docs/images/dashboard-light.png" alt="The dashboard with four devices. One is not trusted because its firmware is unknown." width="800">
</picture>

</div>

Your devices sign a report about the software they are running. The [verifier](https://github.com/michisec/remote-attestation-verifier), a small server in your home network, compares it with the firmware you approved. The dashboard shows the outcome and is the place to manage devices and firmware.

## Features

- **Overview:** all devices on one page, those that need your attention at the top
- **Reasons:** why a device is not trusted, and what to do next
- **History:** the latest checks of every device, so you can see when something changed
- **Devices:** add a device with its IP address and API key
- **Firmware:** choose which versions count as trusted for each device

## Get started

You need Docker with Compose, and a device prepared with [Remote Attestation for ESPHome](https://github.com/michisec/remote-attestation-for-esphome).

1. Save this as `compose.yaml` in a new folder:

   ```yaml
   services:
     verifier:
       image: ghcr.io/michisec/remote-attestation-verifier:latest
       volumes: [att-data:/data]
       ports: ["8080:8080"]
       restart: unless-stopped

     dashboard:
       image: ghcr.io/michisec/remote-attestation-dashboard:latest
       environment:
         DASH_VERIFIER: http://verifier:8080
       ports: ["8081:8081"]
       read_only: true
       restart: unless-stopped
       depends_on: [verifier]

   volumes:
     att-data:
   ```

2. Start both in that folder:

   ```bash
   docker compose up -d
   ```

3. Show the admin token. The verifier creates it at the first start:

   ```bash
   docker compose exec verifier /verifier token
   ```

4. Open `http://localhost:8081`, click **Add device** and sign in with the token.

> [!IMPORTANT]
> Only use it in your home network, it speaks plain HTTP. Anyone on the network can view the results, changes need the token.

## Home Assistant app

On Home Assistant OS, you can install one app instead of using Docker. **It contains both the verifier and the dashboard.** With Docker, they are two separate containers.

[![Add app repository to My Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fmichisec%2Fremote-attestation-dashboard)

1. Add this repository with the button.
2. Install **ESPHome Attestation** from the app store.
3. Follow the [setup of the app](DOCS.md#setup).

> [!NOTE]
> **EXPERIMENTAL:** Feel free to try the app and [share your feedback](https://github.com/michisec/remote-attestation-dashboard/issues).

## Settings

With Docker, set these under `environment` of the dashboard in your `compose.yaml`:

| Variable | Default | Meaning |
|---|---|---|
| `DASH_VERIFIER` | `http://verifier:8080` | Address of the verifier |
| `DASH_LISTEN` | `:8081` | Address and port of the dashboard |
| `DASH_UPDATE_CHECK` | `on` | `off` stops asking GitHub for newer releases |

## Development

In a clone of this repository, `docker compose up -d --build` builds the dashboard from source. Everything else is in [docs/development.md](docs/development.md).

## License

[Apache License 2.0](LICENSE). This is an independent community project, not affiliated with or endorsed by ESPHome or the Open Home Foundation.
