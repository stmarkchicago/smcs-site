// Remembers the last answers from the server in this browser, so a returning
// visitor sees the page instantly while a fresh copy loads in the background.
// Private windows or blocked storage simply skip this and load normally.

const PREFIX = 'site-cache:v1:';

export function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeCache(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: not needed, the site still works */
  }
}

export function clearCache(key: string): void {
  try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
}
