import assert from "node:assert/strict";
import test from "node:test";
import { createSubmitter } from "../legacy/submit.mjs";

class Storage {
  entries = new Map();

  get length() {
    return this.entries.size;
  }

  key(index) {
    return [...this.entries.keys()][index] ?? null;
  }

  getItem(key) {
    return this.entries.get(key) ?? null;
  }

  setItem(key, value) {
    this.entries.set(key, value);
  }

  removeItem(key) {
    this.entries.delete(key);
  }
}

class FakeClock {
  time = 1_700_000_000_000;
  sequence = 0;
  timers = new Map();

  now = () => this.time;

  setTimer = (run, delay) => {
    const id = ++this.sequence;
    this.timers.set(id, { run, time: this.time + delay });
    return id;
  };

  clearTimer = (id) => this.timers.delete(id);

  async advance(ms) {
    const finish = this.time + ms;
    while (this.timers.size) {
      const [id, next] = [...this.timers].sort(([, a], [, b]) => a.time - b.time)[0];
      if (next.time > finish) break;
      this.time = next.time;
      this.timers.delete(id);
      next.run();
      await new Promise(setImmediate);
    }
    this.time = finish;
  }
}

const replay = {
  player: "bfb90677-3087-429a-a217-5a4bbc528629",
  mode: "cricket",
  number: 42,
  moves: [[0, 1]],
};

function setup({ storage = new Storage(), answers = [], online = true, clock = new FakeClock(), random = () => 0 } = {}) {
  const requests = [];
  const options = {
    getStorage: () => storage,
    isOnline: () => online,
    fetchResult: async (url, request) => {
      requests.push({ url, request, time: clock.now() });
      return answers.length ? answers.shift()(request) : new Response();
    },
    now: clock.now,
    random,
    setTimer: clock.setTimer,
    clearTimer: clock.clearTimer,
  };
  return {
    clock, requests, storage, options,
    submitter: createSubmitter(options),
    goOnline: () => { online = true; },
  };
}

test("a win queued offline survives reload and is sent when the browser comes online", async (t) => {
  const firstPage = setup({ online: false });
  firstPage.submitter.submit(replay);
  firstPage.submitter.submit(replay);
  assert.equal(firstPage.storage.length, 1);
  assert.equal(firstPage.clock.timers.size, 0);

  const page = setup({ storage: firstPage.storage, online: false });
  t.mock.method(Date, "now", page.clock.now);
  t.mock.method(Math, "random", () => .5);
  const listeners = new Map();
  globalThis.location = { protocol: "https:" };
  globalThis.window = {
    localStorage: page.storage,
    navigator: { onLine: false },
    fetch: page.options.fetchResult,
    setTimeout: page.clock.setTimer,
    clearTimeout: page.clock.clearTimer,
    addEventListener: (event, listener) => listeners.set(event, listener),
  };
  try {
    await import("../legacy/submit.mjs?reopened");
    assert.equal(page.clock.timers.size, 0);
    window.navigator.onLine = true;
    listeners.get("online")();
    await page.clock.advance(5999);
    assert.equal(page.requests.length, 0);
    await page.clock.advance(1);
    assert.equal(page.requests.length, 1);
    const [{ url, request }] = page.requests;
    assert.equal(url, "/api/results");
    assert.equal(request.method, "POST");
    assert.equal(request.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(request.body), replay);
    assert.equal(page.storage.length, 0);
  } finally {
    delete globalThis.window;
    delete globalThis.location;
  }
});

test("a reloaded page automatically sends a pending win when already online", async () => {
  const firstPage = setup({ online: false });
  firstPage.submitter.submit(replay);
  const page = setup({ storage: firstPage.storage });
  page.submitter.resume();
  await page.clock.advance(0);
  assert.equal(page.requests.length, 1);
  assert.equal(page.storage.length, 0);
});

test("network errors, timeouts, throttling and server errors retry with backoff", async () => {
  const { submitter, clock, requests, storage } = setup({
    answers: [
      () => { throw new TypeError("connection lost"); },
      ({ signal }) => new Promise((resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      }),
      () => new Response(null, { status: 429, headers: { "Retry-After": "8" } }),
      () => new Response(null, { status: 503 }),
      () => new Response(null, { status: 408 }),
      () => new Response(null, { status: 200 }),
    ],
  });

  submitter.submit(replay);
  await clock.advance(999);
  assert.equal(requests.length, 1);
  await clock.advance(1);
  assert.equal(requests.length, 2);
  await clock.advance(7999);
  assert.equal(requests[1].request.signal.aborted, false);
  await clock.advance(1);
  assert.equal(requests[1].request.signal.aborted, true);
  await clock.advance(2000);
  assert.equal(requests.length, 3);
  await clock.advance(7999);
  assert.equal(requests.length, 3);
  await clock.advance(1);
  assert.equal(requests.length, 4);
  await clock.advance(8000);
  assert.equal(requests.length, 5);
  await clock.advance(16000);
  assert.equal(requests.length, 6);
  assert.equal([...storage.entries.keys()].filter(key => key.startsWith("mania-match.pending-result.v1:")).length, 0);
});

test("clients reconnecting together stagger their offline uploads", async () => {
  const clock = new FakeClock();
  const early = setup({ clock, online: false, random: () => .25 });
  const late = setup({ clock, online: false, random: () => .75 });
  early.submitter.submit(replay);
  late.submitter.submit(replay);
  await clock.advance(60_000);
  for (const client of [early, late]) {
    client.goOnline();
    client.submitter.resume();
  }

  await clock.advance(1000);
  assert.equal(early.requests.length, 0);
  assert.equal(late.requests.length, 0);
  await clock.advance(4000);
  assert.equal(early.requests.length, 1);
  assert.equal(late.requests.length, 0);
  await clock.advance(10_000);
  assert.equal(late.requests.length, 1);
});

