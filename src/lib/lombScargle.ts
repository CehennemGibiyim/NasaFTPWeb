// Lomb-Scargle periodogram for unevenly sampled light curves + cross-correlation lag estimation.
export interface PeriodogramPoint { freq: number; power: number }

export function lombScargle(t: number[], y: number[], freqs: number[]): PeriodogramPoint[] {
  const n = Math.min(t.length, y.length);
  const mean = y.slice(0, n).reduce((a, b) => a + b, 0) / Math.max(1, n);
  const v = y.slice(0, n).map((x) => x - mean);
  const variance = v.reduce((s, x) => s + x * x, 0) / Math.max(1, n);
  if (variance <= 0) return freqs.map((freq) => ({ freq, power: 0 }));
  return freqs.map((freq) => {
    const w = 2 * Math.PI * freq;
    let ss = 0, cc = 0, sy = 0, cy = 0;
    for (let i = 0; i < n; i++) {
      const a = w * t[i], s = Math.sin(2 * a), c = Math.cos(2 * a);
      ss += s; cc += c; sy += s * v[i]; cy += c * v[i];
    }
    const tau = Math.atan2(ss, cc) / (2 * w);
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) {
      const x = w * (t[i] - tau);
      const co = Math.cos(x);
      num += v[i] * co; den += co * co;
    }
    const power = den > 1e-9 ? ((num * num) / den + (sy * sy + cy * cy) / Math.max(1e-9, n)) / (2 * variance * n) : 0;
    return { freq, power: Math.max(0, Math.min(1, power)) };
  });
}

export interface LagResult { lag: number; corr: number }
export function crossCorrelationLag(t1: number[], y1: number[], y2: number[], maxLag: number, steps = 41): LagResult[] {
  const n = Math.min(t1.length, y1.length, y2.length);
  const m1 = y1.slice(0, n).reduce((a, b) => a + b, 0) / Math.max(1, n);
  const m2 = y2.slice(0, n).reduce((a, b) => a + b, 0) / Math.max(1, n);
  const a = y1.slice(0, n).map((x) => x - m1), b = y2.slice(0, n).map((x) => x - m2);
  const norm = Math.sqrt(a.reduce((s, x) => s + x * x, 0) * b.reduce((s, x) => s + x * x, 0)) || 1;
  const out: LagResult[] = [];
  for (let k = 0; k < steps; k++) {
    const lag = -maxLag + (2 * maxLag * k) / (steps - 1);
    let sum = 0, cnt = 0;
    for (let i = 0; i < n; i++) {
      const shifted = i + Math.round(lag * 2); // index shift in 0.5-sample units
      if (shifted >= 0 && shifted < n) { sum += a[i] * b[shifted]; cnt++; }
    }
    out.push({ lag, corr: cnt ? sum / norm : 0 });
  }
  return out;
}
