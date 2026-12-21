# Code rules for Mania Match

Run `npm ci` at the repository root with Node 24. Use `npm run build`, `npm run lint`, `npm run format:check` and `node --test tools/*.test.mjs` after changes. The TypeScript rules cover core, app and cloud. ESLint also checks JavaScript across the repository with its recommended rules. The playable JavaScript game has additional tests in rebuild.

1. Compile in strict mode. Treat an unchecked array read as possibly missing and distinguish an omitted property from an explicit undefined. Otherwise a move could silently refer to an empty square.
2. Lint every workspace with type information. Resolve warnings and leave the rules on in every file. A warning buried in the output can hide a real bug.
3. Reject explicit `any` and unsafe type assertions. Validate unknown values first so a malformed saved round cannot pretend to be a valid one.
4. Limit a function to 40 lines and a complexity score of eight. Small branches make it easier to check every outcome of a move.
5. Limit a handwritten TypeScript file to 300 lines. A focused module keeps a change to scoring easy to review.
6. Handle every member of a discriminated union in a switch. Adding a new move should expose every handler that still needs to support it.
7. Remove unused variables, exports and files. Stale code makes it hard to tell which rules the game uses. Workspace index files and test entries can have callers outside the module graph.
8. Check TypeScript formatting with Prettier using single quotes and a target width of 100. Consistent formatting keeps game changes visible in reviews.
9. Keep app, cloud and browser imports and browser globals out of core. The same inputs must produce the same result on the phone and on a replay server.

## Test names

Name a test after what a player can see or do. These are three examples.

- Two tiles for the same movie still match after moving
- A tile stops at the first occupied square
- The last film joining its actor clears the whole colour

## Reproducing a board

Pass an explicit fixed seed to every test that uses randomness. Keep the seed beside its level and actions so a failure can be replayed. For example, with the playtest exports available, deal the first Bollywood board twice and compare every cell.

```js
const groups = getGroups('bollywood', 1);
const deal = () => createMatch(groups, 6, 1).cells;
assert.deepEqual(deal(), deal());
```
