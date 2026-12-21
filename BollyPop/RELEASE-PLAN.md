# BollyPop · four essential phases

Version 0.12.0 (13) is a local test build. The original [3,750-pocket tracker](docs/tracker.csv) stays as a record of the Build Book. A pocket is one specific task with its own evidence, such as proving that reopening a game preserves the deck. The user has prioritized essential release work. The earlier 2,000 target is no longer a condition for release. Do not rebuild retired mechanics solely to close an old row.

| Phase | Work and completion criteria | Current position |
| --- | --- | --- |
| 1. Playable game | Keep the 5×5 gap puzzle, family sizes, five lives, saved progress, trivia on demand, sound and readable visuals. Solve and replay the campaign. | [Local checks](rebuild/VERIFICATION.md) pass for the timed baby-pink glass build. Human timing and balance checks are still open. All 3,000 levels cleared in software. |
| 2. Content and privacy | Check the 1,125 distinct captions against two independent sources, clear usage rights and audience suitability, complete publisher details, and host the privacy and support pages. | 458 Bollywood, 337 cricket and 330 politics captions await review. The [store notes](rebuild/store/RELEASE.md) list the declarations and drafts. |
| 3. Phone testing | Install an internal Play build. Build and sign the Xcode project on a Mac for TestFlight. Check small screens, cutouts, touch, resume, audio, saves and updates under real conditions. | Signed Android upload bundle and iOS project prepared. Physical device evidence and iOS archive still open. |
| 4. Release and monitoring | Confirm the identifiers, complete store account and testing requirements, submit the reviewed builds and monitor stability during a staged rollout. | No submission or publication. If enabling online results, test the production stack with realistic peak traffic first. See the [capacity report](rebuild/CAPACITY.md). |

Run `node rebuild/tools/catalogue.mjs > fresh-review.csv` to create a fresh editorial worksheet. Keep completed reviews separate from regenerated exports. A reference to the supplied book identifies a record and still needs independent sources.

Solo play runs on the phone. Live races use the separate browser and a shared BollyPop server. The [AWS deployment](rebuild/server/AWS.md) serves the live lobby and scores moves on the server. Any claim of one million simultaneous online users requires a different test spanning live clients, network, services and storage. The prior local simulation reached 96 simultaneous requests.

The original guide's paid links, eight-card relief and numeric gates for legacy answers stay in the reference material. Live rules use connected colour families, up to five related relief cards and no swaps of occupied tiles. New game concepts belong in separate projects.
