import { useEffect, useMemo, useRef, useState } from "react";
import { LineChart, FlaskConical, Sparkles, RefreshCw, Sigma, Grid3x3 } from "lucide-react";
import { imagePseudoSpectrum, useBridgedFits } from "../lib/fitsStore";
import { pickSpectrumColumns } from "../lib/fitsTable";
import { DataBadge } from "./ui/Bits";
import ResponseMatrix from "./ResponseMatrix";

/* ------------------------------------------------------------------ */
/*  Model: soğurulmuş güç yasası + Gauss çizgisi                       */
/* ------------------------------------------------------------------ */

const N = 440;
const E_MIN = 0.3;
const E_MAX = 30;
const GEOM = Math.exp(Math.log(E_MAX / E_MIN) / N);

const ENERGY: number[] = [];
const DE: number[] = [];
{
  let e = E_MIN;
  for (let i = 0; i < N; i++) {
    const e2 = e * GEOM;
    ENERGY.push(Math.sqrt(e * e2));
    DE.push(e2 - e);
    e = e2;
  }
}

/** Yaklaşık foto-elektrik soğurma tesir kesiti (cm²): σ ≈ 1e-22 (E/1 keV)^-3. */
function sigmaPE(e: number): number {
  return 1e-22 * Math.pow(e, -3);
}

interface ModelParams {
  nhLog: number; // log10(NH / cm^-2)
  gamma: number;
  kLog: number; // log10(K / ph cm^-2 s^-1 keV^-1 at 1 keV)
  lineE: number;
  lineSigma: number;
  ew: number; // keV
  expKs: number;
  seed: number;
}

const PRESETS: { id: string; label: string; sub: string; p: ModelParams }[] = [
  {
    id: "seyfert",
    label: "Seyfert 1 · tipik AGN",
    sub: "NH = 10²¹·⁵ cm⁻² · Γ = 1,8 · EW ≈ 150 eV",
    p: { nhLog: 21.5, gamma: 1.8, kLog: -1.8, lineE: 6.4, lineSigma: 0.08, ew: 0.15, expKs: 40, seed: 4151 },
  },
  {
    id: "ctagn",
    label: "Compton-kalın AGN",
    sub: "NH = 5×10²³ cm⁻² · güçlü Fe Kα",
    p: { nhLog: 23.7, gamma: 1.9, kLog: -1.5, lineE: 6.4, lineSigma: 0.12, ew: 0.7, expKs: 90, seed: 1068 },
  },
  {
    id: "xrb",
    label: "X-ışını ikilisi (LMXB)",
    sub: "NH = 3×10²¹ cm⁻² · Γ = 1,6 · geniş çizgi",
    p: { nhLog: 21.48, gamma: 1.6, kLog: -1.6, lineE: 6.6, lineSigma: 0.25, ew: 0.09, expKs: 12, seed: 1820 },
  },
  {
    id: "soft",
    label: "Düşük soğurmalı çıplak kaynak",
    sub: "NH = 10²⁰ cm⁻² · Γ = 2,4",
    p: { nhLog: 20, gamma: 2.4, kLog: -2.2, lineE: 6.4, lineSigma: 0.05, ew: 0.04, expKs: 25, seed: 2210 },
  },
];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Sabit Gauss gürültü dizisi (parametre değişince veri tutarlı kalsın). */
const Z: number[] = (() => {
  const rnd = mulberry32(987654321);
  const out: number[] = [];
  for (let i = 0; i < N * 3; i++) {
    const u1 = rnd() || 1e-9;
    const u2 = rnd();
    out.push(Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2));
  }
  return out;
})();

function effectiveArea(e: number): number {
  // 1000 cm² @ 3 keV; enerjiyle hafif artan (temsilî dedektör eğrisi)
  return 1000 * Math.pow(e / 3, 0.25);
}

interface Computed {
  cont: number[]; // sürekli (soğurulmuş güç yasası) photon flux
  line: number[]; // Gauss çizgi bileşeni
  total: number[];
  modelCounts: number[]; // beklenen sayım
  data: number[]; // gürültülü veri
  err: number[];
  xc2Cont: number;
  xc2Full: number;
  dof: number;
  lineFlux: number;
  flux2_10: number;
  flux0_5_2: number;
  flux10_30: number;
  photonFlux: number;
  ews: number;
  totalCounts: number;
  valid: number;
}

