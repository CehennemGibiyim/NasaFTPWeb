import { useMemo } from "react";
import { ExternalLink, FolderPlus, Play, Trash2 } from "lucide-react";
import { SKY_SOURCES, type SkySource, sourceName } from "../data/skyCatalog";
import { browseUrl } from "./SourceInspector";
import { downloadBlob } from "../lib/derivedStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function BatchPanel({ ids, onRemove, onClear, onRunAdql, onAddDownload }: {
  ids: string[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onRunAdql: (query: string, label: string) => void;
  onAddDownload: (path: string) => void;
}) {
  const { t, lang } = useT();
  const sources = useMemo(() => ids.map((id) => SKY_SOURCES.find((s) => s.id === id)).filter(Boolean) as SkySource[], [ids]);
  const adql = useMemo(() => {
    if (!sources.length) return "";
    const cones = sources.slice(0, 20).map((s) =>
      `1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', ${s.ra.toFixed(5)}, ${s.dec.toFixed(5)}, 0.5))`
    );
    return `SELECT TOP 50 name, ra, dec, exposure, instrument FROM chanmaster\nWHERE ${cones.join("\n  OR ")}`;
  }, [sources]);

  const exportCsv = () => {
    const csv = [
      "id,name,ra,dec,cat,band,flux",
      ...sources.map((s) => [s.id, `"${sourceName(s, lang)}"`, s.ra, s.dec, s.cat, s.band, s.flux].join(",")),
    ].join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "heasarc_selected_sources.csv");
  };

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("batch.title")}
        sub={t("batch.sub")}
        right={<DataBadge kind="real" detail={`${sources.length} ${t("batch.count")}`} />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <span className="text-slate-300">{sources.length} {t("batch.count")}</span>
        <button onClick={exportCsv} disabled={!sources.length} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 disabled:opacity-40">{t("batch.exportCsv")}</button>
        <button onClick={onClear} disabled={!sources.length} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-400 disabled:opacity-40"><Trash2 className="h-3 w-3" /> {t("batch.clear")}</button>
      </div>

      {!sources.length ? (
        <div className="rounded-lg border border-dashed border-slate-700 bg-[#0a101d] p-8 text-center font-mono text-[11px] text-slate-400">{t("batch.empty")}</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <section className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0a101d]">
            <table className="w-full text-left font-mono text-[10.5px]">
              <thead className="bg-[#0d1526] text-slate-400"><tr>
                <th className="px-3 py-2">{t("columns.name")}</th><th className="px-3 py-2">R.A.</th><th className="px-3 py-2">Dec</th><th className="px-3 py-2">{t("batch.browseLinks")}</th><th />
              </tr></thead>
              <tbody className="divide-y divide-slate-800/60">
                {sources.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.03]">
                    <td className="px-3 py-1.5 text-slate-200">{sourceName(s, lang)}</td>
                    <td className="px-3 py-1.5 text-cyan-300">{s.ra.toFixed(4)}</td>
                    <td className="px-3 py-1.5 text-cyan-300">{s.dec.toFixed(4)}</td>
                    <td className="px-3 py-1.5"><a href={browseUrl(s)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan-300 hover:underline"><ExternalLink className="h-3 w-3" /> 30′</a></td>
                    <td className="px-3 py-1.5"><button onClick={() => onRemove(s.id)} className="text-rose-300 hover:underline">{t("batch.remove")}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex flex-wrap gap-2 border-t border-slate-800 p-3">
              <button onClick={() => sources.slice(0, 8).forEach((s) => window.open(browseUrl(s), "_blank", "noopener,noreferrer"))} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300">
                <ExternalLink className="h-3 w-3" /> {t("batch.browseLinks")} ({Math.min(8, sources.length)})
              </button>
              <button onClick={() => [...new Set(sources.map((s) => `/${s.missions[0] ?? ""}`).filter((p) => p.length > 1))].forEach(onAddDownload)} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">
                <FolderPlus className="h-3 w-3" /> {t("batch.addDownloads")}
              </button>
            </div>
          </section>

          <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{t("batch.adqlUnion")}</h3>
              <button onClick={() => onRunAdql(adql, lang === "tr" ? "Toplu koni seçimi" : "Batch cone selection")} className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/10 px-2.5 py-1 text-cyan-300">
                <Play className="h-3 w-3" /> {t("batch.runAdql")}
              </button>
            </div>
            <pre className="max-h-96 overflow-auto rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] leading-relaxed text-emerald-200/90">{adql}</pre>
          </section>
        </div>
      )}
    </div>
  );
}
