import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileCheck2, RotateCcw } from "lucide-react";
import { useBridgedFits } from "../lib/fitsStore";
import { renderHeaderCards, validateFitsHeader } from "../lib/fitsHeaderTools";
import { downloadFits } from "../lib/fitsWriter";
import { tr, useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

const EDITABLE = [
  "OBJECT", "TELESCOP", "INSTRUME", "DATE-OBS", "EXPOSURE", "BUNIT",
  "CRVAL1", "CRVAL2", "CRPIX1", "CRPIX2", "CDELT1", "CDELT2", "CTYPE1", "CTYPE2",
];

const DEMO_HEADER: Record<string, string> = {
  SIMPLE: "T", BITPIX: "-32", NAXIS: "2", NAXIS1: "64", NAXIS2: "64",
  OBJECT: "Crab Nebula (demo)", TELESCOP: "SIMULATED", INSTRUME: "DEMO-CCD",
  "DATE-OBS": "2026-01-01T00:00:00", EXPOSURE: "1000", BUNIT: "counts",
  CTYPE1: "RA---TAN", CTYPE2: "DEC--TAN", CRVAL1: "83.633", CRVAL2: "22.014",
  CRPIX1: "32", CRPIX2: "32", CDELT1: "-0.000028", CDELT2: "0.000028", END: "T",
};

export default function FitsHeaderEditor() {
  const { t, lang } = useT();
  const bridged = useBridgedFits();
  const isImage = !!bridged && !bridged.table && bridged.nx > 0 && bridged.ny > 0;
  const [demo, setDemo] = useState(false);
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState(false);

  useEffect(() => {
    if (isImage && bridged) {
      setEdited({ ...bridged.header });
      setComments({});
      setDemo(false);
      setValidated(false);
    }
  }, [isImage, bridged]);

  const active = isImage && bridged ? bridged.header : demo ? DEMO_HEADER : null;
  const nx = isImage && bridged ? bridged.nx : demo ? 64 : 0;
  const ny = isImage && bridged ? bridged.ny : demo ? 64 : 0;
  const values = isImage && bridged
    ? (Object.keys(edited).length ? edited : bridged.header)
    : demo ? edited : {};

  const checks = useMemo(() => (active ? validateFitsHeader(values, nx, ny) : []), [active, values, nx, ny]);
  const errors = checks.filter((c) => c.level === "error");
  const warnings = checks.filter((c) => c.level === "warn");
  const headerText = useMemo(() => (active ? renderHeaderCards(values, comments) : ""), [active, values, comments]);

  const setField = (k: string, v: string) => {
    setEdited((prev) => ({ ...prev, [k]: v }));
    setValidated(false);
  };

  const exportFits = () => {
    if (!active) return;
    if (isImage && bridged) {
      downloadFits(headerText, bridged.data, bridged.fileName.replace(/\.fits?$/i, "") + "_edited.fits");
    } else if (demo) {
      const data = new Float32Array(64 * 64);
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) data[y * 64 + x] = 10 + 60 * Math.exp(-((x - 32) ** 2 + (y - 32) ** 2) / 60);
      downloadFits(headerText, data, "heasarc_demo_header_edited.fits");
    }
  };

  const field = "w-full rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[11px] text-slate-200 focus:border-cyan-500/60";

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("fitsedit.title")}
        sub={t("fitsedit.sub")}
        right={
          isImage
            ? <DataBadge kind="real" detail={bridged?.fileName} />
            : demo
              ? <DataBadge kind="sim" label={t("common.sim")} detail="64×64 synthetic Gaussian practice image" />
              : undefined
        }
      />

      {!active ? (
        <div className="rounded-lg border border-dashed border-slate-700 bg-[#0a101d] p-8 text-center font-mono text-[11px] text-slate-400">
          <FileCheck2 className="mx-auto mb-2 h-7 w-7 text-slate-600" />
          {t("session.noDerived")}
          <div className="mt-3 flex justify-center gap-2">
            <button onClick={() => { setEdited({ ...DEMO_HEADER }); setDemo(true); setValidated(false); }} className="rounded border border-amber-500/50 bg-amber-500/10 px-3 py-1.5 text-amber-300 hover:bg-amber-500/20">
              {lang === "tr" ? "Örnek başlıkla dene (SİMÜLASYON)" : "Try with demo header (SIMULATION)"}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
          <div className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">{t("fitsedit.keywords")}</span>
              <button
                onClick={() => { setEdited({ ...active }); setValidated(false); }}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-400 hover:text-cyan-300"
              >
                <RotateCcw className="h-3 w-3" /> {t("fitsedit.reset")}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {EDITABLE.filter((k) => values[k] !== undefined || demo).map((k) => (
                <label key={k} className="block">
                  <span className="mb-0.5 block font-mono text-[9.5px] text-slate-500">{k}</span>
                  <input
                    value={values[k] ?? ""}
                    onChange={(e) => setField(k, e.target.value)}
                    className={field}
                  />
                </label>
              ))}
            </div>
            <p className="border-t border-slate-800 pt-2 font-mono text-[9.5px] leading-relaxed text-slate-500">{t("fitsedit.note")}</p>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setValidated(true)}
                  className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20"
                >
                  <FileCheck2 className="h-3.5 w-3.5" /> {t("fitsedit.validate")}
                </button>
                <button
                  onClick={exportFits}
                  disabled={errors.length > 0}
                  className="inline-flex items-center gap-1.5 rounded border border-emerald-500/50 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" /> {t("fitsedit.export")}
                </button>
                {validated && (
                  errors.length === 0 && warnings.length === 0
                    ? <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> {t("fitsedit.valid")}</span>
                    : <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300"><AlertTriangle className="h-3.5 w-3.5" /> {tr("fitsedit.issues", lang).replace("{0}", String(errors.length + warnings.length))}</span>
                )}
              </div>

              {validated && (errors.length > 0 || warnings.length > 0) && (
                <ul className="mb-3 space-y-1 rounded border border-amber-500/30 bg-amber-500/[0.06] p-2 font-mono text-[10px] text-amber-200">
                  {checks.map((c, i) => (
                    <li key={i} className={c.level === "error" ? "text-rose-300" : "text-amber-200"}>
                      {c.level === "error" ? "✕" : "⚠"} {c.detail}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("fitsedit.required")}</div>
              <pre className="max-h-72 overflow-auto rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] leading-relaxed text-emerald-200/90">{headerText}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
