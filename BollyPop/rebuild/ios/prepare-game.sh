#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "$0")" && pwd)
portable=${1:-"$root/../.local/Mania-Match.html"}
destination="$root/ManiaMatch/Mania-Match.html"
if [[ $# -gt 1 || ! -s "$portable" ]]; then
    echo 'Usage: ./prepare-game.sh [path-to-portable-Mania-Match.html]' >&2
    exit 1
fi
if ! grep -Fq "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'" "$portable"; then
    echo 'Choose the offline export produced by rebuild/tools/export.mjs.' >&2
    exit 1
fi
if ! cmp -s "$portable" "$destination"; then
    cp "$portable" "$destination"
fi
shasum -a 256 "$destination"
