import { useMemo, useState } from "react";
import { FIT_MODELS, fitSpectrum } from "../lib/spectrumFit";
import { useDerived } from "../lib/derivedStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

const MISSIONS: { name: string; lo: number; hi: number; color: string }[] = [
  { name: "Chandra / ACIS", lo: 0.1, hi: 10, color: "#38bdf8" },
  { name: "XMM / EPIC", lo: 0.1, hi: 12, color: "#34d399" },
  { name: "NICER / XTI", lo: 0.2, hi: 12, color: "#f59e0b" },
  { name: "NuSTAR / FPM", lo: 3, hi: 79, color: "#c084fc" },
  { name: "RXTE / PCA", lo: 2, hi: 60, color: "#f472b6" },
  { name: "Fermi / GBM", lo: 8, hi: 300000, color: "#a3e635" },
];

export default function SpectrumAdvanced() {
  const { t, lang } = useT();
  const derived = useDerived();
  const [modelIdx, setModelIdx] = useState(0);
  const [sel, setSel] = useState<string[]>(["Chandra / ACIS", "NuSTAR / FPM"]);

  const E = useMemo(() => {
    if (derived.spectrum?.energy.length) return derived.spectrum.energy;
    return Array.from({ length: 90 }, (_, i) => 0.5 + i * 0.12);
  }, [derived.spectrum]);
  const counts = useMemo(() => {
    if (derived.spectrum?.data.length === E.length) return derived.spectrum.data;
    return E.map((e, i) => Math.max(1, Math.round(180 * Math.pow(e, -1.9) * Math.exp(-0.28 / Math.pow(e, 3)) + Math.sin(i * 7.3) * 4)));
  }, [derived.spectrum, E]);
  const errors = useMemo(() => counts.map((c) => Math.sqrt(Math.max(1, c))), [counts]);
  const fit = useMemo(() => fitSpectrum(E, counts, errors, FIT_MODELS[modelIdx]), [E, counts, errors, modelIdx]);
  // Predicted counts scaled to total observed counts for a legible residual plot
  const scale = counts.reduce((a, b) => a + b, 0) / Math.max(1, E.length * 100);
  const pred = E.map((e) => Math.max(0, scale * 180 * Math.pow(e, -fit.params[1]) * Math.exp(-fit.params[0] / Math.pow(e, 3))));
  const residual = counts.map((c, i) => (c - pred[i]) / errors[i]);
  const contrib = residual.map((r) => r * r);
  const worst = contrib.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v).slice(0, 5);

  const selected = MISSIONS.filter((m) => sel.includes(m.name));
  const overlapLo = selected.length ? Math.max(...selected.map((m) => m.lo)) : 0;
  const overlapHi = selected.length ? Math.min(...selected.map((m) => m.hi)) : 0;

  return (
    <div className="space-y-4">
      <PanelTitle title={t("sadv.title")} sub={t("sadv.sub")} right={<DataBadge kind="sim" detail={t("sadv.note")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10px]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-orange-300">{t("sadv.residual")}</h3>
            <select value={modelIdx} onChange={(e) => setModelIdx(Number(e.target.value))} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200">
              {FIT_MODELS.map((m, i) => <option key={m.id} value={i}>{m.name}</option>)}
            </select>
          </div>
          <div className="flex h-36 items-center rounded border border-slate-800 bg-[#05080f] p-2">
            <svg viewBox="0 0 100 40" className="h-full w-full">
              <line x1="0" y1="20" x2="100" y2="20" stroke="#475569" strokeWidth="0.3" />
              {residual.map((r, i) => (
                <rect key={i} x={(i / residual.length) * 100} y={Math.min(20, 20 - r * 2)} width={100 / residual.length - 0.15} height={Math.min(20, Math.abs(r * 2))}
                  fill={Math.abs(r) > 2 ? "#f59e0b" : "#22d3ee"} />
              ))}
            </svg>
          </div>
          <p className="mt-2 text-slate-400">{t("sadv.chi2")}: {fit.chi2.toFixed(1)} / {fit.dof} · {t("sadv.worst")}: {worst.map((w) => `${E[w.i].toFixed(2)} keV (${w.v.toFixed(1)})`).join(", ")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10px]">
          <h3 className="mb-2 text-cyan-300">{t("sadv.bands")}</h3>
          <div className="flex flex-wrap gap-1.5">
            {MISSIONS.map((m) => (
              <button key={m.name} onClick={() => setSel((s) => s.includes(m.name) ? s.filter((x) => x !== m.name) : [...s, m.name])}
                className={`rounded border px-2 py-1 ${sel.includes(m.name) ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}>{m.name}</button>
            ))}
          </div>
          <div className="mt-3 space-y-1.5">
            {MISSIONS.map((m) => (
              <div key={m.name} className="flex items-center gap-2">
                <span className="w-32 shrink-0 text-slate-400">{m.name}</span>
                <div className="relative h-4 flex-1 rounded bg-[#05080f]">
                  <div className="absolute top-0.5 bottom-0.5 rounded" style={{ left: `${Math.log10(m.lo + 0.1) / 6 * 100}%`, width: `${(Math.log10(m.hi + 0.1) - Math.log10(m.lo + 0.1)) / 6 * 100}%`, backgroundColor: `${m.color}88`, border: `1px solid ${m.color}` }} />
                </div>
                <span className="w-24 text-right text-slate-500">{m.lo}–{m.hi} keV</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-emerald-300">{t("sadv.common")}: <span className="text-slate-200">{overlapHi > overlapLo ? `${overlapLo} – ${overlapHi} keV` : "—"}</span></p>
          <p className="mt-1 text-slate-500">{lang === "tr" ? "Logaritmik eksen; etkin alan/eğim etkisi dahil değildir (yaklaşık model)." : "Log scale; effective area and slope effects excluded (approximate model)."}</p>
        </section>
      </div>
    </div>
  );
}
