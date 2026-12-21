# BollyPop v14 · Google Play internal testing

**Select BollyPop-v14-upload.aab** in the Play Console app bundle picker. Extract the archive first. The test APK and development files are separate downloads. The Play upload needs only the signed AAB.

| Check | Expected value |
| --- | --- |
| Store title | BollyPop |
| Package | com.abhishekpushp.maniamatch |
| Release name | 0.14.0 (15) |
| Minimum and target SDK | 26 and 36 |
| Upload certificate SHA-256 | 96:33:38:C4:B9:22:00:10:9E:68:D2:E8:38:38:4F:85:F5:53:98:31:EE:B3:25:EE:E2:31:B5:9D:C9:48:7A:97 |
| Suggested category | Game · Puzzle |
| Suggested listing language | English |
| Contact from the repository policy | KKT 07 TECH PVT LTD · Abhishek@billpe.com |
| Existing policy address | https://abhishekpushp07-debug.github.io/Mania-Match/privacy.html |

## Before uploading

1. Select the correct publisher and app. Match the package, an available version code above previous uploads, and the **upload key** certificate in App integrity. Google Play can use a different certificate for distributing apps. If anything differs, pause the upload and report the specific field. Preserve the existing upload key.
2. Check the contact address and confirm the policy opens without login in a private browser on a separate network. GitHub reports a successful Pages build from main/docs. Direct public retrieval was blocked on the build network. The policy source uses the name “Bolly Pop” and the correct package ID. Check the published wording, audience, company and support details against the listing. The policy templates in the kit remain drafts.
3. Use the English listing and release notes from the kit. Upload the 512 × 512 icon, 1024 × 500 feature graphic and phone screenshots in their numbered order. These are captures of the actual offline build in mobile Chromium. Check them against the Play-installed app.
4. Review the exact captions in the trivia worksheet, confirm publication rights to the artwork and references, and complete the content rating, audience, ads, privacy and other current declarations. Only the publisher can confirm the account details and legal declarations.

## App content worksheet

| Field | Observed behaviour for review |
| --- | --- |
| Access | All gameplay is available offline, with no account, credentials or server setup. |
| Advertising and payments | No ads, in-app purchases or subscriptions. |
| Data safety | No in-app off-device data collection or sharing observed. Progress, scores, trivia, settings and daily goals stay in local storage. Verify this against the signed binary and current Play definitions before attesting. |
| Data deletion | Clear app storage or uninstall to remove local saves. There is no account to delete. |
| Permissions | The release manifest declares no Android permissions. |
| Audience and rating | The existing policy says the app is not directed at children under 13. The publisher should select the actual audience and complete the questionnaire. |
| Government affiliation | This is an independent trivia game. Review references to political figures and public offices, applicable source requirements and factual accuracy before distribution. |

## Authorised testing

With publisher approval, use Testing → Internal testing, create a draft release, upload the signed AAB and inspect the validation results. Resolve any Play errors before sharing. Confirm the account's testing and production access requirements. Ask the publisher to approve any release or legal commitments separately.

For device checks, install from the internal test link, use airplane mode, slide Aamir Khan left and Darr down on Bollywood level 1, then use Monsoon. Expect 690 points and five labels remaining. Try a blocked move and a short release. Verify that the timer pauses during animations. Check all topics, trivia, mute, saved progress after relaunch, and an update over the previous Play version if one exists. The download APK has separate saves.