function computeModel(p: ModelParams): Computed {
  const nh = Math.pow(10, p.nhLog);
  const K = Math.pow(10, p.kLog);
  const cont: number[] = [];
  const line: number[] = [];
  const total: number[] = [];
  const modelCounts: number[] = [];
  const data: number[] = [];
  const err: number[] = [];

  for (let i = 0; i < N; i++) {
    const e = ENERGY[i];
    const c = K * Math.pow(e, -p.gamma) * Math.exp(-nh * sigmaPE(e));
    cont.push(c);
    line.push(0);
    total.push(c);
  }

  // Gauss çizgi: EW, sürekliliğin E_line'daki değerine göre tanımlanır
  if (p.ew > 0 && p.lineSigma > 0) {
    const ic = ENERGY.reduce((best, e, i) => (Math.abs(e - p.lineE) < Math.abs(ENERGY[best] - p.lineE) ? i : best), 0);
    const contAtLine = cont[ic];
    const amp = (p.ew * contAtLine) / (p.lineSigma * Math.sqrt(2 * Math.PI));
    for (let i = 0; i < N; i++) {
      const g = amp * Math.exp(-0.5 * Math.pow((ENERGY[i] - p.lineE) / p.lineSigma, 2));
      line[i] = g;
      total[i] = cont[i] + g;
    }
  }

  const texp = p.expKs * 1000;
  for (let i = 0; i < N; i++) {
    const mc = Math.max(0, texp * effectiveArea(ENERGY[i]) * (total[i] * DE[i]));
    modelCounts.push(mc);
    const sigma = Math.sqrt(Math.max(mc, 0.0001));
    const d = Math.max(0, mc + sigma * Z[i % N]);
    data.push(mc > 0.02 ? d : 0);
    err.push(mc > 0.02 ? Math.sqrt(Math.max(mc, 1)) : 0);
  }

  // χ² karşılaştırması: veri, sürekli modele karşı (bilinen parametrelerle)
  let xcCont = 0;
  let xcFull = 0;
  let valid = 0;
  for (let i = 0; i < N; i++) {
    const mc = modelCounts[i];
    if (mc < 20) continue; // düşük sayımlı bölgeleri dışla (Gauss yaklaşımı geçersiz)
    valid++;
    const e2 = Math.max(err[i] * err[i], 1);
    xcCont += Math.pow(data[i] - mc * (cont[i] / Math.max(total[i], 1e-30)), 2) / e2;
    xcFull += Math.pow(data[i] - mc, 2) / e2;
  }

  // integraller
  let photon = 0;
  let f05 = 0;
  let f2 = 0;
  let f10 = 0;
  let totCounts = 0;
  let lineFlux = 0;
  for (let i = 0; i < N; i++) {
    const e = ENERGY[i];
    const ph = total[i] * DE[i];
    photon += ph;
    lineFlux += line[i] * DE[i];
    totCounts += modelCounts[i];
    const erg = ph * e * 1.602e-9;
    if (e >= 0.5 && e < 2) f05 += erg;
    else if (e >= 2 && e < 10) f2 += erg;
    else if (e >= 10 && e <= 30) f10 += erg;
  }
  const contAtLine = cont[ENERGY.reduce((b, e, i) => (Math.abs(e - p.lineE) < Math.abs(ENERGY[b] - p.lineE) ? i : b), 0)];
  const ews = contAtLine > 0 ? (lineFlux / contAtLine) * 1000 : 0;

  return {
    cont, line, total, modelCounts, data, err,
    xc2Cont: xcCont, xc2Full: xcFull, dof: valid,
    lineFlux, flux2_10: f2, flux0_5_2: f05, flux10_30: f10, photonFlux: photon, ews, totalCounts: totCounts, valid,
  };
}

/* ------------------------------------------------------------------ */

const TICKS = [0.3, 0.5, 1, 2, 3, 5, 7, 10, 20, 30];

