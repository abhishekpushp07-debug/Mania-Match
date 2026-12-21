# BollyPop 0.14.0 · build 15

The web export matched the Dew playtest byte for byte. The offline HTML, playtest APK, signed Android App Bundle and iOS project embed this same game. The release Android package is `com.abhishekpushp.maniamatch`. Its upload certificate matched v13. The activity class retains its old Java namespace. The standalone test APK uses a separate application ID, `in.maniamatch.playtest`.

- The Java signature verifier and bundletool accepted the signed bundle. An APK generated from the unsigned bundle passed the universal test with the local test key. The release manifest targets API 36, requires API 26 and requests no permissions.
- 56 workspace tests, 142 game tests, nine Python tests and 12 Android JVM tests passed, along with type checking, lint and formatting.
- The [campaign solver](benchmarks/v14-boards.json) cleared and replayed 1,000 levels per topic, including all optional gold ticket goals. This measures solvability in software. Human balance and factual accuracy remain open.
- Chromium exercised the game at 17 viewport sizes. All 1,214 labels fit the three-line test at four reference widths. The opening board was 360 CSS pixels wide at 390 × 844. Both tile shapes stayed within 0.25 CSS pixels of simulated touch at the sampled positions in clear lanes. Reversals, short releases, cancellations, contact stops and the full Monsoon pull passed. The two starting moves and power yielded 690 points.
- The APK asset completed a round, opened trivia, restored progress and changed topics in an isolated browser without making any external requests. The 20-second boundary, offline progress, final level, pause, sound and solo-only interface passed their browser checks. Managed Chromium blocked file URL navigation. The HTML bytes were tested using isolated browser responses.

Physical phone tests, an update from a Play-delivered version, Play Console validation, editorial and rights review, and iOS compilation and signing remain pending. The Android compilation produced warnings about deprecated window APIs. Two Android API levels passed the activity tests in Robolectric.

Run the workspace checks from the source root with `npm test`. For the additional release checks use the commands below under `rebuild/` with esbuild on PATH and Playwright with Chromium installed.

```sh
node tools/export.mjs
PORTABLE=1 npm run test:ui
python3 tools/dew_browser.py
python3 tools/portable_browser.py
node tools/match-playtest.mjs
python3 store/capture.py
```

See [Android packaging](android/bundle/README.md) and [Play Console handoff](store/PLAY-CONSOLE.md). Earlier reports follow.

## BollyPop 0.13.0 · build 14

The single HTML file, Android playtest APK, signed Android App Bundle and iOS project embed the same solo game. There is no player sign-in, invitation handling, results sync or online lobby. A stale invitation and a saved server address are ignored. An old queued win remains on the device. The optional static preview returns 404 on both historical API routes and creates no SQLite databases.

Validation included 56 workspace tests, 140 game Node tests, nine Python tests, twelve Android JVM tests, type checking, lint and formatting. The [v13 solver report](benchmarks/v13-boards.json) covers 3,000 levels and their bonus tickets. These simulations do not establish human difficulty or verify trivia accuracy.

Chromium checks included 17 screen sizes, 1,214 labels at four widths, touch and mouse play, the 20-second timer, saved wins, offline reloads, old invitations, next-level navigation and the final level. Managed Chromium blocked file URL navigation. The portable and APK assets were played using isolated responses. Physical phones, Xcode compilation and release review still need independent verification.

Run `npm test` at the repository root. From `rebuild/` with esbuild on PATH, run the following.

```sh
node tools/export.mjs
PORTABLE=1 npm run test:ui
python3 tools/portable_browser.py
node tools/match-playtest.mjs
```

The sections below describe previous versions. Use the corresponding archived branches to reproduce historical tests.

## BollyPop 0.12.0 · build 13

The 56 workspace and 138 game Node tests passed, along with type checking, lint, formatting, nine Python tests and twelve Android JVM tests. The signed upload bundle, test APK, portable document and Xcode project contain the same offline game.

