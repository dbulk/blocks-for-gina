// Storage can be blocked (private browsing, cookie settings) or full. The game
// still plays then; it just won't remember anything.

/** The stored value, or null if it's missing, unreadable or storage is blocked */
const loadStored = (key: string): unknown => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

const saveStored = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch { /* As above */ }
};

const removeStored = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch { /* As above */ }
};

export { loadStored, removeStored, saveStored };
