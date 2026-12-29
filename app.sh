#!/bin/sh
# Start of the Home Assistant app: verifier and dashboard in one container.
set -eu

# Home Assistant mounts /data as root. The verifier also reads its settings there.
chown -R att /data

GOMEMLIMIT=32MiB su att -c /verifier &
verifier=$!
DASH_VERIFIER=http://127.0.0.1:8080 GOMEMLIMIT=64MiB su att -c /dashboard &
dashboard=$!

trap 'kill $verifier $dashboard 2>/dev/null; wait; exit 0' TERM INT
# End with an error as soon as one of the two ends, so Home Assistant shows it.
# "wait -n" of BusyBox misses a program that ended before the call.
while kill -0 $verifier 2>/dev/null && kill -0 $dashboard 2>/dev/null; do
	sleep 2 &
	wait $!
done
exit 1
