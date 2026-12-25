import { useEffect, useState } from "react";
import { Wifi, WifiOff, RefreshCw, Trash2 } from "lucide-react";
import { useT } from "../lib/i18n";

export function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  return online;
}

export function OnlinePill() {
  const { t } = useT();
  const online = useOnline();
  return (
    <span
      title={online ? "Çevrimiçi · Canlı TAP ve HiPS kullanılabilir" : t("status.offlineBanner")}
      className={`flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] ${
        online
          ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
          : "border-amber-500/50 bg-amber-500/15 text-amber-300"
      }`}
    >
      {online ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
      {online ? t("status.online") : t("status.offline")}
    </span>
  );
}

export function OfflineBanner() {
  const { t } = useT();
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="relative z-10 border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center font-mono text-[11px] text-amber-200">
      <WifiOff className="mr-1.5 inline h-3.5 w-3.5" />
      {t("status.offlineBanner")}
    </div>
  );
}

export async function swCacheInfo(): Promise<{ caches: number; entries: number }> {
  if (!("caches" in window)) return { caches: 0, entries: 0 };
  const names = await caches.keys();
  let entries = 0;
  for (const n of names) entries += (await (await caches.open(n)).keys()).length;
  return { caches: names.length, entries };
}

export async function clearSwCache(): Promise<void> {
  if (!("caches" in window)) return;
  const names = await caches.keys();
  await Promise.all(names.map((n) => caches.delete(n)));
}

export function CacheControls({ onMessage }: { onMessage?: (msg: string) => void }) {
  const { t } = useT();
  const [info, setInfo] = useState<{ caches: number; entries: number } | null>(null);
  const refresh = async () => {
    setInfo(await swCacheInfo());
  };
  useEffect(() => { void refresh(); }, []);
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] text-slate-400">
      <span className={info && info.entries > 0 ? "text-emerald-300" : "text-amber-300"}>
        {info && info.entries > 0
          ? `${t("status.cacheReady")} · ${info.entries} ${t("links.total")}`
          : t("status.cachePending")}
      </span>
      <button onClick={() => void refresh()} className="ml-auto inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-slate-300 hover:border-cyan-500/50">
        <RefreshCw className="h-3 w-3" /> {t("settings.refreshSw")}
      </button>
      <button
        onClick={async () => {
          await clearSwCache();
          setInfo(await swCacheInfo());
          onMessage?.(t("status.cachePending"));
        }}
        className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-rose-300 hover:border-rose-500/50"
      >
        <Trash2 className="h-3 w-3" /> {t("status.clearCache")}
      </button>
    </div>
  );
}
