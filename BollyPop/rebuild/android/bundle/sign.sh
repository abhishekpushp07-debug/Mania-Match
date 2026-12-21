#!/usr/bin/env bash
set -euo pipefail
umask 077

if (( $# != 4 )); then
  printf 'Usage: %s UNSIGNED_AAB UPLOAD_KEYSTORE UPLOAD_ALIAS SIGNED_AAB\n' "$0" >&2
  exit 2
fi

unsigned=$1
keystore=$2
alias=$3
signed=$4
if [[ ! -f "$unsigned" || ! -f "$keystore" || -z "$alias" || "$alias" == -* ]]; then
  printf 'Provide a readable unsigned bundle, upload keystore, and key alias.\n' >&2
  exit 2
fi
if [[ -e "$signed" || -L "$signed" ]]; then
  printf 'The signed bundle needs a new output path.\n' >&2
  exit 2
fi
bundle_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
debug_keystore="$bundle_dir/../../.local/android/debug.keystore"
if [[ "$keystore" -ef "$debug_keystore" || "$alias" == androiddebugkey ]]; then
  printf 'Use the Play upload key. The local debug key is for test APKs.\n' >&2
  exit 2
fi
if ! command -v jarsigner > /dev/null; then
  printf 'Signing requires jarsigner from a full JDK.\n' >&2
  exit 1
fi

output_dir=$(dirname -- "$signed")
staging=$(mktemp -d -- "$output_dir/.aab-sign.XXXXXXXX")
trap 'rm -rf -- "$staging"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

jarsigner -keystore "$keystore" -signedjar "$staging/signed.aab" "$unsigned" "$alias"
jarsigner -verify "$staging/signed.aab"
ln -T -- "$staging/signed.aab" "$signed"
sha256sum -- "$signed"