export default function SpectrumLab() {
  const [params, setParams] = useState<ModelParams>(PRESETS[0].p);
  const [presetId, setPresetId] = useState<string | null>("seyfert");
  const [showRmf, setShowRmf] = useState(false);
  const bridged = useBridgedFits();

  const model = useMemo(() => computeModel(params), [params]);
  const m = useMemo(() => {
    if (presetId !== "__fits__" || !bridged) return model;

    // Gerçek FITS BINTABLE (PHA / ARF / RMF) uzantısı
    if (bridged.table) {
      const tbl = bridged.table;
      const { counts, energy, area } = pickSpectrumColumns(tbl);
      if (counts && energy) {
        const n = Math.min(counts.values.length, energy.values.length);
        const exposure = parseFloat(tbl.header.EXPOSURE ?? tbl.header.EXPTIME ?? "1000") || 1000;
        const bins: { e: number; rate: number; arf: number }[] = [];
        for (let i = 0; i < n; i++) {
          const e = energy.values[i];
          if (!Number.isFinite(e) || e <= 0) continue;
          const c = Math.max(0, counts.values[i] ?? 0);
          const a = area && Number.isFinite(area.values[i]) && area.values[i] > 0 ? area.values[i] : 100;
          bins.push({ e, rate: c / (exposure * a), arf: a });
        }
        const cont = new Array<number>(N).fill(0);
        const line = new Array<number>(N).fill(0);
        const total = new Array<number>(N).fill(0);
        const modelCounts = new Array<number>(N).fill(0);
        const data = new Array<number>(N).fill(0);
        const err = new Array<number>(N).fill(0);
        let photon = 0, f05 = 0, f2 = 0, f10 = 0, totCounts = 0, xcFull = 0, valid = 0;
        let bi = 0;
        for (let i = 0; i < N; i++) {
          const e = ENERGY[i];
          while (bi < bins.length - 1 && bins[bi + 1].e < e) bi++;
          const b = bins[bi];
          const val = Math.max(1e-12, b && Math.abs(b.e - e) < Math.max(0.5, DE[i] * 2) ? b.rate : 0);
          // PHA kanalı → log-enerji ızgarasına yeniden örnekleme
          cont[i] = val;
          total[i] = val;
          const rawC = val * exposure * (b?.arf ?? 100) * DE[i];
          modelCounts[i] = Math.max(0, rawC);
          data[i] = Math.max(0, modelCounts[i] + Math.sqrt(Math.max(modelCounts[i], 1)) * Z[i]);
          err[i] = Math.sqrt(Math.max(data[i], 1));
          const ph = total[i] * DE[i];
          photon += ph;
          totCounts += data[i];
          const erg = ph * e * 1.602e-9;
          if (e >= 0.5 && e < 2) f05 += erg;
          else if (e >= 2 && e < 10) f2 += erg;
          else if (e >= 10 && e <= 30) f10 += erg;
          if (modelCounts[i] >= 20) { valid++; xcFull += Math.pow(data[i] - modelCounts[i], 2) / Math.max(err[i] * err[i], 1); }
        }
        return {
          ...model, cont, line, total, modelCounts, data, err,
          xc2Cont: xcFull, xc2Full: xcFull, dof: valid,
          lineFlux: 0, flux2_10: f2, flux0_5_2: f05, flux10_30: f10,
          photonFlux: photon, ews: 0, totalCounts: totCounts, valid,
        };
      }
    }

    // Gerçek FITS piksel dağılımından enerji eksenine eşlenen ampirik spektrum
    const raw = imagePseudoSpectrum(bridged.data, N);
    const peak = raw.length ? Math.max(...raw, 1e-6) : 1e-6;
    const cont = raw.map((v) => (v / peak) * Math.pow(10, params.kLog));
    const line = new Array<number>(N).fill(0);
    const total = cont.map((v) => v);
    const modelCounts = total.map((v, i) => Math.max(0, v * DE[i] * 1000));
    const data = modelCounts.map((mc) => Math.max(0, mc + Math.sqrt(Math.max(mc, 0.0001)) * Z[(Math.floor(mc * 7) + 13) % N]));
    const err = modelCounts.map((mc) => Math.sqrt(Math.max(mc, 1)));
    let xcFull = 0, valid = 0, photon = 0, f05 = 0, f2 = 0, f10 = 0, totCounts = 0;
    for (let i = 0; i < N; i++) {
      const ph = total[i] * DE[i];
      photon += ph;
      totCounts += modelCounts[i];
      const erg = ph * ENERGY[i] * 1.602e-9;
      if (ENERGY[i] >= 0.5 && ENERGY[i] < 2) f05 += erg;
      else if (ENERGY[i] >= 2 && ENERGY[i] < 10) f2 += erg;
      else if (ENERGY[i] >= 10 && ENERGY[i] <= 30) f10 += erg;
      if (modelCounts[i] >= 20) {
        valid++;
        xcFull += Math.pow(data[i] - modelCounts[i], 2) / Math.max(err[i] * err[i], 1);
      }
    }
    return {
      ...model, cont, line, total, modelCounts, data, err,
      xc2Cont: xcFull, xc2Full: xcFull, dof: valid,
      lineFlux: 0, flux2_10: f2, flux0_5_2: f05, flux10_30: f10,
      photonFlux: photon, ews: 0, totalCounts: totCounts, valid,
    };
  }, [presetId, bridged, model, params.kLog]);

  const set = <K extends keyof ModelParams>(k: K, v: ModelParams[K]) => {
    setPresetId(null);
    setParams((p) => ({ ...p, [k]: v }));
  };

  const applyPreset = (id: string) => {
    const pr = PRESETS.find((x) => x.id === id);
    if (!pr) return;
    setParams(pr.p);
    setPresetId(id);
  };

  const specRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = specRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth * dpr;
    const H = c.clientHeight * dpr;
    c.width = W;
    c.height = H;
    ctx.clearRect(0, 0, W, H);

    const padL = 58 * dpr;
    const padR = 12 * dpr;
    const padT = 10 * dpr;
    const resH = 92 * dpr;
    const padB = 26 * dpr;
    const specH = H - resH - padB - padT;
    const plotW = W - padL - padR;

    const xLo = Math.log10(E_MIN);
    const xHi = Math.log10(E_MAX);
    const X = (e: number) => padL + ((Math.log10(e) - xLo) / (xHi - xLo)) * plotW;

    // y aralığı
    let yMax = 0;
    for (let i = 0; i < N; i++) {
      yMax = Math.max(yMax, m.total[i], m.data[i] > 0 ? m.data[i] / (params.expKs * 1000 * effectiveArea(ENERGY[i]) * DE[i]) : 0);
    }
    yMax *= 3;
    const yMin = yMax * 1e-5;
    const yLo = Math.log10(yMin);
    const yHi = Math.log10(yMax);
    const Y = (v: number) => padT + (1 - (Math.log10(Math.max(v, 1e-30)) - yLo) / (yHi - yLo)) * specH;

    ctx.font = `${9 * dpr}px "JetBrains Mono", monospace`;

    // --- üst panel: spektrum (log-log) ---
    for (let d = Math.ceil(yLo); d <= Math.floor(yHi); d++) {
      const y = Y(Math.pow(10, d));
      ctx.strokeStyle = "rgba(100,116,139,0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(W - padR, y);
      ctx.stroke();
      ctx.fillStyle = "rgba(148,163,184,0.75)";
      ctx.fillText(`1e${d}`, 6 * dpr, y + 3 * dpr);
    }
    TICKS.forEach((t) => {
      const x = X(t);
      ctx.strokeStyle = "rgba(100,116,139,0.14)";
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + specH);
      ctx.stroke();
      ctx.fillStyle = "rgba(148,163,184,0.8)";
      ctx.fillText(String(t), x - 4 * dpr, padT + specH + 13 * dpr);
    });

    // soğurma sınırı göstergesi (tau=1 enerjisi)
    const eTau = Math.pow(1e-22 * Math.pow(10, params.nhLog), 1 / 3);
    if (eTau > E_MIN && eTau < 3) {
      const x = X(eTau);
      ctx.strokeStyle = "rgba(251,146,60,0.55)";
      ctx.setLineDash([4 * dpr, 4 * dpr]);
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, padT + specH);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(251,146,60,0.9)";
      ctx.fillText("τ = 1", x + 4 * dpr, padT + 11 * dpr);
    }

    // sürekli model
    const drawLine = (arr: number[], color: string, width: number, dash: number[] = []) => {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < N; i++) {
        if (arr[i] <= 0) continue;
        const x = X(ENERGY[i]);
        const y = Y(arr[i]);
        if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width * dpr;
      ctx.setLineDash(dash.map((d) => d * dpr));
      ctx.stroke();
      ctx.setLineDash([]);
    };
    drawLine(m.cont, "rgba(96,165,250,0.95)", 1.6, [5, 4]);
    drawLine(m.line, "rgba(251,146,60,0.95)", 1.4, [2, 3]);
    drawLine(m.total, "rgba(226,232,240,0.95)", 2);

    // veri noktaları + hata çubukları (spektruma dönüştürülmüş)
    for (let i = 0; i < N; i++) {
      if (m.data[i] <= 0 || m.err[i] <= 0) continue;
      const factor = params.expKs * 1000 * effectiveArea(ENERGY[i]) * DE[i];
      if (factor <= 0) continue;
      const v = m.data[i] / factor;
      const s = m.err[i] / factor;
      const x = X(ENERGY[i]);
      ctx.strokeStyle = "rgba(125,211,252,0.55)";
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.moveTo(x, Y(Math.max(v - s, yMin)));
      ctx.lineTo(x, Y(v + s));
      ctx.stroke();
      ctx.fillStyle = "#7dd3fc";
      ctx.fillRect(x - 0.9 * dpr, Y(v) - 0.9 * dpr, 1.8 * dpr, 1.8 * dpr);
    }

    // lejant
    ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
    const lx = padL + 8 * dpr;
    let ly = padT + 14 * dpr;
    ([
      ["veri (Poisson)", "#7dd3fc"],
      ["toplam model", "#e2e8f0"],
      ["soğurulmuş güç yasası", "#60a5fa"],
      ["Fe Kα çizgisi", "#fb923c"],
    ] as [string, string][]).forEach(([label, color]) => {
      ctx.fillStyle = color;
      ctx.fillRect(lx, ly - 3 * dpr, 12 * dpr, 2 * dpr);
      ctx.fillStyle = "rgba(203,213,225,0.9)";
      ctx.fillText(label, lx + 18 * dpr, ly);
      ly += 13 * dpr;
    });

    ctx.fillStyle = "rgba(148,163,184,0.85)";
    ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText("Enerji (keV) →", W / 2 - 40 * dpr, H - 7 * dpr);
    ctx.save();
    ctx.translate(12 * dpr, padT + specH / 2 + 50 * dpr);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("N(E)  [ph cm⁻² s⁻¹ keV⁻¹]", 0, 0);
    ctx.restore();

    // --- alt panel: kalıntılar (veri − sürekli) / σ ---
    const rTop = padT + specH + 34 * dpr;
    const rH = resH - 30 * dpr;
    const rMid = rTop + rH / 2;
    ctx.strokeStyle = "rgba(148,163,184,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, rMid);
    ctx.lineTo(W - padR, rMid);
    ctx.stroke();
    ctx.fillStyle = "rgba(34,211,238,0.07)";
    ctx.fillRect(padL, rMid - rH * 0.3, plotW, rH * 0.6);
    ctx.fillStyle = "rgba(148,163,184,0.75)";
    ctx.font = `${9 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText("+2σ", padL - 30 * dpr, rMid - rH * 0.3 + 3 * dpr);
    ctx.fillText("0", padL - 14 * dpr, rMid + 3 * dpr);
    ctx.fillText("−2σ", padL - 30 * dpr, rMid + rH * 0.3 + 3 * dpr);
    ctx.fillStyle = "rgba(203,213,225,0.9)";
    ctx.fillText("kalıntı: (veri − sürekli) / σ", padL + 6 * dpr, rTop - 6 * dpr);

    const rScale = (rH * 0.3) / 2; // ±2σ tam bandı
    for (let i = 0; i < N; i++) {
      if (m.modelCounts[i] < 20 || m.err[i] <= 0) continue;
      const expCont = m.modelCounts[i] * (m.cont[i] / Math.max(m.total[i], 1e-30));
      const chi = (m.data[i] - expCont) / m.err[i];
      const x = X(ENERGY[i]);
      const y = rMid - Math.max(-6, Math.min(6, chi)) * rScale;
      ctx.fillStyle = Math.abs(chi) > 2 ? "rgba(251,146,60,0.9)" : "rgba(203,213,225,0.6)";
      ctx.fillRect(x - 0.9 * dpr, y - 0.9 * dpr, 1.8 * dpr, 1.8 * dpr);
    }
    // çizgi konumu
    const xl = X(params.lineE);
    ctx.strokeStyle = "rgba(251,146,60,0.5)";
    ctx.setLineDash([3 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(xl, rTop);
    ctx.lineTo(xl, rTop + rH);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [m, params]);

  const deltaChi = m.xc2Cont - m.xc2Full;
  const significance = deltaChi > 0 ? Math.sqrt(deltaChi) : 0;
  const redChiCont = m.valid > 0 ? m.xc2Cont / m.valid : 0;
  const redChiFull = m.valid > 0 ? m.xc2Full / m.valid : 0;

  const Slider = RangeRow;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
            <LineChart className="h-5 w-5 text-orange-400" /> Spektral Modelleme Laboratuvarı
          </h2>
          <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
            XSPEC'in en sık kullanılan modeli <span className="font-mono text-slate-300">phabs × powerlaw + gauss</span>'un
            etkileşimli hali: foto-elektrik soğurma (NH), güç yasası eğimi (Γ) ve demir Kα çizgisi. Model, Poisson
            gürültülü bir "gözlem" üretir; sürekli modele göre kalıntılar ve χ² karşılaştırması çizilir. Amaç, bir
            X-ışını spektrumunda soğurma sınırını ve 6,4 keV Fe çizgisini tanımayı öğretmektir. Compton-kalın
            senaryoda yalnızca geçen (transmitted) güç yasası modellenir; gerçek NuSTAR/XRISM verilerinde yansıma
            bileşeni de baskındır.
          </p>
        </div>
        <button
          onClick={() => set("seed", params.seed + 1)}
          className="flex items-center gap-2 rounded border border-orange-500/50 bg-orange-500/10 px-3 py-2 font-mono text-[11px] text-orange-300 hover:bg-orange-500/20"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Yeni gerçekleme (seed {params.seed})
        </button>
        <button
          onClick={() => setShowRmf((v) => !v)}
          className="flex items-center gap-2 rounded border border-orange-500/40 bg-orange-500/10 px-3 py-2 font-mono text-[11px] text-orange-300 hover:bg-orange-500/20"
        >
          <Grid3x3 className="h-3.5 w-3.5" /> {showRmf ? "RMF matrisini gizle" : "RMF Yanıt Matrisi"}
        </button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[330px_1fr]">
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              Hazır spektrumlar
              {bridged && <DataBadge kind="real" detail={`FitsViewer'dan aktarılan piksel dağılımından ampirik spektrum: ${bridged.fileName}`} />}
            </h3>
            <div className="space-y-1.5">
              {bridged && (
                <button
                  onClick={() => setPresetId("__fits__")}
                  className={`w-full rounded border px-3 py-2 text-left font-mono text-[11px] transition-colors ${
                    presetId === "__fits__" ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200" : "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                  }`}
                >
                  <div className="font-semibold">★ Yüklenen FITS · {bridged.table ? "PHA / BINTABLE Spektrumu" : "Ampirik Spektrum"}</div>
                  <div className="text-[9px] text-emerald-300/70">{bridged.fileName} · {bridged.table ? `${bridged.table.rows} PHA kanalı / ARF` : "piksel yoğunluğu → enerji"}</div>
                </button>
              )}
              {PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => applyPreset(pr.id)}
                  className={`w-full rounded border px-3 py-2 text-left font-mono text-[11px] transition-colors ${
                    presetId === pr.id ? "border-orange-500/60 bg-orange-500/10 text-orange-200" : "border-slate-700 text-slate-400 hover:border-slate-500"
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
              <FlaskConical className="h-3.5 w-3.5 text-orange-400" /> Model parametreleri
            </h3>
            <div className="space-y-3">
              <Slider label="Soğurma NH" value={params.nhLog} min={20} max={24} step={0.02} fmt={(v) => `10${supNum(v)} cm⁻²`} onChange={(v) => set("nhLog", v)} accent="accent-orange-400" />
              <Slider label="Güç yasası eğimi Γ" value={params.gamma} min={1.2} max={3} step={0.02} fmt={(v) => v.toFixed(2)} onChange={(v) => set("gamma", v)} />
              <Slider label="Normalizasyon K (1 keV)" value={params.kLog} min={-5} max={-1} step={0.05} fmt={(v) => `10${supNum(v)}`} onChange={(v) => set("kLog", v)} />
              <Slider label="Fe çizgi enerjisi" value={params.lineE} min={5.5} max={7.1} step={0.02} fmt={(v) => `${v.toFixed(2)} keV`} onChange={(v) => set("lineE", v)} accent="accent-fuchsia-400" />
              <Slider label="Çizgi genişliği σ" value={params.lineSigma} min={0.01} max={0.45} step={0.005} fmt={(v) => `${(v * 1000).toFixed(0)} eV`} onChange={(v) => set("lineSigma", v)} accent="accent-fuchsia-400" />
              <Slider label="Eşdeğer genişlik (EW)" value={params.ew} min={0} max={1.2} step={0.005} fmt={(v) => `${(v * 1000).toFixed(0)} eV`} onChange={(v) => set("ew", v)} accent="accent-fuchsia-400" />
              <Slider label="Pozlama süresi" value={params.expKs} min={2} max={120} step={1} fmt={(v) => `${v} ks`} onChange={(v) => set("expKs", v)} accent="accent-emerald-400" />
            </div>
            <p className="mt-3 border-t border-slate-800 pt-2 font-mono text-[10px] leading-relaxed text-slate-500">
              σ_PE(E) = 10⁻²² (E/1 keV)⁻³ cm² yaklaşımı; τ = NH·σ. Dedektör etkin alanı 1000 cm² (3 keV'de).
              EW = 0 yaparsanız çizgi kapanır ve χ² farkı kaybolur.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
                <Sparkles className="h-4 w-4 text-orange-400" /> SPEKTRUM + KALINTILAR
              </h3>
              <span className="font-mono text-[10px] text-slate-500">
                toplam {m.totalCounts.toLocaleString("tr-TR", { maximumFractionDigits: 0 })} beklenen foton · {m.valid}/{N} bölge χ²'ye dahil
              </span>
            </div>
            <canvas ref={specRef} className="h-[520px] w-full" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { l: "2–10 keV akı", v: `${m.flux2_10.toExponential(2)} erg/cm²/s`, c: "text-orange-300" },
              { l: "0,5–2 keV / 10–30 keV", v: `${m.flux0_5_2.toExponential(1)} / ${m.flux10_30.toExponential(1)}`, c: "text-slate-100" },
              { l: "Fe Kα çizgi akısı", v: `${m.lineFlux.toExponential(2)} ph/cm²/s`, c: "text-fuchsia-300" },
              { l: "Ölçülen EW (girdi)", v: `${m.ews.toFixed(0)} eV (${(params.ew * 1000).toFixed(0)})`, c: "text-slate-100" },
            ].map((x) => (
              <div key={x.l} className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
                <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{x.l}</div>
                <div className={`mt-1 font-display text-lg font-bold leading-tight ${x.c}`}>{x.v}</div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <Sigma className="h-4 w-4 text-emerald-400" /> UYUM İYİLİĞİ — sürekli modele karşı çizgili model
            </h3>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
                <div className="text-slate-500">sürekli (çizgisiz) model</div>
                <div className="mt-1 font-display text-2xl font-bold text-red-300">{m.valid > 0 ? m.xc2Cont.toFixed(0) : "—"}</div>
                <div className="text-[10px] text-slate-500">χ² / {m.valid} bölge · χ²ν = {redChiCont.toFixed(2)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
                <div className="text-slate-500">tam model (çizgili)</div>
                <div className="mt-1 font-display text-2xl font-bold text-emerald-300">{m.valid > 0 ? m.xc2Full.toFixed(0) : "—"}</div>
                <div className="text-[10px] text-slate-500">χ² / {m.valid} bölge · χ²ν = {redChiFull.toFixed(2)}</div>
              </div>
              <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
                <div className="text-slate-500">Δχ² = χ²_sürekli − χ²_tam</div>
                <div className="mt-1 font-display text-2xl font-bold text-cyan-300">{m.valid > 0 && deltaChi > 0 ? deltaChi.toFixed(0) : "—"}</div>
                <div className="text-[10px] text-slate-500">çizgi önemi ≈ {m.valid > 0 && deltaChi > 0 ? `${significance.toFixed(1)} σ` : "—"}</div>
              </div>
            </div>
            <p className="mt-3 font-mono text-[10px] leading-relaxed text-slate-500">
              χ² yalnızca beklenen sayımı ≥ 20 olan bölgelerde ve veri varyansı Poisson (σ² ≈ sayım) alınarak hesaplanır.
              Δχ² ≈ (önem)² yaklaşımı tek ek parametre için geçerlidir; gerçek analizde çizgi genişliği ve sürekli
              parametreler birlikte serbest bırakılır. Kalıntı panelindeki turuncu noktalar |χ| &gt; 2 olan bölgelerdir.
            </p>
          </div>
        </div>
      </div>

      {showRmf && <ResponseMatrix bridged={bridged} />}
    </div>
  );
}

function RangeRow({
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

function supNum(v: number): string {
  const s = v.toFixed(1);
  const map: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  return s.split("").map((c) => map[c] ?? c).join("");
}
