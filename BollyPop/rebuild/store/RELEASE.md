# BollyPop · store handoff

Version 0.14.0, build 15. Start with a private test. Use [the Play Console checklist](PLAY-CONSOLE.md) with the signed upload file. This package was prepared without changing either store or the existing GitHub Pages deployment. Confirm the current requirements in both consoles.

| Item | Android | iPhone |
| --- | --- | --- |
| App identity | com.abhishekpushp.maniamatch | com.abhishekpushp.maniamatch |
| Artifact | BollyPop-v14-upload.aab | BollyPop-v14-iOS-Xcode.zip |
| Status | Signed with the upload key used for v13. Local bundletool checks passed | Source with embedded offline game. Xcode build and signing pending |
| OS | Android 8+ (API 26), target API 36 | iOS 16+, portrait |
| Version | versionName 0.14.0, versionCode 15 | Marketing 0.14.0, build 15 |

These are proposed IDs for **new** listings. Confirm availability and owner approval before first upload. Store identities are long-lived. If the game already has a listing, use that listing’s exact ID and signing setup, and a higher unused build number. A different ID needs a new build. The APK with ID in.maniamatch.playtest is a separate debug install. Its saves will stay separate from the store app.

## Before public distribution

- Decide whether the publisher is an individual or an organisation. Complete identity, address, contact and payment verification in the consoles. Organisations generally need a D-U-N-S number and proof of authority. Check public name, applicable trader declarations and country rules.
- Confirm the game name, imagery, font licences, facts, people and references to films, songs, public offices, parties and sport are cleared. Review political content, audience suitability and any applicable disclosure rules. Avoid implying an official affiliation. The facts still need independent editorial review. Use BollyPop-v14-trivia-review.csv in the store kit for the exact captions and printed references. Keep reviewer contact details outside the worksheet.
- Check the existing Android privacy page against this build. The files privacy-draft.html and support-draft.html are optional templates for publisher review. Confirm the contact, effective date and scope before publishing any update. Verify the contact mailbox and both URLs on a phone. Help → Privacy policy describes local storage in the game. Review it against the final policy and developer contact before release.
- Verify the offline build against the privacy forms. It has no login, multiplayer, ads, purchases, analytics or score uploads. Check backup behaviour, the optional public support contact and the local deletion instructions on each platform.
- Complete age, audience, content, privacy, access and rights questions. Choose markets and price. Complete paid agreements, banking and tax setup if monetising. Recheck all disclosures after any SDK, online or business change.
- See LISTING.md for copy. The eight 1080 × 1920 PNGs show the actual offline game rendered in mobile Chromium. Compare with the store builds and replace any differing shots. Use Apple device or simulator captures for iOS.
- Verify touch, gestures, sound, scrolling, privacy, safe areas, airplane mode, app switching, force-quit, saves and updates on phones. Play levels 20, 21, 50, 51, 200, 201 and 1,000. Test a smaller screen and a device with a cutout.

## Google Play

1. Enrol in [Play Console](https://support.google.com/googleplay/android-developer/answer/6112435). The usual registration fee is US$25 once. Complete any required Android device verification. Check [target API rules](https://support.google.com/googleplay/android-developer/answer/11926878) before upload.
2. Create a game record and select the default language and price. Add a support email, privacy URL, listing text, category, [artwork and screenshots](https://support.google.com/googleplay/android-developer/answer/9866151). Complete App content, including Data safety, ads, app access, audience and the content rating questionnaire.
3. Under Internal testing create a release. Enable [Play App Signing](https://developer.android.com/studio/publish/app-signing) and use a Google-managed app signing key for a new app. Upload **BollyPop-v14-upload.aab**. Check the upload certificate fingerprint against the enclosed public certificate. The Google-managed distribution certificate will be different.
4. The owner holds the encrypted PKCS12 file mania-upload.p12 and password separately. The alias is mania-upload. Back up the key and password separately before the first upload. Keep them out of support mail, source, store forms, tickets and shared files. Preserve the same upload identity for future versions. If lost, use the authorised Play Console upload-key reset process.
5. Review errors, pre-launch reports, stability, actual installations and feedback. For personal accounts created after 13 November 2023, plan for [closed testing](https://support.google.com/googleplay/android-developer/answer/14151465), typically at least 12 testers continuously opted in for 14 days, followed by an application for production access. Check the specific account dashboard. Internal testing alone does not meet that gate.
6. Select eligible territories, review the final build and disclosures, then submit for review when ready. Use a limited initial audience and monitor crashes where available. Increment versionCode for any replacement upload.

## Apple App Store

1. Join the [Apple Developer Program](https://developer.apple.com/programs/enroll/). Typical cost is US$99 per year or local equivalent. Confirm agreements and team access. Register an explicit App ID and create the iOS record in App Store Connect. A suggested internal SKU is MANIAMATCH-IOS-001.
2. Extract the iOS ZIP on macOS. Open ios/ManiaMatch.xcodeproj, select the ManiaMatch scheme and set the developer team under Signing & Capabilities. Use Xcode 26 or a newer supported version and [check the required SDK](https://developer.apple.com/news/upcoming-requirements/). The deployment target and the SDK used for submission are separate settings.
3. Follow ios/README.md for simulator and device checks, signing, the Release archive and verification. Use a generic iOS device as the archive destination. In Organizer choose Validate App and then Distribute App → App Store Connect. Alternatively export a signed IPA and use Transporter. The source ZIP cannot be uploaded as an app.
4. Complete encryption and export compliance, privacy, support, content rights, age rating, categories, pricing and availability. Add copyright, [iPhone screenshots](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), review contact, notes and release details. Review [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), including 4.2 on minimum functionality. This WebKit app embeds a full offline game. Apple reviews the experience.
5. [Upload the build](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/), wait for processing and test in TestFlight. External testing may require beta review. Select the verified build, submit for App Review and choose release timing. Increment the build number for each new upload.

## Local evidence

The Play kit includes one signed bundle, its public certificate, draft policies, listing media and the trivia worksheet. The full release includes the Xcode project separately. To rebuild the kit, validate the signed AAB, run `python3 store/capture.py` and then `python3 store/package_play.py /path/to/release` with FFmpeg installed. The release directory needs the signed AAB, exported public certificate and trivia CSV. Tests on this Linux host cannot establish store acceptance, iOS compilation, device performance, or production capacity. Neither offline app needs a game server for play.
