import { DATA_SOURCE } from '../config.js';

// A new mock data revision should not reuse a cached session from older demo IDs.
const key = DATA_SOURCE === 'mock' ? 'verda_mock_session_v3' : 'verda_session';

export function session() {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Number.isInteger(value?.id) ? value : null;
  } catch {
    return null;
  }
}

export function setSession(value) {
  if (value) localStorage.setItem(key, JSON.stringify(value));
  else localStorage.removeItem(key);
}
