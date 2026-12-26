import { useEffect, useState } from "react";
import { Keyboard, Navigation } from "lucide-react";
import { useDerived } from "../lib/derivedStore";
import { useBridgedFits } from "../lib/fitsStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function AccessibleDataNav() {
  const { t, lang } = useT();
  const derived = useDerived();
  const fits = useBridgedFits();
  const [channel, setChannel] = useState<"image" | "spectrum" | "lightcurve">("spectrum");
  const [idx, setIdx] = useState(0);
  const [tourCount, setTourCount] = useState(0);

  const data: number[] = channel === "image"
    ? Array.from((fits?.data ?? derived.processedFits?.data ?? new Float32Array(0)).slice(0, 4096))
    : channel === "spectrum"
    ? (derived.spectrum?.data ?? Array.from({ length: 64 }, (_, i) => Math.round(120 * Math.exp(-i / 18))))
    : (derived.lightCurve?.counts ?? Array.from({ length: 64 }, (_, i) => 50 + Math.round(8 * Math.sin(i / 4))));
  const n = Math.max(1, data.length);
  const safeIdx = Math.min(idx, n - 1);
  const value = data[safeIdx] ?? 0;

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); setIdx((v) => Math.min(n - 1, v + 1)); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setIdx((v) => Math.max(0, v - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((v) => Math.max(0, v - 10)); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setIdx((v) => Math.min(n - 1, v + 10)); }
    else if (e.key === "Home") { e.preventDefault(); setIdx(0); }
    else if (e.key === "End") { e.preventDefault(); setIdx(n - 1); }
  };

  const focusTour = () => {
    const items = Array.from(document.querySelectorAll<HTMLElement>("main button, main a[href], main input, main select, main [tabindex]:not([tabindex='-1'])"))
      .filter((el) => el.offsetParent !== null && !el.hasAttribute("disabled"));
    if (!items.length) return;
    const pos = items.findIndex((el) => el === document.activeElement);
    const next = items[(pos + 1) % items.length];
    next.focus();
    next.scrollIntoView({ block: "nearest" });
    setTourCount((c) => c + 1);
  };

  useEffect(() => {
    const onKeyGlobal = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); focusTour(); }
    };
    window.addEventListener("keydown", onKeyGlobal);
    return () => window.removeEventListener("keydown", onKeyGlobal);
  }, []);

  const announce = lang === "tr"
    ? `${channel === "image" ? "FITS piksel" : channel === "spectrum" ? "Spektrum kanalı" : "Işık eğrisi"} ${safeIdx + 1} / ${n}: ${Number(value).toFixed(3)}`
    : `${channel === "image" ? "FITS pixel" : channel === "spectrum" ? "Spectrum channel" : "Light curve"} ${safeIdx + 1} / ${n}: ${Number(value).toFixed(3)}`;

  return (
    <div className="space-y-4">
      <PanelTitle title={t("adnav.title")} sub={t("adnav.sub")} right={<DataBadge kind="real" detail="WCAG 2.4.3 · aria-live" />} />

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(["image", "spectrum", "lightcurve"] as const).map((c) => (
              <button key={c} onClick={() => { setChannel(c); setIdx(0); }} className={`rounded border px-2.5 py-1 ${channel === c ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}>
                {t(`adnav.${c}`)}
              </button>
            ))}
          </div>
          <div tabIndex={0} role="application" aria-label={announce} onKeyDown={onKey} className="rounded border border-cyan-500/40 bg-[#05080f] p-4 outline-none focus:ring-2 focus:ring-cyan-400">
            <div className="flex items-center gap-2 text-slate-400"><Keyboard className="h-4 w-4 text-cyan-400" /> {t("adnav.keys")}</div>
            <div className="mt-3 text-lg text-emerald-300">{announce}</div>
            <div className="mt-3 flex h-16 items-end gap-0.5">
              {data.slice(Math.max(0, safeIdx - 20), safeIdx + 20).map((v, i) => (
                <div key={i} className={`flex-1 rounded-t ${i === 20 ? "bg-emerald-400" : "bg-cyan-500/50"}`} style={{ height: `${Math.min(100, Math.abs(v) / Math.max(1, Math.max(...data.slice(0, 200))) * 100)}%` }} />
              ))}
            </div>
          </div>
          <div className="sr-only" aria-live="polite" aria-atomic="true">{announce}</div>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("adnav.tour")}</h3>
          <button onClick={focusTour} className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-cyan-300"><Navigation className="h-3.5 w-3.5" /> {t("adnav.nextFocus")} (Ctrl/⌘+F)</button>
          <p className="mt-2 text-slate-500">{t("adnav.tourDone")}: {tourCount}</p>
          <h4 className="mt-4 mb-2 text-slate-400">{t("adnav.shortcuts")}</h4>
          <ul className="space-y-1 text-slate-400">
            {[["1…0", t("adnav.mainTabs")], ["Ctrl/⌘+K", t("palette.placeholder")], ["?", t("a11y.shortcutHelp")], ["Ctrl/⌘+F", t("adnav.nextFocus")], ["← / → / ↑ / ↓", t("adnav.keys")], ["Tab / Shift+Tab", "Focus order / Odak sırası"]].map(([k, d]) => (
              <li key={k} className="flex gap-2"><kbd className="min-w-[100px] rounded border border-slate-700 bg-slate-900 px-1.5 text-cyan-300">{k}</kbd><span>{d}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
