# Reference solver

These five unmodified source listings were supplied in the Code and Blast Guide. They are isolated from the shipping V7 game. The old link and relief rules apply only to the reconstructed reference levels. The current game’s own solver checks its full-colour, minimum-size and sliding rules.

Run `node tools/verify-campaigns.mjs` from the repository root after `npm ci`. The check compiles these files to a temporary folder with strict TypeScript. It checks every reconstructed board for confusing alternate answers, solves it in memory and then runs the playable colour game’s independent campaign test. Neither input JSON file is written.
