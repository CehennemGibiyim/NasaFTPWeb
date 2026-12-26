import { useEffect, useState } from "react";
import { CloudOff, History, Wifi } from "lucide-react";
import { PROBES } from "./ServiceHealth";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

interface Sample { at: string; ok: number; total: number; avgMs: number }

export default function FieldMode({ onQuickTab }: { onQuickTab: (id: string) => void }) {
  const { t, lang } = useT();
  const [history, setHistory] = useState<Sample[]>(() => {
    try { return JSON.parse(localStorage.getItem("heasarc.panel.health.history.v1") || "[]"); } catch { return []; }
  });
  const [field, setField] = useState(() => localStorage.getItem("heasarc.panel.fieldMode") === "true");
  const [queued, setQueued] = useState<string[]>([]);

  useEffect(() => {
    document.documentElement.dataset.fieldMode = String(field);
    localStorage.setItem("heasarc.panel.fieldMode", String(field));
  }, [field]);

  const probe = async () => {
    const samples = await Promise.all(PROBES.slice(0, 4).map(async (p) => {
      const t0 = performance.now();
      try {
        const res = await fetch(p.url, { method: "GET" });
        return { ok: res.status < 400, ms: Math.round(performance.now() - t0) };
      } catch { return { ok: false, ms: Math.round(performance.now() - t0) }; }
    }));
    const s: Sample = { at: new Date().toISOString().slice(11, 19), ok: samples.filter((x) => x.ok).length, total: samples.length, avgMs: Math.round(samples.reduce((a, x) => a + x.ms, 0) / samples.length) };
    const next = [s, ...history].slice(0, 30);
    setHistory(next);
    try { localStorage.setItem("heasarc.panel.health.history.v1", JSON.stringify(next)); } catch { /* ignore */ }
  };

  return (
    <div className="space-y-4">
      <PanelTitle title={t("field.title")} sub={t("field.sub")} right={<DataBadge kind="real" detail={t("field.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 flex items-center gap-1.5 text-cyan-300"><CloudOff className="h-3.5 w-3.5" /> {t("field.mode")}</h3>
          <button onClick={() => setField((v) => !v)} className={`rounded border px-3 py-1.5 ${field ? "border-amber-500/60 bg-amber-500/15 text-amber-200" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"}`}>
            {field ? t("field.on") : t("field.off")}
          </button>
          <p className="mt-3 text-slate-400">{t("field.note")}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["dashboard", "sky", "fitscheck", "session"].map((id) => (
              <button key={id} onClick={() => onQuickTab(id)} className="rounded border border-slate-700 px-2 py-1 text-slate-300 hover:border-cyan-500/50">{t(`tab.${id}`)}</button>
            ))}
          </div>
          <div className="mt-4 border-t border-slate-800 pt-3">
            <div className="mb-1 text-slate-400">{t("field.queue")} ({queued.length})</div>
            <div className="flex gap-2">
              <input id="field-q" placeholder={lang === "tr" ? "Çevrimdışı istek notu" : "Offline request note"} className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" onKeyDown={(e) => {
                if (e.key === "Enter") { const v = (e.target as HTMLInputElement).value.trim(); if (v) { setQueued((q) => [...q, v]); (e.target as HTMLInputElement).value = ""; } }
              }} />
              <button onClick={() => { const v = (document.getElementById("field-q") as HTMLInputElement | null)?.value.trim(); if (v) { setQueued((q) => [...q, v]); (document.getElementById("field-q") as HTMLInputElement).value = ""; } }} className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-cyan-300">+</button>
            </div>
            <ul className="mt-2 max-h-24 space-y-1 text-slate-500">{queued.map((q, i) => <li key={i}>• {q}</li>)}</ul>
          </div>
          <p className="mt-3 text-slate-500">{t("field.sw")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <div className="mb-2 flex items-center gap-1.5 text-emerald-300"><History className="h-3.5 w-3.5" /> {t("field.healthHist")}</div>
          <button onClick={() => void probe()} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300"><Wifi className="h-3 w-3" /> {t("field.probeNow")}</button>
          <p className="mt-2 text-amber-300/80">{t("field.honest")}</p>
          {!history.length ? <p className="mt-3 text-slate-500">{t("field.noSamples")}</p> : (
            <div className="mt-3 space-y-1">
              {history.map((s, i) => (
                <div key={i} className="flex items-center gap-2 rounded border border-slate-800 bg-[#05080f] p-1.5">
                  <span className="text-slate-500">{s.at}</span>
                  <span className={s.ok === s.total ? "text-emerald-300" : "text-amber-300"}>{s.ok}/{s.total}</span>
                  <span className="ml-auto text-cyan-300">{s.avgMs} ms</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
