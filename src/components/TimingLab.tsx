import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, RefreshCw, Waves, Timer, Gauge } from "lucide-react";
import { imageLightCurve, useBridgedFits } from "../lib/fitsStore";
import { DataBadge } from "./ui/Bits";

/* ------------------------------------------------------------------ */
/*  Parametreler                                                       */
/* ------------------------------------------------------------------ */

const N = 1024;

const DT_OPTIONS = [
  { label: "1/2048 s · 0–1024 Hz", dt: 1 / 2048 },
  { label: "1/256 s · 0–128 Hz", dt: 1 / 256 },
  { label: "1/8 s · 0–4 Hz", dt: 1 / 8 },
];

interface Params {
  rate: number; // ortalama sayım hızı (cts/s)
  qpoFreq: number;
  qpoFwhm: number;
  qpoRms: number; // fraksiyonel rms (0–0.5)
  redRms: number;
  beta: number; // kırmızı gürültü PSD eğimi
  dt: number;
}

const PRESETS: { id: string; label: string; sub: string; p: Params }[] = [
  {
    id: "sco",
    label: "Sco X-1 · kHz QPO",
    sub: "Δt = 1/2048 s · f₀ ≈ 850 Hz · NICER benzeri",
    p: { rate: 25000, qpoFreq: 850, qpoFwhm: 70, qpoRms: 0.18, redRms: 0.08, beta: 1.4, dt: 1 / 2048 },
  },
  {
    id: "crab",
    label: "Yengeç pulsarı · 29,6 Hz",
    sub: "Δt = 1/256 s · dar darbe",
    p: { rate: 5000, qpoFreq: 29.63, qpoFwhm: 1.2, qpoRms: 0.12, redRms: 0.02, beta: 1.0, dt: 1 / 256 },
  },
  {
    id: "grs",
    label: "GRS 1915+105 · LFQPO",
    sub: "Δt = 1/8 s · tip-C QPO",
    p: { rate: 9000, qpoFreq: 1.4, qpoFwhm: 0.34, qpoRms: 0.17, redRms: 0.13, beta: 1.7, dt: 1 / 8 },
  },
];

/* ------------------------------------------------------------------ */
/*  Sinyal üretimi + analiz                                            */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Verilen PSD şeklinden birim varyanslı, sıfır ortalamalı zaman serisi üretir (random-faz sentezi). */
function seriesFromShape(power: Float64Array, rnd: () => number): Float64Array {
  const x = new Float64Array(N);
  let sum = 0;
  for (let k = 1; k <= N / 2; k++) sum += power[k];
  if (sum <= 0) return x;
  for (let k = 1; k <= N / 2; k++) {
    if (power[k] <= 0) continue;
    const amp = Math.sqrt((2 * power[k]) / sum);
    const ph = rnd() * Math.PI * 2;
    const th = (Math.PI * 2 * k) / N;
    const c0 = Math.cos(th);
    const s0 = Math.sin(th);
    let c = Math.cos(ph);
    let s = Math.sin(ph);
    for (let n = 0; n < N; n++) {
      x[n] += amp * c;
      const nc = c * c0 - s * s0;
      s = s * c0 + c * s0;
      c = nc;
    }
  }
  return x;
}

interface Result {
  counts: Float64Array;
  time: Float64Array;
  mu: number;
  meanRate: number;
  fracRms: number;
  psd: Float64Array;
  freqs: Float64Array;
  qpoFreq: number;
  qpoFwhm: number;
  qpoRmsMeasured: number;
  qpoPeak: number;
  qpoContinuum: number;
  qpoSignat: number;
  smooth: Float64Array;
  fNyq: number;
  tTotal: number;
  fMinPlot: number;
}

/**
 * Leahy PSD üzerinde Lorentzian + sabit continuum fiti.
 * Ağırlıklar, önceki iterasyonun modelinden türetilir (w ≈ 1/model², Whittle benzeri);
 * böylece Poisson gürültüsünün düşük güçlü bınları fite hâkim olmaz.
 */
