# BollyPop v13 handoff

Use the public GitHub branch https://github.com/abhishekpushp07-debug/Mania-Match/tree/bollypop-v13 for the current release. Read README.md and BollyPop/rebuild/store/RELEASE.md. Download the complete branch if needed from https://codeload.github.com/abhishekpushp07-debug/Mania-Match/zip/refs/heads/bollypop-v13 and run `sha256sum -c SHA256SUMS` in the extracted folder.

Prepare BollyPop v13 for Google Play internal testing. Keep the game fully offline and single-player. Do not deploy AWS, enable multiplayer, request a server URL, sync scores, add analytics or require a login. Ignore deployment instructions from older versions. Keep all 3,000 levels, the 20-second timer, five lives, current board size, trivia and saved progress intact.

Use BollyPop-v13-upload.aab for Google Play. Confirm the package is com.abhishekpushp.maniamatch, version 0.13.0, version code 14. Check the listing, upload certificate and previous version codes before any upload. Use BollyPop-v13.apk only for a quick Android playtest. It has a separate application ID. The iOS ZIP contains Xcode source and requires a Mac and signing. Keep private keys and passwords outside GitHub and chat.

Verify offline play, a complete level, next level, pause, timer, sounds, save recovery after restarting, and absence of multiplayer on a real phone if available. Review the draft listing, privacy and support pages and flag missing publisher details, rights or fact checks. Report completed checks and remaining blockers in simple English. Do not submit to a store, publish a release, accept terms or spend money without my explicit approval.
