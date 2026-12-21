#!/usr/bin/env bash
set -euo pipefail

if [[ $(uname -s) != Linux || $(uname -m) != x86_64 ]]; then
  echo 'Android build tools require Linux x86_64.' >&2
  exit 1
fi

project=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
tools=${ANDROID_TOOLS:-"$project/.local/android/tools"}
mkdir -p -- "$tools"
staging=$(mktemp -d -- "$tools/.fetch.XXXXXX")
trap 'rm -rf -- "$staging"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

matches_hash() {
  local path=$1 expected=$2 digest
  [[ -f "$path" && ! -L "$path" ]] || return 1
  digest=$(sha256sum < "$path") || return 1
  [[ ${digest%% *} == "$expected" ]]
}

require_hash() {
  if ! matches_hash "$1" "$2"; then
    printf 'SHA-256 verification failed for %s\n' "$1" >&2
    exit 1
  fi
}

fetch() {
  local name=$1 url=$2 expected=$3
  if matches_hash "$tools/$name" "$expected"; then
    printf 'Verified %s\n' "$name"
    return
  fi

  curl --disable --fail --silent --show-error --location \
    --proto '=https' --proto-redir '=https' --retry 3 \
    --connect-timeout 15 --max-time 300 --output "$staging/$name" "$url"
  require_hash "$staging/$name" "$expected"
  mv -fT -- "$staging/$name" "$tools/$name"
  printf 'Fetched and verified %s\n' "$name"
}

maven=https://repo.maven.apache.org/maven2
google_maven=https://dl.google.com/dl/android/maven2
fetch ecj.jar "$maven/org/eclipse/jdt/ecj/3.39.0/ecj-3.39.0.jar" \
  01f5a92ac19bb2b3bf85e295a68f2c73c264369109158b566ce9b490af982948
fetch android.jar "$maven/org/robolectric/android-all/15-robolectric-12650502/android-all-15-robolectric-12650502.jar" \
  6c0670454f6fcee9f1b17aa393e81d71bf26e7e6ae7c5777ed3924b062191d5b
fetch apksig.jar "$google_maven/com/android/tools/build/apksig/8.7.3/apksig-8.7.3.jar" \
  c070ed1394629d74641aa0906f60b2ffa1ee77e6366a1f93437f59717b1aeb89
fetch aapt2.jar "$google_maven/com/android/tools/build/aapt2/8.7.3-12006047/aapt2-8.7.3-12006047-linux.jar" \
  028916a040b58f34c9c89984e1bc48f8da6581662014f2b66391860def8b9c36
fetch r8.jar "$google_maven/com/android/tools/r8/8.7.18/r8-8.7.18.jar" \
  58366f77067207c39a17d469de7b05701d2877212a9c55201bcb0af43e59e903

# This pin covers the aapt2 entry in the verified Linux archive.
aapt2_hash=5c2d1f8c7a78809bddac9be986b28f1d59c5d7bc6d3c28ce58a6dd13ff328bd5
if [[ -x "$tools/aapt2" ]] && matches_hash "$tools/aapt2" "$aapt2_hash"; then
  printf 'Verified aapt2\n'
else
  unzip -p "$tools/aapt2.jar" aapt2 > "$staging/aapt2"
  require_hash "$staging/aapt2" "$aapt2_hash"
  chmod 0755 "$staging/aapt2"
  mv -fT -- "$staging/aapt2" "$tools/aapt2"
  printf 'Extracted and verified aapt2\n'
fi

if [[ ${1:-} == --test ]]; then
  fetch api26.jar "$maven/org/robolectric/android-all/8.0.0_r4-robolectric-r1/android-all-8.0.0_r4-robolectric-r1.jar" \
    3707dc100381e3bbcc57b85255fd313ae20875fc65cf3130c47e86f044ad77f0
fi
