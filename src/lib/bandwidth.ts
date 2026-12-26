// Download plan bandwidth/quota simulation and honest real-size HEAD discovery.
export interface BandwidthPlan {
  paths: string[];
  estimatedBytes: number;
  parallel: number;
  mbps: number;
  seconds: number;
}
// Rough illustrative per-path size heuristics (NOT measured archive sizes).
export function estimatePathBytes(path: string): number {
  const p = path.toLowerCase();
  const base = p.includes("nustar") ? 1.4e9 : p.includes("xmm") ? 2.2e9 : p.includes("chandra") ? 1.8e9
    : p.includes("nicer") ? 3.2e8 : p.includes("fermi") ? 6.0e8 : p.includes("rxte") ? 4.5e8 : 8.0e8;
  return p.endsWith("/") ? base * 3 : base * 0.25;
}
export function estimatePlan(paths: string[], mbps = 20, parallel = 4): BandwidthPlan {
  const estimatedBytes = paths.reduce((s, p) => s + estimatePathBytes(p), 0);
  const effectiveMbps = mbps * Math.max(1, Math.min(16, parallel));
  const seconds = effectiveMbps > 0 ? (estimatedBytes * 8) / (effectiveMbps * 1e6) : Infinity;
  return { paths, estimatedBytes, parallel, mbps, seconds };
}
export function formatBytes(b: number): string {
  if (!Number.isFinite(b)) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 ** 2) return `${(b / 1024).toFixed(1)} kB`;
  if (b < 1024 ** 3) return `${(b / 1024 ** 2).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(2)} GB`;
}
export function formatDuration(s: number): string {
  if (!Number.isFinite(s)) return "—";
  if (s < 60) return `${Math.round(s)} s`;
  if (s < 3600) return `${(s / 60).toFixed(1)} min`;
  if (s < 86400) return `${(s / 3600).toFixed(1)} h`;
  return `${(s / 86400).toFixed(1)} d`;
}

/** Probe Content-Length on the documented HTTPS counterpart; returns null when blocked/unavailable. */
export async function probeRealSize(httpsUrl: string, signal?: AbortSignal): Promise<number | null> {
  try {
    const res = await fetch(httpsUrl, { method: "HEAD", signal });
    if (!res.ok) return null;
    const len = Number(res.headers.get("content-length"));
    return Number.isFinite(len) && len > 0 ? len : null;
  } catch {
    return null;
  }
}
