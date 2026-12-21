#!/usr/bin/env bash
# Run the native activity in Robolectric's JVM, using the packaged Android resources.
set -euo pipefail
cd "$(dirname "$0")/../.."
tools=$(cd -- "${ANDROID_TOOLS:-$PWD/.local/android/tools}" && pwd -P)
apk="$PWD/.local/Mania-Match-playtest.apk"
test -f "$apk" || { echo "Build the APK first." >&2; exit 1; }
work=$(mktemp -d "$PWD/.local/android/test.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work/classes/com/android/tools" "$work/sdk"
test -f "$tools/api26.jar" || { echo "Run bash android/fetch-tools.sh --test first." >&2; exit 1; }
ln -s "$tools/api26.jar" "$work/sdk/android-all-8.0.0_r4-robolectric-r1.jar"
ln -s "$tools/android.jar" "$work/sdk/android-all-15-robolectric-12650502.jar"
mvn -B -C -q -f android/test/pom.xml "$@" \
  org.apache.maven.plugins:maven-dependency-plugin:3.8.1:build-classpath \
  -Dmdep.outputFile="$work/classpath"
IFS=: read -ra entries <<< "$(cat "$work/classpath")"
cp="$tools/android.jar"
for entry in "${entries[@]}"; do
  if [[ $entry == *.aar ]]; then
    unpacked="$work/$(basename "$entry").jar"
    unzip -p "$entry" classes.jar > "$unpacked"
    entry="$unpacked"
  fi
  cp="$cp:$entry"
done
cat > "$work/classes/com/android/tools/test_config.properties" <<CONFIG
android_merged_manifest=$PWD/android/AndroidManifest.xml
android_resource_apk=$apk
android_custom_package=in.maniamatch.playtest
CONFIG
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -proc:none -cp "$cp" \
  -d "$work/classes" android/src/in/maniamatch/playtest/MainActivity.java android/test/MainActivityTest.java
java -Drobolectric.usePreinstrumentedJars=false -Drobolectric.dependency.dir="$work/sdk" \
  -cp "$work/classes:$cp" org.junit.runner.JUnitCore in.maniamatch.playtest.MainActivityTest
