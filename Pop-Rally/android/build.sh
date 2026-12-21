#!/usr/bin/env bash
set -euo pipefail
umask 077

project_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
toolchain=$(cd -- "${ANDROID_TOOLS:-$project_root/.local/android/tools}" && pwd -P)
cd -- "$project_root"

aapt2="$toolchain/aapt2"
android_jar="$toolchain/android.jar"
ecj_jar="$toolchain/ecj.jar"
r8_jar="$toolchain/r8.jar"
apksig_jar="$toolchain/apksig.jar"
if [[ ! -x "$aapt2" ]]; then
  printf 'Missing executable %s\n' "$aapt2" >&2
  exit 1
fi
for jar in "$android_jar" "$ecj_jar" "$r8_jar" "$apksig_jar"; do
  if [[ ! -r "$jar" ]]; then
    printf 'Missing readable toolchain JAR %s\n' "$jar" >&2
    exit 1
  fi
done

output_dir="$project_root/.local"
html="$output_dir/Pop-Rally-v5.html"
apk="$output_dir/Pop-Rally-v5-playtest.apk"
keystore="$output_dir/android/debug.keystore"
mkdir -p -- "$output_dir/android"
build_dir=$(mktemp -d "$output_dir/android/build.XXXXXXXX")
trap 'rm -rf -- "$build_dir"' EXIT
mkdir -- "$build_dir/assets" "$build_dir/classes" "$build_dir/dex" "$build_dir/signing"

node build.mjs
cp -- ../Pop-Rally-v5.html "$html"
cp -- "$html" "$build_dir/assets/Pop-Rally-v5.html"

"$aapt2" compile --dir android/res -o "$build_dir/resources.zip"
"$aapt2" link --manifest android/AndroidManifest.xml -I "$android_jar" \
  -A "$build_dir/assets" -0 html -0 arsc -o "$build_dir/unsigned.apk" "$build_dir/resources.zip"

java -jar "$ecj_jar" -8 -encoding UTF-8 -proc:none -classpath "$android_jar" \
  -d "$build_dir/classes" android/src
(
  cd -- "$build_dir/classes"
  zip -qr "$build_dir/classes.jar" .
)
java -cp "$r8_jar" com.android.tools.r8.D8 --min-api 26 --lib "$android_jar" \
  --output "$build_dir/dex" "$build_dir/classes.jar"
zip -qj "$build_dir/unsigned.apk" "$build_dir/dex"/classes*.dex

if [[ ! -e "$keystore" && ! -L "$keystore" ]]; then
  keytool -genkeypair -noprompt -storetype PKCS12 -keystore "$build_dir/debug.keystore" \
    -alias androiddebugkey -storepass android -keypass android -keyalg RSA -keysize 2048 \
    -validity 10000 -dname 'CN=Android Debug,O=Android,C=US'
  if ! ln -- "$build_dir/debug.keystore" "$keystore" && [[ ! -f "$keystore" ]]; then
    exit 1
  fi
fi

java -jar "$ecj_jar" -17 -encoding UTF-8 -proc:none -classpath "$apksig_jar" \
  -d "$build_dir/signing" android/SignPlaytest.java
java -cp "$build_dir/signing:$apksig_jar" SignPlaytest "$build_dir/unsigned.apk" "$build_dir/signed.apk" "$keystore"
python3 android/verify.py "$build_dir/signed.apk" "$html" "$aapt2"
mv -f -- "$build_dir/signed.apk" "$apk"
printf '%s\n' "$apk"
