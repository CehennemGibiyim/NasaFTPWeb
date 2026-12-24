import { useState } from "react";
import { Download, ListChecks, Plus, Trash2, X } from "lucide-react";
import { findNode, formatSize } from "../data/ftpTree";
import { buildDownloadScript, downloadScriptFile } from "../lib/downloadBuilder";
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
  "/fermi/",
  "/chandra/",
  "/xmm/",
  "/nustar/data/",
  "/swift/",
  "/caldb/",
  "/software/",
  "/xte/data/archive/",
  "/README",
  "/FTP_HINTS",
];

export default function DownloadBuilder({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [tool, setTool] = useState<"wget" | "curl" | "lftp">("wget");
  const [custom, setCustom] = useState("");

  const paths = selected.map(norm).filter(Boolean);
  const script = buildDownloadScript(paths, tool);
  const estBytes = paths.reduce((sum, p) => {
    const node = findNode(p.replace(/^\//, "").split("/").filter(Boolean));
    if (!node) return sum;
    return sum + (node.type === "file" ? (node.size ?? 0) : (node.children ? countBytes(node) : 0));
  }, 0);
  const knownCount = paths.filter((p) => findNode(p.replace(/^\//, "").split("/").filter(Boolean))).length;

  const add = (p: string) => {
    const n = norm(p);
    if (n && n !== "/" && !paths.includes(n)) onChange([...paths, n]);
  };

  return (
    <div className="space-y-4">
      <PanelTitle
        title="İndirme Planlayıcı"
        sub="Dosya Gezgini'nde seçtiğiniz dizin ve dosyalardan NASA HEASARC için çalışır FTPS indirme betiği üretin. Komutlar Explicit TLS, Port 21 ve Pasif modu kullanır."
        right={<DataBadge kind="real" detail="Üretilen komutlar gerçek HEASARC FTPS sunucusuna yöneliktir" />}
      />

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <ListChecks className="h-4 w-4 text-cyan-400" /> Seçili Yollar ({paths.length})
          </h3>

          <div className="mt-3 flex gap-2">
            <input
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  add(custom);
                  setCustom("");
                }
              }}
              placeholder="/fermi/data/lat/"
              className="input-dark flex-1 font-mono"
            />
            <button
              onClick={() => {
                add(custom);
                setCustom("");
              }}
              className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 font-mono text-[10px] text-cyan-300"
            >
              <Plus className="h-3.5 w-3.5" /> Ekle
            </button>
          </div>

          <div className="mt-3 rounded border border-slate-800 bg-[#05080f] px-3 py-2 font-mono text-[10px]">
            <div className="flex justify-between text-slate-500">
              <span>Tahmini indirme boyutu</span>
              <span className="text-amber-300">{formatSize(estBytes)}</span>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>Yerel ağaçta bilinen yol</span>
              <span>{knownCount}/{paths.length} · dizinler arşiv örneğiyle sınırlıdır</span>
            </div>
          </div>

          <div className="mt-3 max-h-56 space-y-1 overflow-y-auto">
            {paths.map((p) => {
              const node = findNode(p.replace(/^\//, "").split("/").filter(Boolean));
              return (
                <div
                  key={p}
                  className="flex items-center gap-2 rounded border border-slate-800 bg-slate-900/60 px-2.5 py-1.5 font-mono text-[10.5px]"
                >
                  <span className={node?.type === "file" ? "text-emerald-300" : "text-amber-300"}>
                    {node?.type === "file" ? "●" : "▸"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-slate-300" title={p}>{p}</span>
                  <button
                    onClick={() => onChange(paths.filter((x) => x !== p))}
                    className="text-slate-500 hover:text-rose-400"
                    title="Kaldır"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
            {paths.length === 0 && (
              <p className="p-3 font-mono text-[11px] text-slate-500">
                Henüz yol seçilmedi. Aşağıdaki hazır yollardan ekleyin veya Dosya Gezgini&apos;nde dosya seçin.
              </p>
            )}
          </div>

          {paths.length > 0 && (
            <button
              onClick={() => onChange([])}
              className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] text-rose-400 hover:text-rose-300"
            >
              <Trash2 className="h-3 w-3" /> Tümünü temizle
            </button>
          )}

          <div className="mt-4 border-t border-slate-800 pt-3">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">Hazır yollar</div>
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
            {(["wget", "curl", "lftp"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTool(t)}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] uppercase ${
                  tool === t
                    ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-700 text-slate-400 hover:text-slate-200"
                }`}
              >
                {t}
              </button>
            ))}
            <div className="ml-auto flex gap-2">
              <CopyButton text={script} />
              <button
                onClick={() => downloadScriptFile(script, `heasarc_${tool}.sh`)}
                className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300"
              >
                <Download className="h-3.5 w-3.5" /> .sh İndir
              </button>
            </div>
          </div>
          <pre className="max-h-[480px] overflow-auto bg-[#05080f] p-4 font-mono text-[11px] leading-relaxed text-emerald-200/90">
            {script}
          </pre>
          <div className="border-t border-slate-800 px-4 py-2 font-mono text-[10px] text-slate-500">
            Betiği çalıştırmadan önce <span className="text-amber-300">HEASARC_PASS</span> değişkenine e-posta
            adresinizi yazın. Gerçek FTPS kökü: <span className="text-cyan-300">ftp://heasarc.gsfc.nasa.gov/</span>
          </div>
        </section>
      </div>
    </div>
  );
}
