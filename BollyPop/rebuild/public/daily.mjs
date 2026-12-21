// Use the player's local calendar. The UTC ordinal keeps consecutive
// midnights one day apart even across daylight saving changes.
export function dayNumber(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function dailyGoal(saved, day = dayNumber(), win = null) {
  const isToday = saved?.day === day;
  const boards = new Set(isToday && Array.isArray(saved.boards) ? saved.boards.filter(
    key => /^(bollywood|politics|cricket):([1-9]\d{0,2}|1000)$/.test(key)
  ).slice(0,3) : []);
  const streak = Number.isSafeInteger(saved?.streak) && saved.streak > 0 ? saved.streak : 0;
  const previous = isToday || (saved?.day === day - 1 && saved?.boards?.length === 3) ? streak : 0;
  const wasComplete = boards.size === 3;
  if (!wasComplete && win) boards.add(win);
  return { day, boards:[...boards], streak:previous + Number(!wasComplete && boards.size === 3) };
}

export const seconds = ms => (Math.floor(ms / 100) / 10).toFixed(1) + 's';
