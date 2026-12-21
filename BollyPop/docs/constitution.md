# Working rules

1. Put simplicity first. Keep functions under 40 lines and files under 300 where code is handwritten. Remove unnecessary code at each phase review.
2. Enable strict TypeScript checks. Use discriminated unions for variants, reject explicit `any` and fail checks on lint warnings.
3. Test first. Commit the failing test and its observed failure before implementing the behavior.
4. Finish one pocket at a time in plan order. Give each pocket its own commit starting with the printed ID. Log any blocker before moving to independent work.
5. Keep secrets out of source and proofs. Scan staged files and repeat the scan in continuous integration.
6. Verify every fact against two sources. Record both in `data/verify.csv` before releasing the match.
7. Save evidence under `docs/proof` from the actual run. Use a real phone for checks that depend on hardware.
8. After three failed attempts on the same check, record the failure in the handoff. Leave that pocket open until the cause is resolved.
