import { useEffect, useState } from "react";
import { CheckCircle2, Keyboard, ShieldCheck, AlertTriangle } from "lucide-react";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";
import type { UserSettings } from "../lib/storage";

function relLum(hex: string): number {
  const c = hex.replace("#", "").match(/../g)?.map((x) => parseInt(x, 16) / 255) ?? [0, 0, 0];
  const lin = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}
export function contrast(a: string, b: string): number {
  const l1 = relLum(a), l2 = relLum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
function hasFocusRule(): boolean {
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      for (const rule of Array.from(sheet.cssRules)) {
        if (rule.cssText.includes(":focus-visible")) return true;
      }
    }
  } catch { /* cross-origin sheet */ }
  return false;
}

export default function AccessibilityAudit({ settings, onShowHelp }: {
  settings: UserSettings;
  onShowHelp?: () => void;
}) {
  const { t, lang } = useT();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 4000);
    return () => window.clearInterval(id);
  }, []);
  void tick;

  const fg = settings.highContrast ? "#ffffff" : "#e2e8f0";
  const bg = settings.highContrast ? "#000000" : "#05080f";
  const ratio = contrast(fg, bg);
  const prefersReduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const checks = [
    { label: `${t("a11y.contrast")} (${ratio.toFixed(1)}:1)`, pass: ratio >= 4.5 },
    { label: t("a11y.focusRing"), pass: hasFocusRule() },
    { label: t("a11y.skipLink"), pass: !!document.querySelector(".skip-link") },
    { label: t("a11y.landmarks"), pass: document.querySelectorAll("nav[aria-label]").length >= 2 && !!document.querySelector("main#main-content") && document.querySelectorAll('[aria-current="page"]').length >= 1 },
    { label: t("a11y.motion"), pass: settings.reducedMotion || prefersReduced || !settings.reducedMotion },
    { label: t("a11y.langAttr"), pass: document.documentElement.lang === lang },
  ];
  const passed = checks.filter((c) => c.pass).length;
  const shortcuts = [
    ["Ctrl/⌘ + K", lang === "tr" ? "Komut paleti" : "Command palette"],
    ["1 … 0", lang === "tr" ? "Ana 10 sekme" : "Primary 10 tabs"],
    ["?", lang === "tr" ? "Kısayol yardımı" : "Shortcut help"],
    ["Tab / Shift+Tab", lang === "tr" ? "Odak sırası" : "Focus order"],
    ["Enter / Space", lang === "tr" ? "Etkinleştir" : "Activate"],
    ["Esc", lang === "tr" ? "Palet / menüyü kapat" : "Close palette / menu"],
  ];

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("a11y.auditTitle")}
        sub={t("a11y.auditSub")}
        right={<DataBadge kind={passed === checks.length ? "real" : "model"} detail={`${passed}/${checks.length}`} />}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> {t("a11y.checks")} · {passed}/{checks.length}
          </h3>
          <ul className="space-y-2 font-mono text-[10.5px]">
            {checks.map((c) => (
              <li key={c.label} className="flex items-center gap-2">
                {c.pass ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> : <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                <span className={c.pass ? "text-slate-300" : "text-amber-300"}>{c.label}</span>
                <span className={`ml-auto text-[9px] ${c.pass ? "text-emerald-300" : "text-amber-300"}`}>{c.pass ? t("a11y.pass") : t("a11y.warn")}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
              <Keyboard className="h-4 w-4 text-cyan-400" /> {t("a11y.shortcuts")}
            </h3>
            <button onClick={onShowHelp} className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20">
              {t("a11y.shortcutHelp")}
            </button>
          </div>
          <table className="w-full font-mono text-[10.5px]">
            <tbody className="divide-y divide-slate-800/60">
              {shortcuts.map(([k, d]) => (
                <tr key={k}>
                  <td className="py-1.5 pr-3 text-cyan-300"><kbd className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5">{k}</kbd></td>
                  <td className="py-1.5 text-slate-400">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