The web lobby asks only for a friend code. The portable and native solo builds hide the online action until a deployment address is supplied at build time. The [v12 AWS kit](https://github.com/abhishekpushp07-debug/Mania-Match/tree/bollypop-v12-aws/BollyPop-AWS) includes an automatic HTTPS session check and generates a connected portable copy. The handoff test routed a test origin to a local game and checked that the previous player-entered address was ignored.

At 360 × 640 the web board now measures 333 CSS pixels across, up from 305 in v11 and 331 in v10. The layout test checks opening boards at 17 sizes, minimum phone board widths, the live action and 1,214 labels at four widths. These are emulated Chromium viewports.

Three isolated Chromium profiles exercised invitations, legal moves, results, reconnection, rematches, random pairing and blocks on the local Node service and against the Lambda handler with a local DynamoDB emulator. The AWS CLI packaged the Lambda directory against local emulated S3. Both the source and packaged CloudFormation templates passed cfn-lint for Mumbai. No AWS resources or public URL were created. CloudFront, AWS IAM, live traffic limits, real devices, store approval and capacity for a million players are unverified.

Run `npm test` from the repository root. In `rebuild/`, put esbuild on PATH and run the following.

```sh
node tools/export.mjs
PORTABLE=1 npm run test:ui
python3 tools/aws-kit.py
python3 tools/aws_browser.py
```

## BollyPop 0.11.0 · build 12

[80-point review](QUALITY.md) · [Campaign results](benchmarks/v11-boards.json) · [Control timing](benchmarks/v11-feel.json) · [Score submissions](benchmarks/v11-replays.json)

The campaign checker solved and replayed all 3,000 deals and found a route to each ticket. The preview test compared 10,926 legal stops against the first actual contact across 36 levels, including 4,653 moves from packed tiles. It checks that prediction leaves state untouched.

The median wait from triggering Monsoon until the board accepted direct input fell from 1,709 to 1,061 ms in headless Chromium with full motion. Both versions finished the sequence on 690 points and the same five labels. Five samples per version used the same computer and a simulated 390 × 844 viewport. This measures one power sequence. Frame rates, finger latency, difficulty and player satisfaction on phones are unmeasured.

The repository passed 56 workspace and 135 rebuild Node tests, type checking, lint, formatting and nine Python checks. The UI checks include 17 opening screen sizes, label probes at four widths, interrupted drags, Web Audio controls, clock boundaries, stored progress, two-player handoffs, live races, reconnects, rematches and a level 1,000 clear. The label probe checks layout overflow of the 1,214 distinct game labels. Some catalogue labels already use abbreviations. Appearance, accessibility and legibility need human review.

Twelve Android JVM tests passed. Chromium played both the portable document and the APK's embedded HTML over isolated responses. Managed Chromium blocked direct file navigation. The upload AAB is signed with the previous upload key. The portable game bytes match the APK, signed AAB and Xcode game resource. Xcode compilation, store review and physical phone testing remain open.

A local HTTP service verified 3,000 submitted wins with up to 64 concurrent requests. This measures solo result submissions. Public hosting and one million concurrent players still require production deployment and load testing.

Run `npm test` at the repository root. In rebuild, put esbuild on PATH and run the following.

```sh
node tools/export.mjs
PORTABLE=1 npm run test:ui
python3 tools/portable_browser.py
node tools/match-playtest.mjs
node tools/match-load.mjs --players=3000
BASELINE=/path/to/BollyPop-v10.html python3 tools/feel_browser.py
python3 tools/quality_review.py review.html /path/to/v10-board.png /path/to/v11-board.png
```

## BollyPop 0.10.0 · build 11

The [campaign report](benchmarks/v10-boards.json) checks 3,000 boards with the original hint and again with powers. Each level has a verified winning route for its ticket. Simulated routes do not measure human completion under the timer.

Run `npm test` from the repository root and `npm run test:ui` from rebuild. The clock suite checks paused dialogs, per-topic saves, hidden time, the final move at 20 seconds and expiry. The browser suite covers mobile drags, offline replay, the last level and result actions. The arena suite uses independent browser contexts, an actual HTTP server, friend codes, challenge acceptance, server scoring, reconnects, stranger pairing and blocking. Run `node tools/match-load.mjs --players=3000` for solo score submission checks. It exercises 64 parallel requests and does not measure live player capacity.

Android verification covers the embedded HTML, debug signature and release bundle. Robolectric tests use APIs 26 and 35. Chromium ran the actual desktop, mobile and APK game bytes over isolated HTTP. Direct file navigation is disabled by the managed Chromium policy. Hardware, public hosting, iOS compilation, content review and store submissions remain open.

## Prior builds

# Playtest verification · 0.9.0 · build 10

## Timed rounds

The [build 10 check log](benchmarks/v9-release.txt) covers the web game and portable export. The desktop browser policy blocked direct file navigation. Chromium loaded the exported bytes using an isolated local response. The APK and iOS resource contain the same HTML. The signed AAB passed bundle validation and signature verification using the previous upload certificate. Xcode compilation, device tests and human timing trials remain open.

The root check passed 56 workspace tests, 121 rebuild tests, nine Python tests and the browser checks. Type checking and lint passed. Ten Android JVM checks passed. To exercise both versions of the timer, export the HTML and run `PORTABLE=1 python3 tools/clock_browser.py` in rebuild.

The controlled clock test finishes a real board through the last move at 59.999, 60, 69.999, 70, 79.999, 80 and 90 seconds. All four grades survive a reload. Waiting beyond 90 seconds blocks the board and shows Try again. The test also covers help, trivia, map, page hide, topic switching, restart and a pre-timer win. Stars still reflect lives.

A separate offline exercise disconnected Chromium after loading each portable game. Mania Match completed and saved a nine-move win. Pop Rally V2 scored a double merge and a basket catch. Neither exercise opened a WebSocket or requested an external resource.

[Three thousand completed games](benchmarks/v9-replays.json) were submitted to one local SQLite-backed web service at up to 64 concurrent requests. The server validates board moves and scores. Speed grades are local feedback and carry no claim of server verification. The capacity limits in [CAPACITY.md](CAPACITY.md) still apply.

## Earlier evidence for 0.8.0 · build 9

All results here are local. The playtest was checked on Linux with Node.js 24.22.3, Python, Chromium and an Android JVM test environment.

## Baby-pink glass update

The [build 9 check log](benchmarks/v8-release.txt) includes hashes of the delivered files. The V8 release carries the V7 board rules and save format unchanged. The combined campaign run solved both the archived guide deals and the 3,000 current colour levels. The theme test exercised 320 × 568, 390 × 844 and 1366 × 768 in Chromium. It checks all 25 cells, horizontal fit, the surface colour, the click-through background and toggling Reduced Motion. The level map, trivia panel, first board and a 5+ board were inspected visually. These sizes are browser viewports.

The Android 8.0 theme uses plum behind the navigation icons. Android 8.1 and later use the light navigation option with pink. The Android compiler still warns about three window APIs used for backward compatibility. The JVM run on API 26 and 35 checked system bar theme values and the background. The AAB was signed with the same upload certificate as build 8. The server is excluded from the offline exports.

## What was exercised

| Check | Result | Scope |
| --- | ---: | --- |
| Node tests | 117 passed | Colour geometry, powers, stars, relief, content references, legacy replay, storage, service and retries |
| Python tests | 9 passed | Tracker integrity, editorial export and foundation checks |
| [V7 rule set retained in V8](benchmarks/v7-boards.json) | 3,000 solved and replayed | 1,000 distinct label sets per topic. Verified clear paths and independent checks on side connectivity and label conservation before every merge and full blast |
| [V8 score submissions](benchmarks/v8-replays.json) | 3,000 rows verified | Local HTTP to one temporary SQLite database, up to 64 in flight. Half of the client paths use powers when available |
| [Earlier V6 mixed load](benchmarks/v6-load.txt) | 6,300 requests, zero errors | Asset GETs, completed games, extra retry checks |
| [Earlier V6 virtual player rehearsal](benchmarks/v6-sessions-1m.json) | 1,000,000 results checked | Shared client timelines, 96 local HTTP requests at peak, three independent SQLite shards |
| Android JVM | 10 passed | System bar colours, Activity and WebView lifecycle in Robolectric for APIs 26 and 35 |

All 3,000 campaign deals solved with five lives and replayed identically. Mean move counts across successive quarters were 14.57, 16.19, 17.37 and 19.08, averaging all three topics. That measures the route the hint solver took. Individual levels vary and actual players may find different routes.

## Store candidates

- All three topics use the 2+, 3+, 4+ and 5+ tiers. Chromium exercised the transitions at 20/21, 50/51 and 200/201 as well as level 1,000. The rules, map and board announce the new minimum. Older results use their original catalogues. Saved scores persist.
- Android uses the proposed application ID com.abhishekpushp.maniamatch, target 36 and minimum 26. Google bundletool 1.18.3 validated the AAB and generated a universal test APK. The signed AAB passed JDK signature verification and bundletool validation. Its offline HTML matched the test APK, portable export and iOS resource. The upload key is separate from the distribution key Play will use.
- The iOS project contains a shared Xcode scheme, an opaque 1024-pixel icon, a WebKit app with local progress and a privacy manifest. The iOS artifact is source. The Linux checks cannot establish that it compiles or installs on Apple hardware.
- The four store screenshots were rendered with mobile Chromium at 360 × 640 CSS pixels and 3× density. The 1024 × 500 graphic uses the actual opening board. Check final builds on devices before submitting. See [store handoff](store/RELEASE.md).
- The 3,000 HTTP verifications are a local V8 replay test. The larger V6 run used different game content. Neither establishes live capacity.

## Long games and reconnects

A complete family can take many moves to assemble. Each contact refills the allowance. The former 256-move submission check silently dropped some valid wins. A [fixed sequence](tools/long-win.mjs) on the archived V6 Politics 65 board reaches 280 legal moves with all five lives. The [service tests](test/long-win.test.mjs) cover legal and unfinished runs, extra moves after victory, and the older replay caps.

The mobile Chromium test restores the first 279 moves, finishes with a touch while offline, reloads, reconnects and checks the saved result in SQLite. It verifies 1,490 points, three stars, one row and an empty queue. The current web client and service use the same 1,024-move limit as local replay. Older local wins that the previous version never queued are not automatically backfilled. APK and standalone HTML remain local.

## Interface checks

- Chromium checks dragging and tapping into open squares, rejecting occupied targets, clipping a long drag at a blocker, touch cancellation, shift-arrow movement and swiping from a gap. Map provides level navigation. There is no row of direction arrows.
- The first two Bollywood slides unlock Monsoon. The winning result opens all 13 facts. A message observer verifies the first fact stays off the gameplay bar.
- Normal-speed checks follow moving tiles, cancel pending input, switch levels during a cascade and check particle effects while input is live. Three mobile viewport sizes reproduced an extra tap through the Next level overlay. Using click for the transition fixed all three.
- The result service accepts legal gap moves under version 4. Tests reject mixing older deals into version 4, crossing a blocker, entering an occupied cell and submitting unsupported versions. Archived engines verify earlier transcripts.
- The web run reloads offline, restores a partially completed board, wins offline and checks the queued score against the local database on reconnection. It exercises all three topics and level 1,000.
- The offline export passes mouse and touch replay with no outside requests or score queue. Chromium policy blocks direct file navigation here. The bytes were served as a single isolated document for the check.
- The APK contains the exact exported HTML. The asset passed the Chromium playthrough at the app's storage origin, including relaunch, sound setting and restored stars. The Android build verified signatures, resource alignment and zero requested permissions. Java reported three deprecated Android API uses. See [Android instructions](android/README.md) for the reproducible build and remaining handset checks.

## Limits

The game uses 1,125 distinct trivia captions referencing 905 printed records. Source references show where the material came from. Independent two-source fact review, legal review, real Android and Apple hardware, Apple compilation and signing and a geographically distributed production load test remain open. The separate Game Kit is absent. The [capacity report](CAPACITY.md) records what one million local virtual players means and the remaining gap.

Run `npm run check` in this directory. The original-record cross-check needs the sibling reference folder. It is explicitly skipped in a source-only checkout. The APK browser test runs when a local APK is present. Rebuild the APK after interface changes.
