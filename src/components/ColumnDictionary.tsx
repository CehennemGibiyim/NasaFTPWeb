import { useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink, Search } from "lucide-react";
import { COLUMN_DICT } from "../lib/columnDict";
import { TAP_URL } from "../lib/tapConfig";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function ColumnDictionary({ onUseColumn }: { onUseColumn?: (col: string, table: string) => void }) {
  const { t, lang } = useT();
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return COLUMN_DICT.filter((c) =>
      !s || c.name.toLowerCase().includes(s) || c.unit.toLowerCase().includes(s) ||
      c.ucd.toLowerCase().includes(s) || c.tables.some((tb) => tb.toLowerCase().includes(s)) ||
      c.desc[0].toLowerCase().includes(s) || c.desc[1].toLowerCase().includes(s)
    );
  }, [q]);
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("columns.title")}
        sub={t("columns.sub")}
        right={<DataBadge kind="real" detail={t("columns.sample")} />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-slate-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("columns.search")} className="w-full bg-transparent text-slate-200 outline-none" />
        </div>
        <span className="text-slate-500">{list.length}/{COLUMN_DICT.length} {t("columns.count")}</span>
        <a href={TAP_URL.replace("/sync", "/tables")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-cyan-300">
          <ExternalLink className="h-3 w-3" /> {t("columns.schema")}
        </a>
      </div>

      <section className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0a101d]">
        <table className="w-full text-left font-mono text-[10.5px]">
          <thead className="bg-[#0d1526] text-slate-400">
            <tr>
              {["columns.name", "columns.unit", "columns.ucd", "columns.desc", "columns.tables"].map((k) => (
                <th key={k} className="border-b border-slate-800 px-3 py-2 font-normal uppercase">{t(k)}</th>
              ))}
              <th className="border-b border-slate-800 px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {list.map((c) => (
              <tr key={c.name} className="hover:bg-white/[0.03]">
                <td className="px-3 py-2 text-emerald-300">{c.name}</td>
                <td className="px-3 py-2 text-amber-300">{c.unit}</td>
                <td className="max-w-[220px] truncate px-3 py-2 text-slate-400" title={c.ucd}>{c.ucd}</td>
                <td className="px-3 py-2 text-slate-300">{L(c.desc)}</td>
                <td className="px-3 py-2 text-slate-500">{c.tables.join(", ")}</td>
                <td className="px-3 py-2">
                  <button onClick={() => onUseColumn?.(c.name, c.tables[0])} className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-[9.5px] text-cyan-300 hover:bg-cyan-500/20">
                    {t("columns.sendAdql")} <ArrowUpRight className="h-3 w-3" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <p className="font-mono text-[10px] text-slate-500">{t("columns.sample")}</p>
    </div>
  );
}
