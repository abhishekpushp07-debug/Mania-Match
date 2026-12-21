# Release checks · Pop Rally 1.0.0 (6)

## Signed files

| Artifact | SHA-256 |
|---|---|
| Pop-Rally-1.0.0-upload.aab | 63f3a3c1bfd6ed00f34e539dcdae248e20c785077708149bf0b93f829ac43398 |
| Pop-Rally-1.0.0.apk | ae3fdeb201ace5b7af469bbdab880e3a0fa30ffac6b62c7dc86b8c396515b1d4 |

- Android bundletool 1.18.3 validated the bundle. Strict JAR verification used the owner upload certificate as trust anchor. All 13 non-signature entries matched it. The RSA 4096 upload certificate is self-signed, which is normal for an Android upload key. See UPLOAD-CERTIFICATE.txt for fingerprints.
- A clean extraction of Extras/Pop-Rally-1.0.0-Source.zip rebuilt the offline HTML and the unsigned AAB. All 13 payload files were byte-identical to the signed release.
- The universal direct-install APK and the three local base APK variants produced by bundletool passed APK signature verification for schemes v2 and v3 against that same certificate. All carried identical offline HTML. The bundletool default APK set estimates 761,014 to 761,510 compressed bytes. The Play download size can differ.
- The release manifest declares Android API 26 minimum, target and compile API 36, no permissions, one launcher activity, backups disabled and no debug flag. The app contains no native shared libraries. See manifest.xml and badging.txt.
- The compiler warns about three deprecated Android window methods for system bars and insets. See BUILD.txt. Check cutouts, rotation and system bars on recent Android devices.

## Game and graphics

- Node ran 149 tests. All passed, including Merge level solutions and Rush mechanics. The balance simulation is a bot with precise aim. Its results do not predict player success.
- Chromium tested the embedded game, touch, persistence, privacy, progression, sound controls and both level 100 endings. The test harness uses saved progression and simulated time for repeatable scenarios.
- Robolectric ran 10 activity tests on API 26 and 35. These are JVM tests. They do not run a physical Android WebView or the Play upload pipeline.
- The V5 media library passed 142 file digest and size checks. The 24 listing screenshots came from the exact HTML in the signed release using Chromium mobile viewports. Prepared save states show unlocked features. They contain no added advertising overlays.
- The Pop Rally privacy source was compared with the public GitHub file. GitHub Pages reported a successful build. This workspace's proxy blocked a direct request to the Pages domain. Confirm public access independently before submitting.

No production account, Play acceptance, app ID availability, device performance, age rating, licensing or legal compliance is certified by these local checks. Start with internal testing.
