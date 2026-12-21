# Pop Rally · Sky Carnival

Open **Pop-Rally-v5.html** in a current mobile or desktop browser. The file includes the game, art, music generator and font. On Android, **Pop-Rally-v5.apk** is an offline playtest build for Android 8 or later with a current Android System WebView. Both start at the same menu. No network access, sign-in or purchases are required.

## Rush

Tap the large orange Rush button. Touch the field to start, then slide anywhere to steer the basket. The yellow arrow points to the next catch. The gold ring marks its landing spot. The rim lights up green when the basket is in position. Tennis balls arc, balloons drift and the first target lands in the middle. Keep a finger on the screen or tap a new position for each catch.

Each level has its own opening route. Keep a rally going to multiply regular catch points. Your 5th, 10th and 15th manual catches raise the multiplier to ×2, ×3 and ×4. A lost heart resets the streak. Automatic catches keep the current multiplier but cannot grow the streak. A gold ×2 pickup stacks with the multiplier.

You have **five hearts** per run. Each missed ball or balloon costs one, including missed powers. An unshielded bomb or purple decoy also costs a heart. A bomb blasts the basket into pieces. You can still steer as the basket springs back before the next catch. With no hearts left, the basket stays broken. Avoid anything marked with a red ×. Let it pass and move to the next ring. Zero hearts ends the round. Finishing with five hearts earns three stars, three or four earns two and one or two earns one.

| First level | What to look for |
| --- | --- |
| 1 | The seventh target is a lightning balloon. It activates a shield and automatic catches for **4 seconds**. Up to 30 bonus balloons give 30 points each. Only regular catches advance the goal. Steer clear of bombs even during auto-catch. |
| 1 | Four centre catches in a row activate a wider magnetic catch for 3.2 seconds. Catching the same colour twice adds 50 points. |
| 4 | Fused bombs fall towards the previous catch. Move away after the catch. |
| 11 | The blue shield lasts **4 seconds** and blocks one bomb or decoy. The countdown ring shows how long you have left. Missed targets still cost a heart. |
| 21 | Purple spiked decoys share the red × warning with bombs. Regular purple characters are safe. |
| 31 | Wind pushes some balloons sideways. Trust the landing rings. |
| 41 | The gold ×2 doubles catch points for the next eight seconds. |
| 51–100 | Quick triples, changing rhythms and wider crossings join the mix. Every tenth level adds five extra catches. The final Rush goal is 61. |

A bomb or decoy caught during either shield shatters the shield immediately and saves your heart. Auto-catch and any remaining bonus balloons end at the same time. Dodging a hazard leaves the shield intact. Lightning is available once per round. The powers use active playing time and freeze on pause. After resuming Rush, touch the field again when ready.

## Merge

Drag the pink kitten from the upper left over the leftmost pink kitten in the jar and let go. The new blue character touches its neighbour, so you get two merges for 50 points. You can also tap a choice, then tap in the jar to drop. The dotted path predicts the first contact. A green check mark shows a matching first contact in the current arrangement. A moving target may shift before the drop reaches it. Pieces can roll after they land.

Match colours even when one piece is a balloon and the other a tennis ball. The path goes from pink to blue, mint, orange, purple, red and gold. Two gold pieces burst. Goals include reaching a specific colour or higher and bursting gold pairs. Stay within the drop budget. A pile above the red line for 1.7 seconds ends the round. Undo restores the last shot up to three times per round.

From level 13, three or more merges on one shot return one drop, up to twice per round. Double drops missions begin at level 16 and reward two or more merges on the same shot with one unit of progress. Let a chain finish before the next launch. Using up to 72% of the original drop budget earns three stars and up to 90% earns two.

## Levels and saves

Tap **Levels** and scroll through a single list from 1 to 100. Rush and Merge have independent progress. Only level 1 starts open in each. Win once with any star rating to unlock the next level. Replaying or losing a level keeps your earlier wins. The home buttons resume the first unfinished level or let you replay level 100 when all are complete. The star counter covers both modes, up to 600 stars. A win at level 100 opens the Champion screen.

Open **Baskets** to equip the Picnic basket or unlock Berry, Lagoon, Citrus, Cosmic and Royal at 1, 6, 18, 48 and 100 total stars. The star total uses the best rating for each level in both modes. Baskets have the same hit area. Your choice stays saved between sessions.

Records and audio preferences stay in local storage when available. The game imports version 4, 3 or 2 records when the same storage is accessible. If an old save skips levels, the later scores and stars stay saved. Win the missing levels to reopen the path. A previous win counts once you reach it. Update the Android app in place to keep its data. Browsers may keep separate records per local file. Clearing storage or uninstalling deletes progress. There is no cloud save, account or online leaderboard.

Keyboard controls include Enter to start Rush from the home screen, Left and Right to aim or move the basket, Up or Down to switch, Space to drop, U to undo and Escape to pause. Sound effects start enabled. Tap the musical note to turn on the original loop. Reduced motion follows your system preference.

## Rebuild

Use Node.js 22 or newer and npm from the directory containing this file. The build creates the standalone HTML in the parent directory. The bundled file can run directly from disk.

```sh
npm ci
npm run build
npm test
```

For automatic browser checks install Chromium and Python Playwright. The test picks the chromium executable from PATH or uses Playwright's installed browser.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
npm run browser
```

For the Android playtest build use Linux x86-64, a JDK 17 or later, Maven, curl, Python 3, unzip and zip. The fetch script checks the tool downloads against the pinned digests. The build creates a local disposable debug signer if needed. Keep .local out of source control.

```sh
bash android/fetch-tools.sh --test
npm run android
bash android/test/run.sh
```

The generated APK is .local/Pop-Rally-v5-playtest.apk under package in.poprally.playtest, version 0.5.0, code 5. The debug signer is local to each build machine. A different key cannot update an existing install. Uninstalling a test build clears its data.

## Art, audio and testing

Run the following from the source folder after installing npm packages and Playwright. The asset exporter writes a sibling directory named Pop-Rally-v5-Assets. Open its index.html to search the media library. You can use the provided gallery without installing any build tools.

```sh
python3 export-assets.py
python3 verify-assets.py
node balance.mjs
```

The originals directory contains the full PNG sky and title. The renderer also uses WebP versions to keep the game small. The asset gallery includes 70 character poses, six baskets, items, effects, 12 animation sheets, icon files, a music loop, 16 sound cues and the Fredoka license. The sound generator uses noise, so another export can have different WAV checksums. See [QUALITY-80.md](QUALITY-80.md) for coverage and limitations.

## Source guide

- app.mjs handles the frame loop, pointer input, keyboard and score feedback. menus.mjs handles navigation and records.
- pit.mjs simulates contact and growth at 120 steps per second. relay.mjs owns Merge goals, dealing, scoring and undo. demo.mjs supplies the automated player.
- rush.mjs schedules flights and handles catches, misses and powers. tour.mjs defines the progression rules and level tips.
- cast.mjs draws the seven characters. basket.mjs and paint.mjs draw the stage and controls. carnival.mjs animates the basket, shield, catches and merges. juice.mjs generates particles, sounds and music.
- sky.webp and title.webp are original AI-generated art for this game. The Fredoka font license is in OFL.txt and the HTML. android/icon.py renders the launcher icon using the game's own character code.
- CHECKS.txt records automated checks. Robolectric exercises the Android shell. Browser tests use Chromium. Physical device playability, human difficulty balance and store release readiness still need validation.