test("a common Retry-After date gives different clients different retry times", async () => {
  const clock = new FakeClock();
  const deadline = clock.now() + 8000;
  const headers = { "Retry-After": new Date(deadline).toUTCString() };
  const clients = [.25, .75].map(random => setup({
    clock, random: () => random, answers: [() => new Response(null, { status: 429, headers })],
  }));
  for (const client of clients) client.submitter.submit(replay);
  await clock.advance(8000);
  assert.deepEqual(clients.map(client => client.requests.length), [1, 1]);
  await clock.advance(8000);
  assert.notEqual(clients[0].requests[1].time, clients[1].requests[1].time);
});

test("a cooldown from Retry-After over five minutes survives into another tab", async () => {
  const first = setup({ answers: [() => new Response(null, { status: 503, headers: { "Retry-After": "600" } })] });
  first.submitter.submit(replay);
  const [key, value] = [...first.storage.entries][0];
  first.storage.setItem(key, JSON.stringify({ ...JSON.parse(value), attempts: 7 }));
  await first.clock.advance(0);
  assert.equal(first.storage.getItem(key), null);
  const second = setup({ storage: first.storage });
  second.submitter.submit({ ...replay, number: 43 });
  await second.clock.advance(599_999);
  assert.equal(second.requests.length, 0);
  await second.clock.advance(1);
  assert.deepEqual(second.requests.map(({ request }) => JSON.parse(request.body).number), [43]);
});

test("repeated rate limiting preserves the win and pauses uploads after a reload", async () => {
  const first = setup({ answers: [() => new Response(null, { status: 429, headers: { "Retry-After": "30" } })] });
  first.submitter.submit(replay);
  const [key, value] = [...first.storage.entries][0];
  first.storage.setItem(key, JSON.stringify({ ...JSON.parse(value), attempts: 7 }));
  await first.clock.advance(0);
  assert.ok(first.storage.getItem(key), "a throttled replay remains queued");

  const reloaded = setup({ storage: first.storage });
  reloaded.submitter.submit({ ...replay, number: 43 });
  await reloaded.clock.advance(29_999);
  assert.equal(reloaded.requests.length, 0);
  await reloaded.clock.advance(501);
  assert.deepEqual(reloaded.requests.map(({ request }) => JSON.parse(request.body).number), [42, 43]);
});

test("a retry in progress survives reload without sending immediately", async () => {
  const firstPage = setup({
    answers: [{}, {}].map(() => () => new Response(null, { status: 503 })),
  });
  firstPage.submitter.submit(replay);
  await firstPage.clock.advance(0);

  const secondPage = setup({ storage: firstPage.storage });
  secondPage.submitter.resume();
  await secondPage.clock.advance(999);
  assert.equal(secondPage.requests.length, 0);
  await secondPage.clock.advance(1);
  assert.equal(secondPage.requests.length, 1);
  assert.equal(secondPage.storage.length, 0);
});

test("permanent client errors and exhausted retries leave the queue", async () => {
  const { submitter, clock, requests, storage } = setup({
    answers: [
      () => new Response(null, { status: 422 }),
      ...Array.from({ length: 10 }, () => () => new Response(null, { status: 502 })),
    ],
  });
  submitter.submit(replay);
  submitter.submit({ ...replay, number: 43 });
  await clock.advance(600_000);
  assert.equal(requests.length, 9);
  assert.equal(storage.length, 0);
  assert.equal(clock.timers.size, 0);
});

test("the queue caps persisted wins and snapshots the replay while waiting", async () => {
  const { submitter, storage } = setup({ online: false });
  for (let number = 1; number <= 52; number += 1) {
    submitter.submit({ ...replay, number });
  }
  assert.equal(storage.length, 50);
  const moves = [[0, 1]];
  submitter.submit({ ...replay, number: 53, moves });
  moves[0][0] = 23;
  const bodies = [...storage.entries.values()].map((value) => JSON.parse(JSON.parse(value).body));
  assert.deepEqual(bodies.map(({ number }) => number), Array.from({ length: 50 }, (_, index) => index + 4));
  assert.deepEqual(bodies.at(-1).moves, [[0, 1]]);
});

test("wins can still be sent without browser storage", async () => {
  const { submitter, clock, requests } = setup({ storage: null });
  submitter.submit(replay);
  await clock.advance(0);
  assert.equal(requests.length, 1);
});

test("the standalone file export skips all result submissions", async () => {
  globalThis.location = { protocol: "file:" };
  globalThis.window = new Proxy({}, {
    get() {
      throw new Error("Standalone submission must not access browser storage or fetch");
    },
  });
  try {
    const { submitResult } = await import("../legacy/submit.mjs?standalone");
    assert.doesNotThrow(() => submitResult(replay));
  } finally {
    delete globalThis.window;
    delete globalThis.location;
  }
});

test('Match preserves the seed and version across retries without conflating distinct boards', async () => {
  const first = setup({ online: false });
  const game = {
    ...replay, mode: 'match:cricket', version: 1, seed: 47,
    moves: [[0, 1], 'up'],
  };
  first.submitter.submit(game);
  first.submitter.submit(game);
  first.submitter.submit({ ...game, seed: 50 });
  assert.equal(first.storage.length, 2);
  const restored = setup({ storage: first.storage });
  restored.submitter.resume();
  await restored.clock.advance(1500);
  assert.deepEqual(restored.requests.map(({ request }) => JSON.parse(request.body)), [game, { ...game, seed: 50 }]);
  assert.equal(first.storage.length, 0);
});
