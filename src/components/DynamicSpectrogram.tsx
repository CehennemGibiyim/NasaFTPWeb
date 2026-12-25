import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Play } from "lucide-react";
import { useT } from "../lib/i18n";
import { downloadBlob } from "../lib/derivedStore";
import { DataBadge, PanelTitle } from "./ui/Bits";

const N = 2048;
const DT = 1 / 32; // 32 Hz binning
const RNG = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

/** Short-window FFT magnitude (real input, Hann window, radix-2 Cooley–Tukey). */
function fftMag(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
  const out = new Float32Array(n / 2);
  for (let k = 0; k < n / 2; k++) out[k] = Math.hypot(re[k], im[k]) / (n / 4);
  return out;
}

function heatColor(v: number): [number, number, number] {
  const x = Math.min(1, Math.max(0, v));
  if (x < 0.35) return [Math.round(8 + x * 70), Math.round(14 + x * 30), Math.round(30 + x * 90)];
  if (x < 0.7) { const u = (x - 0.35) / 0.35; return [Math.round(32 + u * 200), Math.round(24 + u * 100), Math.round(120 - u * 80)]; }
  const u = (x - 0.7) / 0.3;
  return [Math.round(232 + u * 23), Math.round(124 + u * 118), Math.round(40 + u * 150)];
}