function fitQpo(psd: Float64Array, freqs: Float64Array, pk: number, n: number, muObs: number) {
  const half = psd.length - 1;
  const df = freqs[1] - freqs[0];
  const lo = Math.max(1, pk - 130);
  const hi = Math.min(half, pk + 130);

  const gammaList: number[] = [];
  for (let i = 0; i <= 50; i++) gammaList.push(0.5 * Math.pow(160 / 0.5, i / 50)); // HWHM, bın cinsinden

  // ilk tur: düz ağırlık; sonraki turlar: 1/model²
  let w = new Float64Array(half + 1);
  for (let k = lo; k <= hi; k++) w[k] = 1;

  let best = { f0b: pk, g: 12, A: 0, C: 1, sse: Infinity };
  for (let iter = 0; iter < 4; iter++) {
    let bestSse = Infinity;
    let bf0 = pk, bg = 12, bA = 0, bC = 1;
    for (const g of gammaList) {
      for (let dfb = -7; dfb <= 7; dfb += 0.5) {
        const f0b = pk + dfb;
        let Sw = 0, SwL = 0, SwLL = 0, SwP = 0, SwLP = 0, SwPP = 0;
        for (let k = lo; k <= hi; k++) {
          const L = 1 / (1 + Math.pow((k - f0b) / g, 2));
          const P = psd[k];
          const wk = w[k];
          Sw += wk; SwL += wk * L; SwLL += wk * L * L;
          SwP += wk * P; SwLP += wk * L * P; SwPP += wk * P * P;
        }
        const det = Sw * SwLL - SwL * SwL;
        if (Math.abs(det) < 1e-18) continue;
        const A = (Sw * SwLP - SwL * SwP) / det;
        const C = (SwLL * SwP - SwL * SwLP) / det;
        if (!(A > 0) || !(C > 0)) continue;
        // Σw(P − C − AL)² tek geçişte açılımla
        const sse = SwPP - 2 * C * SwP - 2 * A * SwLP + C * C * Sw + 2 * C * A * SwL + A * A * SwLL;
        if (sse < bestSse) {
          bestSse = sse; bf0 = f0b; bg = g; bA = A; bC = C;
        }
      }
    }
    if (!Number.isFinite(bestSse)) break;
    best = { f0b: bf0, g: bg, A: bA, C: bC, sse: bestSse };
    // yeni ağırlıklar: modelin kendisi
    for (let k = lo; k <= hi; k++) {
      const L = 1 / (1 + Math.pow((k - bf0) / bg, 2));
      const model = Math.max(bC + bA * L, 0.8);
      w[k] = 1 / (model * model);
    }
  }

  const gamma = best.g * df;
  // Tek taraflı (k=1..N/2) Leahy PSD: σ_rms² = A·π·γ_Hz / (Δf · N · μ)   (Δf = 1/(N·Δt))
  const rms = Math.sqrt(Math.max(0, best.A * Math.PI * gamma) / (df * n * muObs));
  return { f0: best.f0b * df, fwhm: 2 * gamma, amp: best.A, cont: best.C, rms };
}

