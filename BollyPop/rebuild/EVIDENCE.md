# Offline pocket review

The current local tracker is [docs/tracker.csv](../docs/tracker.csv). It transcribes 3,750 original pockets from the supplied Build Book. Run `python3 tools/verify_tracker.py` under `rebuild/` to check that the original fields retain their canonical hash, IDs are ordered, local evidence exists and each Prove report references its preceding Do report by hash. The script does not grant credit. Review each acceptance criterion separately. The ten reported earlier were given no automatic credit.

## Source recovery

The separate handover archive keeps a copy of the seven files recovered from the supplied repository at fdb39f4, including the Build Book and Code and Blast Guide. Its sibling reference directory includes the printed bank (6,746 records across 128 sections), the transcribed plan, 18 recovered code listings, 26 passing guide examples and original receipts. The guide and original acceptance criteria describe the earlier game. Use the updated design for new playtest behaviour. The CSV is a local transcript. No remote sheet has been changed.

## Alternative import workflow

The following commands apply only to a separate frozen CSV with a mapped status column. Keep this review set separate from the live local tracker.

## Prepare a review

Keep a frozen UTF-8 CSV export with a header and one row per real pocket. Confirm the export matches the Build Book. Map four distinct headers explicitly, including the original task description. Phase and pocket must be decimal numbers in 1–150 and 1–25. Missing identities stay unmapped. Duplicate identities fail the entire import.

For example, if the headers are Phase, Pocket, Task and Status, use these Bash commands.

```bash
mapping=(--phase Phase --pocket Pocket --task Task --status Status)
python3 tools/pockets.py list tracker.csv "${mapping[@]}"
```

Only Ready rows enter the queue by default. Matching ignores case and outer whitespace. To match other eligible statuses, add one `--ready` per value to the mapping array. These replace the default. Blocked and blank statuses are ineligible. Use the same mapping for every command. Inspect dependencies in the original source before starting work.

## Record and audit

After implementing a listed pocket, check all its acceptance criteria. Save a stable implementation file or snapshot and a separate, pocket-specific review log with the original criteria, command or procedure, expected and observed results, and reviewer decision. Record only passing reviews. Supply the identifiers from the queue and the actual review details in the variables below.

```bash
python3 tools/pockets.py record tracker.csv "$phase" "$pocket" "${mapping[@]}" \
  --artifact "$implementation" --evidence "$log" --reviewer "$reviewer" --check "$result"
python3 tools/pockets.py audit tracker.csv "${mapping[@]}"
```

Both files must be under the working directory. Use a single writer. Keep the CSV, snapshots, logs and dedicated `.pocket-receipts/` directory together under version control or in a trusted archive. Use a separate `--receipts DIRECTORY` for each frozen export. Changing even one CSV byte requires a fresh review set. Never sum counts across exports.

Every command rechecks all receipts against their SHA-256 filenames, the original CSV bytes, column mapping, task identity, description, status and both file hashes. Duplicate receipts or identical evidence across pockets fail the audit. Any error exits without a tally.

`receipts_checked` counts locally consistent reviewer attestations. `remaining` is the gap to 2,000 such receipts. The tool never executes recorded text. It cannot establish reviewer identity, judge a test result, detect deleted receipts or prevent someone replacing the entire archive. Inspect the actual reviews and rerun acceptance checks before claiming verified completion.

Run the synthetic CLI tests with `python3 -B -m unittest discover -s tools`. These produce no project receipts.
