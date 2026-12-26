import { useState } from "react";
import { Play, Trash2 } from "lucide-react";
import { clearIndexedDbCache, listLocalCacheKeys } from "../lib/cacheManager";
import { formatBytes } from "../lib/bandwidth";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

const MACROS: { id: string; label: [string, string]; steps: { tab: string; note: [string, string] }[] }[] = [
  { id: "verify-fits", label: ["FITS üret & doğrula", "Produce & verify FITS"], steps: [
    { tab: "image", note: ["İşlenmiş FITS üret", "Produce processed FITS"] },
    { tab: "fitscheck", note: ["SHA-256 & yapısal denetim", "SHA-256 & structure check"] },
    { tab: "deep", note: ["HDU gezgini", "HDU explorer"] },
  ]},
  { id: "tap-pipe", label: ["TAP → FITS → Toplu", "TAP -> FITS -> Batch"], steps: [
    { tab: "adql", note: ["ADQL oluştur", "Build ADQL"] },
    { tab: "tap", note: ["Canlı sorgu", "Live query"] },
    { tab: "tapbridge", note: ["BINTABLE indir", "Download BINTABLE"] },
    { tab: "batch", note: ["Toplu seçim", "Batch selection"] },
  ]},
  { id: "learning", label: ["Eğitim & doğrulama", "Learning & assessment"], steps: [
    { tab: "exercises", note: ["Alıştırmalar", "Exercises"] },
    { tab: "edu", note: ["Kısa sınav & HEASoft", "Quiz & HEASoft"] },
    { tab: "diagnostics", note: ["Öz-doğrulama", "Self-diagnostics"] },
  ]},
];

export default function CacheAndControls({ onGoTab }: { onGoTab: (id: string) => void }) {
  const { t, lang } = useT();
  const [keys, setKeys] = useState(() => listLocalCacheKeys());
  const [macro, setMacro] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [ran, setRan] = useState<string[]>([]);
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];
  const total = keys.reduce((s, k) => s + k.bytes, 0);

  return (
    <div className="space-y-4">
      <PanelTitle title={t("cc.title")} sub={t("cc.sub")} right={<DataBadge kind="real" detail={t("cc.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("cc.cache")}</h3>
          <div className="text-slate-400">{keys.length} {t("cc.entries")} · <span className="text-emerald-300">{formatBytes(total)}</span></div>
          <ul className="mt-2 max-h-56 space-y-1 overflow-auto">
            {keys.map((k) => <li key={k.key} className="flex justify-between rounded border border-slate-800 bg-[#05080f] p-1.5"><span className="truncate text-slate-300">{k.key}</span><span className="text-slate-500">{formatBytes(k.bytes)}</span></li>)}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => setKeys(listLocalCacheKeys())} className="rounded border border-slate-700 px-2.5 py-1 text-slate-300">{t("cc.refresh")}</button>
            <button onClick={() => void clearIndexedDbCache().then(() => setKeys(listLocalCacheKeys()))} className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-rose-300"><Trash2 className="h-3 w-3" /> {t("cc.clearIdb")}</button>
          </div>
          <p className="mt-2 text-slate-500">{t("cc.note")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-orange-300">{t("cc.macros")}</h3>
          <div className="flex flex-wrap gap-1.5">
            {MACROS.map((m, i) => <button key={m.id} onClick={() => { setMacro(i); setConfirmed(false); setRan([]); }} className={`rounded border px-2 py-1 ${macro === i ? "border-orange-500/60 bg-orange-500/15 text-orange-200" : "border-slate-700 text-slate-400"}`}>{L(m.label)}</button>)}
          </div>
          <ol className="mt-3 space-y-1.5">
            {MACROS[macro].steps.map((s, i) => <li key={i} className="rounded border border-slate-800 bg-[#05080f] p-2"><span className="text-cyan-300">{i + 1}. {t(`tab.${s.tab}`)}</span> — <span className="text-slate-400">{L(s.note)}</span></li>)}
          </ol>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-slate-400"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="accent-cyan-400" /> {t("cc.confirm")}</label>
            <button disabled={!confirmed} onClick={() => { setRan(MACROS[macro].steps.map((s) => s.tab)); onGoTab(MACROS[macro].steps[0].tab); }} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 disabled:opacity-40"><Play className="h-3 w-3" /> {t("cc.runFirst")}</button>
          </div>
          {ran.length > 0 && <p className="mt-2 text-emerald-300">{t("cc.started")}: {ran.map((r) => t(`tab.${r}`)).join(" → ")}</p>}
        </section>
      </div>
    </div>
  );
}
