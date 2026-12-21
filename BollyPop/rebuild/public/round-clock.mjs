// A move received at exactly 20 seconds can still win.
export const LIMIT_MS = 20_000;

export function timeGrade(ms) {
  if (!Number.isFinite(ms) || ms < 0 || ms > LIMIT_MS) return null;
  if (ms < 12_000) return 'Brilliant';
  if (ms < 15_000) return 'Very good';
  if (ms < 18_000) return 'Good';
  return 'Okay';
}

export function clockFace(ms) {
  const left = Math.max(0, LIMIT_MS - ms);
  const seconds = Math.ceil(left / 1000);
  const phase = ms > LIMIT_MS ? 'expired' : seconds <= 5 ? 'urgent' : 'main';
  return {
    phase, seconds, fraction: left / LIMIT_MS,
    // Schedule at the next visible change. Never rely on callbacks arriving on time.
    delay: left > 0 ? Math.ceil(left - (seconds - 1) * 1000) : 1,
  };
}

// Save only elapsed play time. performance.now() belongs to the current page
// and must never be compared with a timestamp from a previous session.
export function roundClock(savedMs, now = () => performance.now()) {
  let saved = Number.isFinite(savedMs) && savedMs >= 0 ? Math.min(savedMs, LIMIT_MS + 1) : null;
  let since = null;
  function elapsed() {
    if (since === null) return saved;
    return Math.min(LIMIT_MS + 1, saved + Math.max(0, now() - since));
  }
  return {
    elapsed,
    get running() { return since !== null; },
    start() {
      if (since !== null) return;
      saved ??= 0;
      since = now();
    },
    pause(at = elapsed()) {
      since = null;
      saved = at;
    },
  };
}
