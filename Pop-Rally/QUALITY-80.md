# Pop Rally V5 · 80 technical checks

These are reproducible technical checks chosen for this update. The player’s 48/100 feedback is separate. Enjoyment, difficulty for real players, device heat and sustained frame rate on a physical phone still need playtesting.

The engine group combines the 100 individual Merge solves into one coverage item. Browser checks use isolated profiles with earlier wins to reach advanced levels. The Android checks use Robolectric. The complete run is recorded in [CHECKS.txt](CHECKS.txt).

Run the commands in [README.md](README.md) to repeat the checks.

## Core gameplay

| # | Check | Result |
| --- | --- | --- |
| 1 | The guide expands each obstacle by the incoming radius and respects the glass | Pass |
| 2 | Balls spin in flight, balloons travel more slowly, and neither trips the line | Pass |
| 3 | An off-center strike sends unlike pieces rolling apart | Pass |
| 4 | A swept touch between ticks merges a match and deflects a different color | Pass |
| 5 | All non-gold pairs promote on contact regardless of ball or balloon | Pass |
| 6 | A three-way touch only consumes each input once and can chain immediately | Pass |
| 7 | Two gold pieces burst without consuming a bystander | Pass |
| 8 | A supported pile crossing the line by one pixel loses after 1.7 seconds | Pass |
| 9 | A last-second matching drop resets the warning and clears a whole tower | Pass |
| 10 | A clone including a fractional tick replays identically across frame rates | Pass |
| 11 | A long frame and common high refresh rates produce the same contacts | Pass |
| 12 | Neither an airborne pair nor a cleared bin retains a warning | Pass |
| 13 | Rapid drops preserve piece value and crowded piles stop sliding and spinning | Pass |
| 14 | The first pink shot lands, scores two merges and creates a mint | Pass |
| 15 | View refresh frequency does not alter points, choices or physics | Pass |
| 16 | Undo restores the deal, score and shot before replay without unlimited retries | Pass |
| 17 | A last shot can settle and win, but a missed goal ends the round | Pass |
| 18 | Minimum tier and star cutoffs are applied independently | Pass |
| 19 | Double drops require two merges on the same shot and count just once | Pass |
| 20 | A chain gives a single bonus drop and undo restores the old budget | Pass |
| 21 | Three Rush stars require all five hearts and Merge stars use the original budget | Pass |
| 22 | The 88 new Merge stages each have a different starting row | Pass |
| 23 | The opening shows three targets and allows time for a centered first catch | Pass |
| 24 | Gravity bends the tennis flight while balloons drift and descend | Pass |
| 25 | Input follows the finger promptly and keeps the basket inside the court | Pass |
| 26 | Four consecutive perfect catches activate a magnet and the opening pink pair pays a bonus | Pass |
| 27 | The perfect threshold is inclusive and regular strings build their own score bonus | Pass |
| 28 | A fifth miss ends the round and the same level and seed reset it | Pass |
| 29 | Four misses still leave enough targets to finish the level | Pass |
| 30 | Crossings in a long frame resolve deterministically in the same order | Pass |
| 31 | Lightning protects all regular targets and awards 30 rapid bonuses for exactly four active seconds | Pass |
| 32 | Bomb and decoy hits cost one life each and dodging is free | Pass |
| 33 | Blue shield bursts on a bomb, protects exactly once and expires at four active seconds | Pass |
| 34 | A caught bomb cancels lightning immediately, a dodge does not | Pass |
| 35 | Eight seconds of double points apply only to catches after the coin | Pass |
| 36 | All 100 levels can be cleared by a delayed touch player over four seeds | Pass |
| 37 | Every Rush level is also beatable if lightning is missed | Pass |
| 38 | Only the first unfinished level and its predecessors are playable | Pass |
| 39 | An old win on a later board cannot skip a gap, but counts once reached | Pass |
| 40 | Each Rush level has a distinct learnable opening with a central first catch | Pass |
| 41 | Manual catch multipliers pay the exact score on catches 5, 10 and 15 and cap at four | Pass |
| 42 | Lightning and bonus catches cannot build the manual streak | Pass |
| 43 | A miss ends the active streak but preserves the best rally | Pass |
| 44 | Dodging, absorbing and taking a bomb have distinct effects on the rally | Pass |
| 45 | A higher obstacle blocks the Merge prediction even above a matching piece | Pass |
| 46 | An empty lane or blank bottom never produces a false match | Pass |
| 47 | Basket eligibility uses earned stars and rejects invalid indices | Pass |
| 48 | Stars in either mode unlock the same basket without paying twice for a replay | Pass |
| 49 | Cosmetic baskets leave the exact score, life count and collisions unchanged | Pass |
| 50 | All 100 Merge levels are solvable with their shipped starting deals. | Pass |

