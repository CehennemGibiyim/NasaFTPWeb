import { useEffect, useMemo, useState } from "react";
import { Download, GitCompare, Play } from "lucide-react";
import { useDerived, downloadBlob } from "../lib/derivedStore";
import { useBridgedFits } from "../lib/fitsStore";
import { FIT_MODELS, fitSpectrum, type FitResult } from "../lib/spectrumFit";
import { analyzeImage } from "../lib/dataQuality";
import { makeManifest, compareManifests, type AnalysisManifest } from "../lib/analysisManifest";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function SpectrumFitPanel() {
  const { t, lang } = useT();
  const derived = useDerived();
  const fits = useBridgedFits();
  const [modelIdx, setModelIdx] = useState(0);
  const [fit, setFit] = useState<FitResult | null>(null);
  const [manifest, setManifest] = useState<AnalysisManifest | null>(null);
  const [stored, setStored] = useState<AnalysisManifest | null>(null);
  const [diff, setDiff] = useState<string[]>([]);

  const demo = useMemo(() => {
    const E: number[] = [], counts: number[] = [];
    for (let i = 0; i < 90; i++) {
      const e = 0.5 + i * 0.12;
      const c = Math.max(1, Math.round(180 * Math.pow(e, -1.9) * Math.exp(-0.28 / Math.pow(e, 3)) + (Math.sin(i * 7.3) * 4)));
      E.push(e); counts.push(c);
    }
    return { E, counts, errors: counts.map((c) => Math.sqrt(Math.max(1, c))) };
  }, []);

  const source = derived.spectrum && derived.spectrum.energy.length === demo.E.length
    ? { E: derived.spectrum.energy, counts: derived.spectrum.data, errors: derived.spectrum.data.map((c) => Math.sqrt(Math.max(1, c))), real: false }
    : { ...demo, real: false };

  const runFit = async () => {
    const res = fitSpectrum(source.E, source.counts, source.errors, FIT_MODELS[modelIdx]);
    setFit(res);
    const m = await makeManifest("spectrum-chi2", { model: res.model, nBins: source.E.length }, JSON.stringify(source.counts), {
      chi2: Number(res.chi2.toFixed(3)), reducedChi2: Number(res.reducedChi2.toFixed(3)), dof: res.dof,
    });
    setManifest(m);
    setDiff([]);
  };
  useEffect(() => { void runFit(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [modelIdx, derived.spectrum]);

  const imgData = fits?.data && fits.data.length ? fits.data : derived.processedFits?.data;
  const stats = useMemo(() => imgData ? analyzeImage(imgData) : null, [imgData]);

  const exportManifest = () => {
    if (!manifest) return;
    setStored(manifest);
    downloadBlob(new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" }), "heasarc_analysis_manifest.json");
  };

  return (
    <div className="space-y-4">
      <PanelTitle title={t("specfit.title")} sub={t("specfit.sub")} right={<DataBadge kind="sim" detail={t("specfit.approx")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-orange-300">{t("specfit.fit")}</h3>
          <div className="flex flex-wrap gap-1.5">
            {FIT_MODELS.map((m, i) => (
              <button key={m.id} onClick={() => setModelIdx(i)} className={`rounded border px-2.5 py-1 ${modelIdx === i ? "border-orange-500/60 bg-orange-500/15 text-orange-200" : "border-slate-700 text-slate-400"}`}>{m.name}</button>
            ))}
          </div>
          <button onClick={() => void runFit()} className="mt-3 inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300"><Play className="h-3 w-3" /> {t("specfit.run")}</button>
          {fit && (
            <div className="mt-3 space-y-1 rounded border border-slate-800 bg-[#05080f] p-2.5">
              <div className="text-emerald-300">χ² = {fit.chi2.toFixed(2)} · {t("specfit.dof")} = {fit.dof} · χ²_red = {fit.reducedChi2.toFixed(2)}</div>
              {FIT_MODELS[modelIdx].params.map((p, i) => <div key={p} className="text-slate-300">{p} = <span className="text-cyan-300">{fit.params[i].toFixed(4)}</span></div>)}
              <div className="pt-1 text-amber-300/80">{t("specfit.approx")}</div>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("specfit.manifest")}</h3>
          <p className="text-slate-400">{t("specfit.manifestSub")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={exportManifest} disabled={!manifest} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 disabled:opacity-40"><Download className="h-3 w-3" /> JSON</button>
            <button onClick={() => setDiff(manifest && stored ? compareManifests(manifest, stored) : [t("specfit.noStored")])} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-300"><GitCompare className="h-3 w-3" /> {t("specfit.compare")}</button>
          </div>
          {manifest && <pre className="mt-2 max-h-40 overflow-auto rounded border border-slate-800 bg-[#05080f] p-2 text-[9.5px] text-slate-400">{JSON.stringify(manifest, null, 2)}</pre>}
          {diff.length > 0 && <ul className="mt-2 text-amber-300">{diff.map((d) => <li key={d}>• {d}</li>)}</ul>}
        </section>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
        <h3 className="mb-2 text-emerald-300">{t("dataquality.title")}</h3>
        {!stats ? <p className="text-slate-500">{t("dataquality.empty")}</p> : (
          <div className="grid gap-4 md:grid-cols-[1fr_280px]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[["min", stats.min], ["max", stats.max], ["median", stats.median], ["MAD (σ)", stats.mad],
                ["mean", stats.mean], ["std", stats.std], ["NaN", stats.nanCount], ["Inf / sat", `${stats.infCount} / ${stats.saturated}`]].map(([k, v]) => (
                <div key={String(k)} className="rounded border border-slate-800 bg-[#05080f] p-2">
                  <div className="text-[9px] text-slate-500">{k}</div>
                  <div className="text-emerald-300">{typeof v === "number" ? v.toFixed(3) : v}</div>
                </div>
              ))}
            </div>
            <div className="flex h-28 items-end gap-0.5 rounded border border-slate-800 bg-[#05080f] p-2" aria-label={lang === "tr" ? "Piksel histogramı" : "Pixel histogram"}>
              {stats.bins.map((b, i) => {
                const mx = Math.max(1, ...stats.bins);
                return <div key={i} className="flex-1 rounded-t bg-cyan-500/70" style={{ height: `${(b / mx) * 100}%` }} title={`${b}`} />;
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
