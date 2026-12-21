const KEY_PREFIX = "mania-match.pending-result.v1:";
const COOLDOWN_KEY = "mania-match.result-cooldown.v1";
const MAX_PENDING = 50;
const MAX_ATTEMPTS = 8;
const TIMEOUT_MS = 8_000;
const MAX_BACKOFF_MS = 60_000;
const RECONNECT_SPREAD_MS = 12_000;
const MAX_TIMER_MS = 2_147_483_647;

function retryAfter(response, now) {
  const value = response?.headers?.get("Retry-After");
  if (!value) return 0;
  const delay = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isNaN(delay) ? 0 : Math.max(0, Math.min(delay, Number.MAX_SAFE_INTEGER - now));
}

export function createSubmitter({
  getStorage,
  fetchResult,
  isOnline,
  setTimer,
  clearTimer,
  withLock = (work) => work(),
  now = Date.now,
  random = Math.random,
}) {
  const inMemory = new Map();
  let timer;
  let running = false;
  let spreadBacklog = !isOnline() || pending().length > 0;
  let nextRequestAt = now() + Math.floor(random() * 1000);
  let cooldownUntil = 0;

  function pending() {
    const entries = new Map();
    try {
      const storage = getStorage();
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (!key?.startsWith(KEY_PREFIX)) continue;
        try {
          const record = JSON.parse(storage.getItem(key));
          if (typeof record?.body === "string"
            && Number.isFinite(record.retryAt)
            && Number.isFinite(record.queuedAt)
            && Number.isInteger(record.attempts)) entries.set(key, record);
        } catch {
          // Ignore a damaged entry.
        }
      }
    } catch {
      // Queue in memory when localStorage is unavailable.
    }
    for (const [key, record] of inMemory) entries.set(key, record);
    return [...entries].sort(([, first], [, second]) => first.queuedAt - second.queuedAt);
  }

  function save(key, record) {
    try {
      getStorage().setItem(key, JSON.stringify(record));
      inMemory.delete(key);
    } catch {
      inMemory.set(key, record);
    }
  }

  function remove(key) {
    inMemory.delete(key);
    try {
      getStorage().removeItem(key);
    } catch {
      // The server accepts repeated submissions without overwriting a better result.
    }
  }

  function sharedCooldown() {
    try {
      const stored = Number(getStorage().getItem(COOLDOWN_KEY));
      if (Number.isSafeInteger(stored)) cooldownUntil = Math.max(cooldownUntil, stored);
    } catch {
      // With storage blocked, keep the cooldown for this tab.
    }
    return cooldownUntil;
  }

  function deferEndpoint(until) {
    if (until <= sharedCooldown()) return;
    cooldownUntil = until;
    try {
      getStorage().setItem(COOLDOWN_KEY, String(until));
    } catch {
      // This tab can still honor the cooldown.
    }
  }

  async function deliver(key, record) {
    const attempts = Math.min(record.attempts + 1, MAX_ATTEMPTS);
    const storedAttempts = Math.min(attempts, MAX_ATTEMPTS - 1);
    const backoff = Math.min(2_000 * 2 ** (attempts - 1), MAX_BACKOFF_MS);
    const delay = Math.floor(backoff * (0.5 + random() * 0.5));
    // A closed tab or a throttled request must be able to retry the final attempt.
    save(key, { ...record, attempts: storedAttempts, retryAt: now() + TIMEOUT_MS + delay });

    let response;
    const abort = new AbortController();
    const timeout = setTimer(() => abort.abort(), TIMEOUT_MS);
    try {
      response = await fetchResult("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: record.body,
        signal: abort.signal,
      });
    } catch {
      // Timeouts and other network errors can be retried.
    } finally {
      clearTimer(timeout);
    }

    const status = response?.status;
    const transient = !response || status === 408 || status === 429 || status >= 500;
    if (!transient) {
      remove(key);
      return;
    }

    const finishedAt = now();
    const minimumDelay = retryAfter(response, finishedAt);
    // A common Retry-After value is a lower bound, so spread clients after it.
    const spread = minimumDelay > 0 ? Math.min(MAX_BACKOFF_MS, Math.max(1000, minimumDelay / 2)) : 0;
    const retryAt = Math.min(Number.MAX_SAFE_INTEGER, finishedAt + Math.max(delay, minimumDelay) + Math.floor(random() * spread));
    if (status === 429 || (status === 503 && minimumDelay > 0)) deferEndpoint(retryAt);
    if (status !== 429 && attempts >= MAX_ATTEMPTS) {
      remove(key);
      return;
    }
    if (pending().some(([queuedKey]) => queuedKey === key)) {
      save(key, { ...record, attempts: storedAttempts, retryAt });
    }
  }

  function resume() {
    clearTimer(timer);
    timer = undefined;
    if (!isOnline()) {
      spreadBacklog = true;
      return;
    }
    if (running) return;
    const [entry] = pending();
    const current = now();
    if (spreadBacklog && entry) {
      nextRequestAt = Math.max(nextRequestAt, current + Math.floor(random() * RECONNECT_SPREAD_MS));
    }
    spreadBacklog = false;
    if (!entry) return;
    const readyAt = Math.max(entry[1].retryAt, nextRequestAt, sharedCooldown());
    timer = setTimer(flush, Math.min(MAX_TIMER_MS, Math.max(0, readyAt - current)));
  }

  async function flush() {
    running = true;
    try {
      await withLock(async () => {
        if (!isOnline()) return;
        const [entry] = pending();
        if (entry && Math.max(entry[1].retryAt, nextRequestAt, sharedCooldown()) <= now()) {
          await deliver(...entry);
        }
      });
    } catch {
      // A temporary lock or storage failure can wait for the next scheduled pass.
    } finally {
      nextRequestAt = now() + 500 + Math.floor(random() * 500);
      running = false;
      resume();
    }
  }

  function submit(replay) {
    try {
      const { player, mode, number, moves, seed, version, legacyTurns } = replay;
      const body = JSON.stringify({ player, mode, number, moves, seed, version, legacyTurns });
      // A repeated win with the same replay keeps its previous retry schedule.
      const identity = [player, mode, number, moves];
      if (version !== undefined) identity.push(version, seed);
      if (legacyTurns !== undefined) identity.push(legacyTurns);
      const key = KEY_PREFIX + JSON.stringify(identity);
      const entries = pending();
      if (!entries.some(([queuedKey]) => queuedKey === key)) {
        const excess = Math.max(0, entries.length - MAX_PENDING + 1);
        for (const [oldestKey] of entries.slice(0, excess)) {
          remove(oldestKey);
        }
        const queuedAt = now();
        save(key, { body, queuedAt, retryAt: queuedAt, attempts: 0 });
      }
      resume();
    } catch {
      // A win remains playable even if a result cannot be queued.
    }
  }

  return { submit, resume };
}

const browser = typeof window === "undefined" || !["http:", "https:"].includes(location.protocol)
  ? null
  : createSubmitter({
    getStorage: () => window.localStorage,
    fetchResult: (...args) => window.fetch(...args),
    isOnline: () => window.navigator.onLine !== false,
    setTimer: (...args) => window.setTimeout(...args),
    clearTimer: (timer) => window.clearTimeout(timer),
    withLock: (work) => window.navigator.locks
      ? window.navigator.locks.request(KEY_PREFIX, { ifAvailable: true }, (lock) => lock && work())
      : work(),
  });

if (browser) {
  window.addEventListener("online", browser.resume);
  window.addEventListener("offline", browser.resume);
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === COOLDOWN_KEY || event.key.startsWith(KEY_PREFIX)) browser.resume();
  });
  browser.resume();
}

export function submitResult(replay) {
  browser?.submit(replay);
}
