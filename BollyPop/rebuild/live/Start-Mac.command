#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null; then
  echo "Install Node.js 24 from https://nodejs.org/ and open this file again."
  read -r answer
  exit 1
fi
exec node start.mjs
