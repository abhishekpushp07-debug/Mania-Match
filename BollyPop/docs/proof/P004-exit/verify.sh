#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../../.."
project=$(mktemp -d)
trap 'rm -rf "$project"' EXIT
cp package.json package-lock.json eslint.config.js tsconfig.base.json "$project"
for folder in core app cloud; do
    mkdir "$project/$folder"
    cp "$folder/package.json" "$project/$folder"
    touch "$project/$folder/index.ts"
done
cd "$project"
date -u
node --version
wc -c */index.ts
npm ci --offline --ignore-scripts --no-audit --no-fund
npm run lint
echo 'Lint exit 0'
npm run build
echo 'Build exit 0'
