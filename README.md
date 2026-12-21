# BollyPop v12

This public branch contains the BollyPop 0.12.0 game, build 13, and the AWS multiplayer deployment files. All downloads are available without a password. The source snapshot is `cdb70203e6246a848f562a9eeeb62fa2a2824a52`. The initial repository documents and privacy page are preserved.

## Connect AWS

The [AWS folder](BollyPop-AWS) is ready to deploy from an authorised AWS CloudShell session. It includes the website, Lambda code, SAM template, DynamoDB tables, deployment script and lobby verification. The default region is Mumbai and the stack is `bollypop-live`. Deployment creates public HTTPS endpoints and can incur charges. Check the target account and region with the owner.

From a fresh CloudShell directory, run the following after authorising deployment.

```bash
git clone --depth 1 --branch bollypop-v12-aws https://github.com/abhishekpushp07-debug/Mania-Match.git bollypop-handoff
cd bollypop-handoff
sha256sum -c SHA256SUMS
bash BollyPop-AWS/deploy.sh
```

Alternatively, download the [AWS ZIP](BollyPop-v12-AWS.zip) and follow the [CloudShell guide](BollyPop-v12-AWS-guide.md). Use one deployment method. No access keys belong in the repository or in chat.

The deployment checks the game page, health endpoint and lobby cookie. Verify two independent browsers on separate devices, friend codes, an invitation, a completed race, and a rematch. Record the HTTPS origin, region and stack name. Public deployment and capacity for one million simultaneous players have not been verified.

## Enable multiplayer on phones

The supplied mobile builds are offline editions. The deployed web game has the live lobby. To produce connected phone builds, set `BOLLYPOP_LIVE_ORIGIN` to the verified HTTPS origin without a trailing slash, query or `#friends`. Keep the setting in the build environment when running the [Android](BollyPop/rebuild/android/README.md), [Play Store bundle](BollyPop/rebuild/android/bundle/README.md) or [iOS](BollyPop/rebuild/ios/README.md) build. Rebuild and test the button on a real device. Keep the existing signing identity. Review the offline privacy page and publish accurate online disclosures before public rollout.

## Files

- [Source tree](BollyPop) and [downloadable source](BollyPop-v12-source.zip). The active app lives in [rebuild](BollyPop/rebuild).
- [Wi-Fi multiplayer](BollyPop-v12-Multiplayer.zip), [solo Android playtest](BollyPop-v12.apk), [solo HTML](BollyPop-v12.html) and [iOS Xcode project](BollyPop-v12-iOS-Xcode.zip).
- [Board](BollyPop-v12.png), [lobby](BollyPop-v12-friends.png), [race](BollyPop-v12-race.png) and [quality review](BollyPop-v12-review.html).
- [Store kit](BollyPop-v12-Store-Kit.zip), [signed AAB](BollyPop-v12-upload.aab), [unsigned AAB](BollyPop-v12-unsigned.aab), [public upload certificate](BollyPop-v12-upload-cert.pem) and [trivia review CSV](BollyPop-v12-trivia-review.csv).
- [SHA256SUMS](SHA256SUMS) checks every supplied download, including the [original checksum file](BollyPop-v12-checksums.txt).
- [Original project](ORIGINAL-README.md), [Build Book](docs/build-book.pdf) and [Code and Blast Guide](docs/code-and-blast-guide.pdf).

The [project notice](BollyPop/NOTICE.md) and included third-party licenses apply.
