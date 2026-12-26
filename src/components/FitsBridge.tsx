import { useState } from "react";
import { Combine, Download, FileDiff, Scissors, Sparkles, Upload } from "lucide-react";
import { concatFits, lintFitsHeaderText, listHdus, parseFitsBintableColumns, parseHeaderPairs, splitHdu } from "../lib/fitsTableReader";
import { checkFitsBytes } from "../lib/fitsIntegrity";
import { publishDerived, downloadBlob } from "../lib/derivedStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function FitsBridge({ onGoLab }: { onGoLab: (kind: "spectrum" | "timing") => void }) {
  const { t, lang } = useT();
  const [a, setA] = useState<{ name: string; buf: ArrayBuffer } | null>(null);
  const [b, setB] = useState<{ name: string; buf: ArrayBuffer } | null>(null);
  const [note, setNote] = useState("");
  const [hdrText, setHdrText] = useState("SIMPLE  =                    T / FITS standard\nBITPIX  =                  -32 / float32\nNAXIS   =                    2\nNAXIS1  =                    8\nNAXIS2  =                    4\nEND\n");

  const load = async (file: File | undefined, which: "a" | "b") => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    if (which === "a") {
      setA({ name: file.name, buf });
      const tbl = parseFitsBintableColumns(buf);
      if (tbl) {
        const find = (names: string[]) => tbl.columns.find((c) => names.some((n) => c.name.toUpperCase().includes(n)));
        const counts = find(["COUNTS", "COUNT", "PHA"]);
        const chan = find(["CHANNEL", "CHAN"]);
        const time = find(["TIME"]);
        if (counts && chan) {
          const energy = chan.values.map((v, i) => 0.3 + (Number(counts.values[i]) > 0 ? Number(v) * 0.05 : 0.3 + Number(v) * 0.05));
          publishDerived({ spectrum: { energy, modelCounts: counts.values.map(Number), data: counts.values.map(Number), params: { source: file.name, ext: tbl.extname } } });
          setNote(t("fbridge.publishedSpec"));
        } else if (time && counts) {
          publishDerived({ lightCurve: { counts: counts.values.map(Number), dt: 1, seed: 0, params: { source: file.name, ext: tbl.extname } } });
          setNote(t("fbridge.publishedLc"));
        } else setNote(t("fbridge.noNumeric"));
      } else setNote(t("fbridge.noBintable"));
    } else setB({ name: file.name, buf });
  };

  const hdus = a ? listHdus(a.buf) : [];
  const lint = lintFitsHeaderText(hdrText);
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];

  const splitExport = async (idx: number) => {
    if (!a) return;
    const part = splitHdu(a.buf, idx);
    if (!part) return;
    const rep = await checkFitsBytes(part.buffer as ArrayBuffer);
    downloadBlob(new Blob([part.buffer as ArrayBuffer], { type: "application/fits" }), `${a.name.replace(/\.fits?$/i, "")}_hdu${idx}.fits`);
    setNote(`${t("fbridge.splitDone")}: ${rep.sizeBytes} B · ${rep.checks.filter((c) => c.pass).length}/${rep.checks.length}`);
  };

  const mergeExport = async () => {
    if (!a || !b) return;
    const merged = concatFits([a.buf, b.buf]);
    const rep = await checkFitsBytes(merged.buffer as ArrayBuffer);
    downloadBlob(new Blob([merged.buffer as ArrayBuffer], { type: "application/fits" }), "heasarc_merged.fits");
    setNote(`${t("fbridge.mergeDone")}: ${rep.sizeBytes} B · ${rep.checks.filter((c) => c.pass).length}/${rep.checks.length}`);
  };

  const compare = () => {
    if (!a || !b) return;
    const ha = parseHeaderPairs(a.buf), hb = parseHeaderPairs(b.buf);
    const keys = Array.from(new Set([...Object.keys(ha), ...Object.keys(hb)])).sort();
    const diffs = keys.filter((k) => ha[k] !== hb[k]).map((k) => `${k}: ${ha[k] ?? "—"} ≠ ${hb[k] ?? "—"}`);
    setNote(diffs.length ? diffs.slice(0, 6).join(" · ") : t("fbridge.headersEqual"));
  };

  return (
    <div className="space-y-4">
      <PanelTitle title={t("fbridge.title")} sub={t("fbridge.sub")} right={<DataBadge kind="real" detail={t("fbridge.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("fbridge.reader")}</h3>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300"><Upload className="h-3 w-3" /> FITS A <input type="file" accept=".fits,.fit,.fts" className="hidden" onChange={(e) => { void load(e.target.files?.[0], "a"); e.target.value = ""; }} /></label>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-300"><Upload className="h-3 w-3" /> FITS B <input type="file" accept=".fits,.fit,.fts" className="hidden" onChange={(e) => { void load(e.target.files?.[0], "b"); e.target.value = ""; }} /></label>
            <button onClick={() => onGoLab("spectrum")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300">{t("fbridge.toSpec")}</button>
            <button onClick={() => onGoLab("timing")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300">{t("fbridge.toTiming")}</button>
          </div>
          <div className="mt-2 text-slate-400">{a?.name ?? "—"} · {b?.name ?? "—"}</div>
          {note && <div className="mt-2 rounded border border-slate-800 bg-[#05080f] p-2 text-emerald-300">{note}</div>}
          <h4 className="mt-3 mb-1 text-slate-400">{t("fbridge.hduSplit")}</h4>
          <div className="flex flex-wrap gap-1.5">
            {hdus.map((h) => (
              <button key={h.index} onClick={() => void splitExport(h.index)} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 hover:border-cyan-500/50">
                <Scissors className="h-3 w-3" /> #{h.index} {h.kind} {h.extname}
              </button>
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button onClick={() => void mergeExport()} disabled={!a || !b} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-300 disabled:opacity-40"><Combine className="h-3 w-3" /> {t("fbridge.merge")}</button>
            <button onClick={compare} disabled={!a || !b} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 disabled:opacity-40"><FileDiff className="h-3 w-3" /> {t("fbridge.headerDiff")}</button>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 flex items-center gap-1.5 text-orange-300"><Sparkles className="h-3.5 w-3.5" /> {t("fbridge.lint")}</h3>
          <textarea value={hdrText} onChange={(e) => setHdrText(e.target.value)} rows={6} className="w-full rounded border border-slate-700 bg-[#05080f] p-2 text-[9.5px] text-slate-200 outline-none focus:border-cyan-500/60" />
          <div className="mt-2 text-slate-400">{lint.issues.length} {t("fbridge.issues")}</div>
          <ul className="mt-1 max-h-20 overflow-auto text-[9.5px] text-amber-300">
            {lint.issues.map((i, k) => <li key={k}>L{i.line}: {L(i.message)} — {i.card}</li>)}
          </ul>
          <div className="mt-2 flex gap-2">
            <button onClick={() => setHdrText(lint.fixed)} className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-cyan-300">{t("fbridge.applyFix")}</button>
            <button onClick={() => downloadBlob(new Blob([lint.fixed], { type: "text/plain" }), "linted_header.txt")} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300"><Download className="h-3 w-3" /> .txt</button>
          </div>
        </section>
      </div>
    </div>
  );
}
