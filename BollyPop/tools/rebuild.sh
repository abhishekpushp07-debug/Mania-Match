#!/usr/bin/env bash
# Rebuild the printed reference game in staging before replacing generated data.
set -euo pipefail
if (( $# > 2 )); then
    echo 'Usage: tools/rebuild.sh [printed_records.csv] [destination]' >&2
    exit 2
fi
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
source_file=${1:-"$root/data/printed_records.csv"}
destination=${2:-"$root/data"}
mkdir -p -- "$destination"
stage=$(mktemp -d -- "$destination/.rebuild.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
python3 "$root/tools/bank.py" --source "$source_file" --output "$stage"
node "$root/tools/check-data.ts" "$stage"
for name in matches.json levels.json; do
    if [[ -d "$destination/$name" ]]; then
        echo "Cannot replace directory $destination/$name" >&2
        exit 1
    fi
done
for name in matches.json levels.json; do
    mv -f -- "$stage/$name" "$destination/$name"
done
