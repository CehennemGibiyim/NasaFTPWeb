import { useState } from "react";
import { CopyButton, DataBadge, PanelTitle } from "./ui/Bits";
import { ADQL_TEMPLATES, decodeScenario, encodeScenario } from "../lib/docsIndex";
import { searchApp } from "../lib/appSearch";
import { contrast } from "./AccessibilityAudit";
import { downloadBlob } from "../lib/derivedStore";
import { useT } from "../lib/i18n";

const PAIRS: [string, string, string][] = [
  ["slate-200 / bg", "#e2e8f0", "#05080f"],
  ["slate-400 / panel", "#94a3b8", "#0a101d"],
  ["cyan-300 / panel", "#67e8f9", "#0a101d"],
  ["emerald-300 / panel", "#6ee7b7", "#0a101d"],
  ["amber-300 / panel", "#fcd34d", "#0a101d"],
  ["white / high-contrast", "#ffffff", "#05080f"],
];

export default function SharingAndSearch({ tabIds, onRunAdql, onGoTab }: {
  tabIds: string[];
  onRunAdql: (q: string, label: string) => void;
  onGoTab: (id: string) => void;
}) {
  const { t, lang } = useT();
  const [scenario, setScenario] = useState({ tool: "spectrum", source: "Crab", params: { nH: 0.3, PhoIndex: 1.9 } });
  const [code, setCode] = useState("");
  const [decoded, setDecoded] = useState<string>("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];

  const hits = searchApp(q, tabIds.map((id) => ({ id })), lang);
  const templates = cat === "all" ? ADQL_TEMPLATES : ADQL_TEMPLATES.filter((x) => x.cat === cat);
  const wcag = PAIRS.map(([label, fg, bg]) => ({ label, ratio: contrast(fg, bg) }));

  return (
    <div className="space-y-4">
      <PanelTitle title={t("share.title")} sub={t("share.sub")} right={<DataBadge kind="real" detail={t("share.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("share.scenario")}</h3>
          <textarea value={JSON.stringify(scenario, null, 2)} onChange={(e) => { try { setScenario(JSON.parse(e.target.value)); } catch { /* editing */ } }} rows={4} className="w-full rounded border border-slate-700 bg-[#05080f] p-2 text-[9.5px] text-slate-200" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => setCode(encodeScenario(scenario))} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">{t("share.encode")}</button>
            <button onClick={() => setDecoded(JSON.stringify(decodeScenario(code) ?? { error: "invalid code" }, null, 2))} className="rounded border border-slate-700 px-2.5 py-1 text-slate-300">{t("share.decode")}</button>
          </div>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="scenario code" className="mt-2 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[9.5px] text-cyan-300" />
          {code && <div className="mt-2"><CopyButton text={code} /></div>}
          {decoded && <pre className="mt-2 max-h-24 overflow-auto rounded border border-slate-800 bg-[#05080f] p-2 text-[9.5px] text-emerald-300">{decoded}</pre>}
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-amber-300">{t("share.wcag")}</h3>
          <ul className="space-y-1">
            {wcag.map((w) => (
              <li key={w.label} className="flex justify-between rounded border border-slate-800 bg-[#05080f] p-1.5">
                <span className="text-slate-400">{w.label}</span>
                <span className={w.ratio >= 4.5 ? "text-emerald-300" : "text-amber-300"}>{w.ratio.toFixed(2)}:1 {w.ratio >= 4.5 ? "AA ✓" : "AA ⚠"}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <button onClick={() => downloadBlob(new Blob([JSON.stringify(wcag, null, 2)], { type: "application/json" }), "heasarc_wcag_report.json")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">JSON</button>
            <button onClick={() => downloadBlob(new Blob(["pair,contrast_ratio\n" + wcag.map((w) => `${w.label},${w.ratio.toFixed(2)}`).join("\n")], { type: "text/csv" }), "heasarc_wcag_report.csv")} className="rounded border border-slate-700 px-2.5 py-1 text-slate-300">CSV</button>
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
        <h3 className="mb-2 text-cyan-300">{t("share.adqlLib")}</h3>
        <div className="flex flex-wrap gap-1.5">
          {["all", "cone", "exposure", "join", "catalog"].map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`rounded border px-2 py-1 ${cat === c ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}>{c}</button>
          ))}
        </div>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {templates.map((tp) => (
            <div key={tp.id} className="rounded border border-slate-800 bg-[#05080f] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-emerald-300">{L(tp.label)}</span>
                <button onClick={() => onRunAdql(tp.query, L(tp.label))} className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-cyan-300">{t("share.run")}</button>
              </div>
              <pre className="mt-1.5 overflow-x-auto text-[9px] text-slate-400">{tp.query}</pre>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
        <h3 className="mb-2 text-orange-300">{t("share.appSearch")}</h3>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("share.searchPh")} className="w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 outline-none focus:border-cyan-500/60" />
        <div className="mt-2 text-slate-500">{hits.length} {t("share.hits")}</div>
        <ul className="mt-2 max-h-56 space-y-1 overflow-auto">
          {hits.map((h, i) => (
            <li key={i} className="flex items-center gap-2 rounded border border-slate-800 bg-[#05080f] p-1.5">
              <span className="rounded border border-slate-700 px-1 text-[9px] text-slate-400">{h.kind}</span>
              <span className="text-slate-200">{h.title}</span>
              <span className="text-slate-500">{h.detail}</span>
              {h.target && <button onClick={() => onGoTab(h.target!)} className="ml-auto text-cyan-300 hover:underline">→</button>}
              {h.url && <a href={h.url} target="_blank" rel="noreferrer" className="ml-auto text-cyan-300 hover:underline">↗</a>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
