# Android playtest

This APK installs as BollyPop, package `in.maniamatch.playtest`. It embeds the standalone game and keeps progress in the app's WebView storage. It requests no Android permissions and makes no server submissions. Clearing app data or uninstalling removes the local progress. The app restores the selected level, best results and sound preference. When Android recreates the activity, replay restores the selected board, remaining moves, unused power and collected trivia.

The minimum Android version is 8 (API 26). The target is Android 15 (API 35). Use an up-to-date Android System WebView. Older WebView engines may lack features the game needs. This package uses a local **debug signing key**. Reserve a separate application ID and managed production signing key for a store release.

## Build

Use Linux x86-64 with Bash, curl, zip, unzip, sha256sum, Java 21 with keytool, Python 3.10+, Node 24 and npm. Run these commands under `rebuild/`.

```bash
npm install --prefix .local/export --ignore-scripts --no-audit --no-fund --save-exact esbuild@0.28.2
export PATH="$PWD/.local/export/node_modules/.bin:$PATH"
bash android/fetch-tools.sh
bash android/build.sh
```

The fetch step checks SHA-256 pins for tools from Google Maven and Maven Central. The build uses AAPT2, ECJ, D8, Android 15 framework classes from Robolectric and Google's apksig library. Outputs live under `.local/`. The script exports `Mania-Match.html`, builds `Mania-Match-playtest.apk` and verifies the v2 and v3 signatures and signer certificate before publishing the local file. It checks the launch activity, SDK levels, absence of permissions, resource alignment and byte identity of the standalone game.

Keep `.local/android/debug.keystore` private and out of archives. The script generates that key on first use. Rebuilding from the source archive on another machine creates a different test key. Android will reject a same-package update signed with a different key.

## Test

From `rebuild/`, after a successful build, use Python Playwright with Chromium, a Java 21 JDK and Maven 3.9. The browser runner also accepts an explicit `BROWSER_PATH`.

```bash
python3 -m pip install -r tools/requirements.txt
python3 tools/apk_browser.py
bash android/fetch-tools.sh --test
bash android/test/run.sh
```

The first test loads the exact APK asset at the WebView storage origin in Chromium. It checks a touch playthrough, saves progress and checks for network requests. The JVM suite runs the activity in Robolectric on APIs 26 and 35 with the APK's compiled resources. It checks the WebView configuration, loaded HTML, navigation policy, pause and teardown, and renderer failure handling. It uses shadow views without native graphics. The runner accepts Maven arguments for local settings or a prefilled offline dependency cache. Neither suite installs the APK on a handset.

## Handset acceptance

On an authorized test phone, use Android's package installer or `adb install -r .local/Mania-Match-playtest.apk`. Record the phone, Android and WebView versions and the package SHA-256. Check the following before treating the build as device-tested.

- Launch offline, change topics and jump to level 1000. Check text size and navigation around the camera cutout and system bars.
- Move Aamir Khan left in the opening Bollywood level and check that the first pair gives 10. Move Darr down, check the six-tile blast, open Trivia and return to the same board.
- Swipe from an empty cell, spend a power and relaunch the app. Verify that a spent power stays spent. Run out of moves and check one life is lost, at most five tiles clear and the score is unchanged.
- Rotate with a selected card. Confirm blocked slides leave the board alone and check the map and help dialog in portrait and landscape.
- Win a perfect level, background and reopen the game, and check the star badge after a cold start.
- Verify TalkBack navigation and sound controls. Record crashes or lost progress before expanding distribution.
