# BollyPop

An offline-first colour puzzle about Bollywood, cricket and Indian politics. The 5×5 board uses glass tiles with a different colour and symbol for each family. There are 1,000 playable levels per topic. The browser, standalone HTML and Android playtest use the same rules.

## Version 0.14.0 · build 15

This build carries the Dew preview into the regular BollyPop app. The translucent board, round answers and soft square clues use the earlier glass shapes. A drag follows the finger through an open lane and meets resistance at the first contact or blocker. Short slides settle back without spending a move. Tapping still shows the full set of landing hints. Long chains keep the original animation timing. On phones the gravity and ticket indicators sit below the board.

See the [80-point review](rebuild/QUALITY.md) and [local verification](rebuild/VERIFICATION.md) for the scope of each check. The target is a player rating of 90/100 in each area. The game uses the bundled [Fredoka font and licence](rebuild/public/OFL.txt).

BollyPop is the new display name for Mania Match. The Android and iOS IDs and local storage prefixes are unchanged for updates. Portrait, landscape and launcher artwork are adaptations of the supplied designs. The splash can be skipped with a tap. The topic colours are blood red for Bollywood, light teal for Politics and royal blue for Cricket.

Solo play starts with the first board action or hint. You get 20 seconds of active play. Automatic animations, dialogs and background time do not consume this budget. Finish in under 12 seconds for Brilliant, under 15 for Very good, under 18 for Good or by 20 for Okay. There is no automatic overtime. Five lives earn three stars. A win advances with Play next level. Losses and the final level offer Restart. Choose your current completed level in Map to replay for a missed gold ticket.

Each level has a bonus goal. Gravity can pull sideways or upwards and rotates after a successful move in every tenth level. The dealer picks boards by measuring playable routes with and without powers. Chapters have an easier opening after a finale. See [gameplay and difficulty](rebuild/DESIGN.md) for measured counts.

Select a tile to preview the first contact. A gold star clears the whole colour. A plus joins part of the group. A dot moves the tile through the gap. Tap the solo timer to pause or change the original instrumental loop. The speaker mutes both music and effects. Clear three distinct boards in one day to start a daily streak. Map shows today's progress and the current level's best time.

## Offline play

BollyPop v14 is a solo game. Open the single HTML file or install the Android playtest APK. The phone builds include all puzzles, artwork, sound and trivia. No account or internet connection is required. Saves and scores stay on this device. Keep the installation and browser storage if you want to preserve progress.

The baby-pink glass theme covers the play surface, level map, hints and trivia. Ambient droplets stop moving when the system requests reduced motion. The [four-phase release plan](RELEASE-PLAN.md) tracks the remaining work. See the [local release checks](rebuild/VERIFICATION.md) for scope and limits.

Each colour includes the answer. The smallest group has two labels on levels 1–20, three on 21–50, four on 51–200 and five on 201–1,000. A stack carries its labels until the whole colour connects. A five-film group with an actor still counts as six.

See the [store checklist](rebuild/store/RELEASE.md), [Play App Bundle build](rebuild/android/bundle/README.md) and [iPhone Xcode instructions](rebuild/ios/README.md). Both store projects use the proposed identifier com.abhishekpushp.maniamatch. Signing credentials are held outside this repository. A new checkout needs to export the game before the native builds.

## Start playing

