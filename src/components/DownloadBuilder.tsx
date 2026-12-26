import { useMemo, useState } from "react";
import { Clock, Download, FolderHeart, ListChecks, Plus, Trash2, X } from "lucide-react";
import { findNode, formatSize } from "../data/ftpTree";
import { buildDownloadScript, downloadScriptFile } from "../lib/downloadBuilder";
import { buildFilezillaQueue, buildTransferList } from "../lib/filezillaQueue";
import type { DownloadPlan } from "../lib/storage";
import { useT } from "../lib/i18n";
import { CopyButton, DataBadge, PanelTitle } from "./ui/Bits";

// Local helper mirroring the builder's path normalisation
function norm(p: string) {
  return "/" + p.replace(/^\/+/, "").replace(/^\/?FTP\//, "").replace(/\/+$/, "");
}

function countBytes(node: { type: "dir" | "file"; size?: number; children?: unknown[] }): number {
  if (node.type === "file") return node.size ?? 0;
  return (node.children as typeof node[] ?? []).reduce((s, c) => s + countBytes(c), 0);
}

const SUGGESTIONS = [
  "/fermi/", "/chandra/", "/xmm/", "/nustar/data/", "/swift/",
  "/caldb/", "/software/", "/xte/data/archive/", "/README", "/FTP_HINTS",
];

type Tool = "wget" | "curl" | "lftp" | "filezilla";

export default function DownloadBuilder({
  selected,
  onChange,
  plans = [],
  onSavePlan,
  onDeletePlan,
}: {
  selected: string[];
  onChange: (next: string[]) => void;
  plans?: DownloadPlan[];
  onSavePlan?: (paths: string[], label: string) => void;
  onDeletePlan?: (id: string) => void;
}) {
  const { t, lang } = useT();
  const [tool, setTool] = useState<Tool>("wget");
  const [custom, setCustom] = useState("");
  const [email, setEmail] = useState("");
  const [mbps, setMbps] = useState(10);

  const paths = useMemo(() => [...new Set(selected.map(norm))].filter(Boolean), [selected]);
  const sizes: Record<string, number> = {};
  const estBytes = paths.reduce((sum, p) => {
    const node = findNode(p.replace(/^\//, "").split("/").filter(Boolean));
    if (!node) return sum;
    const b = node.type === "file" ? (node.size ?? 0) : (node.children ? countBytes(node) : 0);
    sizes[p] = b;
    return sum + b;
  }, 0);
  const knownCount = paths.filter((p) => findNode(p.replace(/^\//, "").split("/").filter(Boolean))).length;

  const script = tool === "filezilla"
    ? buildFilezillaQueue(paths, email, sizes)
    : buildDownloadScript(paths, tool, lang);

  const add = (p: string) => {
    const n = norm(p);
    if (n && n !== "/" && !paths.includes(n)) onChange([...paths, n]);
  };

  const fileExt = tool === "filezilla" ? "xml" : "sh";
  const transferList = buildTransferList(paths);
  const seconds = estBytes / (mbps * 1e6);
  const eta = seconds < 60 ? `${seconds.toFixed(0)} s`
    : seconds < 3600 ? `${(seconds / 60).toFixed(1)} dk`
    : seconds < 86400 ? `${(seconds / 3600).toFixed(1)} sa`
    : `${(seconds / 86400).toFixed(1)} ${lang === "en" ? "days" : "gün"}`;

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("dl.title")}
        sub={t("dl.sub")}
        right={<DataBadge kind="real" label={t("common.real")} detail="Üretilen komutlar ve FileZilla kuyruğu gerçek HEASARC FTPS sunucusuna yöneliktir" />}
      />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <ListChecks className="h-4 w-4 text-cyan-400" /> {t("dl.selected")} ({paths.length})
          </h3>

          <div className="mt-3 flex gap-2">
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") { add(custom); setCustom(""); }
              }}
              placeholder="/fermi/data/lat/"
              className="input-dark flex-1 font-mono"
            />
            <button
              onClick={() => { add(custom); setCustom(""); }}
              className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 font-mono text-[10px] text-cyan-300"
            >
              <Plus className="h-3.5 w-3.5" /> {t("common.add")}
            </button>
          </div>

          <div className="mt-3 rounded border border-slate-800 bg-[#05080f] px-3 py-2 font-mono text-[10px]">
            <div className="flex justify-between text-slate-500">
              <span>{t("dl.estimate")}</span>
              <span className="text-amber-300">{formatSize(estBytes)}</span>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>{t("dl.known")}</span>
              <span>{knownCount}/{paths.length}</span>
            </div>
            <div className="mt-2 border-t border-slate-800 pt-2">
              <div className="flex items-center justify-between text-slate-500">
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {t("dl.duration")}</span>
                <span className="text-cyan-300">{paths.length ? eta : "—"}</span>
              </div>
              <label className="mt-1 flex items-center justify-between text-slate-500">
                <span>{t("dl.bandwidth")}</span>
                <span>{mbps} MB/s</span>
              </label>
              <input type="range" min={0.2} max={100} step={0.2} value={mbps} onChange={(e) => setMbps(parseFloat(e.target.value))} className="w-full accent-cyan-400" />
            </div>
            {tool === "filezilla" && (
              <label className="mt-2 block border-t border-slate-800 pt-2 text-slate-500">
                {t("dl.email")} (anonymous şifresi)
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="siz@eposta.com"
                  className="input-dark mt-1 w-full"
                />
              </label>
            )}
          </div>

          <div className="mt-3 max-h-52 space-y-1 overflow-y-auto">
            {paths.map((p) => {
              const node = findNode(p.replace(/^\//, "").split("/").filter(Boolean));
              return (
                <div key={p} className="flex items-center gap-2 rounded border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 font-mono text-[10.5px]">
                  <span className={node?.type === "file" ? "text-emerald-300" : "text-amber-300"}>
                    {node?.type === "file" ? "●" : "▸"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-slate-300" title={p}>{p}</span>
                  <button onClick={() => onChange(paths.filter((x) => x !== p))} className="text-slate-500 hover:text-rose-400" title={t("common.remove")}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
            {paths.length === 0 && <p className="p-3 font-mono text-[11px] text-slate-500">{t("dl.empty")}</p>}
          </div>

          {paths.length > 0 && onSavePlan && (
            <button
              onClick={() => onSavePlan(paths, `${lang === "tr" ? "Plan" : "Plan"} ${plans.length + 1} · ${paths.length} ${lang === "tr" ? "yol" : "paths"}`)}
              className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:text-cyan-200"
            >
              <FolderHeart className="h-3 w-3" /> {t("dl.savePlan")}
            </button>
          )}

          {plans.length > 0 && (
            <div className="mt-4 rounded border border-slate-800 bg-[#05080f] p-2.5">
              <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("dl.plans")}</div>
              <div className="space-y-1">
                {plans.slice(0, 6).map((pl) => (
                  <div key={pl.id} className="flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="min-w-0 flex-1 truncate text-slate-300" title={pl.paths.join(", ")}>{pl.label}</span>
                    <button onClick={() => onChange(pl.paths)} className="text-cyan-300 hover:underline">{t("dl.restore")}</button>
                    {onDeletePlan && (
                      <button onClick={() => onDeletePlan(pl.id)} className="text-slate-600 hover:text-rose-400"><Trash2 className="h-3 w-3" /></button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {paths.length > 0 && (
            <button onClick={() => onChange([])} className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] text-rose-400 hover:text-rose-300">
              <Trash2 className="h-3 w-3" /> {t("dl.clearAll")}
            </button>
          )}

          <div className="mt-4 border-t border-slate-800 pt-3">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("dl.presets")}</div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => add(s)}
                  className="rounded border border-slate-700 px-2 py-0.5 font-mono text-[10px] text-slate-400 hover:border-cyan-500/40 hover:text-cyan-200"
                >
                  + {norm(s)}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 p-3">
            {(["wget", "curl", "lftp", "filezilla"] as const).map((t2) => (
              <button
                key={t2}
                onClick={() => setTool(t2)}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] uppercase ${
                  tool === t2
                    ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-700 text-slate-400 hover:text-slate-200"
                }`}
              >
                {t2 === "filezilla" ? "FileZilla Queue" : t2}
              </button>
            ))}
            <div className="ml-auto flex flex-wrap gap-2">
              <CopyButton text={script} label={t("common.copy")} />
              <button
                onClick={() => downloadScriptFile(script, `heasarc_${tool}.${fileExt}`)}
                className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300"
              >
                <Download className="h-3.5 w-3.5" /> .{fileExt} {t("common.download")}
              </button>
              <button
                onClick={() => downloadScriptFile(transferList, "heasarc_transfer_list.txt")}
                className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50"
                title="ftps:// yol listesi (.txt)"
              >
                .txt
              </button>
            </div>
          </div>
          <pre className="max-h-[460px] overflow-auto bg-[#05080f] p-4 font-mono text-[11px] leading-relaxed text-emerald-200/90">
            {script}
          </pre>
          <div className="border-t border-slate-800 px-4 py-2 font-mono text-[10px] text-slate-500">
            {tool === "filezilla"
              ? t("dl.fzNote")
              : t("dl.scriptNote")}
          </div>
        </section>
      </div>
    </div>
  );
}
