import { useState } from "react";
import { useT } from "../../lib/i18n";
import { Check, Copy, Download, ShieldCheck, Sparkles, FlaskConical } from "lucide-react";

export function DataBadge({
  kind,
  label,
  detail,
}: {
  kind: "real" | "sim" | "model";
  label?: string;
  detail?: string;
}) {
  const { t } = useT();
  const meta = {
    real: { color: "#34d399", bg: "rgba(52,211,153,.12)", text: label ?? t("common.real"), icon: ShieldCheck },
    sim: { color: "#f59e0b", bg: "rgba(245,158,11,.12)", text: label ?? t("common.sim"), icon: FlaskConical },
    model: { color: "#a78bfa", bg: "rgba(167,139,250,.12)", text: label ?? t("common.model"), icon: Sparkles },
  }[kind];
  const Icon = meta.icon;
  return (
    <span
      title={detail ?? (kind === "real" ? "Gerçek katalog / arşiv kaynaklı veri" : kind === "sim" ? "Tarayıcıda üretilen örnek veri" : "Fiziksel modele dayalı yaklaşık temsil")}
      className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider"
      style={{ color: meta.color, borderColor: `${meta.color}55`, backgroundColor: meta.bg }}
    >
      <Icon className="h-2.5 w-2.5" /> {meta.text}
    </span>
  );
}

export function CopyButton({
  text,
  label,
  className = "",
}: {
  text: string;
  label?: string;
  className?: string;
}) {
  const { t } = useT();
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1600);
        } catch {
          setOk(false);
        }
      }}
      className={`inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-200 ${className}`}
    >
      {ok ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
      {ok ? t("common.copied") : (label ?? t("common.copy"))}
    </button>
  );
}

export function DownloadTextButton({
  text,
  filename,
  label,
}: {
  text: string;
  filename: string;
  label?: string;
}) {
  const { t } = useT();
  return (
    <button
      type="button"
      onClick={() => {
        const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }}
      className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300 transition-colors hover:bg-cyan-500/20"
    >
      <Download className="h-3.5 w-3.5" /> {label ?? t("common.download")}
    </button>
  );
}

export function PanelTitle({
  title,
  sub,
  right,
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-100">{title}</h2>
        {sub && <p className="mt-1 max-w-4xl text-[13px] leading-relaxed text-slate-400">{sub}</p>}
      </div>
      {right}
    </div>
  );
}
