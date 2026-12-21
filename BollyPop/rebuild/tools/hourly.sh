#!/usr/bin/env bash
# Run on a Linux development machine. Only one worker per checkout.
set -eu
cd "$(dirname "$0")/.."
mkdir -p .local/checks
exec 9>>.local/hourly.lock
if ! flock -n 9; then
    echo "Hourly checks are already running."
    exit 0
fi
echo $$ > .local/hourly.pid
trap 'rm -f .local/hourly.pid' EXIT
trap 'exit 0' TERM INT
while true; do
    start=$(date +%s)
    stamp=$(date -u +%Y%m%dT%H%M%SZ)
    log=".local/checks/$stamp.log"
    result=FAIL
    if timeout --kill-after=10s 10m npm run check 9>&- >"$log" 2>&1; then result=PASS; fi
    printf '%s %s %s\n' "$stamp" "$result" "$log" | tee -a .local/hourly.log
    delay=$((3600 + start - $(date +%s)))
    if [ "$delay" -gt 0 ]; then
        sleep "$delay" 9>&- &
        wait "$!"
    fi
done
