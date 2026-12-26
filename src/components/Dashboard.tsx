import { useEffect, useMemo, useRef, useState } from "react";
import {
  FolderOpen,
  Database,
  Rocket,
  HardDrive,
  Telescope,
  Activity,
  Zap,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileDown,
  Server,
} from "lucide-react";
import { MISSIONS, TOTAL_STATS } from "../data/missions";
import { SKY_SOURCES } from "../data/skyCatalog";
import { SkyPreview } from "./SkyMap";
import { useT } from "../lib/i18n";

const STATS = [
  { icon: FolderOpen, label: ["Dizin (Görev)", "Directory (Mission)"], value: TOTAL_STATS.directories, suffix: "", color: "text-cyan-400", border: "border-cyan-500/30" },
  { icon: Database, label: ["Veri Kataloğu", "Data Catalog"], value: TOTAL_STATS.catalogs, suffix: "+", color: "text-emerald-400", border: "border-emerald-500/30" },
  { icon: Rocket, label: ["Görev / Uydu", "Mission / Satellite"], value: TOTAL_STATS.missions, suffix: "+", color: "text-amber-400", border: "border-amber-500/30" },
  { icon: HardDrive, label: ["Arşiv Hacmi", "Archive Volume"], value: TOTAL_STATS.dataVolumeTB, suffix: " TB", color: "text-orange-400", border: "border-orange-500/30" },
  { icon: Telescope, label: ["Gözlem Kaydı", "Observation Records"], value: 420, suffix: "K+", color: "text-pink-400", border: "border-pink-500/30" },
];

function useCountUp(target: number, duration = 1400) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function StatCard({ s, label }: { s: (typeof STATS)[number]; label: string }) {
  const v = useCountUp(s.value);
  const Icon = s.icon;
  return (
    <div className={`panel-lift rounded-lg border ${s.border} bg-[#0a101d] p-4`}>
      <div className="flex items-center justify-between">
        <Icon className={`h-5 w-5 ${s.color}`} />
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
      </div>
      <div className="mt-3 font-display text-3xl font-bold text-slate-100">
        {v}
        <span className="text-lg text-slate-400">{s.suffix}</span>
      </div>
      <div className="mt-1 font-mono text-[11px] uppercase tracking-wider text-slate-400">{label}</div>
    </div>
  );
}

