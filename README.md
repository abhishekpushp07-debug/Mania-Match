# BollyPop v13 · Offline

**All 3,000 puzzles are included.** Play on one device, even in airplane mode. Progress, stars and scores stay on that device. No login, server setup, multiplayer or cloud deployment is needed.

[Download everything](https://codeload.github.com/abhishekpushp07-debug/Mania-Match/zip/refs/heads/bollypop-v13) · [Copy the agent prompt](AGENT-PROMPT.md) · [Verification](BollyPop-v13-verification.md)

## Play or prepare for testing

| File | Use |
| --- | --- |
| [Android playtest APK](BollyPop-v13.apk) | Download and install on an Android test device. The test ID is `in.maniamatch.playtest`. |
| [Single HTML file](BollyPop-v13.html) | Download the file and open it in a browser. |
| [Signed Play Store AAB](BollyPop-v13-upload.aab) | Google Play internal testing. Package `com.abhishekpushp.maniamatch`, version `0.13.0`, version code `14`. |
| [Store kit](BollyPop-v13-Store-Kit.zip) | Signed bundle, public certificate, iOS project, screenshots, graphics, trivia review, draft listing and policy pages. |
| [iOS Xcode project](BollyPop-v13-iOS-Xcode.zip) | Contains the embedded offline game. Build, signing and device testing on macOS are pending. |
| [Source folder](BollyPop) · [Source ZIP](BollyPop-v13-source.zip) | The game lives in [BollyPop/rebuild/public](BollyPop/rebuild/public). Use the [developer guide](BollyPop/README.md) to rebuild. |
| [Unsigned AAB](BollyPop-v13-unsigned.aab) · [Public certificate](BollyPop-v13-upload-cert.pem) | For developer verification. The Play Store upload uses the signed AAB above. |

The test APK and store app use different IDs and separate local saves. Check the [release checklist](BollyPop/rebuild/store/RELEASE.md) before submitting. Physical phone testing, editorial review and store approval are pending.

## Screens

<img src="BollyPop-v13.png" alt="BollyPop solo board" width="245"> <img src="BollyPop-v13-blast.png" alt="Blast preview" width="245"> <img src="BollyPop-v13-win.png" alt="Level complete" width="245">

[Small phone](BollyPop-v13-360.png) · [Splash](BollyPop-v13-splash.png) · [Store graphic](BollyPop-v13-feature.png) · [80-point review](BollyPop-v13-review.html) · [Solver results](BollyPop-v13-boards.json) · [Trivia worksheet](BollyPop-v13-trivia-review.csv)

## Verify

Run `sha256sum -c SHA256SUMS` in the downloaded folder. The source snapshot is `0eb32a7669e1c45becb5e4fb9015b1dc90a5b81c`. The [original project notes](ORIGINAL-README.md) and pre-v13 playtest are historical. Use the v13 files above for this release. The [project notice](BollyPop/NOTICE.md) and third-party licences apply.
