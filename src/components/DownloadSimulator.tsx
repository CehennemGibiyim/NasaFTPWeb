import { useState } from "react";
import { Radio, ShieldCheck } from "lucide-react";
import { estimatePlan, formatBytes, formatDuration, probeRealSize } from "../lib/bandwidth";
import { MISSION_GUIDES } from "../lib/obsidGuide";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function DownloadSimulator({ selected }: { selected: string[] }) {
  const { t, lang } = useT();
  const [mbps, setMbps] = useState(20);
  const [parallel, setParallel] = useState(4);
  const [quotaGb, setQuotaGb] = useState(50);
  const [realSizes, setRealSizes] = useState<Record<string, number>>({});
  const [probeNote, setProbeNote] = useState("");

  const plan = estimatePlan(selected, mbps, parallel);
  const measuredTotal = Object.values(realSizes).reduce((a, b) => a + b, 0);
  const totalBytes = measuredTotal || plan.estimatedBytes;
  const totalSec = (totalBytes * 8) / (mbps * 1e6 * parallel);
  const quotaBytes = quotaGb * 1024 ** 3;

  const probe = async () => {
    setProbeNote("");
    for (const p of selected.slice(0, 5)) {
      const url = `https://heasarc.gsfc.nasa.gov/FTP/${p.replace(/^\/?(FTP\/)?/, "")}`;
      const size = await probeRealSize(url);
      if (size) setRealSizes((prev) => ({ ...prev, [p]: size }));
    }
    setProbeNote(t("dlsim.probeDone"));
  };

  const guide = MISSION_GUIDES[0];
  const covered = guide.products.map((p) => ({
    name: p.name,
    present: selected.some((s) => s.toLowerCase().includes(p.name.split(".")[0].slice(0, 4)) || s.toLowerCase().includes(p.name.toLowerCase())),
  }));

  return (
    <div className="space-y-4">
      <PanelTitle title={t("dlsim.title")} sub={t("dlsim.sub")} right={<DataBadge kind="model" label={t("common.sample")} detail={t("dlsim.estimate")} />} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-3 text-cyan-300">{t("dlsim.simulator")}</h3>
          <div className="space-y-2">
            {[[t("dlsim.bandwidth"), mbps, setMbps, 1, 200, `${mbps} Mbps`],
              [t("dlsim.parallel"), parallel, setParallel, 1, 16, `${parallel}`],
              [t("dlsim.quota"), quotaGb, setQuotaGb, 1, 500, `${quotaGb} GB`]].map(([label, val, setter, min, max, txt]) => (
              <label key={String(label)} className="flex items-center gap-3">
                <span className="w-32 text-slate-400">{String(label)}</span>
                <input type="range" min={Number(min)} max={Number(max)} value={Number(val)} onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))} className="flex-1 accent-cyan-400" />
                <span className="w-20 text-right text-slate-200">{String(txt)}</span>
              </label>
            ))}
          </div>
          <div className="mt-4 space-y-1 rounded border border-slate-800 bg-[#05080f] p-3">
            <div>{t("dlsim.paths")}: <span className="text-slate-200">{selected.length}</span></div>
            <div>{t("dlsim.size")}: <span className="text-emerald-300">{formatBytes(totalBytes)}</span> {measuredTotal ? `(${t("dlsim.measured")})` : `(${t("dlsim.estimate")})`}</div>
            <div>{t("dlsim.duration")}: <span className="text-cyan-300">{formatDuration(totalSec)}</span></div>
            <div>{t("dlsim.quotaUse")}: <span className={totalBytes > quotaBytes ? "text-rose-300" : "text-emerald-300"}>{((totalBytes / quotaBytes) * 100).toFixed(1)}%</span></div>
          </div>
          <button onClick={() => void probe()} disabled={!selected.length} className="mt-3 inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300 disabled:opacity-40"><Radio className="h-3 w-3" /> {t("dlsim.head")}</button>
          {probeNote && <p className="mt-2 text-slate-500">{probeNote} ({Object.keys(realSizes).length}/{Math.min(5, selected.length)})</p>}
          <p className="mt-2 text-amber-300/80">{t("dlsim.estimate")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-3 flex items-center gap-1.5 text-emerald-300"><ShieldCheck className="h-3.5 w-3.5" /> {t("dlsim.completeness")}</h3>
          <p className="text-slate-500">{guide.name} · {lang === "tr" ? "temsilî ObsID ürünleri" : "illustrative ObsID products"}</p>
          <ul className="mt-3 space-y-1.5">
            {covered.map((c) => (
              <li key={c.name} className={`rounded border p-2 ${c.present ? "border-emerald-500/40 bg-emerald-500/[0.06] text-emerald-300" : "border-slate-800 text-amber-300/80"}`}>
                {c.present ? "✓" : "☐"} {c.name} — {c.present ? t("dlsim.present") : t("dlsim.missing")}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-slate-500">{t("dlsim.completeNote")}</p>
        </section>
      </div>
    </div>
  );
}
