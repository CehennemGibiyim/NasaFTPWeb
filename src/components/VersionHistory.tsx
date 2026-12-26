import { useState } from "react";
import { GitCompare, History, RotateCcw, Trash2 } from "lucide-react";
import { clearHistory, loadHistory, pushHistory } from "../lib/cacheStore";
import { loadWorkspaces, type UserProfile } from "../lib/storage";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function VersionHistory({ profile, onRestore }: { profile: UserProfile; onRestore: (p: UserProfile) => void }) {
  const { t, lang } = useT();
  const [list, setList] = useState(() => loadHistory());
  const [compareMode, setCompareMode] = useState<"workspaces" | "history">("workspaces");
  const [selA, setSelA] = useState(0);
  const [selB, setSelB] = useState(1);

  const snapshot = (label?: string) => setList(pushHistory(label || (lang === "tr" ? "El ile kayıt" : "Manual snapshot"), profile));
  const restore = (state: string) => { try { onRestore(JSON.parse(state)); } catch { /* ignore */ } };

  const workspaces = loadWorkspaces();
  const a = (compareMode === "workspaces" ? workspaces[selA]?.profile : (() => { try { return JSON.parse(list[selA]?.state || "{}"); } catch { return {}; } })()) ?? {};
  const b = (compareMode === "workspaces" ? workspaces[selB]?.profile : (() => { try { return JSON.parse(list[selB]?.state || "{}"); } catch { return {}; } })()) ?? {};
  const diffs = ["favorites", "notes", "savedQueries", "selectedDownloads", "tapHistory", "downloadPlans"].map((k) => {
    const va = JSON.stringify((a as Record<string, unknown>)[k] ?? []);
    const vb = JSON.stringify((b as Record<string, unknown>)[k] ?? []);
    return { key: k, same: va === vb, a: (a as Record<string, unknown>)[k], b: (b as Record<string, unknown>)[k] };
  });

  return (
    <div className="space-y-4">
      <PanelTitle title={t("vhistory.title")} sub={t("vhistory.sub")} right={<DataBadge kind="real" detail={t("vhistory.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <div className="mb-2 flex flex-wrap gap-2">
            <button onClick={() => snapshot()} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300"><History className="h-3 w-3" /> {t("vhistory.snapshot")}</button>
            <button onClick={() => { clearHistory(); setList([]); }} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-rose-300"><Trash2 className="h-3 w-3" /> {t("vhistory.clear")}</button>
            <span className="ml-auto text-slate-500">{list.length}/40</span>
          </div>
          {!list.length ? <p className="text-slate-500">{t("vhistory.empty")}</p> : (
            <ul className="max-h-80 space-y-1.5 overflow-auto">
              {list.map((s, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded border border-slate-800 bg-[#05080f] p-2">
                  <span className="text-slate-500">{s.at.slice(0, 19)}</span>
                  <span className="text-slate-200">{s.label}</span>
                  <button onClick={() => restore(s.state)} className="ml-auto inline-flex items-center gap-1 text-cyan-300 hover:underline"><RotateCcw className="h-3 w-3" /> {t("vhistory.restore")}</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <GitCompare className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-cyan-300">{t("vhistory.ab")}</span>
            <select value={compareMode} onChange={(e) => { setCompareMode(e.target.value as "workspaces" | "history"); setSelA(0); setSelB(1); }} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200">
              <option value="workspaces">{t("workspaces.title")}</option>
              <option value="history">{t("vhistory.snapshots")}</option>
            </select>
            <span className="ml-auto text-slate-500">{diffs.filter((d) => !d.same).length} {lang === "tr" ? "fark" : "diffs"}</span>
          </div>
          {compareMode === "workspaces" && workspaces.length < 2 ? (
            <p className="text-slate-500">{t("vhistory.needTwo")}</p>
          ) : (
            <>
              <div className="mb-2 flex gap-2">
                <label className="text-slate-500">A <select value={selA} onChange={(e) => setSelA(Number(e.target.value))} className="ml-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-200">
                  {(compareMode === "workspaces" ? workspaces : list).map((x, i) => <option key={i} value={i}>{"name" in x ? x.name : x.label}</option>)}
                </select></label>
                <label className="text-slate-500">B <select value={selB} onChange={(e) => setSelB(Number(e.target.value))} className="ml-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-200">
                  {(compareMode === "workspaces" ? workspaces : list).map((x, i) => <option key={i} value={i}>{"name" in x ? x.name : x.label}</option>)}
                </select></label>
              </div>
              <ul className="space-y-1.5">
                {diffs.map((d) => (
                  <li key={d.key} className={`rounded border p-2 ${d.same ? "border-slate-800 text-slate-500" : "border-amber-500/40 bg-amber-500/[0.06] text-amber-200"}`}>
                    {d.key}: {d.same ? "=" : `A ${JSON.stringify(d.a).length} ch ≠ B ${JSON.stringify(d.b).length} ch`}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
