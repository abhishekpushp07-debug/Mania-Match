# BollyPop for iPhone

The shared `ManiaMatch` scheme builds an iPhone app for iOS 16 or later in portrait. The project ships version 0.12.0, build 13, and uses the provisional bundle identifier `com.abhishekpushp.maniamatch`. The app embeds the portable game HTML byte for byte. WebKit loads the HTML from the app bundle, the safe area keeps the game clear of the notch and home indicator, and saved progress stays in the app’s Application Support directory. The included privacy manifest declares no data collection or tracking.

## Prepare and run

Use macOS with Xcode 26 or later, including an iOS simulator runtime. A prepared source ZIP includes `ManiaMatch/Mania-Match.html`. To populate the resource in a repository checkout after exporting the portable game, run `./prepare-game.sh` from this directory. You can also pass the path to a portable export. The script verifies the offline policy and prints a SHA-256 checksum.

```sh
./prepare-game.sh ../.local/Mania-Match.html
xcodebuild -version
xcodebuild -project ManiaMatch.xcodeproj -list
xcodebuild -project ManiaMatch.xcodeproj -scheme ManiaMatch \
  -configuration Debug -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath build/DerivedData CODE_SIGNING_ALLOWED=NO build
open ManiaMatch.xcodeproj
```

Select an iPhone simulator in Xcode and run the scheme. Check the game on a notched screen and on a smaller iPhone. On a physical iPhone, turn on Airplane Mode and disable Wi-Fi, then launch and play each category. Check sound after a tap, touch and drag, and progress and sound settings after force-quitting and relaunching. Use the simulator or device capture for App Store screenshots at the sizes App Store Connect requests.

## Archive and validate

Sign into Xcode with a team enrolled in the Apple Developer Program and select the team under **Signing & Capabilities**. Register the bundle identifier with that team and confirm that it matches the App Store Connect app record. If the provisional identifier is unavailable, set your own identifier in both project configurations and create the App Store Connect record with that identifier. For each subsequent submission, use a build number that is higher than the prior upload.

Replace `YOUR_TEAM_ID` with your team ID, run from this directory, and keep the archive to retain the signed product and dSYM.

```sh
xcodebuild -project ManiaMatch.xcodeproj -scheme ManiaMatch \
  -configuration Release -destination 'generic/platform=iOS' \
  -archivePath "$PWD/build/ManiaMatch.xcarchive" \
  DEVELOPMENT_TEAM=YOUR_TEAM_ID archive
./verify-archive.sh "$PWD/build/ManiaMatch.xcarchive"
open "$PWD/build/ManiaMatch.xcarchive"
```

If Xcode needs to provision the app on your behalf, enable automatic signing in Xcode or rerun the archive command with `-allowProvisioningUpdates` after signing in. In **Window → Organizer → Archives**, select the archive and choose **Validate App**. Once validation succeeds, choose **Distribute App → App Store Connect** for the upload. The export command below is available if you need a signed `.ipa` for Transporter.

```sh
xcodebuild -exportArchive \
  -archivePath "$PWD/build/ManiaMatch.xcarchive" \
  -exportPath "$PWD/build/AppStore" \
  -exportOptionsPlist ExportOptions.plist
```

Use the actual release’s store information and answer the age rating, privacy, export compliance, and rights questions for the build you upload. Complete the offline checks on Apple hardware before submission. The project and resource files were checked on Linux. Xcode simulator, signing, archive, and App Store validation require a Mac and remain to be run.
