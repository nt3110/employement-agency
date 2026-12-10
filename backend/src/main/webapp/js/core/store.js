const values = {
  user: null,
  lang: 'vi',
  unreadCount: 0,
  savedJobIds: new Set(),
};
const observers = new Map();
export const store = {
  get: (key) => values[key],
  set(key, value) {
    values[key] = value;
    observers.get(key)?.forEach((fn) => fn(value));
  },
  subscribe(key, fn) {
    if (!observers.has(key)) observers.set(key, new Set());
    observers.get(key).add(fn);
    return () => observers.get(key)?.delete(fn);
  },
};
