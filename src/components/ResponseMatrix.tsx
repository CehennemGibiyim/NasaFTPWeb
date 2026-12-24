import { useEffect, useMemo, useRef, useState } from "react";
import { Grid3x3, Info } from "lucide-react";
import { detectResponse } from "../lib/fitsTable";
import type { BridgedFits } from "../lib/fitsStore";
import { tr, type Lang } from "../lib/i18n";
import { DataBadge } from "./ui/Bits";

interface Instrument {
  id: string;
  label: string;
  eMin: number;
  eMax: number;
  resolution: number; // FWHM/E at 1 keV
  area: (e: number) => number; // cm²
  note: string;
}

const INSTRUMENTS: Instrument[] = [
  {
    id: "acis", label: "Chandra ACIS-I", eMin: 0.3, eMax: 10, resolution: 0.12,
    area: (e) => 550 * Math.exp(-Math.pow((Math.log10(e / 1.5)) / 0.55, 2)) + 40,
    note: "HRMA + ACIS-I etkin alanı ve çözünürlüğü (~130 eV @ 1,5 keV)",
  },
  {
    id: "epic", label: "XMM EPIC-pn", eMin: 0.15, eMax: 12, resolution: 0.09,
    area: (e) => 1200 * Math.exp(-Math.pow((Math.log10(e / 1.2)) / 0.7, 2)) + 60,
    note: "3 teleskop + EPIC-pn yaklaşık etkin alanı (~80–120 eV)",
  },
  {
    id: "fpm", label: "NuSTAR FPM (A+B)", eMin: 3, eMax: 79, resolution: 0.38,
    area: (e) => (e < 10 ? 9 + (e - 3) * 5 : Math.min(55, 50 * Math.exp(-Math.pow((e - 18) / 45, 2)))),
    note: "CdZnTe dedektör · 400 eV @ 10 keV, ~10 keV üstünde katlanan alan",
  },
  {
    id: "xrt", label: "Swift XRT", eMin: 0.3, eMax: 10, resolution: 0.18,
    area: (e) => 110 * Math.exp(-Math.pow((Math.log10(e / 1.5)) / 0.6, 2)) + 10,
    note: "Wolter-I + CCD · ~140 eV @ 1,5 keV",
  },
  {
    id: "gbm", label: "Fermi GBM NaI", eMin: 8, eMax: 1000, resolution: 0.25,
    area: (e) => 140 * Math.exp(-Math.pow((Math.log10(e / 60)) / 0.8, 2)) + 25,
    note: "Geniş açılı skıntilasyon dedektörü · ~15% @ 100 keV",
  },
];

const NW = 120, NH = 90;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Analytic redistribution approximation: Gaussian photopeak + Compton-like low-energy tail. */
function response(eTrue: number, eDet: number, inst: Instrument, normFactor: number): number {
  const sigma = Math.max(0.03, inst.resolution * Math.sqrt(Math.max(eTrue, 0.05))) * normFactor;
  const gauss = Math.exp(-0.5 * Math.pow((eDet - eTrue) / sigma, 2)) / (sigma * Math.sqrt(2 * Math.PI));
  const tail = eDet < eTrue
    ? 0.16 * Math.exp(-(eTrue - eDet) / Math.max(0.4, 0.45 * eTrue)) / Math.max(0.4, 0.45 * eTrue)
    : 0;
  return (gauss + tail) * inst.area(eTrue) * (eDet / Math.max(eTrue, 0.05));
}

