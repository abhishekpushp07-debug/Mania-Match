# Build Book data · local research copy

These files reconstruct the printed plan. The V7 colour game keeps its own versioned catalogue under rebuild/public and uses sliding through empty squares. Never load this unreviewed research bank into a public build.

- printed_records.csv contains all 6,746 source records from 128 sections on Build Book pages 3–74. Line endings are normalised to LF. A source such as book:14:5:283 means page 14, section 5, row 283. Each source points to a printed draft, which still needs independent two-source fact checking and rights review.
- matches.json expands the printed records into 23,084 typed pairs. Appendix codes follow pages 1,139 and 1,140. The original ID list, individual difficulty estimates, and actual level assignments were unavailable. The reconstruction uses stable generated IDs, estimates and short names. Multiple releases of a film with the same title have decade qualifiers. Do not use an ID alone to transfer a review from another bank.
- levels.json contains 3,000 deals from the recovered guide algorithm, 1,000 per topic. Each new Bollywood level uses ten fresh matches and each other topic uses five. A match whose level is zero is a spare. The level's moves field is zero for the reference solver to calibrate on a copy. This table represents the original clue/answer game.

Correct the source or importer and regenerate. Keep human review decisions separate from the generated files. Never count a row or solved board as a verified pocket.

## How the draft was recovered

- The typed relations use the codes and totals on appendix pages 1,139 and 1,140 and the tag names from the supplied drawing guide. A relation label can cover a wider set of credits. Inspect the source text before writing player-facing copy.
- The 714 film rows, 79 dialogue rows and 295 character rows give 12,581 Bollywood pairs. Alias rows are lookup information. The 23 films with shared titles use a decade in their keys. Several bare references to remakes were resolved by checking the credited actor.
- The 1,973 cricket rows give 5,172 pairs. C3 includes WPL and printed squad memberships. C9 includes awards, captains and runner-up assignments. Ten repeated bowling-style pairs retain the earliest source.
- The 3,396 politics and history rows give 5,331 pairs after collapsing 102 repeats. P10 includes eight firsts about a place or session. The section 92 heading was interpreted as Assam. Printed spellings are retained even when they could refer to the same person. Do not infer current political affiliation or office from these historical draft labels.
- The preliminary difficulty scores use the printed categories, early-film flags and record order. They have no player calibration. Level counts match the guide format. Their composition, difficulty and first-use timings may differ from the missing original Kit.

## Reproduction

From the repository root run `tools/rebuild.sh`. The [import tool](../tools/bank.py) reads the CSV, the [dealer](../tools/levels.py) assigns new IDs and review items, and the [checker](../tools/check-data.ts) validates all generated files. A temporary source edit is exercised in tools/test_rebuild.py. The [dual solver command](../tools/verify-campaigns.mjs) reads both current and reference data without writing it back.
