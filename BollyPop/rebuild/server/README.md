# BollyPop services

Live matchmaking, code sharing and races use `POST /api/arena` on the Node server. See the [multiplayer guide](../live/README.md). The AWS template exposes the same endpoint through CloudFront and API Gateway.

The browser runs each colour board locally. A web win sends the seed and ordered actions. The server rebuilds the board, replays the moves, ignores claimed points and saves the highest score per player, topic and level. Stars break ties. The standalone HTML, iPhone project and Android editions keep results on the device.

## Local

Run `node server.mjs` from `rebuild/` using Node.js 24. The game is available on `http://localhost:3000/` and `GET /health` returns `{"ok":true}`. The default SQLite file is `data/results.sqlite` under `rebuild/`. Set `RESULTS_DB_PATH`, `HOST`, or `PORT` to use another file or listener.

`POST /api/results` accepts `application/json`. Send an installation UUID as `player`, a `mode` of `match:bollywood`, `match:cricket` or `match:politics`, a level `number` from 1 to 1,000, `version` 5, an integer `seed` from 1 to 4,294,967,294 and up to 1,024 ordered `moves`. A move is a pair of zero-based positions, a direction string or `power`. A tile travels along an open row or column in a single turn. The server rejects an occupied destination, jumping, or travelling through the first match. The transcript limit matches the local replay reader. Earlier colour formats 1 and 2 retain the 256-move submission limit. The earlier Link modes use separate keys and their historical pair format. The service returns HTTP 200 with `player`, `mode`, `number`, `score`, `stars`, and `updated`. The `updated` flag indicates that the write created or improved the best result. Invalid inputs receive 400, illegal or unfinished games receive 422, unsupported media types receive 415, and bodies over 16 KiB receive 413.

Format 5 adds directional gravity and new move allowances. Format 4 uses the current levels and minimum colour sizes. Format 3 uses the earlier gap boards. Both reject legacyTurns. Formats 1–3 always use their archived group catalogue.

V4 clients can still submit replay format 1. For a game started in V4 and finished in V5, version 2 accepts a positive integer `legacyTurns` up to the transcript length. Both client and server replay that prefix using the archived V4 rules, then switch to the current rules. Fresh V5 games omit the field. Long drags serialize as ordinary neighbour swaps.

When connectivity returns, clients spread their pending submissions over 12 seconds. A server retry delay is a minimum. The client adds a random delay and shares the endpoint cooldown with other tabs. A throttled result stays queued, within the 50-entry queue limit.

The installation UUID provides continuity for an anonymous personal best. The server verifies legal play and the resulting points. Each colour submission creates a fresh match using the server’s local catalogue and submitted seed. A person who knows an installation UUID can submit a valid transcript for it, and a client can generate a valid transcript from the public rules.

The local HTTP service groups up to 64 validated wins in one SQLite transaction. It flushes a full group immediately and otherwise schedules the write after one millisecond. Acknowledgements follow the commit. If a write fails, all members of its group receive an error and can safely retry. The Lambda adapter keeps its separate, conditional DynamoDB update per win.

Run `npm run load:match` to submit and audit 3,000 current colour wins. The historical Link benchmark remains available. Run `npm run load:sessions` for a small end-to-end session test over loopback HTTP. It creates a private temporary database, reopens it read-only to verify each expected result, then removes it. The [capacity report](../CAPACITY.md#one-million-simulated-link-sessions) describes the larger run.

Run `node tools/volume.mjs` from `rebuild/` to submit one million sequential wins to a temporary SQLite database and verify the saved totals after reopening it. The script exercises the result handler and storage directly and cleans up the test database.

## AWS deployment

From `rebuild/`, with esbuild on PATH, run `python3 tools/aws-kit.py`. The generated `.local/BollyPop-AWS.zip` contains the website, a Lambda deployment directory, the SAM template, a connected HTML template and the deployment and smoke-test scripts. Run `python3 tools/aws_browser.py` to test a local HTTPS origin substitution and the automatic lobby entry in Chromium. See the [CloudShell deployment guide](AWS.md). Running the deployment creates billable resources.

CloudFront serves the game from private S3. API calls bypass caching and forward the session cookie. HTTP API v2 invokes Node.js 24 Lambda. The runtime provides the DynamoDB SDK. Solo scores use conditional updates on the results table. Friend codes, hashed session keys, relationships and rooms use a separate table. Each live mutation checks the versions of the players and room in one DynamoDB transaction. A sparse waiting index identifies possible rivals. The transaction rechecks availability and blocks before pairing. An inactive queue entry is ignored after eight seconds. Invite visibility ends after one minute. The game expires rooms after a day and DynamoDB removes expired records asynchronously.

The template defaults to 1,000 requests per second and a burst of 2,000 per route, subject to AWS limits. The [capacity model](../CAPACITY.md) measures solo result traffic. Live players also poll for rival updates. The AWS kit needs tests for session volume, queue contention, throttling, operating cost and latency in the target account before any large rollout.
