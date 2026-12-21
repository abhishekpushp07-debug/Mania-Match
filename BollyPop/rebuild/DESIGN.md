# BollyPop gameplay

## Slide to connect

Bollywood begins with five open squares. Slide Aamir Khan left into the gap beside Lagaan. Both disappear. Move Darr down. It touches the turquoise group containing SRK, Swades, DDLJ, Chak De! India and My Name Is Khan. The full six-label family bursts and earns Monsoon.

Each family has its own colour and symbol. New edge contacts count, including branches and bends. Diagonals stay separate. A partial contact pulls droplets inward and leaves one movable tile carrying the absorbed labels. It keeps the answer visible when present. Only a complete family clears and unlocks its facts. Trivia appears when the player asks for it or reaches the result card.

## What a move does

- **Drag one tile** in a row or column. Stop in an empty square. The first contact ends the move. A drag beyond a blocker clips to the last reachable gap. The server requires the recorded stop to be legal.
- **Tap a tile** to light up its legal destinations, then tap one. Tapping another tile selects it. Blocked gestures spend nothing.
- **Swipe from a gap** or press Shift and an arrow to pack the lanes. Occupied cells preserve their order. Edges never wrap.
- **Watch the fall.** Only lanes that lost tiles settle. Further contacts can chain. Pieces in unaffected columns stay put.
- **Use a power.** Four, five and six labels unlock Wave, Tide and Monsoon respectively. The strongest power stays available. Powers follow legal slides to clear up to one, two or three families. They can trigger gravity and partial merges without charging another power.

## Difficulty

Each topic has 1,000 repeatable deals. The calibrated seeds in public/deals.mjs are generated offline by tools/tune.mjs. The generator plays candidate layouts with and without powers, rejects losses or missed lives and chooses a route length near the chapter target. The first board preserves the tutorial. Bonus tickets require a power, a particular first colour, a streak, multiple matches in one move or a win within a move budget. Missing a ticket never blocks progress. The map remembers the best stars and ticket separately.

Early gravity is down. Levels four, five and six pull left, right and up. Levels seven through nine alternate directions. Every tenth board cycles through all four directions. Only lanes with newly empty cells settle. One complete cascade uses the same gravity arrow. A successful turn advances the direction once. Later chapters vary the starting direction.

The minimum counts every label including the answer. Partial stacks count as all the labels inside them. The number displayed is a floor. A colour with six labels still needs all six.

| Levels | Smallest colour | Maximum colours assisted by a power |
| --- | ---: | ---: |
| 1–20 | 2 | 3 |
| 21–50 | 3 | 2 |
| 51–200 | 4 | 1 |
| 201–1,000 | 5 | 1 |

Gravity can still produce extra cascades. A life loss can remove a complete group for zero points. Where that would exceed five occupied tiles, the engine can instead trim a group while preserving its answer and the minimum. This may remove fewer than five tiles.

Average actions on a winning route with the shipped hint and available powers, rounded to two decimals.

| Levels | Bollywood | Cricket | Politics |
| --- | ---: | ---: | ---: |
| 1–10 | 7.80 | 7.50 | 8.40 |
| 11–20 | 9.60 | 9.60 | 9.60 |
| 21–50 | 10.63 | 10.43 | 10.83 |
| 51–200 | 11.07 | 11.04 | 10.99 |
| 201–500 | 12.22 | 12.24 | 12.21 |
| 501–750 | 13.30 | 13.28 | 13.26 |
| 751–1,000 | 14.41 | 14.33 | 14.30 |

These are specific routes the dealer used for selection. They establish solvability. Shorter solutions may exist and player times still need playtesting. The 20-second solo clock starts on the first input and pauses while the board resolves. Network races use the shared server deadline throughout.

One move covers any legal distance. The allowance between contacts starts at 20 on the tutorial and drops to 14, 12, 10 and 8 on the next four levels. At 21, 51, 201 and 501 the base becomes 7, 6, 5 and 4. Finales subtract another move down to a minimum of four. Each merge or clear refills it. Spending the allowance costs a life. While lives remain, up to five related occupied tiles clear without points. Relief leaves surviving tiles in place. An all-pair board can safely lose four. The fifth lost life ends the game. Finishing with five lives earns three stars, with three or four earns two, and with one or two earns one.

## Proof

Hints use breadth-first search through legal slides to find a nearest contact. When there are equally short routes the selected colour and smaller families get priority. Repeated hints can therefore move a blocker before bringing the chosen tiles together.

Run the lane tests with Node and run the campaign checker with npm run playtest:match. The [saved campaign report](benchmarks/v10-boards.json) covers all 3,000 shipped layouts. [The move tests](test/lanes.test.mjs) exercise gaps, scoreless relief, pressure, powers and detours. Older swap-capable engines are replay readers for historical results.
