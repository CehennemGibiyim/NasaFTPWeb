// Browser-local timestamped cache (IndexedDB with localStorage fallback) for dir listings,
// news feeds and profile version history. No server-side persistence.

const DB = "heasarc-panel-cache";
const STORE = "entries";

export interface CacheEntry<T> {
  key: string;
  value: T;
  fetchedAt: string;
  ttlMs: number;
}

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") { resolve(null); return; }
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "key" }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

export async function cacheSet<T>(key: string, value: T, ttlMs = 3600000): Promise<void> {
  const entry: CacheEntry<T> = { key, value, fetchedAt: new Date().toISOString(), ttlMs };
  const db = await openDb();
  if (!db) {
    try { localStorage.setItem(`${DB}.${key}`, JSON.stringify(entry)); } catch { /* ignore */ }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
  db.close();
}

export async function cacheGet<T>(key: string): Promise<CacheEntry<T> | null> {
  const db = await openDb();
  if (!db) {
    try {
      const raw = localStorage.getItem(`${DB}.${key}`);
      return raw ? (JSON.parse(raw) as CacheEntry<T>) : null;
    } catch { return null; }
  }
  const val = await new Promise<CacheEntry<T> | null>((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve((req.result as CacheEntry<T>) ?? null);
    req.onerror = () => resolve(null);
  });
  db.close();
  return val;
}

export function isFresh(entry: CacheEntry<unknown> | null): boolean {
  if (!entry) return false;
  return Date.now() - new Date(entry.fetchedAt).getTime() < entry.ttlMs;
}

// Version history of user profile snapshots (localStorage stack, capped at 40)
const HISTORY_KEY = "heasarc.panel.history.v1";
export interface Snapshot { at: string; label: string; state: string }

export function loadHistory(): Snapshot[] {
  try { const x = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); return Array.isArray(x) ? x : []; }
  catch { return []; }
}
export function pushHistory(label: string, state: unknown): Snapshot[] {
  const list = [{ at: new Date().toISOString(), label, state: JSON.stringify(state) }, ...loadHistory()].slice(0, 40);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch { /* ignore */ }
  return list;
}
export function clearHistory(): void {
  try { localStorage.removeItem(HISTORY_KEY); } catch { /* ignore */ }
}
