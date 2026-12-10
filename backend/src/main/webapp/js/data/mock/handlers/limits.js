const WINDOW_MS = 10 * 60 * 1000;
export const LOGIN_KEY = 'verda_mock_login_attempts_v3';
export const AI_KEY = 'verda_mock_ai_usage_v3';

export function recentUses(key, identifier, stamp = Date.now()) {
  let entries;
  try {
    entries = new Map(JSON.parse(localStorage.getItem(key) ?? '[]'));
  } catch {
    entries = new Map();
  }

  const recorded = entries.get(identifier);
  const latest = Array.isArray(recorded)
    ? recorded.filter(
        (time) => Number.isFinite(time) && stamp - time < WINDOW_MS,
      )
    : [];

  function persist() {
    localStorage.setItem(key, JSON.stringify([...entries].slice(-100)));
  }

  return {
    count: latest.length,
    add() {
      entries.delete(identifier);
      entries.set(identifier, [...latest, stamp]);
      persist();
    },
    clear() {
      entries.delete(identifier);
      persist();
    },
  };
}
