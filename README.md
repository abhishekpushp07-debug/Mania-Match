# BollyPop v14 · Dew

**For Google Play, use [BollyPop-v14-upload.aab](BollyPop-v14-upload.aab).** This build brings the glass board and smoother slides to BollyPop. It runs offline. The test APK has a separate application ID and save data.

[Download all files](https://codeload.github.com/abhishekpushp07-debug/Mania-Match/zip/refs/heads/bollypop-v14) · [Agent prompt](AGENT-PROMPT.md) · [Play Console checklist](PLAY-CONSOLE.md) · [Local test results](BollyPop-v14-verification.md)

<img src="BollyPop-v14.png" width="225" alt="BollyPop Bollywood board"> <img src="BollyPop-v14-drag.png" width="225" alt="Sliding Darr into a group"> <img src="BollyPop-v14-win.png" width="225" alt="Completed level with trivia">

## Google Play

| Download | Purpose |
| --- | --- |
| [Play Store kit](BollyPop-v14-Store-Kit.zip) | Extract first. Includes one signed AAB, its public certificate, listing copy, release notes, icon, feature graphic, eight phone screenshots, policy templates and trivia worksheet. |
| [Signed Android App Bundle](BollyPop-v14-upload.aab) | Package `com.abhishekpushp.maniamatch` · version `0.14.0` · version code `15` · Android 8+ · target API 36 |
| [Public upload certificate](BollyPop-v14-upload-cert.pem) | Compare the SHA-256 fingerprint with the Play upload key before uploading. |
| [Test APK](BollyPop-v14.apk) | Direct Android playtest. App ID `in.maniamatch.playtest`. |
| [Browser game](BollyPop-v14.html) | Download and open the self-contained HTML file. |

Check the existing Play Console app, upload certificate and available version code first. Real device testing, publisher declarations, content review and store approval remain open. No Play release was submitted. See the [previous v13 release](https://github.com/abhishekpushp07-debug/Mania-Match/tree/bollypop-v13) for comparison.

## Development files

- [Source tree](BollyPop) and [source ZIP](BollyPop-v14-source.zip). Start in [BollyPop/rebuild/public](BollyPop/rebuild/public). The local source snapshot is `4d7064d4b2f26785a6f8c628b439e267eb024a87`.
- [iOS Xcode project](BollyPop-v14-iOS-Xcode.zip) includes the offline game. Building, signing and testing on a Mac remain pending.
- [Store guide](BollyPop/rebuild/store/RELEASE.md) · [80-point player review](BollyPop-v14-review.html) · [Solver results](BollyPop-v14-boards.json) · [Trivia worksheet](BollyPop-v14-trivia-review.csv)
- [Splash](BollyPop-v14-splash.png) · [Compact phone](BollyPop-v14-360.png) · [Blast hint](BollyPop-v14-blast.png) · [Feature graphic](BollyPop-v14-feature.png)
- The [unsigned development bundle](developer-only/BollyPop-v14-unsigned.aab) is provided for build comparison only. Keep private signing keys out of source control.

Run `sha256sum -c SHA256SUMS` from the branch root. The [project notice](BollyPop/NOTICE.md) and included third-party licences apply. The [original notes](ORIGINAL-README.md), reference books and original playtest are historical.
