import { useEffect, useMemo, useState } from "react";
import { Database, ExternalLink, Play, Sparkles } from "lucide-react";
import { TAP_URL } from "../lib/tapConfig";
import { useT } from "../lib/i18n";
import { CopyButton, DataBadge, PanelTitle } from "./ui/Bits";
import { parseNaturalAdql } from "../lib/naturalAdql";

const TABLES = [
  { id: "rosmaster", desc: "ROSAT All-Sky Survey master" },
  { id: "chanmaster", desc: "Chandra master observation table" },
  { id: "xmmmaster", desc: "XMM-Newton master observation table" },
  { id: "a1", desc: "HEAO 1 A1 X-Ray Source Catalog" },
  { id: "first", desc: "FIRST 1.4 GHz radio sources" },
  { id: "a1point", desc: "HEAO 1 A1 lightcurves" },
];

export interface AdqlSeed {
  query: string;
  label: string;
  nonce: number;
}

export default function AdqlBuilder({ onRun, columnSeed }: { onRun?: (seed: AdqlSeed) => void; columnSeed?: { column: string; table: string; nonce: number } | null }) {
  const { t, lang } = useT();
  const [table, setTable] = useState("rosmaster");
  const [customTable, setCustomTable] = useState("");
  const [ra, setRa] = useState("83.633");
  const [dec, setDec] = useState("22.014");
  const [radius, setRadius] = useState("0.5");
  const [useCone, setUseCone] = useState(true);
  const [exposure, setExposure] = useState("10000");
  const [tstart, setTstart] = useState("");
  const [tstop, setTstop] = useState("");
  const [limit, setLimit] = useState(50);
  const [selectedColumn, setSelectedColumn] = useState("exposure");
  const [natural, setNatural] = useState("");
  const [naturalMatch, setNaturalMatch] = useState<string[]>([]);

  useEffect(() => {
    if (!columnSeed) return;
    setTable(TABLES.some((t) => t.id === columnSeed.table) ? columnSeed.table : "rosmaster");
    setCustomTable("");
    setSelectedColumn(columnSeed.column);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columnSeed?.nonce]);

  const target = customTable.trim() || table;
  const query = useMemo(() => {
    const clauses: string[] = [];
    const num = (v: string) => Number.parseFloat(v.replace(",", "."));
    if (useCone) {
      const r = num(ra), d = num(dec), rad = num(radius);
      if (Number.isFinite(r) && Number.isFinite(d) && Number.isFinite(rad) && rad > 0) {
        clauses.push(`1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', ${r}, ${d}, ${rad}))`);
      }
    }
    const exp = num(exposure);
    if (Number.isFinite(exp) && exp > 0) clauses.push(`exposure > ${exp}`);
    const a = num(tstart), b = num(tstop);
    if (Number.isFinite(a) && Number.isFinite(b) && b >= a) clauses.push(`time BETWEEN ${a} AND ${b}`);
    else if (Number.isFinite(a)) clauses.push(`time >= ${a}`);
    else if (Number.isFinite(b)) clauses.push(`time <= ${b}`);
    const safeTable = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(target) ? target : "rosmaster";
    const col = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(selectedColumn) ? selectedColumn : "*";
    return `SELECT TOP ${Math.min(Math.max(1, limit), 100000)} name, ra, dec, ${col} FROM ${safeTable}` +
      (clauses.length ? `\nWHERE ${clauses.join("\n  AND ")}` : "");
  }, [useCone, ra, dec, radius, exposure, tstart, tstop, limit, target, selectedColumn]);

  const field = "w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 focus:border-cyan-500/60";
  const labelCls = "mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500";

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("adql.title")}
        sub={t("adql.sub")}
        right={<DataBadge kind="real" detail={t("adql.warn")} />}
      />

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <div className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="rounded border border-cyan-500/30 bg-cyan-500/[0.04] p-2.5">
            <label className={labelCls}>{t("adql.natural")}</label>
            <div className="flex gap-1.5">
              <input value={natural} onChange={(e) => setNatural(e.target.value)} placeholder={t("adql.naturalPh")} className={field} />
              <button onClick={() => {
                const p = parseNaturalAdql(natural);
                setTable(TABLES.some((x) => x.id === p.table) ? p.table : "rosmaster");
                setRa(p.ra); setDec(p.dec); setRadius(p.radius); setExposure(p.exposure); setLimit(Number(p.limit) || 50);
                setNaturalMatch(p.matched);
              }} className="shrink-0 rounded border border-cyan-500/40 bg-cyan-500/10 px-2 font-mono text-[10px] text-cyan-300">{t("adql.apply")}</button>
            </div>
            {naturalMatch.length > 0 && <div className="mt-1 font-mono text-[9px] text-emerald-300">{t("adql.matched")}: {naturalMatch.join(", ")}</div>}
          </div>

          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" /> {t("adql.tables")}
          </div>
          <div>
            <label className={labelCls}>{t("adql.table")}</label>
            <select value={table} onChange={(e) => { setTable(e.target.value); setCustomTable(""); }} className={field}>
              {TABLES.map((tb) => <option key={tb.id} value={tb.id}>{tb.id} — {tb.desc}</option>)}
            </select>
            <input
              value={customTable}
              onChange={(e) => setCustomTable(e.target.value)}
              placeholder={lang === "tr" ? "veya özel tablo adı (ör. xmmmaster)" : "or custom table name (e.g. xmmmaster)"}
              className={`mt-1.5 ${field}`}
            />
          </div>

          <div>
            <label className={labelCls}>SELECT — {t("columns.name")}</label>
            <input list="heasarc-column-list" value={selectedColumn} onChange={(e) => setSelectedColumn(e.target.value)} className={field} />
            <datalist id="heasarc-column-list">
              {["*", "name", "ra", "dec", "exposure", "obsid", "instrument", "time", "count_rate", "lii", "bii", "flux_20_cm"].map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>

          <div className="flex items-center gap-2 border-y border-slate-800 py-2">
            <input type="checkbox" checked={useCone} onChange={(e) => setUseCone(e.target.checked)} className="accent-cyan-400" />
            <span className="font-mono text-[11px] text-slate-300">{t("adql.cone")}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div><label className={labelCls}>{t("adql.ra")}</label><input value={ra} onChange={(e) => setRa(e.target.value)} className={field} /></div>
            <div><label className={labelCls}>{t("adql.dec")}</label><input value={dec} onChange={(e) => setDec(e.target.value)} className={field} /></div>
            <div><label className={labelCls}>{t("adql.radius")}</label><input value={radius} onChange={(e) => setRadius(e.target.value)} className={field} /></div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>exposure &gt;</label><input value={exposure} onChange={(e) => setExposure(e.target.value)} className={field} /></div>
            <div><label className={labelCls}>{t("adql.limit")}</label><input type="number" min={1} max={100000} value={limit} onChange={(e) => setLimit(+e.target.value)} className={field} /></div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div><label className={labelCls}>{t("adql.tstart")}</label><input value={tstart} onChange={(e) => setTstart(e.target.value)} placeholder="50000" className={field} /></div>
            <div><label className={labelCls}>{t("adql.tstop")}</label><input value={tstop} onChange={(e) => setTstop(e.target.value)} placeholder="60000" className={field} /></div>
          </div>
          <p className="font-mono text-[9.5px] leading-relaxed text-slate-500">{t("adql.time")}: <span className="text-slate-300">time</span> / <span className="text-slate-300">exposure</span> — {t("adql.warn")}</p>
        </div>

        <div className="space-y-3">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
                <Database className="h-4 w-4 text-cyan-400" /> {t("adql.query")}
              </h3>
              <CopyButton text={query} label={t("common.copy")} />
            </div>
            <pre className="overflow-auto rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px] leading-relaxed text-emerald-200/90">{query}</pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => onRun?.({ query, label: `${target} · ${lang === "tr" ? "Oluşturucu" : "Builder"}`, nonce: Date.now() })}
                className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20"
              >
                <Play className="h-3.5 w-3.5" /> {t("adql.run")}
              </button>
              <a href="https://heasarc.gsfc.nasa.gov/xamin/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-slate-300 hover:border-cyan-500/50">
                <ExternalLink className="h-3.5 w-3.5" /> {t("adql.xamin")}
              </a>
              <a href={TAP_URL.replace("/sync", "/tables")} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-slate-400 hover:border-cyan-500/50">
                <ExternalLink className="h-3.5 w-3.5" /> {t("adql.schema")}
              </a>
            </div>
          </div>
          <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] leading-relaxed text-slate-500">
            POST {TAP_URL} · REQUEST=doQuery&amp;LANG=ADQL&amp;FORMAT=votable — {t("tap.sub")}
          </div>
        </div>
      </div>
    </div>
  );
}
