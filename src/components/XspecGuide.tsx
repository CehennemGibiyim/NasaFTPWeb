import { useState } from "react";
import { BookOpen, ExternalLink, FlaskConical } from "lucide-react";
import { XSPEC_MODELS } from "../lib/xspecModels";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function XspecGuide({ onTryLab }: { onTryLab?: () => void }) {
  const { t, lang } = useT();
  const [active, setActive] = useState(XSPEC_MODELS[0].id);
  const m = XSPEC_MODELS.find((x) => x.id === active)!;
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];
  const typeLabel = m.type === "abs" ? t("xspec.abs") : m.type === "line" ? t("xspec.line") : t("xspec.add");

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("xspec.title")}
        sub={t("xspec.sub")}
        right={<DataBadge kind="model" label={t("common.model")} detail={t("xspec.sub")} />}
      />

      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {XSPEC_MODELS.map((x) => (
          <button key={x.id} onClick={() => setActive(x.id)} className={`rounded border px-3 py-1.5 ${active === x.id ? "border-orange-500/60 bg-orange-500/15 text-orange-200" : "border-slate-800 text-slate-400 hover:border-slate-600"}`}>
            {x.name}
          </button>
        ))}
        <a href="https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html" target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-cyan-300">
          <ExternalLink className="h-3 w-3" /> {t("xspec.docs")}
        </a>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <FlaskConical className="h-4 w-4 text-orange-400" />
            <h3 className="font-display text-lg font-bold text-slate-100">{m.name}</h3>
            <span className="rounded border border-orange-500/40 bg-orange-500/10 px-2 py-0.5 font-mono text-[9px] text-orange-300">{t("xspec.type")}: {typeLabel}</span>
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300">{L(m.summary)}</p>
          <div className="mt-3 rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
            <div className="mb-1 text-[9px] uppercase tracking-wider text-slate-500">{t("xspec.formula")}</div>
            <div className="text-emerald-300">{m.formula}</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={onTryLab} className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20">
              <FlaskConical className="h-3.5 w-3.5" /> {t("xspec.tryLab")}
            </button>
            <a href="https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-slate-300">
              <BookOpen className="h-3.5 w-3.5" /> {t("xspec.docs")}
            </a>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h4 className="mb-3 font-mono text-[10px] uppercase tracking-wider text-slate-400">{t("xspec.params")}</h4>
          <table className="w-full text-left font-mono text-[10px]">
            <thead className="text-slate-500"><tr>
              <th className="pb-2">{t("xspec.param")}</th><th className="pb-2">{t("xspec.unit")}</th><th className="pb-2">{t("xspec.range")}</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-800/60">
              {m.params.map((p) => (
                <tr key={p.name}>
                  <td className="py-2 text-orange-300">{p.name}</td>
                  <td className="py-2 text-slate-400">{p.unit}</td>
                  <td className="py-2 text-cyan-300">{p.range}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 space-y-1 font-mono text-[10px] text-slate-500">
            {m.params.map((p) => <li key={p.name}>• <span className="text-slate-300">{p.name}</span>: {L(p.desc)}</li>)}
          </ul>
        </section>
      </div>
    </div>
  );
}