export default function ResponseMatrix({
  bridged,
  lang = "tr",
}: {
  bridged?: BridgedFits | null;
  lang?: Lang;
}) {
  const t = (k: string) => tr(k, lang);
  const [instId, setInstId] = useState(INSTRUMENTS[0].id);
  const [logScale, setLogScale] = useState(true);
  const [normFactor, setNormFactor] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const respInfo = useMemo(() => {
    if (!bridged?.table) return null;
    return detectResponse(bridged.table);
  }, [bridged]);

  // Use real EBOUNDS/RMF energy grid if a response FITS was uploaded
  const grid = useMemo(() => {
    const inst = INSTRUMENTS.find((i) => i.id === instId)!;
    const tE: number[] = [];
    const dE: number[] = [];
    if (respInfo?.emin && respInfo?.emax) {
      const a = respInfo.emin.values;
      const b = respInfo.emax.values;
      const n = Math.min(a.length, b.length, 300);
      for (let i = 0; i < n; i++) if (a[i] > 0 && b[i] > a[i]) { tE.push(a[i]); dE.push(b[i]); }
    }
    if (tE.length < 4) {
      for (let i = 0; i < NW; i++) tE.push(Math.exp(lerp(Math.log(inst.eMin), Math.log(inst.eMax), i / (NW - 1))));
      for (let j = 0; j < NH; j++) dE.push(Math.exp(lerp(Math.log(inst.eMin), Math.log(inst.eMax), j / (NH - 1))));
    }
    return { tE, dE };
  }, [instId, respInfo]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = (c.width = NW * 4);
    const H = (c.height = NH * 4);
    const inst = INSTRUMENTS.find((i) => i.id === instId)!;
    const { tE, dE } = grid;
    const vals: number[][] = [];
    let maxV = 1e-6;
    for (let j = 0; j < Math.min(NH, dE.length); j++) {
      const row: number[] = [];
      for (let i = 0; i < Math.min(NW, tE.length); i++) {
        const v = response(tE[i], dE[j], inst, normFactor);
        row.push(v);
        if (v > maxV) maxV = v;
      }
      vals.push(row);
    }
    const img = ctx.createImageData(W, H);
    for (let j = 0; j < vals.length; j++) {
      const y0 = Math.floor((j / vals.length) * H);
      const y1 = Math.floor(((j + 1) / vals.length) * H);
      for (let i = 0; i < vals[j].length; i++) {
        const norm = vals[j][i] / maxV;
        const level = logScale ? Math.log1p(30 * norm) / Math.log1p(30) : norm;
        // inferno benzeri renk rampası
        const r = Math.min(255, Math.round(255 * Math.pow(level, 0.75)));
        const g = Math.min(255, Math.round(255 * Math.pow(Math.max(0, level - 0.28) / 0.72, 1.25)));
        const b = Math.min(255, Math.round(255 * Math.max(0, (level - 0.7) / 0.3)));
        const x0 = Math.floor((i / vals[j].length) * W);
        const x1 = Math.floor(((i + 1) / vals[j].length) * W);
        for (let y = y0; y < y1; y++) {
          for (let x = x0; x < x1; x++) {
            const o = (y * W + x) * 4;
            img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [instId, grid, logScale, normFactor]);

  const inst = INSTRUMENTS.find((i) => i.id === instId)!;

  return (
    <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Grid3x3 className="h-4 w-4 text-orange-400" />
        <h3 className="font-display text-sm font-semibold text-slate-200">{t("rmf.title")}</h3>
        <DataBadge
          kind="model"
          label={t("common.model")}
          detail="Analitik RMF yaklaşımı: Gaussian fotopik + Compton kuyruğu × etkin alan; gerçek RMF FITS yüklenirse EBOUNDS enerji ızgarası kullanılır"
        />
        {respInfo?.isRmf && bridged?.table && (
          <span className="font-mono text-[10px] text-emerald-300">
            {bridged.fileName} · {bridged.table.rows} kanal
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select value={instId} onChange={(e) => setInstId(e.target.value)} className="input-dark">
          {INSTRUMENTS.map((i) => (
            <option key={i.id} value={i.id}>{i.label} ({i.eMin}–{i.eMax} keV)</option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
          <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} className="accent-cyan-400" />
          log renk ölçeği
        </label>
        <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
          ΔE/E × {normFactor.toFixed(1)}
          <input type="range" min={0.5} max={2.5} step={0.1} value={normFactor} onChange={(e) => setNormFactor(parseFloat(e.target.value))} className="w-24 accent-orange-400" />
        </label>
      </div>

      <div className="relative mt-3 overflow-hidden rounded border border-slate-700 bg-black">
        <canvas ref={canvasRef} className="block w-full" style={{ aspectRatio: "4 / 3", imageRendering: "pixelated" }} />
        <div className="pointer-events-none absolute left-2 top-2 rounded bg-black/70 px-2 py-1 font-mono text-[9.5px] text-slate-200">
          R(E_saptanan | E_gerçek) × A_eff(E)
        </div>
      </div>

      <div className="mt-2 flex flex-wrap justify-between font-mono text-[9.5px] text-slate-500">
        <span>E_gerçek: {inst.eMin} → {inst.eMax} keV (yatay)</span>
        <span>E_saptanan: {inst.eMin} → {inst.eMax} keV (dikey)</span>
      </div>
      <p className="mt-2 flex items-start gap-1.5 font-mono text-[10px] leading-relaxed text-slate-500">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-orange-400" />
        {inst.note}. Köşegen çizgisi fotopik, altındaki sızıntı Compton/kaçak kuyruğudur. Gerçek CALDB RMF matrisi PHA
        uzantısından yüklenirse EBOUNDS kanal sınırları bu ızgaraya uyarlanır; matris elemanları yaklaşık modeldir.
      </p>
    </section>
  );
}
