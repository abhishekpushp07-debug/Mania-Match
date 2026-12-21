# Mania Match capacity model

## Timed release 0.9.0 and Pop Rally V2

A player who has downloaded either game can play on their device without a connection to ChatGPT. Neither offline game opens a WebSocket. Each device runs its own board, animations and sounds and keeps its own progress. A million independent offline rounds would not send a million live connections to a shared server.

A public web release needs a hosting account and distribution for the game files. The hosted Mania Match code also has a result service that accepts a completed board. The timer stays on the device and causes no additional requests. Pop Rally V2 has no shared result service. The games have no production deployment in this delivery.

The [build 10 local run](benchmarks/v9-replays.json) verified 3,000 result rows at up to 64 simultaneous requests. Neither game has been tested with one million simultaneous online players. The earlier million-result rehearsal below peaked at 96 simultaneous requests.

For planning, if one million active players each submitted a result once per minute, the average would be about 16,667 writes per second. If both games later added online results and had one million active players each at that rate, the average would reach 33,333 per second. Completion rates can vary. The 60 and 90 second marks may concentrate submissions, so tests should include bursts around both thresholds along with first downloads and reconnects. Timeouts currently submit nothing.

For an online launch, measure download delivery and score submission independently, then together. Test each title at its proposed peak and run a combined test for any shared infrastructure. Start a staged rollout only after measuring error rates, tail latency, cost and recovery on the infrastructure that will serve players.


## Validation with varied moves in 0.6.1

[Mixed-seed results](benchmarks/v6-1-mixed.json) cover 300 levels. After 900 warm-up records the validator processed 6,000 repeated paths and 6,000 different seeds. The latter included 4,919 powers, 3,750 swipes, 88,476 single slides and 375 wins after a lost life. The script checks each write and response against the player's final state. Run `node tools/mixed-results.mjs` in rebuild. Use `--mixed-first` to reverse the order. Local timings vary with order and CPU load.

This is a sequential in-process check with a memory store. It measures result validation and serialization. Network, durable database writes and concurrent user capacity require separate measurements.

## V6 gap puzzle on a local machine

The [million-player rehearsal](benchmarks/v6-sessions-1m.json) initialized one million distinct player IDs with independent cursors over 3,000 shared solved paths. The paths use the same colour engine as the game and include all three topics, all levels, swipes, open-path slides and powers. Each sweep advances each unfinished player by one recorded move. The client simulation reuses board snapshots. Each win goes through a separate real HTTP request to the production server code, with score replay repeated for every submission. Three Node workers use separate temporary local SQLite files. The verifier reopens each file after shutdown and compares every row with its expected result.

| Measured on one Linux development computer | Result |
| --- | ---: |
| Simulated moves | 15,799,529 |
| HTTP wins, errors, verified rows | 1,000,000 / 0 / 1,000,000 |
| Peak in-flight HTTP requests | 96 |
| Timed posting phase | 177.26 s |
| Mean rate during that phase | 5,641.48 wins/s |
| HTTP p50 / p95 / p99 | 11.7 / 36.3 / 73.7 ms |
| Complete run including setup and audit | 185.54 s |

This V6 run shared the local host with build and browser tests. Latency and throughput are indicative. The [earlier V5 run](benchmarks/v5-sessions-1m.json) used different rules and a different workload.

**Capacity for a million live players remains unverified.** The sender waits for sockets and responses. It uses one machine, shared paths and a local network. It excludes rendering, TLS, login, wide-area network delays, CDN distribution, concurrent browser connections and the deployed database. The measured 5,641 wins/s is below the modeled 10,000/s steady arrival rate with retries. The AWS path is unprovisioned. The SAM template's configured throttles need review before staging.

Run small workloads independently under `rebuild/`. Scale the session count to 1,000,000 only on a dedicated test machine.

```sh
node tools/colour-sessions.mjs --players 3000
npm run load:match
npm run load
```

[Single-server validation](benchmarks/v6-replays.json) verified a distinct playthrough for each level at 64 concurrent requests and an average of 2,019 results/s. [Mixed traffic](benchmarks/v6-load.txt) checked 24 assets, 300 reusable game transcripts including one or two real life losses, and concurrent and sequential retry behaviour. There were 5,040 asset GETs and 1,260 result POSTs in the timed stages, with no errors. The 64-worker stage recorded 1,417 requests/s, GET p95 of 90.6 ms and POST p95 of 33.1 ms. Shared-machine timings vary.

## One million simulated Link sessions

[Historical V2 results](benchmarks/sessions-1m.json) used the earlier fixed-pair game, one server and 64 HTTP requests in flight. Its 12 million moves used different scoring and validation work. The old checksums refer to that source revision. The legacy test remains available through `npm run load:sessions`.

## Traffic for one million active players

Game moves run locally. A web win sends one replayable result. Portable HTML and Android keep scores on the device. The model assumes one million players are active at the same time and each submits one web result every two minutes at the high end. A 20% retry allowance and a 2.5× submission burst cover a short surge such as clients reconnecting after an outage.

