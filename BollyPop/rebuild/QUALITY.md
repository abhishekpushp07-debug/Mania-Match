# BollyPop v13 · 80-point review

The target is 90/100 on each dimension. The starting 55/100 was one overall player rating. Tested means a local check ran for the behaviour described. Reviewed means a design inspection. Open means external evidence is still required. A passing check does not assign a player score.

## First play

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Intro skip | Tested | One tap opens the board with a fresh 20 seconds. | tools/clock_browser.py |
| Opening direction | Reviewed | The gold arrow points from Aamir Khan to the open square beside Lagaan. | public/match.mjs |
| First pair | Tested | The opening two taps clear two cards and score 10. | tools/browser.py |
| First big blast | Tested | Darr joins the turquoise family and unlocks Monsoon. | tools/showtime_browser.py |
| Help on demand | Tested | Help opens with the current family minimum. | tools/browser.py |
| Topic switching | Tested | A switch starts the selected topic and restores the other topic’s clock on return. | tools/clock_browser.py |
| Level choice | Tested | The chapter selector can jump directly to level 1,000. | tools/finale_browser.py |
| Discovery timing | Tested | A player can open Trivia mid-round and see collected facts again on the result. | tools/interactions.py |
| Reading the symbols | Reviewed | Help explains star, plus and dot. The feedback strip describes the selected tile. | public/match.mjs |
| First-time comprehension | Open | Watch new players find both opening moves and a power without coaching. | Playtest |

## Touch and movement

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Drag tracking | Tested | The dragged piece follows the cursor halfway and at the landing. | tools/portable_browser.py |
| Tap alternative | Tested | Two taps select and commit the move, including on the offline copy. | tools/showtime_browser.py |
| Axis choice | Tested | Diagonal input is resolved to a row or column. | test/drag.test.mjs |
| Short flicks | Tested | A quick flick from a tile stays local to that tile. | test/drag.test.mjs |
| Occupied cells | Tested | Two occupied tiles cannot trade places. | tools/browser.py |
| Long slides | Tested | A clear path can span multiple gaps for one move. | test/lanes.test.mjs |
| Whole-board movement | Tested | A swipe from a gap preserves order within each lane. | test/lanes.test.mjs |
| Input during gravity | Tested | A touch on a falling piece follows that piece when it lands. | tools/browser.py |
| Cancelled gesture | Tested | Interruption clears the drag ghost and active selection. | tools/browser.py |
| Physical touch latency | Open | Record finger-to-display latency and missed gestures on low and midrange phones. | Devices |

## Matching and fairness

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Preview accuracy | Tested | Predictions matched 10,926 legal stops, including 4,653 from stacks. | test/preview.test.mjs |
| First contact | Tested | An overshoot stops at the first colour contact. | test/drag.test.mjs |
| Side adjacency | Tested | An independent connectivity check excludes diagonal and row-wrap matches. | tools/match-playtest.mjs |
| Partial joins | Tested | Absorbed clues stay with the stack until the whole family joins. | test/lanes.test.mjs |
| Cascades | Tested | A power can count multiple matches while consuming one activation. | test/festival.test.mjs |
| Gravity | Tested | The indicated pull determines which lanes settle. | test/festival.test.mjs |
| Five lives | Tested | An exhausted move allowance costs one heart and refills the allowance. | tools/browser.py |
| Relief | Tested | A miss clears up to five related pieces for zero points. | test/match-miss.test.mjs |
| Detour recovery | Tested | The hint solver recovers after sampled off-route moves. | test/lanes.test.mjs |
| Perceived fairness | Open | Compare losses caused by confusing setups, timing pressure and intentional mistakes. | Playtest |

## Art and readability

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Wordmark | Reviewed | Pink and gold lettering with highlights replaces the small app-icon header. | public/index.html |
| Topic identity | Reviewed | Bollywood uses red, Politics light teal and Cricket royal blue. | public/splash.css |
| Glass and depth | Reviewed | Glossy pieces and recessed empty cells have distinct edges on the pink tray. | public/showtime.css |
| Answer shape | Reviewed | Round answers remain distinct from rounded-square clues. | public/showtime.css |
| Secondary symbols | Reviewed | A shared symbol identifies each family alongside colour. | public/match.mjs |
| Opening layout | Tested | Board and controls fit at 17 emulated sizes, including landscape. | tools/viewport_browser.py |
| Tile target size | Tested | Opening cells measured at least 40 CSS pixels on both axes at all 17 sizes. | tools/viewport_browser.py |
| Label overflow | Tested | 1,214 distinct labels were probed at four widths with no three-line overflow detected. | tools/viewport_browser.py |
| Background interaction | Tested | The animated droplet layer ignores input and is hidden from screen readers. | tools/petal.py |
| Inclusive readability | Open | Test small print, colour discrimination, TalkBack and VoiceOver with players. | Devices |

