# Pop Rally · Android release 1.0.0

**Pehle ZIP extract karo, phir START-HERE.html kholo.** Wahan store listing copy kar sakte ho. Play Console mein release ke liye sirf **Pop-Rally-1.0.0-upload.aab** select karo. Phone par direct test ke liye alag APK diya hai.

| Item | Value |
|---|---|
| Play title | Pop Rally |
| Application ID | com.abhishekpushp.poprally |
| Release | 1.0.0, version code 6, target API 36, Android 8.0+ with an updated System WebView |
| Suggested setup | Game · Arcade · Free · English (United States) with an optional Hindi listing |
| Current state | Signed locally. The owner still needs to create or verify a Play Console listing and test the Play install. |

## Before uploading

1. Sign in to the correct [Play Console developer account](https://play.google.com/console/). Complete the identity and contact verification steps it shows. Confirm the publisher and support address **KKT 07 TECH PVT LTD** and **Abhishek@billpe.com**. These came from the publisher’s Bolly Pop policy. Both appear in the game and in the public policy. If different, update both and rebuild before upload.
2. Open the [privacy page](https://abhishekpushp07-debug.github.io/Mania-Match/pop-rally-privacy.html) in a signed-out phone browser over mobile data. Confirm it opens without sign-in and describes Pop Rally. Paste the URL in Privacy/link.txt into the policy field. A local copy is included for review.
3. Use this as a new app. Check availability of the application ID before committing to it. Once Play accepts a package, future updates must use the same ID. The former playtest used in.poprally.playtest. The two apps have independent saves. Keep your old test app if you value those scores.
4. If you already have a Play listing for this game, compare its ID, the next unused version code and registered **upload** certificate before proceeding. Resolve a mismatch before uploading. The APK and AAB here use a new upload key.
5. Choose pricing, distribution countries and audience deliberately. Free is a suggestion. Google Play restricts switching a free app to paid later. Confirm artwork, name and commercial rights. See CONSOLE-ANSWERS.md for the content and privacy worksheets.

## Set up the release

1. Create the app under Games in Play Console. Fill in the contact email, category, audience and required declarations. Read any terms as the account owner. Follow the current Console prompts if labels differ.
2. For the main store listing, paste the title and descriptions from Listing/en-US. Use Listing/hi-IN for an optional Hindi translation. The in-game text is English. Use Graphics/icon-512.png and Graphics/feature-1024x500.png. Add the eight files in Graphics/Phone in numeric order. Add Tablet-7 and Tablet-10 to their matching sections. These are captures of the embedded game at simulated device sizes. Check against real devices and replace any inconsistent shots.
3. Open Testing → Internal testing → Create new release. For a new app, use Play App Signing with a Google-generated app signing key. Upload Pop-Rally-1.0.0-upload.aab. Confirm the package and code 6. Play will sign the distributed APKs with its separate app signing key. The public PEM is for checking the upload certificate if needed. Keep private key files and passwords off Play Console, GitHub and shared chats.
4. Paste the release notes in Listing/release-notes.txt using the locales enabled for the release. If only English is enabled, use only the English block. Save the draft and review all warnings. The owner controls tester invitations, release submission and rollout.
5. Test the Play version using DEVICE-TEST.md and review the pre-launch report when available. Complete any closed-testing and production access steps required for your specific account. If Play has accepted code 6, promote that release or select it from the bundle library. Use a higher unused code for a changed build.

## Files and backups

- **Pop-Rally-1.0.0.apk** is for a direct phone test. A Play install may have a different signature. Prefer a separate test device. Removing the direct install to resolve a signature conflict erases its local saves.
- **Verification/** holds the certificate fingerprints, manifest, build checks, tests and limitations. Run `sha256sum -c SHA256SUMS` from this folder on Linux to verify the kit.
- **Extras/** holds the release source, original V5 media library and preview video. The video is optional reference footage from V5. The Play video field accepts a suitable YouTube link. Leave it empty unless you have reviewed and published a compliant video. Use the current Graphics folder for this listing.
- **Owner backup** is distributed separately. Keep the encrypted PKCS12 keystore in two secure places. Store its password separately in a password manager. Upload alias is `poprally-upload`. Save the accepted Play upload fingerprint with your records. No agent needs the private key to upload this already signed release.
