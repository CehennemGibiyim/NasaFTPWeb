import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { crossCorrelationLag, lombScargle } from "../lib/lombScargle";
import { downloadBlob } from "../lib/derivedStore";
import { useDerived } from "../lib/derivedStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function TimingAdvanced() {
  const { t, lang } = useT();
  const derived = useDerived();
  const [freq, setFreq] = useState(6);
  const [jitter, setJitter] = useState(0.35);
  const [n, setN] = useState(160);

  const data = useMemo(() => {
    const lc = derived.lightCurve?.counts;
    if (lc && lc.length >= 40) {
      return lc.slice(0, 400).map((v, i) => ({ t: i * (derived.lightCurve?.dt ?? 1), y: v, y2: v * 0.8 + Math.sin(i / 6) * 4 }));
    }
    const tArr: number[] = [], y1: number[] = [], y2: number[] = [];
    for (let i = 0; i < n; i++) {
      const ti = i * 0.25 + (Math.sin(i * 12.9898) * 0.5 + 0.5) * jitter;
      const q = 0.4 * Math.sin(2 * Math.PI * freq * ti) + 0.25 * Math.cos(2 * Math.PI * 1.3 * ti);
      tArr.push(ti);
      y1.push(50 + 12 * q + Math.sin(i * 3.7) * 1.5);
      y2.push(50 + 10 * q + Math.sin(i * 2.1) * 2.0);
    }
    return tArr.map((ti, i) => ({ t: ti, y: y1[i], y2: y2[i] }));
  }, [derived.lightCurve, freq, jitter, n]);

  const freqs = useMemo(() => Array.from({ length: 60 }, (_, i) => 0.5 + i * 0.25), []);
  const ls = useMemo(() => lombScargle(data.map((d) => d.t), data.map((d) => d.y), freqs), [data, freqs]);
  const peak = ls.reduce((a, b) => (b.power > a.power ? b : a), ls[0]);
  const lags = useMemo(() => crossCorrelationLag(data.map((d) => d.t), data.map((d) => d.y), data.map((d) => d.y2), 10, 41), [data]);
  const bestLag = lags.reduce((a, b) => (b.corr > a.corr ? b : a), lags[0]);

  return (
    <div className="space-y-4">
      <PanelTitle title={t("tadv.title")} sub={t("tadv.sub")} right={<DataBadge kind="sim" detail={t("tadv.note")} />} />

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <label className="text-slate-400">{t("tadv.freq")}: {freq.toFixed(1)} Hz <input type="range" min={1} max={12} step={0.5} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="ml-2 w-28 accent-cyan-400" /></label>
        <label className="text-slate-400">{t("tadv.jitter")}: {jitter.toFixed(2)} <input type="range" min={0} max={1} step={0.05} value={jitter} onChange={(e) => setJitter(Number(e.target.value))} className="ml-2 w-24 accent-cyan-400" /></label>
        <label className="text-slate-400">N = {n} <input type="range" min={60} max={320} step={20} value={n} onChange={(e) => setN(Number(e.target.value))} className="ml-2 w-24 accent-cyan-400" /></label>
        <button onClick={() => downloadBlob(new Blob(["freq,power\n" + ls.map((p) => `${p.freq},${p.power.toFixed(6)}`).join("\n")], { type: "text/csv" }), "heasarc_lomb_scargle.csv")} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300"><Download className="h-3 w-3" /> CSV</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10px]">
          <h3 className="mb-2 text-cyan-300">Lomb–Scargle {t("tadv.periodogram")}</h3>
          <div className="flex h-44 items-end gap-0.5 rounded border border-slate-800 bg-[#05080f] p-2">
            {ls.map((p) => <div key={p.freq} className={`flex-1 rounded-t ${p === peak ? "bg-emerald-400" : "bg-cyan-500/60"}`} style={{ height: `${Math.max(2, p.power * 100)}%` }} title={`${p.freq.toFixed(2)} Hz: ${p.power.toFixed(3)}`} />)}
          </div>
          <p className="mt-2 text-emerald-300">{t("tadv.peak")}: {peak.freq.toFixed(2)} Hz · P = {peak.power.toFixed(3)}</p>
          <p className="mt-1 text-slate-500">{lang === "tr" ? "Düzensiz örneklemede klasik FFT yerine Lomb–Scargle kullanılır." : "Lomb–Scargle handles uneven sampling where a plain FFT cannot."}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10px]">
          <h3 className="mb-2 text-orange-300">{t("tadv.lag")}</h3>
          <div className="flex h-44 items-center justify-center rounded border border-slate-800 bg-[#05080f] p-2">
            <svg viewBox="-10 -1 20 2" className="h-full w-full">
              <line x1="-10" y1="0" x2="10" y2="0" stroke="#475569" strokeWidth="0.06" />
              <polyline fill="none" stroke="#f59e0b" strokeWidth="0.09" points={lags.map((l) => `${l.lag},${-l.corr}`).join(" ")} />
              <circle cx={bestLag.lag} cy={-bestLag.corr} r="0.35" fill="#34d399" />
            </svg>
          </div>
          <p className="mt-2 text-emerald-300">{t("tadv.bestLag")}: {bestLag.lag.toFixed(2)} {t("tadv.samples")} · r = {bestLag.corr.toFixed(3)}</p>
          <p className="mt-1 text-slate-500">{t("tadv.note")}</p>
        </section>
      </div>
    </div>
  );
}