For the optional source preview, use Node.js 24 and run `npm start` from the repository root. Open [localhost:3000](http://localhost:3000/). The preview serves static files and opens no database. The browser caches the files after the first visit.

1. In Bollywood Level 1, **drag Aamir Khan left into the empty space**. He lands next to Lagaan. Watch the pair clear.
2. Bring **Darr down** into the gap alongside the turquoise films. Swades, DDLJ, Chak De! India, My Name Is Khan, Darr and SRK all join for Monsoon.
3. Tap the power to watch up to three colours come together. Waves move pieces along the same open paths you can use.
4. Clear all the colours. Your discoveries stay behind **Trivia** until the result card shows a featured fact.

Slide a tile along a clear row or column. A drag stops at the first match or obstacle, even if your finger keeps going. Any distance counts as one move. To use taps, select the tile and then a glowing space. Swipe from a gap to shift the whole board. The arrow keys move focus, Enter or Space selects, Shift with an arrow slides the board, and Escape cancels.

Tap the bulb for a legal move, the circular arrow to replay the same layout, and **Map** to visit any level. Sound starts on the first gameplay gesture for a new installation. Tap the speaker to change the saved preference.

**Try a partial merge.** In a fresh Bollywood opener, slide Swades left. A partial match becomes one movable glowing tile. The stack carries each label until its entire colour connects. Only the complete family can clear and earn a power.

You have five lives. Each merge or clear restores the move allowance. Running out costs a life and removes up to five related tiles without points, preserving a playable family when possible. See [gameplay and difficulty](rebuild/DESIGN.md) for details.

The gap-based game keeps earlier stars and personal bests. An unfinished V6 board through level 20 can continue. From 21 onward the new layouts start fresh and the earlier boards stay in their former save slots. Older queued web wins still replay under their own rules.

## Verify and build

Run from `rebuild/` with Node 24, Python 3.10+ and Chromium installed.

```sh
python3 -m pip install -r tools/requirements.txt
npm run check
npm run playtest:match
```

[Verification](rebuild/VERIFICATION.md) describes the checks and limits. [Android and portable build](rebuild/android/README.md) covers the debug-signed APK. With esbuild on PATH, `node tools/export.mjs` makes `.local/Mania-Match.html`. Use `python3 tools/portable_browser.py` to test its contents.

The [v12 archive](https://github.com/abhishekpushp07-debug/Mania-Match/tree/bollypop-v12-aws) contains the previous multiplayer release. V14 has no lobby or score uploads. Historical server adapters and replay tests remain outside the game bundle.

## Printed bank and local checks

The [local data copy](data/README.md) has 23,084 reconstructed typed pairs and 3,000 guide deals. The IDs and level assignments were regenerated. Keep this review material separate from the active catalogue until its content passes independent checks. The [schema report](docs/proof/P008.24.md) and [lookup timings](docs/proof/P009.24.md) are reproducible locally. Original facts and permissions remain under review.

Use Node 24 and Python 3.10 or newer. Run `npm ci` in the repository root before these checks.

```sh
node tools/check-data.ts
node tools/verify-campaigns.mjs
node tools/measure-truth.mjs
python3 -m unittest discover -s tools/printed
```

The campaigns command checks the original guide and the playable colour game separately. Use `tools/rebuild.sh` after a printed source change and compare the generated files in Git. The tool stages both outputs before installation. Use `tools/rebuild.sh data/printed_records.csv /path/to/empty/folder` for an isolated trial.

## Original plan and provenance

- [Tracker](docs/tracker.csv) contains all 3,750 original pocket descriptions. Run `python3 rebuild/tools/verify_tracker.py` to verify the plan hash and linked local evidence. A board, source row, solved game or HTTP request earns no pocket credit.
- Source materials recovered from the supplied GitHub commit are kept separately under `Mania-Match-GitHub-fdb39f4`. The companion `Mania-Match-reference` directory contains the reconstructed guide listings, printed bank, plan, receipts and review. See [evidence](rebuild/EVIDENCE.md).
- This playable adaptation uses selected facts from the printed book. Its levels are newly generated. The original Game Kit and live spreadsheet have not been reconciled. The owner’s later spatial colour rule and five-tile relief supersede older gameplay instructions. Original tracker text stays intact.
- Historical Link replay support lives in `rebuild/legacy`. Earlier playtests are preserved in Git. The current game has one colour mechanic across all three topics.

## Hourly checks

From `rebuild/` on an awake Linux host with the test tools, flock and timeout installed, run the following once.

```sh
mkdir -p .local
nohup bash tools/hourly.sh >.local/hourly-worker.log 2>&1 </dev/null &
```

A lock prevents duplicate workers. The worker runs a check immediately and hourly after that. See `.local/hourly.log` for outcomes and `.local/checks/` for logs. A recovery run is recorded separately from scheduled runs. Cloud sleep can suspend checks. The [hourly workflow](.github/workflows/hourly.yml) only runs remotely if installed on a default branch with Actions enabled.
