#!/usr/bin/env bash
set -euo pipefail
umask 077

verify_apks=false
case ${1:-} in
  '') ;;
  --verify-apks) verify_apks=true ;;
  *) printf 'Usage: %s [--verify-apks]\n' "$0" >&2; exit 2 ;;
esac
if (( $# > 1 )); then
  printf 'Usage: %s [--verify-apks]\n' "$0" >&2
  exit 2
fi

bundle_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
project_root=$(cd -- "$bundle_dir/../.." && pwd -P)
output_dir="$project_root/.local"
html="$output_dir/Mania-Match.html"
aab="$output_dir/Mania-Match-release.aab"
toolchain=${ANDROID_TOOLS:-"$output_dir/android/tools"}
aapt2="$toolchain/aapt2"
android_jar="$toolchain/android.jar"
ecj_jar="$toolchain/ecj.jar"
r8_jar="$toolchain/r8.jar"

if [[ ! -s "$html" ]]; then
  printf 'Export the game first with node tools/export.mjs from %s\n' "$project_root" >&2
  exit 1
fi
if [[ ! -x "$aapt2" || ! -r "$android_jar" || ! -r "$ecj_jar" || ! -r "$r8_jar" ]]; then
  printf 'Fetch the Android tools with android/fetch-tools.sh from %s\n' "$project_root" >&2
  exit 1
fi

build_dir=$(mktemp -d -- "$output_dir/.bundle-build.XXXXXXXX")
trap 'rm -rf -- "$build_dir"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
mkdir -p -- "$build_dir/assets" "$build_dir/classes" "$build_dir/dex"
cp -- "$html" "$build_dir/assets/Mania-Match.html"

bundletool_version=1.18.3
bundletool_filename="bundletool-all-$bundletool_version.jar"
bundletool_sha256=a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29
bundletool=${BUNDLETOOL_JAR:-"$build_dir/$bundletool_filename"}
if [[ -z ${BUNDLETOOL_JAR:-} ]]; then
  bundletool_url="https://github.com/google/bundletool/releases/download/$bundletool_version/$bundletool_filename"
  curl --disable --fail --silent --show-error --location \
    --proto '=https' --proto-redir '=https' --retry 3 \
    --connect-timeout 15 --max-time 300 --output "$bundletool" "$bundletool_url"
fi
actual_sha256=$(sha256sum < "$bundletool")
if [[ ${actual_sha256%% *} != "$bundletool_sha256" ]]; then
  printf 'SHA-256 verification failed for %s\n' "$bundletool" >&2
  exit 1
fi

"$aapt2" compile --dir "$project_root/android/res" -o "$build_dir/resources.zip"
"$aapt2" link --proto-format --manifest "$bundle_dir/AndroidManifest.xml" -I "$android_jar" \
  -A "$build_dir/assets" -0 html -o "$build_dir/linked.apk" "$build_dir/resources.zip"

java -jar "$ecj_jar" -8 -encoding UTF-8 -proc:none -classpath "$android_jar" \
  -d "$build_dir/classes" "$project_root/android/src"
(
  cd -- "$build_dir/classes"
  zip -q -X -r "$build_dir/classes.jar" .
)
java -cp "$r8_jar" com.android.tools.r8.D8 --min-api 26 --lib "$android_jar" \
  --output "$build_dir/dex" "$build_dir/classes.jar"

python3 "$bundle_dir/verify.py" module "$build_dir/linked.apk" "$build_dir/dex" "$build_dir/base.zip"
java -jar "$bundletool" build-bundle --modules="$build_dir/base.zip" --output="$build_dir/release.aab"
java -jar "$bundletool" validate --bundle="$build_dir/release.aab"
java -jar "$bundletool" dump manifest --bundle="$build_dir/release.aab" --module=base > "$build_dir/manifest.xml"
python3 "$bundle_dir/verify.py" bundle "$build_dir/release.aab" "$html" "$build_dir/manifest.xml"

if "$verify_apks"; then
  debug_keystore="$output_dir/android/debug.keystore"
  apksig_jar="$toolchain/apksig.jar"
  if [[ ! -r "$debug_keystore" ]]; then
    printf 'The existing playtest debug keystore is needed for --verify-apks: %s\n' "$debug_keystore" >&2
    exit 1
  fi
  if [[ ! -r "$apksig_jar" ]]; then
    printf 'Fetch %s with android/fetch-tools.sh.\n' "$apksig_jar" >&2
    exit 1
  fi
  java -jar "$bundletool" build-apks --bundle="$build_dir/release.aab" \
    --output="$build_dir/test.apks" --mode=universal --ks="$debug_keystore" \
    --ks-pass=pass:android --ks-key-alias=androiddebugkey --key-pass=pass:android
  unzip -p "$build_dir/test.apks" universal.apk > "$build_dir/universal.apk"
  "$aapt2" dump badging "$build_dir/universal.apk" > "$build_dir/universal-badging.txt"
  python3 "$bundle_dir/verify.py" apk "$build_dir/universal.apk" "$html" "$build_dir/universal-badging.txt"
  mkdir -- "$build_dir/apk-check"
  java -jar "$ecj_jar" -17 -encoding UTF-8 -proc:none -classpath "$apksig_jar" \
    -d "$build_dir/apk-check" "$bundle_dir/VerifyTestApk.java"
  java -cp "$build_dir/apk-check:$apksig_jar" VerifyTestApk "$build_dir/universal.apk" "$debug_keystore"
fi

mv -fT -- "$build_dir/release.aab" "$aab"
sha256sum -- "$aab"
