import { useState } from "react";
import { BookOpen, CheckCircle2, Download, ExternalLink, Search, ShieldAlert } from "lucide-react";
import { DOC_INDEX, FILENAME_PATTERNS } from "../lib/docsIndex";
import { addVerification, clearVerifications, loadVerifications } from "../lib/cacheManager";
import { buildDownloadScript, toFtpPath } from "../lib/downloadBuilder";
import { downloadBlob } from "../lib/derivedStore";
import { SKY_SOURCES, sourceName } from "../data/skyCatalog";
import { browseUrl } from "./SourceInspector";
import { TAP_URL } from "../lib/tapConfig";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function DocsAndValidation() {
  const { t, lang } = useT();
  const [docQ, setDocQ] = useState("");
  const [topic, setTopic] = useState("all");
  const [miss, setMiss] = useState(0);
  const [ftpPath, setFtpPath] = useState("/FTP/nicer/data/obs/2018_01/1050020180/");
  const [log, setLog] = useState(() => loadVerifications());
  const [schema, setSchema] = useState<{ name: string; unit: string; ucd: string; table: string }[]>([]);
  const [schemaStatus, setSchemaStatus] = useState("");
  const [srcId, setSrcId] = useState("crab");

  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];
  const docs = DOC_INDEX.filter((d) =>
    (topic === "all" || d.topic === topic) &&
    (!docQ.trim() || (d.title[0] + d.title[1] + d.topic + d.org).toLowerCase().includes(docQ.toLowerCase()))
  );

  const verify = (ok: boolean) => setLog(addVerification({ at: new Date().toISOString(), path: ftpPath, tool: "wget/curl", ok, note: ok ? "user-confirmed" : "user-reported failure" }));

  const querySchema = async () => {
    setSchemaStatus(t("dval.probing"));
    try {
      const url = new URL(TAP_URL);
      url.searchParams.set("REQUEST", "doQuery");
      url.searchParams.set("LANG", "ADQL");
      url.searchParams.set("QUERY", "SELECT table_name, column_name, unit, ucd FROM TAP_SCHEMA.columns WHERE table_name IN ('chanmaster','rosmaster','a1')");
      const res = await fetch(url.toString());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const doc = new DOMParser().parseFromString(await res.text(), "text/xml");
      const fields = Array.from(doc.querySelectorAll("FIELD")).map((f) => f.getAttribute("name") ?? "");
      const ti = fields.indexOf("table_name"), ci = fields.indexOf("column_name");
      const ui = fields.indexOf("unit"), ucdi = fields.indexOf("ucd");
      const rows = Array.from(doc.querySelectorAll("TABLEDATA TR")).map((tr) => {
        const td = Array.from(tr.querySelectorAll("TD")).map((x) => (x.textContent ?? "").trim());
        return { name: td[ci] ?? "", unit: td[ui] ?? "", ucd: td[ucdi] ?? "", table: td[ti] ?? "" };
      }).filter((r) => r.name);
      setSchema(rows.slice(0, 40));
      setSchemaStatus(rows.length ? t("dval.schemaLive") : t("dval.unverified"));
    } catch {
      setSchema([]);
      setSchemaStatus(t("dval.unverified"));
    }
  };

  const source = SKY_SOURCES.find((s) => s.id === srcId) ?? SKY_SOURCES[0];
  const cite = () => downloadBlob(new Blob([JSON.stringify({
    source: { id: source.id, name: source.name, ra: source.ra, dec: source.dec, catalog: source.cat },
    accessed: new Date().toISOString(),
    browseUrl: browseUrl(source),
    bibtex: `@misc{heasarc_${source.id.replace(/[^a-z0-9]/gi, "")},\n  title = {HEASARC archive source ${sourceName(source, lang)}},\n  author = {{NASA HEASARC}},\n  year = {${new Date().getFullYear()}},\n  url = {${browseUrl(source)}}\n}`,
    note: "Locally generated citation record; verify catalog provenance before publication.",
  }, null, 2)], { type: "application/json" }), `heasarc_citation_${source.id}.json`);

  return (
    <div className="space-y-4">
      <PanelTitle title={t("dval.title")} sub={t("dval.sub")} right={<DataBadge kind="real" detail={t("dval.honest")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 flex items-center gap-1.5 text-cyan-300"><BookOpen className="h-3.5 w-3.5" /> {t("dval.docs")}</h3>
          <div className="flex flex-wrap gap-2">
            <div className="flex flex-1 items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1">
              <Search className="h-3 w-3 text-slate-500" />
              <input value={docQ} onChange={(e) => setDocQ(e.target.value)} placeholder={t("dval.searchDocs")} className="w-full bg-transparent text-slate-200 outline-none" />
            </div>
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200">
              {["all", "access", "fits", "tap", "catalog", "analysis", "missions"].map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </div>
          <ul className="mt-2 max-h-64 space-y-1 overflow-auto">
            {docs.map((d) => (
              <li key={d.url}><a href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-slate-300 hover:text-cyan-300"><ExternalLink className="h-3 w-3 shrink-0 text-cyan-400" /> {L(d.title)} <span className="ml-auto text-[9px] text-slate-500">{d.org}</span></a></li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-emerald-300">{t("dval.patterns")}</h3>
          <div className="flex flex-wrap gap-1.5">
            {FILENAME_PATTERNS.map((p, i) => (
              <button key={p.mission} onClick={() => setMiss(i)} className={`rounded border px-2 py-1 ${miss === i ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200" : "border-slate-700 text-slate-400"}`}>{p.mission}</button>
            ))}
          </div>
          <ul className="mt-3 space-y-1.5">
            {FILENAME_PATTERNS[miss].patterns.map((p) => (
              <li key={p.product} className="rounded border border-slate-800 bg-[#05080f] p-2">
                <div className="text-slate-500">{p.product} · {L(p.note)}</div>
                <div className="text-emerald-300">{p.example}</div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-amber-300/80">{t("dval.illustrative")}</p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-orange-300">{t("dval.ftpsLog")}</h3>
          <input value={ftpPath} onChange={(e) => setFtpPath(e.target.value)} className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-cyan-300" />
          <pre className="mt-2 max-h-24 overflow-auto rounded border border-slate-800 bg-[#05080f] p-2 text-[9px] text-emerald-300">{buildDownloadScript([toFtpPath(ftpPath)], "wget", lang)}</pre>
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={() => verify(true)} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300"><CheckCircle2 className="h-3 w-3" /> {t("dval.markOk")}</button>
            <button onClick={() => verify(false)} className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-rose-300"><ShieldAlert className="h-3 w-3" /> {t("dval.markFail")}</button>
            <button onClick={() => { clearVerifications(); setLog([]); }} className="ml-auto text-slate-500 hover:text-rose-300">{t("dval.clear")}</button>
          </div>
          <ul className="mt-2 max-h-24 space-y-1 overflow-auto text-[9.5px] text-slate-400">
            {log.map((v, i) => <li key={i} className={v.ok ? "text-emerald-300" : "text-rose-300"}>{v.at.slice(0, 19)} · {v.ok ? "✓" : "✕"} {v.path}</li>)}
          </ul>
          <p className="mt-2 text-slate-500">{t("dval.noAutoFtp")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">TAP_SCHEMA.columns</h3>
          <button onClick={() => void querySchema()} className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300">{t("dval.probe")}</button>
          <div className="mt-2 text-slate-400">{schemaStatus}</div>
          {schema.length > 0 && <div className="mt-2 max-h-40 overflow-auto rounded border border-slate-800 bg-[#05080f]">
            <table className="w-full text-left text-[9.5px]"><thead className="text-slate-500"><tr><th className="p-1.5">column</th><th>unit</th><th>UCD</th></tr></thead>
              <tbody className="divide-y divide-slate-800/60">{schema.map((r, i) => <tr key={i}><td className="p-1.5 text-emerald-300">{r.name}</td><td className="text-amber-300">{r.unit}</td><td className="text-slate-500">{r.ucd}</td></tr>)}</tbody></table>
          </div>}
          <h4 className="mt-4 mb-2 text-slate-400">{t("dval.citation")}</h4>
          <div className="flex flex-wrap gap-2">
            <select value={srcId} onChange={(e) => setSrcId(e.target.value)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200">
              {SKY_SOURCES.slice(0, 20).map((s) => <option key={s.id} value={s.id}>{sourceName(s, lang)}</option>)}
            </select>
            <button onClick={cite} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300"><Download className="h-3 w-3" /> JSON + BibTeX</button>
          </div>
        </section>
      </div>
    </div>
  );
}