// --- Görev zaman çizelgesi (Gantt) ---
function Timeline() {
  const { t } = useT();
  const start = 1970;
  const end = 2027;
  const span = end - start;
  const sorted = useMemo(() => [...MISSIONS].sort((a, b) => a.launch - b.launch), []);
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
          <Activity className="h-4 w-4 text-cyan-400" /> {t("dash.timeline")}
        </h3>
        <span className="font-mono text-[10px] text-slate-500">1970 — 2027</span>
      </div>
      <div className="relative">
        {/* yıl ızgarası */}
        <div className="absolute inset-0 flex justify-between">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="h-full w-px bg-slate-800/70" />
          ))}
        </div>
        <div className="relative space-y-1.5">
          {sorted.map((m) => {
            const left = ((m.launch - start) / span) * 100;
            const right = (((m.end ?? 2027) - start) / span) * 100;
            return (
              <div key={m.id} className="group flex items-center gap-2">
                <span className="w-20 shrink-0 truncate text-right font-mono text-[10px] text-slate-400 group-hover:text-slate-200">
                  {m.dir.toUpperCase()}
                </span>
                <div className="relative h-3 flex-1">
                  <div
                    className="absolute top-0 h-full rounded-sm opacity-80 transition-all group-hover:opacity-100"
                    style={{ left: `${left}%`, width: `${Math.max(1.5, right - left)}%`, backgroundColor: m.color }}
                  />
                </div>
                <span className="w-16 shrink-0 font-mono text-[10px] text-slate-500">
                  {m.launch}–{m.end ?? "…"}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[9px] text-slate-600">
          {[1970, 1980, 1990, 2000, 2010, 2020, 2027].map((y) => (
            <span key={y}>{y}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// --- Enerji kapsam grafiği (log ölçek) ---
function EnergyChart() {
  const { t } = useT();
  const min = -1; // 0.1 keV
  const max = 6; // 1 MeV
  const span = max - min;
  const sorted = useMemo(() => [...MISSIONS].sort((a, b) => a.energyMin - b.energyMin), []);
  const pos = (kev: number) => ((Math.log10(kev) - min) / span) * 100;

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
          <Zap className="h-4 w-4 text-amber-400" /> {t("dash.energy")}
        </h3>
        <span className="font-mono text-[10px] text-slate-500">0.1 keV — 1 MeV</span>
      </div>
      <div className="space-y-1.5">
        {sorted.map((m) => (
          <div key={m.id} className="group flex items-center gap-2">
            <span className="w-20 shrink-0 truncate text-right font-mono text-[10px] text-slate-400 group-hover:text-slate-200">
              {m.dir.toUpperCase()}
            </span>
            <div className="relative h-3 flex-1">
              <div
                className="absolute top-0 h-full rounded-sm opacity-80 transition-all group-hover:opacity-100"
                style={{ left: `${pos(m.energyMin)}%`, width: `${Math.max(1.5, pos(m.energyMax) - pos(m.energyMin))}%`, backgroundColor: m.color }}
              />
            </div>
            <span className="w-28 shrink-0 font-mono text-[10px] text-slate-500">
              {m.energyMin}–{m.energyMax >= 1000 ? `${m.energyMax / 1000} MeV` : `${m.energyMax} keV`}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[9px] text-slate-600">
        <span>0.1</span><span>1</span><span>10</span><span>100</span><span>1k</span><span>10k</span><span>100k</span><span>1M keV</span>
      </div>
    </div>
  );
}

// --- Canlı aktivite akışı (simülasyon) ---
interface FeedItem {
  id: number;
  time: string;
  type: "download" | "ok" | "warn" | "info";
  text: string | [string, string];
}

const FEED_POOL: { type: FeedItem["type"]; text: string | [string, string] }[] = [
  { type: "download", text: "GET fermi/data/lat/photon/lat_photon_2025.fits.gz" },
  { type: "ok", text: ["Katalog senkronizasyonu tamamlandı · 900+ tablo", "Catalog sync completed · 900+ tables"] },
  { type: "download", text: "GET xmm/data/epic/obs_0821790101/P0821790101_EPN_IMAGINGFULL.fits.gz" },
  { type: "info", text: ["CALDB kalibrasyon güncellemesi alındı (v2026.12)", "CALDB calibration update received (v2026.12)"] },
  { type: "download", text: "GET swift/data/xrt/obs_00015001/sw00015001001xpc_cl_s01_q20.fits.gz" },
  { type: "ok", text: ["Browse taraması: 3 yeni gözlem eklendi (nicer)", "Browse scan: 3 new observations added (nicer)"] },
  { type: "warn", text: ["Bağlantı yeniden denendi · retrieve/ kuyruğu", "Connection retried · retrieve/ queue"] },
  { type: "download", text: "GET nustar/data/fpmb/obs_80001001001/nu80001001001_evt.fits.gz" },
  { type: "info", text: ["XRISM Resolve yeni veri paketi yayınlandı", "XRISM Resolve new data package released"] },
  { type: "ok", text: ["Parquet katalog arşivi doğrulandı (sha256)", "Parquet catalog archive verified (sha256)"] },
  { type: "download", text: "GET chandra/data/acis/obsid_09546/acisf09546_evt2.fits.gz" },
  { type: "info", text: ["IXPE DU2 polarizasyon veri seti güncellendi", "IXPE DU2 polarization dataset updated"] },
];

function ActivityFeed() {
  const { t, lang } = useT();
  const L = (p: string | string[]) => Array.isArray(p) ? p[lang === "tr" ? 0 : 1] : p;
  const [items, setItems] = useState<FeedItem[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const push = () => {
      const entry = FEED_POOL[Math.floor(Math.random() * FEED_POOL.length)];
      const now = new Date();
      const time = now.toISOString().slice(11, 19);
      setItems((prev) => [{ id: idRef.current++, time, ...entry }, ...prev].slice(0, 7));
    };
    push();
    push();
    const id = setInterval(push, 3200);
    return () => clearInterval(id);
  }, []);

  const icon = (t: FeedItem["type"]) => {
    switch (t) {
      case "download": return <FileDown className="h-3.5 w-3.5 text-cyan-400" />;
      case "ok": return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
      case "warn": return <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />;
      default: return <Server className="h-3.5 w-3.5 text-slate-400" />;
    }
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
          <Download className="h-4 w-4 text-emerald-400" /> {t("dash.activity")}
        </h3>
        <span className="flex items-center gap-1.5 font-mono text-[10px] text-emerald-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> {t("common.live")}
        </span>
      </div>
      <div className="space-y-2">
        {items.map((it) => (
          <div key={it.id} className="flex items-start gap-2 font-mono text-[11px] leading-snug">
            <span className="mt-0.5 shrink-0">{icon(it.type)}</span>
            <span className="shrink-0 text-slate-600">{it.time}</span>
            <span className="break-all text-slate-300">{L(it.text)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Işık eğrisi / spektrum mini grafiği ---
function LightCurve() {
  const { t } = useT();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const data: number[] = [];
    for (let i = 0; i < 160; i++) {
      data.push(0.5 + 0.28 * Math.sin(i * 0.11) + 0.14 * Math.sin(i * 0.031) + (Math.random() - 0.5) * 0.12);
    }
    const draw = (t: number) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;
      const shift = Math.floor((t / 40) % data.length);

      // ızgara
      ctx.strokeStyle = "rgba(100,116,139,0.15)";
      ctx.lineWidth = 1;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (h / 4) * i);
        ctx.lineTo(w, (h / 4) * i);
        ctx.stroke();
      }

      // eğri
      ctx.beginPath();
      for (let i = 0; i < data.length; i++) {
        const v = data[(i + shift) % data.length];
        const x = (i / (data.length - 1)) * w;
        const y = h - v * h * 0.85 - h * 0.07;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 1.6 * dpr;
      ctx.stroke();

      // dolgu
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fillStyle = "rgba(34,211,238,0.08)";
      ctx.fill();

      // spektrum çizgisi (kırmızı)
      ctx.beginPath();
      for (let i = 0; i < data.length; i++) {
        const v = 0.35 + 0.3 * Math.exp(-Math.pow((i - 80) / 22, 2)) + 0.12 * Math.sin(i * 0.05);
        const x = (i / (data.length - 1)) * w;
        const y = h - v * h * 0.85 - h * 0.07;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.2 * dpr;
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
          <Activity className="h-4 w-4 text-cyan-400" /> {t("dash.lcspec")}
        </h3>
        <span className="font-mono text-[10px] text-slate-500">{t("dash.sim")}</span>
      </div>
      <div className="h-36">
        <canvas ref={ref} className="h-full w-full" />
      </div>
      <div className="mt-2 flex gap-4 font-mono text-[10px] text-slate-400">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-cyan-400" /> {t("dash.lcLegend")}</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-amber-500" /> {t("dash.specLegend")}</span>
      </div>
    </div>
  );
}

const STAGES = [
  {
    icon: Server,
    title: ["Telemetri", "Telemetry"],
    tag: "L0",
    share: 0.06,
    dir: "",
    desc: ["Yer istasyonlarından inen ham paket akışı: sayaç zaman damgaları, yıldız izleyici ve housekeeping verileri.", "Raw packet downlink from ground stations: counter timestamps, star tracker and housekeeping data."],
  },
  {
    icon: FileDown,
    title: ["Olay dosyaları", "Event files"],
    tag: "L1",
    share: 0.22,
    dir: "fermi",
    desc: ["Paketler FITS olay listelerine çevrilir (TIME, X, Y, PI/PHA). Veri seçimi uygulanmaz; her şey korunur.", "Packets are converted into FITS event lists (TIME, X, Y, PI/PHA). No filtering is applied; everything is preserved."],
  },
  {
    icon: Activity,
    title: ["Elenmiş ürünler", "Filtered products"],
    tag: "L2",
    share: 0.31,
    dir: "caldb",
    desc: ["SAA geçişleri, yüksek arka plan ve anomali dönemleri elenir; CALDB yanıt matrisleriyle birlikte saklanır.", "SAA passages, high background and anomaly intervals are screened out; stored with CALDB response matrices."],
  },
  {
    icon: Telescope,
    title: ["Standart ürünler", "Standard products"],
    tag: "L3",
    share: 0.19,
    dir: "chandra",
    desc: ["Işık eğrileri, spektrumlar, görüntüler ve kaynak listeleri — gözlemci için hazır, tekrar üretilebilir.", "Light curves, spectra, images and source lists — ready for the observer and reproducible."],
  },
  {
    icon: Database,
    title: "Kataloglar / FTP",
    tag: "DB",
    share: 0.22,
    dir: "heasarc",
    desc: ["TDAT ve parquet tabloları veritabanına alınır; W3Browse, XAMIN ve VO (TAP/SIAP) servisleriyle sorgulanır.", "TDAT and parquet tables are ingested; queryable via W3Browse, XAMIN and VO (TAP/SIAP) services."],
  },
];

function ArchivePipeline({ onOpenDir }: { onOpenDir: (dir: string) => void }) {
  const { t, lang } = useT();
  const L = (p: string | string[]) => Array.isArray(p) ? p[lang === "tr" ? 0 : 1] : p;
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
          <Zap className="h-4 w-4 text-amber-400" /> {t("dash.pipeline")}
        </h3>
        <span className="font-mono text-[10px] text-slate-500">
          {t("dash.pipelineSub")}
        </span>
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-stretch">
        {STAGES.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.tag} className="flex flex-1 items-center gap-2">
              <button
                onClick={() => s.dir && onOpenDir(s.dir)}
                className="panel-lift flex-1 rounded-lg border border-slate-800 bg-[#05080f] p-3 text-left hover:border-cyan-500/40"
              >
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-cyan-400" />
                  <span className="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">{s.tag}</span>
                </div>
                <div className="mt-2 font-display text-sm font-bold text-slate-100">{L(s.title)}</div>
                <p className="mt-1 text-[11px] leading-snug text-slate-500">{L(s.desc)}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded bg-slate-800">
                  <div
                    className="h-full rounded bg-gradient-to-r from-cyan-500 to-emerald-400 transition-all duration-700"
                    style={{ width: `${s.share * 100}%` }}
                  />
                </div>
                <div className="mt-1 font-mono text-[9px] text-slate-600">
                  {t("dash.inArchive")} ≈ {(s.share * 62).toFixed(1)} TB {s.dir ? `· /FTP/${s.dir}` : ""}
                </div>
              </button>
              {i < STAGES.length - 1 && (
                <svg viewBox="0 0 24 12" className="hidden h-3 w-6 shrink-0 text-cyan-500/70 lg:block">
                  <line x1="0" y1="6" x2="18" y2="6" stroke="currentColor" strokeWidth="1.5" className="flow-line" />
                  <path d="M18 2 L24 6 L18 10 Z" fill="currentColor" />
                </svg>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TOTAL_TB = MISSIONS.reduce((a, m) => a + m.dataVolumeTB, 0);

export default function Dashboard({
  onOpenSkyMap,
  onOpenVolume,
  onOpenDir,
}: {
  onOpenSkyMap: () => void;
  onOpenVolume: () => void;
  onOpenDir: (dir: string) => void;
}) {
  const { t, lang } = useT();
  const L = (p: string | string[]) => Array.isArray(p) ? p[lang === "tr" ? 0 : 1] : p;
  return (
    <div className="space-y-4">
      {/* İstatistik kartları */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {STATS.map((s) => (
          <StatCard key={s.label[0]} s={s} label={L(s.label)} />
        ))}
      </div>

      {/* Gerçek X-ışını gökyüzü */}
      <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Telescope className="h-4 w-4 text-cyan-400" /> {t("dash.sky")}
          </h3>
          <div className="flex items-center gap-3 font-mono text-[10px] text-slate-400">
            <span>Galaktik koordinatalar · GC merkezde</span>
            <span className="rounded border border-slate-700 px-1.5 py-0.5 text-cyan-300">{SKY_SOURCES.length} {t("dash.catSources")}</span>
          </div>
        </div>
        <SkyPreview onOpen={onOpenSkyMap} />
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-800 px-4 py-2 font-mono text-[10px] text-slate-500">
          <span>● SNR / PWN</span>
          <span>● {t("dash.xrb")}</span>
          <span>● {t("dash.agn")}</span>
          <span>● GRB</span>
          <span className="text-fuchsia-300/80">┅ {t("dash.fermiBub")}</span>
          <span className="ml-auto">{t("dash.diffuse")}</span>
        </div>
      </div>

      {/* Grafikler */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Timeline />
        <EnergyChart />
      </div>

      <ArchivePipeline onOpenDir={onOpenDir} />

      <div className="grid gap-4 xl:grid-cols-2">
        <LightCurve />
        <ActivityFeed />
      </div>

      {/* Arşiv hacmi şeridi */}
      <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <HardDrive className="h-4 w-4 text-orange-400" /> {t("dash.volumeByMission")}
          </h3>
          <span className="font-mono text-[10px] text-slate-500">{TOTAL_TB.toFixed(1)} TB · {t("dash.listedMissions")}</span>
          <button
            onClick={onOpenVolume}
            className="ml-auto rounded border border-orange-500/40 bg-orange-500/10 px-3 py-1.5 font-mono text-[10px] text-orange-300 hover:bg-orange-500/20"
          >
            {t("dash.fullVolume")} ↗
          </button>
        </div>
        <div className="space-y-1.5">
          {[...MISSIONS]
            .sort((a, b) => b.dataVolumeTB - a.dataVolumeTB)
            .slice(0, 8)
            .map((m) => (
              <button
                key={m.id}
                onClick={() => onOpenDir(m.dir)}
                className="group flex w-full items-center gap-3 text-left"
              >
                <span className="w-16 shrink-0 font-mono text-[10px] text-slate-400 group-hover:text-slate-100">{m.dir}</span>
                <span className="h-3.5 flex-1 overflow-hidden rounded-sm bg-slate-800/70">
                  <span
                    className="block h-full rounded-sm transition-all duration-700 group-hover:brightness-125"
                    style={{ width: `${(m.dataVolumeTB / TOTAL_TB) * 100}%`, backgroundColor: m.color }}
                  />
                </span>
                <span className="w-24 shrink-0 text-right font-mono text-[10px] text-slate-400 group-hover:text-slate-100">
                  {m.dataVolumeTB} TB · {((m.dataVolumeTB / TOTAL_TB) * 100).toFixed(0)}%
                </span>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
