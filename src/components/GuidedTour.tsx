import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, Sparkles } from "lucide-react";
import { useT } from "../lib/i18n";

function steps(t: (k: string) => string) {
  const spec = [
    ["dashboard", "tour.s1t", "tour.s1b", "tour.s1tip"],
    ["ftps", "tour.s2t", "tour.s2b", "tour.s2tip"],
    ["tap", "tour.s3t", "tour.s3b", "tour.s3tip"],
    ["sky", "tour.s4t", "tour.s4b", "tour.s4tip"],
    ["image", "tour.s5t", "tour.s5b", "tour.s5tip"],
  ] as const;
  return spec.map(([key, title, body, tip]) => ({ key, title: t(title), body: t(body), tip: t(tip) }));
}

export default function GuidedTour({
  onSelect,
  onFinish,
}: {
  onSelect: (id: string) => void;
  onFinish: () => void;
}) {
  const { t } = useT();
  const [step, setStep] = useState(0);
  const STEPS = useMemo(() => steps(t), [t]);
  const cur = STEPS[step];
  const done = step >= STEPS.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-cyan-500/40 bg-cyan-500/[0.07] p-4">
        <Sparkles className="h-6 w-6 text-cyan-400" />
        <div>
          <h2 className="font-display text-xl font-bold text-slate-100">{t("tour.title")}</h2>
          <p className="mt-0.5 text-[12px] text-slate-400">{t("tour.sub")}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-cyan-400" : i < step ? "w-2 bg-emerald-400" : "w-2 bg-slate-700"}`}
            />
          ))}
        </div>
      </div>

      {!done ? (
        <div className="max-w-3xl rounded-lg border border-slate-800 bg-[#0a101d] p-6">
          <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">{t("tour.step")} {step + 1} / {STEPS.length}</div>
          <h3 className="mt-2 font-display text-lg font-bold text-slate-100">{cur.title}</h3>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-300">{cur.body}</p>
          <div className="mt-4 rounded border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2 font-mono text-[11px] text-amber-200">
            💡 {cur.tip}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              onClick={() => onSelect(cur.key)}
              className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/15 px-3 py-1.5 font-mono text-[11px] text-cyan-200"
            >
              <Compass className="h-3.5 w-3.5" /> {t("tour.goTab")}
            </button>
            <div className="ml-auto flex gap-2">
              <button
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-slate-300 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> {t("tour.back")}
              </button>
              <button
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] text-emerald-300"
              >
                {step === STEPS.length - 1 ? t("tour.finish") : t("tour.next")} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl rounded-lg border border-emerald-500/40 bg-emerald-500/[0.08] p-6 text-center">
          <Check className="mx-auto h-8 w-8 text-emerald-400" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-100">{t("tour.done")}</h3>
          <p className="mt-2 text-[12px] text-slate-400">
            {t("tour.doneSub")}
          </p>
          <button onClick={onFinish} className="mt-4 rounded border border-cyan-500/50 bg-cyan-500/15 px-4 py-2 font-mono text-[11px] text-cyan-200">
            {t("tour.return")}
          </button>
        </div>
      )}
    </div>
  );
}