function analyze(p: Params, seed: number): Result {
  const rnd = mulberry32(seed);
  const { rate, qpoFreq, qpoFwhm, qpoRms, redRms, beta, dt } = p;
  const mu = rate * dt;
  const fNyq = 0.5 / dt;
  const fMin = 1 / (N * dt);

  // kırmızı gürültü şekli: (f/f_min)^-β, düşük frekansta doygunluk
  const shapeRed = new Float64Array(N / 2 + 1);
  const shapeQpo = new Float64Array(N / 2 + 1);
  const gamma = Math.max(qpoFwhm / 2, 0.25 * fMin);
  for (let k = 1; k <= N / 2; k++) {
    const f = (k * fNyq) / (N / 2);
    shapeRed[k] = Math.pow(f / fMin, -beta) / (1 + Math.pow(f / fMin, -beta));
    shapeQpo[k] = 1 / (1 + Math.pow((f - qpoFreq) / gamma, 2));
  }
  const xRed = seriesFromShape(shapeRed, rnd);
  const xQpo = seriesFromShape(shapeQpo, rnd);

  const counts = new Float64Array(N);
  const time = new Float64Array(N);
  let sum = 0;
  for (let n = 0; n < N; n++) {
    const lam = Math.max(1e-3, mu * (1 + redRms * xRed[n] + qpoRms * xQpo[n]));
    // Poisson örneklemesi: küçük λ için Knuth, büyük λ için normal yaklaşım
    let k: number;
    if (lam < 30) {
      const L = Math.exp(-lam);
      let prob = 1;
      k = 0;
      do {
        k++;
        prob *= rnd();
      } while (prob > L && k < 400);
      k--;
    } else {
      const g = Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
      k = Math.max(0, Math.round(lam + Math.sqrt(lam) * g));
    }
    counts[n] = k;
    time[n] = n * dt;
    sum += k;
  }

  // DFT → Leahy-normalize PSD
  const meanBins = sum / N;
  const muObs = meanBins || 1e-9;
  const mean = meanBins;
  const psd = new Float64Array(N / 2 + 1);
  const freqs = new Float64Array(N / 2 + 1);
  let varSum = 0;
  for (let n = 0; n < N; n++) varSum += (counts[n] - mean) * (counts[n] - mean);

  for (let k = 1; k <= N / 2; k++) {
    const th = (Math.PI * 2 * k) / N;
    const c0 = Math.cos(th);
    const s0 = Math.sin(th);
    let c = 1;
    let s = 0;
    let re = 0;
    let im = 0;
    for (let n = 0; n < N; n++) {
      const v = counts[n] - mean;
      re += v * c;
      im -= v * s;
      const nc = c * c0 - s * s0;
      s = s * c0 + c * s0;
      c = nc;
    }
    psd[k] = (2 * (re * re + im * im)) / (N * muObs);
    freqs[k] = (k * fNyq) / (N / 2);
  }

  // hareketli medyan (continuum)
  const smooth = new Float64Array(N / 2 + 1);
  for (let k = 1; k <= N / 2; k++) {
    const a = Math.max(1, k - 6);
    const b = Math.min(N / 2, k + 6);
    const arr: number[] = [];
    for (let j = a; j <= b; j++) arr.push(psd[j]);
    arr.sort((x, y) => x - y);
    smooth[k] = arr[Math.floor(arr.length / 2)];
  }

  // QPO tepe araması
  let pk = 1;
  let best = 0;
  const searchFrom = Math.max(2 / (N * dt), 0.08 * fNyq);
  for (let k = 2; k <= N / 2 - 1; k++) {
    if (freqs[k] < searchFrom) continue;
    if (psd[k] > best && freqs[k] - freqs[k - 1] > 0) {
      best = psd[k];
      pk = k;
    }
  }
  // Lorentzian + continuum fiti: frekans, FWHM ve fraksiyonel rms
  const fit = fitQpo(psd, freqs, pk, N, muObs);

  return {
    counts, time, mu, meanRate: sum / N / dt, fracRms: Math.sqrt(varSum / N) / muObs, psd, freqs, fNyq, tTotal: N * dt,
    fMinPlot: fMin, qpoFreq: fit.f0, qpoFwhm: fit.fwhm, qpoRmsMeasured: fit.rms,
    qpoPeak: fit.cont + fit.amp, qpoContinuum: fit.cont, qpoSignat: (fit.cont + fit.amp) / Math.max(fit.cont, 1e-6), smooth,
  };
}


