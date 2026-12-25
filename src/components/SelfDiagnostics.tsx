import { useEffect, useState } from "react";
import { CheckCircle2, Play, ShieldAlert } from "lucide-react";
import { runSelfDiagnostics, type DiagCase } from "../lib/selfDiagnostics";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function SelfDiagnostics() {
  const { t } = useT();
  const [cases, setCases] = useState<DiagCase[]>([]);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    try { setCases(await runSelfDiagnostics()); } finally { setRunning(false); }
  };
  useEffect(() => { void run(); }, []);

  const passed = cases.filter((c) => c.pass).length;
  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("diag.title")}
        sub={t("diag.sub")}
        right={<DataBadge kind="real" label="LOCAL" detail={t("diag.note")} />}
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <button onClick={() => void run()} disabled={running} className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 text-cyan-300 disabled:opacity-50">
          <Play className="h-3 w-3" /> {t("diag.run")}
        </button>
        <span className={passed === cases.length && cases.length > 0 ? "text-emerald-300" : "text-amber-300"}>
          {passed}/{cases.length} {t("diag.passed")}
        </span>
        <span className="ml-auto text-slate-500">{t("diag.note")}</span>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <ul className="space-y-2 font-mono text-[10.5px]">
          {cases.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 border-b border-slate-800/60 pb-2">
              {c.pass ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />}
              <span className="text-slate-200">{t(c.id)}</span>
              <span className="ml-auto text-slate-500">{c.detail}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-mono text-[9.5px] leading-relaxed text-slate-500">{t("diag.note")}</p>
      </section>
    </div>
  );
}
