import { useMemo, useState } from "react";
import { Download, FileSearch, Languages, ScrollText } from "lucide-react";
import { translations, useT } from "../lib/i18n";
import { GLOSSARY, checkGlossaryInDictionary } from "../lib/glossary";
import { CHANGELOG, CONTRACTS, provenanceAudit } from "../lib/provenanceContract";
import { downloadBlob } from "../lib/derivedStore";
import { DataBadge, PanelTitle } from "./ui/Bits";

const NEW_LANG_SAMPLE: Record<string, string> = {
  "common.copy": "Kopieren", "common.copy_de": "Copiar",
  "common.real": "ECHTE DATEN", "common.sim": "SIMULATION",
  "tab.dashboard": "Übersicht", "tab.sky": "Himmelskarte", "tab.image": "Bildverarbeitung",
  "tab.lab": "Analyse-Labor", "tab.fitscheck": "FITS-Integrität", "tab.obsid": "ObsID-Leitfaden",
};

export default function TransparencyHub({ allTabs }: { allTabs: string[] }) {
  const { t, lang } = useT();
  const [tabId, setTabId] = useState("tap");
  const [section, setSection] = useState<"glossary" | "audit" | "contract" | "changelog" | "lang">("contract");

  const parity = useMemo(() => checkGlossaryInDictionary(translations.tr, translations.en), []);
  const audit = useMemo(() => provenanceAudit(), []);
  const contract = CONTRACTS[tabId] ?? { real: [], local: [], estimated: [] };
  const deKeys = Object.keys(NEW_LANG_SAMPLE).filter((k) => k in translations.tr);
  const progress = ((deKeys.length / Object.keys(translations.tr).length) * 100).toFixed(2);

  return (
    <div className="space-y-4">
      <PanelTitle title={t("trans.title")} sub={t("trans.sub")} right={<DataBadge kind="real" detail={`${Object.keys(translations.tr).length} TR / ${Object.keys(translations.en).length} EN`} />} />

      <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
        {(["contract", "audit", "glossary", "lang", "changelog"] as const).map((s) => (
          <button key={s} onClick={() => setSection(s)} className={`rounded border px-2.5 py-1 ${section === s ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-800 text-slate-400"}`}>{t(`trans.${s}`)}</button>
        ))}
      </div>

      {section === "contract" && (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          <select value={tabId} onChange={(e) => setTabId(e.target.value)} className="h-fit rounded border border-slate-700 bg-slate-900 p-2 font-mono text-[10.5px] text-slate-200">
            {allTabs.map((id) => <option key={id} value={id}>{t(`tab.${id}`)}</option>)}
          </select>
          <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
            <h3 className="mb-2 text-cyan-300">{t(`tab.${tabId}`)} — {t("trans.contract")}</h3>
            <div className="space-y-3">
              {([["real", t("trans.realBadge"), contract.real], ["local", t("trans.localCalc"), contract.local], ["estimated", t("trans.estimated"), contract.estimated]] as const).map(([k, label, items]) => (
                <div key={k}>
                  <div className={k === "real" ? "text-emerald-300" : k === "local" ? "text-cyan-300" : "text-amber-300"}>{label}</div>
                  <ul className="mt-1 space-y-0.5 text-slate-400">{items.length ? items.map((x) => <li key={x}>• {x}</li>) : <li>—</li>}</ul>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {section === "audit" && (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <div className="mb-3 flex flex-wrap gap-2">
            <button onClick={() => downloadBlob(new Blob([JSON.stringify(audit, null, 2)], { type: "application/json" }), "heasarc_provenance_audit.json")} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300"><Download className="h-3 w-3" /> JSON</button>
            <span className="ml-auto text-slate-500">{audit.length} {t("trans.rows")}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[10px]">
              <thead className="text-slate-500"><tr><th className="pb-2">Tab</th><th className="pb-2">Kind</th><th className="pb-2">{t("trans.detail")}</th><th className="pb-2">Source</th></tr></thead>
              <tbody className="divide-y divide-slate-800/60">
                {audit.map((r) => (
                  <tr key={r.tab}>
                    <td className="py-1.5 text-slate-200">{r.tab}</td>
                    <td className="py-1.5 text-emerald-300">{r.kind}</td>
                    <td className="py-1.5 text-slate-400">{r.detail}</td>
                    <td className="py-1.5"><a href={r.url} target="_blank" rel="noreferrer" className="text-cyan-300 hover:underline">{r.url.slice(0, 52)}…</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {section === "glossary" && (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <section className="overflow-x-auto rounded-lg border border-slate-800 bg-[#0a101d]">
            <table className="w-full text-left font-mono text-[10.5px]">
              <thead className="bg-[#0d1526] text-slate-400"><tr><th className="px-3 py-2">TR</th><th className="px-3 py-2">EN</th><th className="px-3 py-2">{t("columns.unit")}</th><th className="px-3 py-2">{t("columns.desc")}</th></tr></thead>
              <tbody className="divide-y divide-slate-800/60">
                {GLOSSARY.map((g) => (
                  <tr key={g.term[0]}>
                    <td className="px-3 py-1.5 text-emerald-300">{g.term[0]}</td>
                    <td className="px-3 py-1.5 text-cyan-300">{g.term[1]}</td>
                    <td className="px-3 py-1.5 text-amber-300">{g.unit ?? "—"}</td>
                    <td className="px-3 py-1.5 text-slate-400">{g.def[lang === "tr" ? 0 : 1]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <aside className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
            <h3 className="mb-2 flex items-center gap-1.5 text-cyan-300"><FileSearch className="h-3.5 w-3.5" /> {t("trans.consistency")}</h3>
            <div>{Object.keys(translations.tr).length} TR / {Object.keys(translations.en).length} EN</div>
            <div className={parity.length ? "text-amber-300" : "text-emerald-300"}>{parity.length ? parity.slice(0, 8).join(", ") : t("trans.noIssues")}</div>
          </aside>
        </div>
      )}

      {section === "lang" && (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 flex items-center gap-1.5 text-cyan-300"><Languages className="h-3.5 w-3.5" /> {t("trans.langInfra")}</h3>
          <p className="text-slate-400">{t("trans.langNote")}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-slate-300">
            {["de", "es"].map((l) => <span key={l} className="rounded border border-slate-700 px-2 py-1 uppercase">{l} · 0%</span>)}
            <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300">TR / EN · 100%</span>
          </div>
          <div className="mt-3 h-2 rounded bg-slate-900"><div className="h-2 rounded bg-cyan-400" style={{ width: `${progress}%` }} /></div>
          <p className="mt-1 text-slate-500">{deKeys.length} / {Object.keys(translations.tr).length} draft keys · {progress}%</p>
          <pre className="mt-2 max-h-36 overflow-auto rounded border border-slate-800 bg-[#05080f] p-2 text-[9.5px] text-slate-400">{JSON.stringify(NEW_LANG_SAMPLE, null, 2)}</pre>
        </section>
      )}

      {section === "changelog" && (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-3 flex items-center gap-1.5 text-amber-300"><ScrollText className="h-3.5 w-3.5" /> {t("trans.changelog")}</h3>
          <ul className="space-y-2">
            {CHANGELOG.slice().reverse().map((c) => (
              <li key={c.version} className="rounded border border-slate-800 bg-[#05080f] p-2.5">
                <div className="text-cyan-300">v{c.version} · {c.date}</div>
                <div className="mt-1 text-slate-300">{lang === "tr" ? c.tr : c.en}</div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-slate-500">{t("trans.pwaNote")}</p>
        </section>
      )}
    </div>
  );
}
