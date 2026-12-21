# BollyPop Android App Bundle

The release manifest uses the provisional application ID `com.abhishekpushp.maniamatch`, version name `0.12.0`, version code `13`, minimum API 26, and target API 36. It uses the existing offline Android activity and resources. Confirm the application ID before creating the Play Console app or uploading the first release, since it identifies the app for future updates.

## Build on Linux x86-64

Run from `rebuild` with Node, Java 21, Python 3, `curl`, `zip`, and `unzip` installed.

```sh
android/fetch-tools.sh
node tools/export.mjs
android/bundle/build.sh
```

The output is `.local/Mania-Match-release.aab`. The build packages the current `.local/Mania-Match.html` and uses the pinned `aapt2`, ECJ, Android platform classes, and D8 from the playtest toolchain. It checks the release identity, the SDK settings, the launcher, the lack of Android permissions, and the byte-for-byte game asset. The app uses Android 15 platform classes at compile time and declares target API 36 in its release manifest.

The build downloads Google's official bundletool 1.18.3 and verifies the release asset's published SHA-256, `a099cfa1543f55593bc2ed16a70a7c67fe54b1747bb7301f37fdfd6d91028e29`. You can set `BUNDLETOOL_JAR` to a local copy with that digest. [Release](https://github.com/google/bundletool/releases/tag/1.18.3) · [Release asset metadata](https://api.github.com/repos/google/bundletool/releases/assets/329035725)

With the existing `.local/android/debug.keystore`, run `android/bundle/build.sh --verify-apks` to also generate a temporary universal APK and verify its identity, asset and debug certificate. The build publishes the same unsigned release bundle after the checks succeed.

## Sign with the Play upload key

Run from `rebuild` on the release owner's machine with a full JDK that includes `jarsigner`. Use the upload key registered for the app with Play App Signing. The helper prompts for passwords interactively and writes a separate signed bundle.

```sh
android/bundle/sign.sh \
  .local/Mania-Match-release.aab \
  /secure/path/to/play-upload-keystore.p12 \
  upload-key-alias \
  .local/Mania-Match-release-signed.aab
```

Verify the signing certificate against the upload certificate registered in Play Console, then upload the signed file through the desired Play Console track. [Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756) · [Android bundletool documentation](https://developer.android.com/tools/bundletool)
