import { useMemo, useState } from "react";
import { CalendarPlus } from "lucide-react";
import { mjdToUnix, unixToMjd } from "../lib/physicsRef";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

const MISSIONS: { name: string; color: string; start: number; dur: number; gap: number }[] = [
  { name: "NICER / XTI", color: "#34d399", start: 0, dur: 2.5, gap: 6 },
  { name: "XMM / EPIC", color: "#38bdf8", start: 1.2, dur: 1.8, gap: 9 },
  { name: "Chandra / ACIS", color: "#f59e0b", start: 3.0, dur: 2.0, gap: 12 },
  { name: "NuSTAR / FPM", color: "#c084fc", start: 0.8, dur: 1.4, gap: 11 },
];

export default function ObservationTimeline({ onPlan }: { onPlan: (ra: number, dec: number, name: string) => void }) {
  const { t, lang } = useT();
  const [mjd, setMjd] = useState(60000);
  const [ra, setRa] = useState("83.6331");
  const [dec, setDec] = useState("22.0145");
  const days = 20;
  const windows = useMemo(() => MISSIONS.map((m) => {
    const items: { start: number; end: number }[] = [];
    for (let s = m.start; s < days; s += m.gap) items.push({ start: s, end: Math.min(days, s + m.dur) });
    return { ...m, items };
  }), []);
  const overlaps = useMemo(() => {
    const out: string[] = [];
    for (let i = 0; i < windows.length; i++) for (let j = i + 1; j < windows.length; j++) {
      const hit = windows[i].items.some((a) => windows[j].items.some((b) => a.start < b.end && b.start < a.end));
      if (hit) out.push(`${windows[i].name} ↔ ${windows[j].name}`);
    }
    return out;
  }, [windows]);

  return (
    <div className="space-y-4">
      <PanelTitle title={t("timeline.title")} sub={t("timeline.sub")} right={<DataBadge kind="model" label={t("common.sample")} detail={t("timeline.note")} />} />

      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <label className="space-y-1"><span className="block text-slate-400">MJD</span><input type="number" value={mjd} onChange={(e) => setMjd(Number(e.target.value))} className="w-28 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" /></label>
        <span className="text-slate-500">{new Date(mjdToUnix(mjd)).toISOString().slice(0, 10)}</span>
        <label className="space-y-1"><span className="block text-slate-400">R.A.</span><input value={ra} onChange={(e) => setRa(e.target.value)} className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" /></label>
        <label className="space-y-1"><span className="block text-slate-400">Dec</span><input value={dec} onChange={(e) => setDec(e.target.value)} className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" /></label>
        <button onClick={() => onPlan(Number(ra) || 83.6331, Number(dec) || 22.0145, "Timeline target")} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 text-cyan-300"><CalendarPlus className="h-3 w-3" /> {t("timeline.toPlanner")}</button>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10px]">
        <div className="mb-3 flex flex-wrap justify-between text-slate-500">
          <span>MJD {mjd} → {unixToMjd(mjdToUnix(mjd) + days * 86400000).toFixed(0)} ({days} {lang === "tr" ? "gün" : "days"})</span>
          <span>{overlaps.length} {t("timeline.overlap")}</span>
        </div>
        <div className="space-y-2">
          {windows.map((w) => (
            <div key={w.name} className="flex items-center gap-2">
              <span className="w-32 shrink-0 text-slate-300">{w.name}</span>
              <div className="relative h-5 flex-1 rounded border border-slate-800 bg-[#05080f]">
                {w.items.map((it, i) => (
                  <div key={i} className="absolute top-0.5 bottom-0.5 rounded" style={{ left: `${(it.start / days) * 100}%`, width: `${((it.end - it.start) / days) * 100}%`, backgroundColor: `${w.color}99`, border: `1px solid ${w.color}` }}
                    title={`MJD ${mjd + it.start}–${mjd + it.end}`} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <ul className="mt-3 space-y-1 text-amber-300/80">{overlaps.map((o) => <li key={o}>• {o}</li>)}</ul>
        <p className="mt-3 border-t border-slate-800 pt-2 text-slate-500">{t("timeline.note")}</p>
      </section>
    </div>
  );
}