## Motion and sound

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Power response | Tested | On this host the median blocking time for the same Monsoon fell from 1,709 to 1,061 ms across five runs per build. | benchmarks/v11-feel.json |
| Result parity | Tested | Both versions ended that sequence at 690 points with the same five remaining labels. | tools/feel_browser.py |
| Burst cleanup | Tested | Finished effects and cancelled gestures leave no stale overlay. | tools/browser.py |
| Reduced motion | Tested | System motion preference stops ambient motion. | tools/petal.py |
| Combo feedback | Reviewed | Larger matches get a size label and consecutive events get combo text. | public/match.mjs |
| Sound activation | Tested | Effects wait for input and queued sounds stop on mute. | test/sound.test.mjs |
| Pitch cues | Tested | Step ticks rise with travel and rapid events are limited. | test/sound.test.mjs |
| Music loop | Tested | The eight-second instrumental starts once and stops on mute. | test/sound.test.mjs |
| Separate music control | Tested | The pause switch turns off the loop independently of the speaker setting. | tools/showtime_browser.py |
| Comfort over time | Open | Listen on speakers and headphones and check visual fatigue over a 15-minute session. | Playtest |

## Pace and replay

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Solvability | Tested | All 3,000 shipped deals solved and replayed in software. | benchmarks/v13-boards.json |
| Difficulty steps | Tested | Minimum family size rises at levels 21, 51 and 201. | tools/browser.py |
| Chapter finales | Tested | Every tenth board rotates gravity on successful turns. | test/festival.test.mjs |
| Gold tickets | Tested | A winning route met the optional target on all 3,000 boards. | benchmarks/v13-boards.json |
| Timer fairness | Tested | The solo clock pauses for the pause panel, help, map, trivia and hidden time. | tools/clock_browser.py |
| Grade boundaries | Tested | Timed final moves around 12, 15, 18 and 20 seconds landed in the expected grade. | tools/clock_browser.py |
| Result choices | Tested | A normal win offers Next. A timeout or a level 1,000 win offers Restart. | tools/finale_browser.py |
| Daily streak | Tested | Three distinct clears count once. Replays and missed days follow calendar rules. | test/daily.test.mjs |
| Personal record | Tested | The map retained the fastest time across slower replays and reloads. | tools/clock_browser.py |
| Human difficulty curve | Open | Measure actual retries, abandonment and completion times around the tier changes. | Playtest |

## Offline play

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Direct start | Tested | Both the web and portable builds start with the solo board. | tools/showtime_browser.py |
| Old invitations | Tested | A saved server address and a friend URL cannot open a lobby. | tools/showtime_browser.py |
| Local victory | Tested | Winning earns stars and stores the score without a server. | tools/browser.py |
| Reconnection | Tested | Going back online sends no result requests. | tools/browser.py |
| Native navigation | Tested | The Android client rejects an explicit invitation link. | android/test/MainActivityTest.java |
| Static preview | Tested | Both historical API routes return 404. | test/solo.test.mjs |
| Local database | Tested | The static preview creates no database. | test/solo.test.mjs |
| Network calls | Tested | The game modules include no remote API calls. | test/solo.test.mjs |
| Offline reload | Tested | A saved win survives a reload with the browser offline. | tools/browser.py |
| Airplane mode | Open | Play the installed game on real Android and iPhone devices without a connection. | Devices |

## Reliability and launch

| Parameter | Status | Evidence or next check | Source |
| --- | --- | --- | --- |
| Save migration | Tested | An archived 280-move win stayed on the device after reconnection. | tools/browser.py |
| Win recovery | Tested | A reload restored three stars and the final score. | tools/browser.py |
| Clock recovery | Tested | The saved timer resumes after a reload. | tools/clock_browser.py |
| Complete campaign | Tested | All 3,000 levels were solved and replayed. | benchmarks/v13-boards.json |
| Portable isolation | Tested | The bundled game completed offline with no external asset or results requests. | tools/portable_browser.py |
| Android package | Tested | The APK and signed upload bundle contain the same game as the standalone HTML. | android/bundle/verify.py |
| Native release | Open | Install on physical Android devices and archive, sign and test on iPhone with Xcode. | Devices |
| Trivia accuracy | Open | Verify all 1,125 captions against independent sources before publishing. | Editorial |
| Rights and privacy | Open | Complete rights review, support details, privacy disclosures and store review. | Publisher |
| Upgrade testing | Open | Install over a previous release on a real device and verify old progress. | Devices |
