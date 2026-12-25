import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, CheckCircle2, Eye, EyeOff, Lightbulb, RotateCcw } from "lucide-react";
import { EXERCISES } from "../lib/exercises";
import { tr, useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

const KEY = "heasarc.exercises.v1";

function loadDone(): Record<string, boolean> {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
}

export default function Exercises({ onGoTool, onFocusSource }: {
  onGoTool?: (tab: string) => void;
  onFocusSource?: (id: string, name: string) => void;
}) {
  const { t, lang } = useT();
  const [active, setActive] = useState<string | null>(EXERCISES[0].id);
  const [done, setDone] = useState<Record<string, boolean>>(() => loadDone());
  const [solutions, setSolutions] = useState<Record<string, boolean>>({});
  const L = (pair: [string, string]) => pair[lang === "tr" ? 0 : 1];
  const tf = (key: string, arg: string) => tr(key, lang).replace("{0}", arg);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch {} }, [done]);

  const ex = EXERCISES.find((e) => e.id === active) ?? EXERCISES[0];
  const stepKey = (i: number) => `${ex.id}:${i}`;
  const completed = ex.steps.filter((_, i) => done[stepKey(i)]).length;
  const total = EXERCISES.reduce((sum, e) => sum + e.steps.length, 0);
  const doneTotal = Object.values(done).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("exercise.title")}
        sub={t("exercise.sub")}
        right={<DataBadge kind="sim" detail={t("prov.exercises")} />}
      />

      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
        {EXERCISES.map((e) => (
          <button
            key={e.id}
            onClick={() => setActive(e.id)}
            className={`rounded border px-3 py-1.5 ${active === e.id ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-800 text-slate-400 hover:border-slate-600"}`}
          >
            {L(e.title)}
          </button>
        ))}
        <span className="ml-auto text-slate-500">{doneTotal}/{total} {t("exercise.done")}</span>
        <button onClick={() => setDone({})} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-400 hover:text-amber-300">
          <RotateCcw className="h-3 w-3" /> {t("exercise.reset")}
        </button>
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[9px] text-amber-300">
              {t("exercise.level")}: {lang === "tr" ? ex.level : ex.levelEn}
            </span>
            <h3 className="mt-2 font-display text-lg font-bold text-slate-100">{L(ex.title)}</h3>
            <p className="mt-1 max-w-3xl text-[12px] leading-relaxed text-slate-400">{L(ex.summary)}</p>
          </div>
          <span className="font-mono text-[11px] text-emerald-300">{tf("exercise.progress", `${completed}/${ex.steps.length}`)}</span>
        </div>
      </div>

      <div className="space-y-3">
        {ex.steps.map((step, i) => {
          const key = stepKey(i);
          const isDone = !!done[key];
          const showSol = !!solutions[key];
          return (
            <section key={key} className={`rounded-lg border p-4 ${isDone ? "border-emerald-500/40 bg-emerald-500/[0.04]" : "border-slate-800 bg-[#0a101d]"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setDone((d) => ({ ...d, [key]: !d[key] }))}
                  aria-pressed={isDone}
                  className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] ${isDone ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300" : "border-slate-700 text-slate-400"}`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {tf("exercise.step", String(i + 1))} · {isDone ? t("exercise.done") : t("exercise.check")}
                </button>
                <h4 className="font-display text-sm font-semibold text-slate-100">{L(step.title)}</h4>
                <div className="ml-auto flex flex-wrap gap-1.5">
                  {ex.source && i === 0 && onFocusSource && (
                    <button onClick={() => onFocusSource(ex.source!.id, ex.source!.name)} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50">
                      {ex.source.name} ↗
                    </button>
                  )}
                  <button onClick={() => onGoTool?.(step.tool)} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20">
                    {t("exercise.goTool")} <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-slate-300">{L(step.body)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10px] text-slate-500">
                <Lightbulb className="h-3.5 w-3.5 text-amber-400" /> <span className="text-slate-400">{t("exercise.hint")}:</span> {L(step.hint)}
              </div>
              <div className="mt-2">
                <button
                  onClick={() => setSolutions((s) => ({ ...s, [key]: !s[key] }))}
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300 hover:underline"
                >
                  {showSol ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {showSol ? t("exercise.hideSolution") : t("exercise.solution")}
                </button>
                {showSol && <p className="mt-1.5 rounded border border-emerald-500/30 bg-emerald-500/[0.06] p-2.5 font-mono text-[10.5px] leading-relaxed text-emerald-200">{L(step.solution)}</p>}
              </div>
            </section>
          );
        })}
      </div>
      <p className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500"><BookOpen className="h-3.5 w-3.5" /> {t("exercise.sub")}</p>
    </div>
  );
}
