# ESPHome Attestation

The verifier and the dashboard in one app. It is built on your computer, so the first installation takes a while.

## Setup

1. Under **Configuration**, enter an `admin_token` with at least 16 characters. It protects the registration of devices and firmware. Keep it, the dashboard asks for it.
2. Start the app. **Open web UI** shows the dashboard on port 8081.
3. In the integration ESPHome Attestation, enter `http://homeassistant.local:8080` or the IP address of Home Assistant as the address of the verifier.

Ports 8080 and 8081 speak HTTP and are meant for the home network. Anyone on the network can view the results, changes need the token.
