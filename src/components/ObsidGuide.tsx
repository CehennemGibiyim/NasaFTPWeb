import { useMemo, useState } from "react";
import { Download, ExternalLink, FolderPlus, Terminal } from "lucide-react";
import { MISSION_GUIDES } from "../lib/obsidGuide";
import { buildDownloadScript, downloadScriptFile } from "../lib/downloadBuilder";
import { browseUrl } from "./SourceInspector";
import { SKY_SOURCES } from "../data/skyCatalog";
import { useT } from "../lib/i18n";
import { CopyButton, DataBadge, PanelTitle } from "./ui/Bits";

export default function ObsidGuide({ onAddDownload }: { onAddDownload?: (path: string) => void }) {
  const { t, lang } = useT();
  const [missionId, setMissionId] = useState(MISSION_GUIDES[0].id);
  const [obsid, setObsid] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const m = MISSION_GUIDES.find((x) => x.id === missionId)!;
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];

  const safeObsid = obsid.trim().replace(/[^a-zA-Z0-9._-]/g, "");
  const dirPath = useMemo(() => {
    if (!safeObsid) return m.ftpDir;
    // Documented example directory + user-supplied ObsID as an explicit illustrative suffix.
    return m.ftpDir.endsWith("/") ? `${m.ftpDir}${safeObsid}/` : `${m.ftpDir}/${safeObsid}/`;
  }, [m.ftpDir, safeObsid]);

  const enScript = (text: string) => lang === "tr" ? text : text
    .replace("indirme betiği", "download script")
    .replace("Explicit FTPS · Port 21 · Pasif mod · anonymous / e-posta", "Explicit FTPS · Port 21 · Passive mode · anonymous / email")
    .replace('Düzenle: HEASARC_PASS="siz@eposta.com"', 'Edit: HEASARC_PASS="you@example.com"')
    .replace('HEASARC_PASS="siz@eposta.com"', 'HEASARC_PASS="you@example.com"')
    .replace("# Not: wget ftps:// ile explicit TLS kullanır (aktif mod desteklenmez).", "# Note: wget uses ftps:// with explicit TLS (active mode unsupported).")
    .replace("# Not: curl ftp:// + --ftp-ssl kullanır; ftps:// şemasıyla çalışmaz.", "# Note: curl uses ftp:// + --ftp-ssl; the ftps:// scheme does not work.");
  const wget = enScript(buildDownloadScript([dirPath], "wget"));
  const curl = enScript(buildDownloadScript([dirPath], "curl"));
  const crab = SKY_SOURCES.find((s) => s.id === "crab") ?? SKY_SOURCES[0];

  const field = "w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-200 focus:border-cyan-500/60";

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("obsid.title")}
        sub={t("obsid.sub")}
        right={<DataBadge kind="model" label={lang === "tr" ? "ÖRNEK YOL" : "SAMPLE PATH"} detail={t("obsid.sampleNote")} />}
      />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <div className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("obsid.mission")}</label>
            <select value={missionId} onChange={(e) => { setMissionId(e.target.value); setChecked({}); }} className={field}>
              {MISSION_GUIDES.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("obsid.input")}</label>
            <input value={obsid} onChange={(e) => setObsid(e.target.value)} placeholder={m.obsidHint} className={field} />
          </div>
          <div className="rounded border border-slate-800 bg-[#05080f] p-2.5 font-mono text-[10px]">
            <div className="text-slate-500">{t("obsid.samplePath")}</div>
            <div className="mt-1 break-all text-emerald-300">{m.httpsExample}</div>
            <div className="mt-2 text-slate-500">{t("obsid.ftpRoot")}</div>
            <div className="mt-1 break-all text-cyan-300">ftp://heasarc.gsfc.nasa.gov{dirPath}</div>
          </div>
          <p className="font-mono text-[9.5px] leading-relaxed text-amber-300/80">{t("obsid.sampleNote")}</p>
          <div className="flex flex-wrap gap-2">
            <a href={browseUrl(crab)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300">
              <ExternalLink className="h-3 w-3" /> {t("obsid.browse")}
            </a>
            <a href="https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-300">
              <ExternalLink className="h-3 w-3" /> {t("obsid.docs")}
            </a>
            <button onClick={() => onAddDownload?.(dirPath)} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[10px] text-emerald-300">
              <FolderPlus className="h-3 w-3" /> {t("obsid.addPlan")}
            </button>
          </div>
        </div>

        <div className="space-y-3">
          <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">
              <Terminal className="h-3.5 w-3.5 text-cyan-400" /> {t("obsid.products")}
            </h3>
            <div className="grid gap-1.5 sm:grid-cols-2">
              {m.products.map((p) => (
                <label key={p.name} className="flex items-start gap-2 rounded border border-slate-800 bg-[#05080f] p-2 font-mono text-[10px]">
                  <input
                    type="checkbox"
                    checked={!!checked[p.name]}
                    onChange={(e) => setChecked((c) => ({ ...c, [p.name]: e.target.checked }))}
                    className="mt-0.5 accent-cyan-400"
                  />
                  <span>
                    <span className="block text-emerald-300">{p.name}</span>
                    <span className="text-slate-500">{L(p.desc)}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-2 font-mono text-[9.5px] text-slate-500">
              {Object.values(checked).filter(Boolean).length}/{m.products.length} {lang === "tr" ? "ürün işaretli" : "products checked"} · {t("obsid.sampleNote")}
            </p>
          </section>

          <div className="grid gap-3 xl:grid-cols-2">
            {[[t("obsid.wget"), wget], [t("obsid.curl"), curl]].map(([label, script]) => (
              <section key={label} className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{label}</span>
                  <div className="flex gap-1.5">
                    <CopyButton text={script} label={t("common.copy")} />
                    <button onClick={() => downloadScriptFile(script, `heasarc_${m.id}_obsid.sh`)} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50">
                      <Download className="h-3 w-3" /> .sh
                    </button>
                  </div>
                </div>
                <pre className="max-h-56 overflow-auto rounded border border-slate-800 bg-[#05080f] p-2.5 font-mono text-[10px] leading-relaxed text-emerald-200/90">{script}</pre>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