A first visit can request up to 17 static resources, including the page, styles, background art, game and content modules, manifest, service worker and icons. Service-worker priming can add up to 16 GETs when the browser cache is cold. A local size check put those assets at about 250 KiB with gzip for text and the existing WebP and PNG files. The model budgets 300 KiB for each pass through the static bundle, including transfer headers. Verify this budget with the deployed compression and caching policies.

| Scenario | Calculation | Design load |
| --- | --- | ---: |
| Steady result writes | 1,000,000 ÷ 120 seconds | 8,333 POST/s |
| Steady submissions with retries | 8,333 × 1.2 | 10,000 POST/s |
| Result submission surge | 10,000 × 2.5 | 25,000 POST/s |
| Busy launch | 100,000 cold visits in 20 seconds × up to 33 GETs | 165,000 CDN GET/s |
| Full cold launch | 1,000,000 cold visits in 60 seconds × up to 33 GETs | 550,000 CDN GET/s |
| Full cold launch egress | 1,000,000 ÷ 60 × 600 KiB × 8 | 81.9 Gbit/s |
| Full cold launch combined with submission surge | 550,000 GET/s + 25,000 POST/s | 575,000 CDN requests/s |

Verify arrival curves, cache-hit ratios, payload sizes and the match completion rate in an instrumented playtest. Typical clients reuse browser caches and open fewer assets than the cold-launch ceiling. Installation retries, multiple devices per player and synchronized reloads can move the peak.

## AWS design and limits

| Layer | Proposed deployment and constraint |
| --- | --- |
| Static delivery | Serve the app from a private S3 bucket through CloudFront with Origin Access Control. Give content-addressed assets a long immutable cache lifetime and use short cache lifetimes for the HTML, worker and manifest. Enable Brotli and gzip and reuse the same asset URLs for offline priming. At 99% CDN hit rate the cold-launch peak produces about 5,500 static origin GET/s. Warm high-traffic releases and watch origin request rate and cache misses during deployment. |
| Edge quota | The documented default CloudFront distribution quota is 250,000 requests/s and 150 Gbit/s. Request at least 700,000 requests/s for the full cold-launch case with the concurrent submission surge and measure deployment cache misses once the quota is approved. |
| Result API | Route `/api/results` through an uncached CloudFront behavior to Regional API Gateway and Lambda. Keep replay validation in the result handler and send `429` under saturation so clients can back off with jitter. Verify the applied API Gateway account and Regional quotas. The common 10,000 requests/s default already matches the steady retry scenario, so provision at least 35,000 requests/s and burst headroom for the modeled surge. |
| Replay compute | A mean Lambda invocation time of 60 ms at 25,000 POST/s gives about 1,500 in-flight invocations. Lambda also limits synchronous request rate to 10 requests/s per concurrency unit, so the peak needs at least 2,500 units even at that execution time. Reserve enough Regional account concurrency and use at least 3,000 provisioned concurrency units for a scheduled burst if tests support the 60 ms assumption. Load test ramp and cold starts against the per-function scaling rate. |
| Result durability | Replace the single-host SQLite store with DynamoDB for the distributed deployment. Partition by player ID and sort by mode and level. Use a conditional update ordered by score and then stars, and return the stored best result on duplicates or weaker runs. At one write request unit per attempted result, the peak costs about 25,000 units/s before read-back and safety margin. Confirm item size, conditional-write and read-back usage, on-demand warm throughput and the applied table quotas. Prewarm before the event and distribute player IDs across partition keys. |

Start with one write region and serve static content globally. Verify acceptable result latency from the intended geographies. For regional recovery, preserve the conditional best-result rule across failover and rehearse the write-region cutover. A hot global leaderboard or writes on every move would require a separate capacity model.

## Staging verification

1. Provision the production-shaped staging path and confirm the applied quotas. Use synthetic players, a dedicated results table, tagged cost reporting and an authorized test window.
2. Warm steady traffic at 1,000, 5,000 and 10,000 POST/s. Increase to 25,000 POST/s in sustained stages, including duplicate submissions and reconnect bursts. Run separate CDN cold and warm scenarios up to their modeled request rates and then combine traffic. Use multiple load generators and verify that their CPU and network usage leave headroom.
3. Observe p50, p95 and p99 end-to-end latency and status codes by workload and geography. Start with steady-state targets of p95 below 300 ms for result writes and fewer than 0.1% unexpected errors. Sample cache hit rate, origin GETs, API throttles, Lambda concurrency and timeouts, DynamoDB latency and throttles, and cost per successful round. Check from stored data that duplicate submissions retain a single best result.
4. Rehearse an origin outage, slow result storage, and a reconnect surge. Verify cached static play, bounded retries, stable best-result updates and recovery time. Re-run the baseline after significant app bundle or infrastructure changes.

AWS quota references [CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cloudfront-limits.html), [API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html), [Lambda](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html), [DynamoDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ServiceQuotas.html), and [S3 request rates](https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html).
