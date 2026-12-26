// Local cache inspector + user-verified FTPS connection log (never fabricates remote status).
const LOG_KEY = "heasarc.panel.ftps.verified.v1";

export interface Verification { at: string; path: string; tool: string; ok: boolean; note: string }

export function loadVerifications(): Verification[] {
  try { const x = JSON.parse(localStorage.getItem(LOG_KEY) || "[]"); return Array.isArray(x) ? x : []; }
  catch { return []; }
}
export function addVerification(v: Verification): Verification[] {
  const next = [v, ...loadVerifications()].slice(0, 40);
  try { localStorage.setItem(LOG_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  return next;
}
export function clearVerifications(): void {
  try { localStorage.removeItem(LOG_KEY); } catch { /* ignore */ }
}

export function listLocalCacheKeys(): { key: string; bytes: number }[] {
  const out: { key: string; bytes: number }[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      out.push({ key: k, bytes: (localStorage.getItem(k) ?? "").length * 2 });
    }
  } catch { /* ignore */ }
  return out.sort((a, b) => b.bytes - a.bytes);
}
export async function clearIndexedDbCache(): Promise<void> {
  try {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase("heasarc-panel-cache");
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      req.onblocked = () => resolve();
    });
  } catch { /* ignore */ }
}
