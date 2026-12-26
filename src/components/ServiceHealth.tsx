import { useCallback, useEffect, useState } from "react";
import { Activity, CheckCircle2, RefreshCw, ShieldAlert, WifiOff, XCircle } from "lucide-react";
import { TAP_URL } from "../lib/tapConfig";
import { tr, useT } from "../lib/i18n";
import { CopyButton, DataBadge, PanelTitle } from "./ui/Bits";
import { useOnline } from "./NetworkStatus";

interface Probe {
  id: string;
  label: [string, string];
  url: string;
  note: [string, string];
}

export const PROBES: Probe[] = [
  { id: "ftp", label: ["HEASARC FTP duyurusu", "HEASARC FTP notice"], url: "https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html", note: ["Resmi FTPS geçiş duyurusu (2019)", "Official FTPS transition notice (2019)"] },
  { id: "mirror", label: ["HEASARC /FTP/ HTTPS yansısı", "HEASARC /FTP/ HTTPS mirror"], url: "https://heasarc.gsfc.nasa.gov/FTP/", note: ["Tarayıcı dizin listesi", "Browser directory listing"] },
  { id: "tap", label: ["TAP örnekleri", "TAP examples"], url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples", note: ["ADQL örnek sayfası", "ADQL examples page"] },
  { id: "tapmeta", label: ["TAP tablo listesi", "TAP table list"], url: `${TAP_URL.replace("/sync", "/tables")}`, note: ["VO TAP şema uç noktası", "VO TAP schema endpoint"] },
  { id: "w3browse", label: ["W3Browse yardımı", "W3Browse help"], url: "https://heasarc.gsfc.nasa.gov/W3Browse/w3browseNonTable/w3browse-help.html", note: ["Koni sorgu belgeleri", "Cone-search documentation"] },
  { id: "skyview", label: ["SkyView (NASA)", "SkyView (NASA)"], url: "https://skyview.gsfc.nasa.gov/", note: ["Görüntü servisi", "Image service"] },
  { id: "aladin", label: ["CDS Aladin Lite", "CDS Aladin Lite"], url: "https://aladin.cds.unistra.fr/AladinLite/", note: ["HiPS gökyüzü katmanları", "HiPS sky layers"] },
  { id: "simbad", label: ["SIMBAD (CDS)", "SIMBAD (CDS)"], url: "https://simbad.u-strasbg.fr/simbad/", note: ["Nesne koordinat çözümleme", "Object coordinate resolution"] },
];

type State =
  | { status: "pending" }
  | { status: "ok" | "http" | "blocked" | "offline"; code?: number; ms?: number };

export default function ServiceHealth() {
  const { t, lang } = useT();
  const online = useOnline();
  const [states, setStates] = useState<Record<string, State>>({});
  const [running, setRunning] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const L = (pair: [string, string]) => pair[lang === "tr" ? 0 : 1];
  const tf = (key: string, arg: string) => tr(key, lang).replace("{0}", arg);

  const probe = useCallback(async (p: Probe) => {
    setStates((s) => ({ ...s, [p.id]: { status: "pending" } }));
    if (!navigator.onLine) {
      setStates((s) => ({ ...s, [p.id]: { status: "offline" } }));
      return;
    }
    const t0 = performance.now();
    const signal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(7000) : undefined;
    try {
      const res = await fetch(p.url, { mode: "cors", cache: "no-store", signal });
      const ms = Math.round(performance.now() - t0);
      setStates((s) => ({ ...s, [p.id]: res.ok ? { status: "ok", code: res.status, ms } : { status: "http", code: res.status, ms } }));
    } catch {
      const ms = Math.round(performance.now() - t0);
      setStates((s) => ({ ...s, [p.id]: { status: "blocked", ms } }));
    }
  }, []);

  const runAll = useCallback(async () => {
    setRunning(true);
    await Promise.all(PROBES.map((p) => probe(p)));
    setLast(new Date().toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-GB"));
    setRunning(false);
  }, [probe, lang]);

  useEffect(() => {
    void runAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const okCount = PROBES.filter((p) => states[p.id]?.status === "ok").length;
  const doneCount = PROBES.filter((p) => states[p.id] && states[p.id]?.status !== "pending").length;

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("health.title")}
        sub={t("health.sub")}
        right={<DataBadge kind={okCount > 0 ? "real" : "sim"} detail={t("health.note")} />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        <button
          onClick={() => void runAll()}
          disabled={running}
          className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${running ? "animate-spin" : ""}`} /> {t("health.probe")}
        </button>
        <span className="text-slate-400">{doneCount}/{PROBES.length} · {okCount} {t("health.ok")}</span>
        <span className={`ml-auto flex items-center gap-1.5 ${online ? "text-emerald-300" : "text-amber-300"}`}>
          {online ? <Activity className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
          {online ? t("status.online") : t("status.offline")}
        </span>
        {last && <span className="text-slate-600">{t("health.last")}: {last}</span>}
      </div>

      <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
        <div className="divide-y divide-slate-800/60">
          {PROBES.map((p) => {
            const st = states[p.id] ?? { status: "pending" };
            const meta = {
              pending: { color: "text-slate-500", bg: "border-slate-700", icon: RefreshCw, label: t("health.pending") },
              ok: { color: "text-emerald-300", bg: "border-emerald-500/40 bg-emerald-500/10", icon: CheckCircle2, label: `${t("health.ok")} · ${tf("health.http", "code" in st ? String(st.code) : "200")}` },
              http: { color: "text-amber-300", bg: "border-amber-500/40 bg-amber-500/10", icon: ShieldAlert, label: tf("health.http", "code" in st ? String(st.code) : "?") },
              blocked: { color: "text-amber-300", bg: "border-amber-500/40 bg-amber-500/10", icon: XCircle, label: t("health.blocked") },
              offline: { color: "text-amber-300", bg: "border-amber-500/40 bg-amber-500/10", icon: WifiOff, label: t("health.offline") },
            }[st.status];
            const Icon = meta.icon;
            return (
              <div key={p.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 font-mono text-[10.5px]">
                <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[9px] font-semibold ${meta.bg} ${meta.color}`}>
                  <Icon className="h-3 w-3" /> {meta.label}
                </span>
                <span className="w-48 shrink-0 text-slate-200">{L(p.label)}</span>
                <span className="min-w-0 flex-1 truncate text-slate-400" title={p.url}>{p.url}</span>
                <span className="hidden max-w-[220px] truncate text-slate-600 xl:block" title={L(p.note)}>{L(p.note)}</span>
                {"ms" in st && st.ms !== undefined && <span className="text-slate-500">{tf("health.ms", String(st.ms))}</span>}
                <CopyButton text={p.url} label={t("common.copy")} />
                <button
                  onClick={() => void probe(p)}
                  className="rounded border border-slate-700 px-2 py-1 text-cyan-300 hover:border-cyan-500/50"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
                <a href={p.url} target="_blank" rel="noreferrer" className="rounded border border-slate-700 px-2 py-1 text-cyan-300 hover:border-cyan-500/50">
                  {t("common.open")} ↗
                </a>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] leading-relaxed text-slate-500">
        <ShieldAlert className="mr-1.5 inline h-3.5 w-3.5 text-amber-400" />
        {t("health.note")} {t("health.only")}
      </div>
    </div>
  );
}