export default function DynamicSpectrogram() {
  const { t, lang } = useT();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [windowSize, setWindowSize] = useState(128);
  const [qpoHz, setQpoHz] = useState(6.0);
  const [amp, setAmp] = useState(0.35);
  const [nonce, setNonce] = useState(0);
  const [hover, setHover] = useState<string>("");

  const analysis = useMemo(() => {
    const rand = RNG(4211 + nonce * 97);
    const lc = new Float64Array(N);
    const rate = new Float64Array(N);
    const energy = new Float64Array(N);
    // QPO modulated by a slow sinusoidal rms envelope + Poisson-like counting noise
    const phase = rand() * Math.PI * 2;
    for (let i = 0; i < N; i++) {
      const tt = i * DT;
      const mod = amp * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.045 * tt));
      const qpo = mod * Math.sin(2 * Math.PI * qpoHz * tt + phase);
      const noise = (rand() + rand() + rand() - 1.5) * 0.55;
      rate[i] = 50 + 18 * qpo + 8 * noise;
      lc[i] = qpo + noise;
      energy[i] = 3.0 - 1.2 * qpo + (rand() - 0.5) * 0.6;
    }
    const win = Math.min(N, Math.max(32, windowSize));
    const rows = Math.floor((N - win) / Math.max(8, Math.floor(win / 8))) + 1;
    const hop = Math.floor((N - win) / Math.max(1, rows - 1));
    const nf = win / 2;
    const spec = new Float32Array(rows * nf);
    const rms = new Float32Array(rows);
    const flux = new Float32Array(rows);
    const hann = new Float64Array(win);
    for (let i = 0; i < win; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (win - 1));
    for (let r = 0; r < rows; r++) {
      const off = r * hop;
      const re = new Float64Array(win), im = new Float64Array(win);
      let m = 0, m2 = 0, f = 0;
      for (let i = 0; i < win; i++) {
        const v = lc[off + i];
        re[i] = v * hann[i];
        m += v; m2 += v * v; f += energy[off + i];
      }
      m /= win;
      rms[r] = Math.sqrt(Math.max(0, m2 / win - m * m));
      flux[r] = f / win;
      const mag = fftMag(re, im);
      for (let k = 0; k < nf; k++) spec[r * nf + k] = mag[k];
    }
    // Poisson significance (approximate): excess / sqrt(2 * mean noise power)
    const df = 1 / (win * DT);
    const f0 = Math.max(1, Math.round(qpoHz / df));
    const peak = spec[Math.floor(rows / 2) * nf + f0] || 0;
    let bg = 0, bgN = 0;
    for (let k = 1; k < nf; k++) {
      if (Math.abs(k - f0) < Math.max(3, Math.round(1.5 / df))) continue;
      bg += spec[Math.floor(rows / 2) * nf + k]; bgN++;
    }
    const noiseMean = bg / Math.max(1, bgN);
    const sigma = peak / Math.sqrt(Math.max(1e-9, noiseMean));
    return { win, rows, hop, nf, spec, rms, flux, df, sigma, maxVal: Math.max(...Array.from(spec).slice(0, 20000), 1e-6) };
  }, [windowSize, qpoHz, amp, nonce]);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const W = 760, H = 300;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#05080f"; ctx.fillRect(0, 0, W, H);
    const padL = 42, padB = 26, plotW = W - padL - 12, plotH = H - padB - 12;
    const { rows, nf, spec, df } = analysis;
    // Heatmap: row = time, col = frequency
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < nf; k++) {
        const v = Math.pow(Math.min(1, spec[r * nf + k] / analysis.maxVal), 0.55);
        const [R, G, B] = heatColor(v);
        ctx.fillStyle = `rgb(${R},${G},${B})`;
        const x = padL + (k / nf) * plotW;
        const y = 12 + (r / rows) * plotH;
        ctx.fillRect(x, y, plotW / nf + 0.6, plotH / rows + 0.6);
      }
    }
    ctx.strokeStyle = "rgba(148,163,184,.35)"; ctx.lineWidth = 1; ctx.font = "9px monospace"; ctx.fillStyle = "#94a3b8";
    const maxF = nf * df;
    for (let f = 0; f <= maxF; f += maxF / 8) {
      const x = padL + (f / maxF) * plotW;
      ctx.beginPath(); ctx.moveTo(x, 12); ctx.lineTo(x, 12 + plotH); ctx.stroke();
      ctx.fillText(`${f.toFixed(1)}`, x - 8, H - 8);
    }
    ctx.fillText(lang === "tr" ? "frekans (Hz) →" : "frequency (Hz) →", padL + plotW - 95, H - 8);
    // rms–flux contour overlay (approximate, normalized)
    ctx.strokeStyle = "rgba(248,250,252,.85)"; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let r = 0; r < rows; r++) {
      const x = padL + ((analysis.rms[r] - Math.min(...analysis.rms)) / Math.max(1e-6, Math.max(...analysis.rms) - Math.min(...analysis.rms))) * plotW;
      const y = 12 + (r / rows) * plotH;
      if (r === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [analysis, lang]);

  const exportCsv = () => {
    const lines = ["row,time_s,rms,flux,peak_power"];
    const { rows, nf, spec } = analysis;
    const f0 = Math.max(1, Math.round(qpoHz / analysis.df));
    for (let r = 0; r < rows; r++) {
      lines.push([r, (r * analysis.hop * DT + analysis.win * DT / 2).toFixed(4), analysis.rms[r].toFixed(5), analysis.flux[r].toFixed(4), spec[r * nf + f0].toFixed(5)].join(","));
    }
    downloadBlob(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }), "heasarc_dynamic_spectrogram.csv");
  };

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("dynspec.title")}
        sub={t("dynspec.sub")}
        right={<DataBadge kind="model" label="FFT + RMS–FLUX" detail={t("dynspec.approx")} />}
      />

      <div className="flex flex-wrap items-end gap-4 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <label className="space-y-1">
          <span className="block text-slate-400">{t("dynspec.window")}: {analysis.win} ({((analysis.win * DT) * 1000).toFixed(0)} ms)</span>
          <input type="range" min={32} max={512} step={32} value={windowSize} onChange={(e) => setWindowSize(Number(e.target.value))} className="w-36 accent-cyan-400" />
        </label>
        <label className="space-y-1">
          <span className="block text-slate-400">{t("dynspec.qpo")}: {qpoHz.toFixed(1)} Hz</span>
          <input type="range" min={1} max={12} step={0.5} value={qpoHz} onChange={(e) => setQpoHz(Number(e.target.value))} className="w-36 accent-cyan-400" />
        </label>
        <label className="space-y-1">
          <span className="block text-slate-400">{t("dynspec.amp")}: {amp.toFixed(2)}</span>
          <input type="range" min={0.05} max={0.8} step={0.05} value={amp} onChange={(e) => setAmp(Number(e.target.value))} className="w-32 accent-cyan-400" />
        </label>
        <span className="rounded border border-orange-500/40 bg-orange-500/10 px-2.5 py-1.5 text-orange-300">{t("dynspec.sigma")}: {analysis.sigma.toFixed(2)}σ</span>
        <button onClick={() => setNonce((n) => n + 1)} className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/10 px-2.5 py-1.5 text-cyan-300"><Play className="h-3 w-3" /> {t("dynspec.reseed")}</button>
        <button onClick={exportCsv} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-300"><Download className="h-3 w-3" /> CSV</button>
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
        <canvas ref={canvasRef} className="w-full rounded border border-slate-800"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const f = ((e.clientX - r.left - 42) / (r.width - 54)) * (analysis.nf * analysis.df);
            const row = Math.max(0, Math.min(analysis.rows - 1, Math.floor(((e.clientY - r.top - 12) / (r.height - 38)) * analysis.rows)));
            const col = Math.max(0, Math.min(analysis.nf - 1, Math.round(f / analysis.df)));
            setHover(`${lang === "tr" ? "zaman" : "time"} ${(row * analysis.hop * DT + analysis.win * DT / 2).toFixed(2)} s · ${f.toFixed(2)} Hz · P=${analysis.spec[row * analysis.nf + col].toFixed(3)} · rms=${analysis.rms[row].toFixed(3)} · flux=${analysis.flux[row].toFixed(2)}`);
          }}
          onMouseLeave={() => setHover("")}
        />
        <div className="mt-2 flex flex-wrap justify-between gap-2 font-mono text-[9.5px] text-slate-400">
          <span>{hover || t("dynspec.hint")}</span>
          <span className="text-amber-300/80">{t("dynspec.approx")} · {t("dynspec.contour")}</span>
        </div>
      </div>
    </div>
  );
}
