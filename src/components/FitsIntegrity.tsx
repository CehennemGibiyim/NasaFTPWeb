import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, FileCheck2, ShieldAlert, Upload } from "lucide-react";
import { useBridgedFits } from "../lib/fitsStore";
import { useDerived } from "../lib/derivedStore";
import { checkDerivedFits, checkFitsBytes, type IntegrityReport } from "../lib/fitsIntegrity";
import { downloadBlob } from "../lib/derivedStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function FitsIntegrity() {
  const { t, lang } = useT();
  const bridged = useBridgedFits();
  const derived = useDerived();
  const fileRef = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState<"derived" | "file" | "bridged">("derived");
  const [report, setReport] = useState<IntegrityReport | null>(null);
  const [fileName, setFileName] = useState<string>("");

  useEffect(() => {
    let alive = true;
    const run = async () => {
      if (source === "derived" && derived.processedFits) {
        const r = await checkDerivedFits(derived.processedFits.headerText, derived.processedFits.data);
        if (alive) { setReport(r); setFileName(derived.processedFits.fileName); }
      } else if (source === "bridged" && bridged?.rawBytes) {
        const r = await checkFitsBytes(bridged.rawBytes);
        if (alive) { setReport(r); setFileName(bridged.fileName); }
      } else {
        if (alive) setReport(null);
      }
    };
    void run();
    return () => { alive = false; };
  }, [source, derived.processedFits, bridged]);

  const onFile = async (file?: File) => {
    if (!file) return;
    const r = await checkFitsBytes(await file.arrayBuffer());
    setReport(r);
    setFileName(file.name);
    setSource("file");
  };

  const passed = report ? report.checks.filter((c) => c.pass).length : 0;
  const failed = report ? report.checks.length - passed : 0;

  const exportReport = () => {
    if (!report) return;
    const txt = [
      `HEASARC FITS Integrity Report`,
      `File: ${fileName}`,
      `Size: ${report.sizeBytes} bytes (${report.blocks} × 2880B blocks)`,
      `SHA-256: ${report.sha256 ?? "n/a"}`,
      `Cards: ${report.cards} · HISTORY: ${report.historyCount}`,
      "",
      ...report.checks.map((c) => `${c.pass ? "PASS" : "FAIL"}  ${c.key}: ${c.detail}`),
    ].join("\n");
    downloadBlob(new Blob([txt], { type: "text/plain;charset=utf-8" }), "heasarc_fits_integrity.txt");
  };

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("fitscheck.title")}
        sub={t("fitscheck.sub")}
        right={<DataBadge kind="real" detail="SHA-256 · Web Crypto API · FITS standard" />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <span className="text-slate-500">{t("fitscheck.source")}:</span>
        <button onClick={() => setSource("derived")} disabled={!derived.processedFits} className={`rounded border px-2.5 py-1 disabled:opacity-40 ${source === "derived" ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}>{t("fitscheck.derived")}</button>
        <button onClick={() => setSource("bridged")} disabled={!bridged?.rawBytes} className={`rounded border px-2.5 py-1 disabled:opacity-40 ${source === "bridged" ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}>{t("fitscheck.bridged")}</button>
        <button onClick={() => fileRef.current?.click()} className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 ${source === "file" ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-300"}`}>
          <Upload className="h-3 w-3" /> {t("fitscheck.upload")}
        </button>
        <input ref={fileRef} type="file" accept=".fits,.fit,.fts,application/fits" className="hidden" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
        {report && (
          <span className={`ml-auto inline-flex items-center gap-1.5 ${failed === 0 ? "text-emerald-300" : "text-amber-300"}`}>
            {failed === 0 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            {failed === 0 ? t("fitscheck.valid") : t("fitscheck.issues")} · {passed}/{report.checks.length}
          </span>
        )}
      </div>

      {!report ? (
        <div className="rounded-lg border border-dashed border-slate-700 bg-[#0a101d] p-8 text-center font-mono text-[11px] text-slate-400">
          <FileCheck2 className="mx-auto mb-2 h-7 w-7 text-slate-600" />
          {t("fitscheck.noData")}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-3 font-mono text-[10px] uppercase tracking-wider text-cyan-300">{t("fitscheck.checks")}</h3>
            <ul className="space-y-2 font-mono text-[10.5px]">
              {report.checks.map((c) => (
                <li key={c.key} className="flex flex-wrap items-center gap-2 border-b border-slate-800/60 pb-2">
                  {c.pass ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />}
                  <span className="text-slate-200">{t(c.key)}</span>
                  <span className="ml-auto text-slate-500">{c.detail}</span>
                </li>
              ))}
            </ul>
          </section>
          <aside className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10px]">
            <div className="text-slate-500">File <span className="text-slate-200">{fileName}</span></div>
            <div className="text-slate-500">{t("fitscheck.size")} <span className="text-slate-200">{report.sizeBytes.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB")} B</span> · {t("fitscheck.blocks")} <span className="text-slate-200">{report.blocks}</span></div>
            <div className="text-slate-500">{t("fitscheck.digest")}</div>
            <div className="break-all rounded border border-slate-800 bg-[#05080f] p-2 text-emerald-300">{report.sha256 ?? "n/a"}</div>
            <button onClick={exportReport} className="inline-flex items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-emerald-300 hover:bg-emerald-500/20">
              <Download className="h-3.5 w-3.5" /> {t("fitscheck.exportReport")}
            </button>
            <p className="border-t border-slate-800 pt-2 leading-relaxed text-slate-500">{t("fitscheck.note")}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
