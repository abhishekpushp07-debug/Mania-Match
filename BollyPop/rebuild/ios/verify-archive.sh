#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "$0")" && pwd)
if [[ $# -ne 1 || ! -d "$1" ]]; then
    echo 'Usage: ./verify-archive.sh path-to-ManiaMatch.xcarchive' >&2
    exit 1
fi
app="$1/Products/Applications/ManiaMatch.app"
info="$app/Info.plist"
privacy="$app/PrivacyInfo.xcprivacy"
test -s "$app/Assets.car"
cmp "$root/ManiaMatch/Mania-Match.html" "$app/Mania-Match.html"
plutil -lint "$info" "$privacy"
for key in CFBundleIdentifier CFBundleShortVersionString CFBundleVersion MinimumOSVersion; do
    printf '%s ' "$key"
    /usr/libexec/PlistBuddy -c "Print :$key" "$info"
done
codesign --verify --strict --verbose=2 "$app"
shasum -a 256 "$app/Mania-Match.html"
