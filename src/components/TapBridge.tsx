import { useMemo, useState } from "react";
import { Download, FileCheck2, ListChecks, ShieldAlert } from "lucide-react";
import { useTapResult } from "../lib/tapStore";
import { buildAndCheckBintable } from "../lib/fitsBintable";
import { downloadBlob } from "../lib/derivedStore";
import { estimatePlan, formatBytes, formatDuration } from "../lib/bandwidth";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

function rHas(v?: string) { return !!v && v.trim() !== ""; }

export default function TapBridge({ onBatchFromTap, onGoBatch }: {
  onBatchFromTap: (ids: string[]) => void;
  onGoBatch: () => void;
}) {
  const { t, lang } = useT();
  const tap = useTapResult();
  const [report, setReport] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const ids = useMemo(() => {
    if (!tap) return [];
    const raI = tap.columns.findIndex((c) => c.toLowerCase() === "ra");
    const decI = tap.columns.findIndex((c) => c.toLowerCase() === "dec");
    const nameI = tap.columns.findIndex((c) => c.toLowerCase() === "name");
    return tap.rows
      .filter((r) => raI >= 0 && decI >= 0 && Number.isFinite(Number(r[raI])) && Number.isFinite(Number(r[decI])))
      .map((r) => nameI >= 0 && r[nameI] ? r[nameI].trim() : `tap-${r[raI]}-${r[decI]}`)
      .filter(Boolean);
  }, [tap]);

  const cost = useMemo(() => {
    const q = tap?.query ?? "";
    const top = Number(q.match(/\bTOP\s+(\d+)/i)?.[1] ?? 50);
    const radius = Number(q.match(/CIRCLE\([^,]+,[^,]+,[^,]+,\s*([\d.]+)/i)?.[1] ?? 0.5);
    const table = q.match(/\bFROM\s+([a-zA-Z0-9_.]+)/i)?.[1] ?? "chanmaster";
    const estRows = Math.min(top, Math.round((radius ** 2) * 1800 + 12));
    const estBytes = estRows * 220;
    return { top, radius, table, estRows, estBytes, sec: formatDuration(estBytes * 8 / (20e6)) };
  }, [tap]);

  const exportFits = async () => {
    if (!tap || !tap.rows.length) return;
    setBusy(true);
    try {
      const { bytes, report: r } = await buildAndCheckBintable(tap.columns, tap.rows);
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: "application/fits" }), "heasarc_tap_result.fits");
      setReport(`${r.sizeBytes} B · ${r.blocks} × 2880B · ${r.checks.filter((c) => c.pass).length}/${r.checks.length} · SHA-256 ${r.sha256?.slice(0, 16) ?? "n/a"}`);
    } finally { setBusy(false); }
  };

  const planEstimate = estimatePlan(["/FTP/xte/data/archive/AO8/P80110/80110-01/"], 20, 4);

  const numericStats = useMemo(() => {
    if (!tap) return [];
    return tap.columns.map((c, ci) => {
      const nums = tap.rows.map((row) => Number(row[ci])).filter((v, i) => Number.isFinite(v) && rHas(tap.rows[i][ci]));
      if (nums.length < 2) return null;
      const sorted = [...nums].sort((a, b) => a - b);
      return { name: c, n: nums.length, min: sorted[0], median: sorted[Math.floor(sorted.length / 2)], mean: nums.reduce((a, b) => a + b, 0) / nums.length, max: sorted[sorted.length - 1] };
    }).filter(Boolean) as { name: string; n: number; min: number; median: number; mean: number; max: number }[];
  }, [tap]);
  const density = useMemo(() => {
    if (!tap) return [];
    const raI = tap.columns.findIndex((c) => c.toLowerCase() === "ra");
    const decI = tap.columns.findIndex((c) => c.toLowerCase() === "dec");
    const grid = new Array(64).fill(0);
    tap.rows.forEach((r) => {
      const ra = Number(r[raI]), dec = Number(r[decI]);
      if (!Number.isFinite(ra) || !Number.isFinite(dec)) return;
      const x = Math.min(7, Math.max(0, Math.floor((ra / 360) * 8)));
      const y = Math.min(7, Math.max(0, Math.floor(((dec + 90) / 180) * 8)));
      grid[y * 8 + x]++;
    });
    return grid;
  }, [tap]);

  return (
    <div className="space-y-4">
      <PanelTitle title={t("tapbridge.title")} sub={t("tapbridge.sub")} right={<DataBadge kind="real" detail={t("tapbridge.note")} />} />

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-emerald-300">{t("tapbridge.result")}</h3>
          {!tap ? (
            <p className="text-slate-500">{t("tapbridge.empty")}</p>
          ) : (
            <>
              <div className="text-slate-300">{tap.rows.length} × {tap.columns.length} · {tap.source === "live" ? "LIVE TAP" : "LOCAL FALLBACK"}</div>
              <div className="mt-1 text-slate-500">{tap.capturedAt}</div>
              <div className="mt-2 break-words text-slate-400">{tap.columns.join(", ")}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => void exportFits()} disabled={busy || !tap.rows.length} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 disabled:opacity-40">
                  <Download className="h-3 w-3" /> {t("tapbridge.toFits")}
                </button>
                <button onClick={() => { onBatchFromTap(ids.slice(0, 30)); onGoBatch(); }} disabled={!ids.length} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300 disabled:opacity-40">
                  <ListChecks className="h-3 w-3" /> {t("tapbridge.toBatch")} ({ids.length})
                </button>
              </div>
              {report && <div className="mt-2 flex items-start gap-1 text-emerald-300"><FileCheck2 className="mt-0.5 h-3 w-3 shrink-0" /><span>{report}</span></div>}
            </>
          )}
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("tapbridge.cost")}</h3>
          <ul className="space-y-1 text-slate-400">
            <li>{t("tapbridge.table")}: <span className="text-slate-200">{cost.table}</span></li>
            <li>TOP: <span className="text-slate-200">{cost.top}</span> · {t("batch.browseLinks")}: <span className="text-slate-200">{cost.radius}°</span></li>
            <li>{t("tapbridge.estRows")}: <span className="text-amber-300">≈ {cost.estRows}</span></li>
            <li>{t("tapbridge.estBytes")}: <span className="text-amber-300">≈ {formatBytes(cost.estBytes)}</span></li>
            <li>{t("tapbridge.estTime")}: <span className="text-amber-300">≈ {cost.sec}</span></li>
          </ul>
          <p className="mt-2 text-amber-300/80">{t("tapbridge.estimateNote")}</p>
          <p className="mt-2 border-t border-slate-800 pt-2 text-slate-500">{t("tapbridge.cancelTip")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-orange-300">{t("tapbridge.samplePlan")}</h3>
          <p className="text-slate-400">{formatBytes(planEstimate.estimatedBytes)} · {formatDuration(planEstimate.seconds)}</p>
          <p className="mt-2 flex items-start gap-1 text-amber-300/80"><ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" />{lang === "tr" ? "Tahmini boyut; gerçek boyut İndirme Planı sekmesinde HEAD ile sorgulanabilir." : "Estimated size; real size can be probed with HEAD in the Download Plan tab."}</p>
        </section>
      </div>

      {tap && (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-emerald-300">{t("tbridge.stats")}</h3>
          <div className="grid gap-4 lg:grid-cols-[1fr_220px]">
            <div className="overflow-x-auto">
              {numericStats.length ? <table className="w-full text-left text-[10px]">
                <thead className="text-slate-500"><tr><th className="pb-1">column</th><th>n</th><th>min</th><th>median</th><th>mean</th><th>max</th></tr></thead>
                <tbody className="divide-y divide-slate-800/60">{numericStats.map((x) => <tr key={x.name}><td className="py-1 text-cyan-300">{x.name}</td><td>{x.n}</td><td>{x.min.toFixed(3)}</td><td>{x.median.toFixed(3)}</td><td>{x.mean.toFixed(3)}</td><td>{x.max.toFixed(3)}</td></tr>)}</tbody>
              </table> : <p className="text-slate-500">{t("tbridge.noNumeric")}</p>}
            </div>
            <div>
              <div className="mb-1 text-slate-500">{t("tbridge.density")}</div>
              <div className="grid grid-cols-8 gap-0.5 rounded border border-slate-800 bg-[#05080f] p-1">
                {density.map((v, i) => <div key={i} className="h-4 rounded-sm" style={{ backgroundColor: `rgba(34,211,238,${v ? Math.min(1, 0.2 + v * 0.25) : 0.05})` }} title={`${v}`} />)}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