## Browser play and storage

| # | Check | Result |
| --- | --- | --- |
| 51 | Rush opens first on the home menu and fresh progress starts at level 1. | Pass |
| 52 | The How to play button opens the guide and the close action returns. | Pass |
| 53 | Dragging the pink piece and undoing restores both score and undo count. | Pass |
| 54 | Merge victory displays the next unlock and the Next level action starts it. | Pass |
| 55 | A first win shows a reward and opening the basket collection keeps the result. | Pass |
| 56 | Equipped basket persists on reload and locked designs cannot be selected. | Pass |
| 57 | Level wins persist independently in Rush and Merge. | Pass |
| 58 | Music preference survives reload. | Pass |
| 59 | Rush waits for a touch before advancing and displays five hearts. | Pass |
| 60 | Pausing lightning freezes the visible countdown and all points. | Pass |
| 61 | All 25 first-round catches count, including hands-off lightning catches. | Pass |
| 62 | On a 320 × 568 screen a finger swipe scrolls the continuous level list. | Pass |
| 63 | Removing the disabled attribute from level 100 still cannot start it. | Pass |
| 64 | Loss, return from map and retry leave level 2 locked. | Pass |
| 65 | Keyboard controls drop, undo and pause. Desktop pointer drag also works. | Pass |
| 66 | Version 2 imports previous stars and selects the correct next levels. | Pass |
| 67 | Version 3 imports sparse wins without opening later locked levels. | Pass |
| 68 | Version 4 imports progress even if the new save is malformed. | Pass |
| 69 | Both bomb outcomes show the correct life count and allow the following catch. | Pass |
| 70 | Both final levels save Champion results without offering level 101. | Pass |

## Offline asset library

| # | Check | Result |
| --- | --- | --- |
| 71 | All 142 media and font files match their sizes and digests. | Pass |
| 72 | Music and 16 cues contain non-silent, unclipped mono PCM. | Pass |
| 73 | Every visual decodes in the offline gallery and every asset has a link. | Pass |
| 74 | Case-insensitive search finds all 14 worry poses and all 17 sounds. | Pass |
| 75 | 70 character poses, 12 animation sheets and six baskets match their declared dimensions. | Pass |

## Android shell on API 26 and API 35

| # | Check | Result |
| --- | --- | --- |
| 76 | The game loads inside the correct surface with readable system bars. | Pass |
| 77 | The packaged HTML is the same document loaded by the offline WebView. | Pass |
| 78 | External navigation and remote subresources are blocked. | Pass |
| 79 | The activity pauses, resumes and disposes its WebView. | Pass |
| 80 | A failed renderer shows a recovery message instead of leaving a blank view. | Pass |

## Reaction delay experiment

The simulated player moved towards the exact next landing position after a fixed delay, at 60 game ticks per second. Each delay covered 100 levels with eight seeds each. These results measure timing margin for a player who always aims correctly. They do not predict human win rates.

| Delay | Wins in 800 runs | Mean hearts on levels 1–10 | Mean hearts on levels 91–100 |
|---|---|---|---|
| 230 ms | 800 | 5.0 | 5.0 |
| 280 ms | 800 | 5.0 | 5.0 |
| 320 ms | 800 | 5.0 | 4.4 |

Try a full day and night level on a real phone, including a deliberate miss, a shield break, steering during a blast and a crowded Merge board. Check finger visibility, sound delay and whether the late volleys feel fair.