function RangeSlider({
  label, value, min, max, step, fmt, onChange, accent = "accent-cyan-400",
}: {
  label: string; value: number; min: number; max: number; step: number;
  fmt: (v: number) => string; onChange: (v: number) => void; accent?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
        <span>{label}</span>
        <span className="text-slate-200">{fmt(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className={`mt-1 w-full ${accent}`} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

export default function TimingLab() {
  const [params, setParams] = useState<Params>(PRESETS[0].p);
  const [seed, setSeed] = useState(7);
  const [presetId, setPresetId] = useState<string | null>("sco");
  const bridged = useBridgedFits();

  const sim = useMemo(() => analyze(params, seed), [params, seed]);
  const res = useMemo(() => {
    if (presetId !== "__fits__" || !bridged) return sim;
    const lc = imageLightCurve(bridged.data, bridged.nx, bridged.ny);
    const n = lc.length;
    const dt = 1 / n;
    const fNyq = 0.5 / dt;
    const fMin = 1 / (n * dt);
    const mean = lc.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0) / Math.max(1, n);
    const muObs = Math.max(mean, 1e-6);
    const varSum = lc.reduce((a, b) => a + (b - mean) ** 2, 0);
    const time = new Float64Array(n);
    const counts = new Float64Array(n);
    for (let i = 0; i < n; i++) { time[i] = i * dt; counts[i] = lc[i]; }
    const psd = new Float64Array(n / 2 + 1);
    const freqs = new Float64Array(n / 2 + 1);
    for (let k = 1; k <= n / 2; k++) {
      const th = (Math.PI * 2 * k) / n;
      const c0 = Math.cos(th);
      const s0 = Math.sin(th);
      let c = 1, s = 0, re = 0, im = 0;
      for (let j = 0; j < n; j++) {
        const v = lc[j] - mean;
        re += v * c;
        im -= v * s;
        const nc = c * c0 - s * s0;
        s = s * c0 + c * s0;
        c = nc;
      }
      psd[k] = (2 * (re * re + im * im)) / (n * muObs);
      freqs[k] = (k * fNyq) / (n / 2);
    }
    const smooth = new Float64Array(n / 2 + 1);
    for (let k = 1; k <= n / 2; k++) {
      let sum = 0, cnt = 0;
      for (let j = Math.max(1, k - 4); j <= Math.min(n / 2, k + 4); j++) { sum += psd[j]; cnt++; }
      smooth[k] = sum / Math.max(1, cnt);
    }
    const pk = psd.slice(1).reduce((b, v, i) => (v > psd[b + 1] ? i + 1 : b), 1);
    const fit = fitQpo(psd, freqs, pk, n, muObs);
    return {
      ...sim,
      counts, time, mu: muObs, meanRate: mean, fracRms: Math.sqrt(varSum / n) / muObs,
      psd, freqs, fNyq, tTotal: 1, fMinPlot: fMin,
      qpoFreq: fit.f0, qpoFwhm: fit.fwhm, qpoRmsMeasured: fit.rms,
      qpoPeak: fit.cont + fit.amp, qpoContinuum: fit.cont,
      qpoSignat: (fit.cont + fit.amp) / Math.max(fit.cont, 1e-6),
      smooth,
    };
  }, [presetId, bridged, sim]);

  const set = <K extends keyof Params>(k: K, v: Params[K]) => {
    setPresetId(null);
    setParams((p) => ({ ...p, [k]: v }));
  };

  const applyPreset = (id: string) => {
    const pr = PRESETS.find((x) => x.id === id);
    if (!pr) return;
    setParams(pr.p);
    setPresetId(id);
    setSeed((s) => s + 1);
  };

  /* --- çizim --- */
  const lcRef = useRef<HTMLCanvasElement>(null);
  const psdRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = lcRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth * dpr;
    const H = c.clientHeight * dpr;
    c.width = W;
    c.height = H;
    ctx.clearRect(0, 0, W, H);

    const maxC = Math.max(...Array.from(res.counts), 1);
    const padL = 44 * dpr;
    const padB = 22 * dpr;
    const padT = 8 * dpr;
    const plotW = W - padL - 8 * dpr;
    const plotH = H - padB - padT;

    // ızgara + y etiketleri
    ctx.font = `${9 * dpr}px "JetBrains Mono", monospace`;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (plotH / 4) * i;
      ctx.strokeStyle = "rgba(100,116,139,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - 8 * dpr, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(148,163,184,0.75)";
      ctx.fillText(String(Math.round(maxC * (1 - i / 4))), 6 * dpr, y + 3 * dpr);
    }
    // x etiketleri
    for (let i = 0; i <= 5; i++) {
      const x = padL + (plotW / 5) * i;
      const t = (res.tTotal / 5) * i;
      ctx.fillStyle = "rgba(148,163,184,0.75)";
      const label = res.tTotal < 1 ? `${(t * 1000).toFixed(0)} ms` : `${t.toFixed(1)} s`;
      ctx.fillText(label, x - 12 * dpr, H - 6 * dpr);
      ctx.strokeStyle = "rgba(100,116,139,0.10)";
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
    }

    // sayım noktaları / basamak eğrisi
    ctx.beginPath();
    for (let n = 0; n < N; n++) {
      const x = padL + (n / (N - 1)) * plotW;
      const y = padT + plotH * (1 - res.counts[n] / maxC);
      if (n === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(34,211,238,0.85)";
    ctx.lineWidth = 1.1 * dpr;
    ctx.stroke();

    // ortalama çizgisi
    const yMean = padT + plotH * (1 - res.mu / maxC);
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.strokeStyle = "rgba(244,114,182,0.8)";
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(padL, yMean);
    ctx.lineTo(W - 8 * dpr, yMean);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(244,114,182,0.9)";
    ctx.font = `${9.5 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText(`⟨counts/bin⟩ = ${res.mu.toFixed(3)}`, padL + 6 * dpr, Math.max(padT + 11 * dpr, yMean - 5 * dpr));
  }, [res]);

  useEffect(() => {
    const c = psdRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth * dpr;
    const H = c.clientHeight * dpr;
    c.width = W;
    c.height = H;
    ctx.clearRect(0, 0, W, H);

    const padL = 46 * dpr;
    const padB = 24 * dpr;
    const padT = 10 * dpr;
    const padR = 10 * dpr;
    const plotW = W - padL - padR;
    const plotH = H - padB - padT;

    const nHalf = N / 2;
    const xMin = Math.log10(res.fMinPlot);
    const xMax = Math.log10(res.fNyq);
    let yMaxV = 4;
    for (let k = 1; k <= nHalf; k++) if (res.psd[k] > yMaxV) yMaxV = res.psd[k];
    yMaxV *= 1.8;
    const yMin = 0.05;
    const yLo = Math.log10(yMin);
    const yHi = Math.log10(yMaxV);

    const X = (f: number) => padL + ((Math.log10(f) - xMin) / (xMax - xMin)) * plotW;
    const Y = (v: number) => padT + (1 - (Math.log10(Math.max(v, 1e-6)) - yLo) / (yHi - yLo)) * plotH;

    // log ızgara
    ctx.font = `${9 * dpr}px "JetBrains Mono", monospace`;
    for (let d = Math.ceil(xMin); d <= Math.floor(xMax); d++) {
      const x = X(Math.pow(10, d));
      ctx.strokeStyle = "rgba(100,116,139,0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + plotH);
      ctx.stroke();
      ctx.fillStyle = "rgba(148,163,184,0.8)";
      ctx.fillText(`${Math.pow(10, d)}`, x - 6 * dpr, H - 7 * dpr);
    }
    for (let d = Math.ceil(yLo); d <= Math.floor(yHi); d++) {
      const y = Y(Math.pow(10, d));
      ctx.strokeStyle = "rgba(100,116,139,0.16)";
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(148,163,184,0.8)";
      ctx.fillText(`10${sup(d)}`, 6 * dpr, y + 3 * dpr);
    }

    // beklenen Poisson gürültü seviyesi (Leahy 2)
    ctx.strokeStyle = "rgba(100,116,139,0.55)";
    ctx.setLineDash([3 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(padL, Y(2));
    ctx.lineTo(W - padR, Y(2));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(148,163,184,0.7)";
    ctx.fillText("Poisson (P=2)", padL + 5 * dpr, Y(2) - 4 * dpr);

    // ham PSD
    for (let k = 1; k <= nHalf; k++) {
      const f = res.freqs[k];
      const x = X(f);
      const y = Y(res.psd[k]);
      ctx.fillStyle = "rgba(125,211,252,0.55)";
      ctx.fillRect(x - 0.7 * dpr, y - 0.7 * dpr, 1.6 * dpr, 1.6 * dpr);
    }

    // hareketli medyan
    ctx.beginPath();
    for (let k = 1; k <= nHalf; k++) {
      const x = X(res.freqs[k]);
      const y = Y(res.smooth[k]);
      if (k === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(251,146,60,0.9)";
    ctx.lineWidth = 1.4 * dpr;
    ctx.stroke();

    // QPO Lorentzian
    ctx.beginPath();
    for (let k = 1; k <= nHalf; k++) {
      const f = res.freqs[k];
      const g = Math.max(res.qpoFwhm / 2, 0.25 * res.fMinPlot);
      const v = res.qpoContinuum + (res.qpoPeak - res.qpoContinuum) / (1 + Math.pow((f - res.qpoFreq) / g, 2));
      const x = X(f);
      const y = Y(v);
      if (k === 1) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#e879f9";
    ctx.lineWidth = 1.6 * dpr;
    ctx.stroke();

    // tepe işareti
    const px = X(res.qpoFreq);
    const py = Y(res.qpoPeak);
    ctx.strokeStyle = "rgba(232,121,249,0.85)";
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + plotH);
    ctx.stroke();
    ctx.fillStyle = "#e879f9";
    ctx.beginPath();
    ctx.arc(px, py, 3 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
    const lbl = `f₀ = ${res.qpoFreq >= 100 ? res.qpoFreq.toFixed(1) : res.qpoFreq.toFixed(3)} Hz`;
    ctx.fillText(lbl, Math.min(px + 6 * dpr, W - 110 * dpr), Math.max(padT + 12 * dpr, py - 8 * dpr));

    // eksen adları
    ctx.fillStyle = "rgba(148,163,184,0.85)";
    ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText("Frekans (Hz) →", W / 2 - 40 * dpr, H - 7 * dpr);
  }, [res]);

  /* --- arayüz --- */
  const fNyq = 0.5 / params.dt;
  const fMax = 0.9 * fNyq;
  const fMinQpo = Math.max(2 / (N * params.dt), 10 / (N * params.dt));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
            <Waves className="h-5 w-5 text-cyan-400" /> Zamanlama Laboratuvarı
          </h2>
          <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
            X-ışını zaman serisi analizinin özü: Poisson sayımlı bir ışık eğrisi üretilir, ayrık Fourier
            dönüşümüyle Leahy-normalize güç yoğunluğu spektrumu (PSD) hesaplanır ve bir QPO (quasi-periodic
            oscillation) tespit edilip frekansı, genişliği ve fraksiyonel rms genliği ölçülür. RXTE/NICER
            veri analizinin (XSPEC, Stingray) öğretim amaçlı sadeleştirilmiş halidir.
          </p>
        </div>
        <button
          onClick={() => setSeed((s) => s + 1)}
          className="flex items-center gap-2 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-2 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Yeni gerçekleme (seed {seed})
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        {/* kontroller */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Hazır kaynaklar
              {bridged && <DataBadge kind="real" detail={`FitsViewer'dan aktarılan görüntüden türetilen 1B ışık eğrisi: ${bridged.fileName}`} />}
            </h3>
            <div className="space-y-1.5">
              {bridged && (
                <button
                  onClick={() => { setPresetId("__fits__"); setSeed((s) => s + 1); }}
                  className={`w-full rounded border px-3 py-2 text-left font-mono text-[11px] transition-colors ${
                    presetId === "__fits__" ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200" : "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                  }`}
                >
                  <div className="font-semibold">★ Yüklenen FITS · 1B Işık Eğrisi</div>
                  <div className="text-[9px] text-emerald-300/70">{bridged.fileName} · satır toplamı</div>
                </button>
              )}
              {PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => applyPreset(pr.id)}
                  className={`w-full rounded border px-3 py-2 text-left font-mono text-[11px] transition-colors ${
                    presetId === pr.id ? "border-cyan-500/60 bg-cyan-500/10 text-cyan-200" : "border-slate-700 text-slate-400 hover:border-slate-500"
                  }`}
                >
                  <div className="font-semibold">{pr.label}</div>
                  <div className="text-[9px] text-slate-500">{pr.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <Timer className="h-3.5 w-3.5 text-cyan-400" /> Sinyal parametreleri
            </h3>
            <div className="space-y-3">
              <div>
                <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">Zaman çözünürlüğü Δt</div>
                <select
                  value={params.dt}
                  onChange={(e) => {
                    const dt = +e.target.value;
                    setPresetId(null);
                    setParams((p) => {
                      const fny = 0.5 / dt;
                      const fmin = Math.max(2 / (N * dt), 10 / (N * dt));
                      return { ...p, dt, qpoFreq: Math.min(Math.max(p.qpoFreq, fmin), 0.9 * fny), qpoFwhm: Math.min(p.qpoFwhm, 0.2 * fny) };
                    });
                  }}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-[11px] text-slate-200"
                >
                  {DT_OPTIONS.map((o) => (
                    <option key={o.dt} value={o.dt}>{o.label}</option>
                  ))}
                </select>
              </div>
              <RangeSlider label="Ortalama sayım hızı" value={params.rate} min={500} max={60000} step={100} fmt={(v) => `${v.toLocaleString("tr-TR")} cts/s`} onChange={(v) => set("rate", v)} />
              <RangeSlider label="QPO frekansı" value={params.qpoFreq} min={fMinQpo} max={fMax} step={(fMax - fMinQpo) / 400} fmt={(v) => `${v >= 100 ? v.toFixed(1) : v.toFixed(3)} Hz`} onChange={(v) => set("qpoFreq", v)} accent="accent-fuchsia-400" />
              <RangeSlider label="QPO genişliği (FWHM)" value={params.qpoFwhm} min={params.dt * 1.5} max={fNyq * 0.25} step={(fNyq * 0.25 - params.dt * 1.5) / 300} fmt={(v) => `${v >= 100 ? v.toFixed(1) : v.toFixed(3)} Hz`} onChange={(v) => set("qpoFwhm", v)} accent="accent-fuchsia-400" />
              <RangeSlider label="QPO fraksiyonel rms" value={params.qpoRms} min={0} max={0.4} step={0.005} fmt={(v) => `%${(v * 100).toFixed(1)}`} onChange={(v) => set("qpoRms", v)} accent="accent-fuchsia-400" />
              <RangeSlider label="Kırmızı gürültü rms" value={params.redRms} min={0} max={0.4} step={0.005} fmt={(v) => `%${(v * 100).toFixed(1)}`} onChange={(v) => set("redRms", v)} accent="accent-orange-400" />
              <RangeSlider label="Kırmızı gürültü eğimi β" value={params.beta} min={0} max={2.5} step={0.05} fmt={(v) => v.toFixed(2)} onChange={(v) => set("beta", v)} accent="accent-orange-400" />
            </div>
            <p className="mt-3 border-t border-slate-800 pt-2 font-mono text-[10px] leading-relaxed text-slate-500">
              Toplam süre N·Δt = {res.tTotal < 1 ? `${(res.tTotal * 1000).toFixed(0)} ms` : `${res.tTotal.toFixed(1)} s`} ·
              N = {N} bın · Nyquist = {fNyq >= 100 ? fNyq.toFixed(0) : fNyq.toFixed(2)} Hz ·
              en düşük frekans {res.fMinPlot.toFixed(3)} Hz.
            </p>
          </div>
        </div>

        {/* çizimler + metrikler */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
                <Activity className="h-4 w-4 text-cyan-400" /> IŞIK EĞRİSİ — Poisson sayımları
              </h3>
              <span className="font-mono text-[10px] text-slate-500">kesikli çizgi: ortalama bın sayımı · toplam {res.counts.reduce((a, b) => a + b, 0).toLocaleString("tr-TR")} foton</span>
            </div>
            <canvas ref={lcRef} className="h-56 w-full" />
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
                <Waves className="h-4 w-4 text-fuchsia-400" /> GÜÇ YOĞUNLUĞU SPEKTRUMU (Leahy)
              </h3>
              <div className="flex gap-4 font-mono text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-sky-400" /> PSD</span>
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-orange-400" /> continuum</span>
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-fuchsia-400" /> QPO Lorentzian</span>
              </div>
            </div>
            <canvas ref={psdRef} className="h-80 w-full" />
            <p className="mt-1 font-mono text-[10px] leading-relaxed text-slate-500">
              Beyaz gürültü için ⟨P⟩ = 2 (Leahy normalizasyonu); toplam PSD istatistiği 2N serbestlik dereceli χ² dağılımına uyar.
              Kırmızı gürültü, düşük frekanslarda gücü artıran kırılmalı (bent) bir law; QPO ise Lorentzian tepe olarak modellenir.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { l: "Ölçülen ortalama hız", v: `${res.meanRate.toFixed(0)} cts/s`, c: "text-cyan-300" },
              { l: "Gözlenen fraksiyonel rms (Poisson dahil)", v: `%${(res.fracRms * 100).toFixed(1)}`, c: "text-slate-100" },
              { l: "QPO tepe / continuum", v: res.qpoSignat.toFixed(1), c: res.qpoSignat > 6 ? "text-emerald-300" : res.qpoSignat > 3 ? "text-amber-300" : "text-slate-400" },
              { l: "Tespit (girdi → ölçüm)", v: `${res.qpoRmsMeasured > 0 ? `%${(res.qpoRmsMeasured * 100).toFixed(1)}` : "—"} ← %${(params.qpoRms * 100).toFixed(1)}`, c: "text-fuchsia-300" },
            ].map((m) => (
              <div key={m.l} className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{m.l}</div>
                <div className={`mt-1 font-display text-xl font-bold ${m.c}`}>{m.v}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <Gauge className="h-4 w-4 text-emerald-400" /> OTOMATİK QPO ANALİZİ
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full font-mono text-[11px]">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500">
                    {["Parametre", "Girdi (simülasyon)", "PSD'den ölçüm", "Sapma"].map((h) => (
                      <th key={h} className="px-2 py-1.5 text-left font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Merkez frekans", `${params.qpoFreq.toFixed(3)} Hz`, `${res.qpoFreq.toFixed(3)} Hz`, res.qpoFreq > 0 ? `%${(((res.qpoFreq - params.qpoFreq) / params.qpoFreq) * 100).toFixed(2)}` : "—"],
                    ["FWHM", `${params.qpoFwhm.toFixed(3)} Hz`, `${res.qpoFwhm.toFixed(3)} Hz`, res.qpoFwhm > 0 ? `%${(((res.qpoFwhm - params.qpoFwhm) / params.qpoFwhm) * 100).toFixed(1)}` : "—"],
                    ["Fraksiyonel rms", `%${(params.qpoRms * 100).toFixed(2)}`, `%${(res.qpoRmsMeasured * 100).toFixed(2)}`, params.qpoRms > 0 ? `%${(((res.qpoRmsMeasured - params.qpoRms) / params.qpoRms) * 100).toFixed(1)}` : "—"],
                    ["Tepe gücü (Leahy)", "—", res.qpoPeak.toFixed(1), "—"],
                    ["Yerel continuum", "—", res.qpoContinuum.toFixed(1), "—"],
                  ].map((row) => (
                    <tr key={row[0]} className="border-b border-slate-800/50 text-slate-300">
                      <td className="px-2 py-1.5 text-slate-400">{row[0]}</td>
                      <td className="px-2 py-1.5">{row[1]}</td>
                      <td className="px-2 py-1.5 text-cyan-300">{row[2]}</td>
                      <td className="px-2 py-1.5 text-slate-500">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 font-mono text-[10px] leading-relaxed text-slate-500">
              Ölçümler tek bir 1024-bınlık gerçeklemeden gelir; frekanslardaki ayrım Δf = 1/(NΔt) = {res.fMinPlot.toFixed(3)} Hz'dir.
              Zayıf QPO'lar (rms ≲ %5) veya kısa gözlemlerde sapmalar büyür — gerçek analizde birkaç bağımsız aralık birleştirilir.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function sup(n: number): string {
  const map: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return String(n).split("").map((c) => map[c] ?? c).join("");
}
