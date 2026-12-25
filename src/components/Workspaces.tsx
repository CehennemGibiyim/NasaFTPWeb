import { useRef, useState } from "react";
import { Download, FolderOpen, Plus, Trash2, Upload } from "lucide-react";
import { cloneProfile, DEFAULT_WORKSPACE_NAMES, exportWorkspaces, loadWorkspaces, saveWorkspaces, type UserProfile, type Workspace } from "../lib/storage";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function Workspaces({ profile, onActivate }: { profile: UserProfile; onActivate: (p: UserProfile) => void }) {
  const { t, lang } = useT();
  const [list, setList] = useState<Workspace[]>(() => loadWorkspaces());
  const [name, setName] = useState("");
  const [activeId, setActiveId] = useState<string>("");
  const fileRef = useRef<HTMLInputElement>(null);

  const persist = (next: Workspace[]) => { setList(next); saveWorkspaces(next); };

  const create = (label?: string) => {
    const labelText = label?.trim() || name.trim() || (lang === "tr" ? `Çalışma Alanı ${list.length + 1}` : `Workspace ${list.length + 1}`);
    const base = cloneProfile(profile);
    base.favorites = [];
    base.notes = {};
    base.savedQueries = [];
    base.selectedDownloads = [];
    base.tapHistory = [];
    base.downloadPlans = [];
    const w: Workspace = { id: `ws-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: labelText, created: new Date().toISOString(), profile: base };
    persist([...list, w]);
    setActiveId(w.id);
    setName("");
  };

  const load = (w: Workspace) => {
    setActiveId(w.id);
    onActivate(cloneProfile(w.profile));
  };

  const importJson = async (file?: File) => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const incoming: Workspace[] = Array.isArray(parsed) ? parsed : parsed.workspaces;
      if (!Array.isArray(incoming)) return;
      const valid = incoming.filter((w) => w && typeof w.name === "string" && w.profile && typeof w.profile === "object");
      persist([...list, ...valid.map((w, i) => ({ ...w, id: w.id || `ws-imp-${Date.now()}-${i}` }))]);
    } catch {
      // invalid JSON — ignore
    }
  };

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("workspaces.title")}
        sub={t("workspaces.sub")}
        right={<DataBadge kind="real" detail={`${list.length} ${t("workspaces.count")}`} />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("workspaces.namePlaceholder")} className="w-56 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-200 outline-none focus:border-cyan-500/60" />
        <button onClick={() => create()} className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/10 px-2.5 py-1.5 text-cyan-300"><Plus className="h-3 w-3" /> {t("workspaces.create")}</button>
        <span className="text-slate-600">|</span>
        {DEFAULT_WORKSPACE_NAMES.map(([tr, en]) => (
          <button key={tr} onClick={() => create(lang === "tr" ? tr : en)} className="rounded border border-slate-700 px-2 py-1 text-slate-400 hover:text-slate-200">{lang === "tr" ? tr : en}</button>
        ))}
        <div className="ml-auto flex gap-2">
          <button onClick={() => exportWorkspaces(list)} disabled={!list.length} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300 disabled:opacity-40"><Download className="h-3 w-3" /> JSON</button>
          <button onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-300"><Upload className="h-3 w-3" /> {t("workspaces.import")}</button>
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { void importJson(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
      </div>

      {!list.length ? (
        <div className="rounded-lg border border-dashed border-slate-700 bg-[#0a101d] p-8 text-center font-mono text-[11px] text-slate-400">{t("workspaces.empty")}</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((w) => (
            <article key={w.id} className={`rounded-lg border p-4 ${activeId === w.id ? "border-cyan-500/60 bg-cyan-500/[0.06]" : "border-slate-800 bg-[#0a101d]"}`}>
              <div className="flex items-center gap-2">
                <FolderOpen className="h-4 w-4 text-cyan-400" />
                <h3 className="font-mono text-[12px] text-slate-100">{w.name}</h3>
                <button onClick={() => persist(list.filter((x) => x.id !== w.id))} className="ml-auto text-rose-300/80 hover:text-rose-300" title={t("workspaces.delete")}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
              <p className="mt-2 font-mono text-[10px] text-slate-500">
                ★ {w.profile.favorites.length} · {t("columns.name")} {Object.keys(w.profile.notes).length} · ADQL {w.profile.savedQueries.length + w.profile.tapHistory.length} · {t("workspaces.plans")} {w.profile.downloadPlans.length}
              </p>
              <button onClick={() => load(w)} className="mt-3 w-full rounded border border-cyan-500/40 bg-cyan-500/10 py-1.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20">{t("workspaces.activate")}</button>
            </article>
          ))}
        </div>
      )}
      <p className="font-mono text-[10px] text-slate-500">{t("workspaces.note")}</p>
    </div>
  );
}
