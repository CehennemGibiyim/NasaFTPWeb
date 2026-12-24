import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  FolderTree,
  TerminalSquare,
  Rocket,
  KeyRound,
  Satellite,
  Orbit,
  Clapperboard,
  HardDrive,
  Radar,
  FlaskConical,
  Waves,
  LineChart,
  Database,
  PlugZap,
  Download,
  Calculator,
  GitCompare,
  CalendarDays,
  Crosshair,
  Bookmark,
  SlidersHorizontal,
  Sparkles,
  Command,
  Globe2,
} from "lucide-react";
import Starfield from "./components/Starfield";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import FileExplorer from "./components/FileExplorer";
import FtpTerminal from "./components/FtpTerminal";
import Missions from "./components/Missions";
import AccessMethods from "./components/AccessMethods";
import SkyMap, { type SkyFocus } from "./components/SkyMap";
import ImageProcessor from "./components/ImageProcessor";
import DataVolume from "./components/DataVolume";
import CatalogQuery from "./components/CatalogQuery";
import FitsViewer from "./components/FitsViewer";
import TimingLab from "./components/TimingLab";
import SpectrumLab from "./components/SpectrumLab";
import FtpsWizard from "./components/FtpsWizard";
import LiveTap from "./components/LiveTap";
import DownloadBuilder from "./components/DownloadBuilder";
import AstroTools from "./components/AstroTools";
import HiPSSky from "./components/HiPSSky";
import MissionCompare from "./components/MissionCompare";
import ObservationPlanner from "./components/ObservationPlanner";
import CrossMatch from "./components/CrossMatch";
import FavoritesNotes from "./components/FavoritesNotes";
import CommandPalette from "./components/CommandPalette";
import SettingsPwa from "./components/SettingsPwa";
import GuidedTour from "./components/GuidedTour";
import ProvenanceBar from "./components/ui/ProvenanceBar";
import { loadProfile, saveProfile, type UserProfile } from "./lib/storage";
import { ftpsCommands, DEFAULT_FTPS } from "./lib/ftpsBuilder";
import { LangContext, tr } from "./lib/i18n";

type Tab =
  | "dashboard" | "sky" | "image" | "lab" | "explorer" | "terminal" | "volume" | "missions" | "query" | "access"
  | "ftps" | "tap" | "downloads" | "tools" | "hips" | "compare" | "planner" | "crossmatch" | "favorites" | "settings" | "tour";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard; hint: string; shortcut?: string }[] = [
  { id: "dashboard", label: "Kontrol Paneli", icon: LayoutDashboard, hint: "arşiv özeti", shortcut: "1" },
  { id: "sky", label: "Gökyüzü Haritası", icon: Orbit, hint: "gerçek kaynak kataloğu", shortcut: "2" },
  { id: "image", label: "Görüntü İşleme", icon: Clapperboard, hint: "FITS laboratuvarı", shortcut: "3" },
  { id: "lab", label: "Analiz Laboratuvarı", icon: FlaskConical, hint: "zamanlama · spektrum", shortcut: "4" },
  { id: "explorer", label: "Dosya Gezgini", icon: FolderTree, hint: "sanal FTP", shortcut: "5" },
  { id: "terminal", label: "FTP Terminali", icon: TerminalSquare, hint: "komut satırı", shortcut: "6" },
  { id: "volume", label: "Arşiv Hacmi", icon: HardDrive, hint: "62 TB", shortcut: "7" },
  { id: "missions", label: "Görevler", icon: Rocket, hint: "uydu kataloğu", shortcut: "8" },
  { id: "query", label: "Katalog Sorgusu", icon: Radar, hint: "cone search", shortcut: "9" },
  { id: "access", label: "Erişim", icon: KeyRound, hint: "6 yöntem", shortcut: "0" },
];

const NEW_TABS: { id: Tab; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { id: "ftps", label: "FTPS Bağlantı", icon: PlugZap, hint: "Explicit TLS sihirbazı" },
  { id: "tap", label: "Canlı TAP", icon: Database, hint: "ADQL · VOTable" },
  { id: "downloads", label: "İndirme Planlayıcı", icon: Download, hint: "wget · curl · lftp" },
  { id: "tools", label: "Astro Araçlar", icon: Calculator, hint: "akı · enerji · MJD" },
  { id: "hips", label: "HiPS / Aladin", icon: Globe2, hint: "RASS · Fermi · DSS" },
  { id: "compare", label: "Görev Karşılaştır", icon: GitCompare, hint: "yan yana" },
  { id: "planner", label: "Gözlem Planlayıcı", icon: CalendarDays, hint: "güneş açısı · alt" },
  { id: "crossmatch", label: "Çapraz Eşleştir", icon: Crosshair, hint: "CSV ↔ katalog" },
  { id: "favorites", label: "Favoriler & Notlar", icon: Bookmark, hint: "localStorage" },
  { id: "settings", label: "Ayarlar & PWA", icon: SlidersHorizontal, hint: "erişilebilirlik" },
  { id: "tour", label: "İlk 5 Dakika", icon: Sparkles, hint: "rehberli tur" },
];

const ALL_TABS = [...TABS, ...NEW_TABS];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [tab, setTab] = useState<Tab>(() => {
    const saved = loadProfile().lastTab;
    return saved && ALL_TABS.some((t) => t.id === saved) ? (saved as Tab) : "dashboard";
  });
  const [explorerDir, setExplorerDir] = useState<string | null>(null);
  const [focus, setFocus] = useState<SkyFocus | null>(null);
  const [querySeed, setQuerySeed] = useState(0);
  const [labTab, setLabTab] = useState<"timing" | "spectrum">("timing");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const s = profile.settings;

  useEffect(() => saveProfile(profile), [profile]);

  // Apply accessibility + accent + language attributes to document root
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.reducedMotion = String(s.reducedMotion);
    el.dataset.highContrast = String(s.highContrast);
    el.dataset.colorBlind = String(s.colorBlindPalette);
    el.dataset.accent = s.accent;
    el.lang = s.language;
    window.dispatchEvent(new Event("heasarc:prefs"));
  }, [s]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // PWA: service worker + install prompt
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const go = (next: string) => {
    if (ALL_TABS.some((t) => t.id === next)) {
      setTab(next as Tab);
      setProfile((p) => ({ ...p, lastTab: next }));
    }
  };

  // Keyboard shortcuts: Ctrl/⌘+K palette, 1-0 original tabs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (e.key === "Escape" && paletteOpen) { setPaletteOpen(false); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      const idx = "1234567890".indexOf(e.key);
      if (idx >= 0 && TABS[idx]) {
        e.preventDefault();
        go(TABS[idx].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen]);

  const openDirInExplorer = (dir: string) => {
    setExplorerDir(dir.trim());
    setQuerySeed((n) => n + 1);
    go("explorer");
  };

  const showOnMap = (id: string, name: string) => {
    setFocus({ id, name });
    go("sky");
  };

  const addDownload = (path: string) => {
    setProfile((p) =>
      p.selectedDownloads.includes(path) ? p : { ...p, selectedDownloads: [...p.selectedDownloads, path] }
    );
    setToast(`İndirme planına eklendi: ${path}`);
  };

  const patchSettings = (patch: Partial<UserProfile["settings"]>) =>
    setProfile((p) => ({ ...p, settings: { ...p.settings, ...patch } }));

  const paletteTabs = useMemo(
    () => ALL_TABS.map((t) => ({ id: t.id, label: tr(`tab.${t.id}`, s.language), shortcut: "shortcut" in t ? String(t.shortcut) : "" })),
    [s.language]
  );

  const runCommand = (cmd: string) => {
    const cmds = ftpsCommands(DEFAULT_FTPS);
    if (cmd === "ftps") return go("ftps");
    if (cmd === "tour") return go("tour");
    if (cmd === "curl" || cmd === "wget" || cmd === "lftp") {
      navigator.clipboard?.writeText(cmds[cmd]).catch(() => {});
      setToast(`${cmd.toUpperCase()} FTPS komutu panoya kopyalandı`);
      return;
    }
    if (cmd === "theme:cb") { patchSettings({ colorBlindPalette: !s.colorBlindPalette }); return; }
    if (cmd === "theme:motion") { patchSettings({ reducedMotion: !s.reducedMotion }); return; }
    if (cmd === "lang") { patchSettings({ language: s.language === "tr" ? "en" : "tr" }); return; }
  };

  const activeTabLabel = tr(`tab.${tab}`, s.language);

  return (
    <LangContext.Provider value={s.language}>
    <div className="min-h-screen bg-[#05080f] text-slate-200">
      <Starfield />
      <Header />

      {/* Birincil 10 sekme (orijinal kontrol paneli) */}
      <div className="relative z-10 border-b border-slate-800 bg-[#070b14]/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] items-center gap-0.5 overflow-x-auto px-3 sm:px-6">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                className={`group relative flex shrink-0 flex-col items-start gap-0.5 px-3 py-2.5 transition-colors sm:px-4 ${
                  active ? "text-cyan-300" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2 font-display text-[13px] font-semibold">
                  <Icon className={`h-4 w-4 ${active ? "text-cyan-400" : "text-slate-500 group-hover:text-slate-300"}`} />
                  {tr(`tab.${t.id}`, s.language)}
                </span>
                <span className={`pl-6 font-mono text-[9px] sm:pl-6 ${active ? "text-cyan-500/80" : "text-slate-600"}`}>
                  {t.hint}{t.shortcut && ` · ${t.shortcut}`}
                </span>
                {active && <span className="absolute inset-x-2 bottom-0 h-0.5 bg-cyan-400" />}
              </button>
            );
          })}
          <button
            onClick={() => setPaletteOpen(true)}
            title="Komut Paleti (Ctrl/⌘+K)"
            className="ml-auto hidden shrink-0 items-center gap-1.5 rounded border border-cyan-500/30 bg-cyan-500/[0.06] px-2.5 py-1.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/15 lg:inline-flex"
          >
            <Command className="h-3.5 w-3.5" /> {tr("nav.palette", s.language)} <kbd className="rounded border border-slate-700 px-1">⌘K</kbd>
          </button>
        </div>
      </div>

      {/* İkinci satır: onaylanan 11 yeni araç */}
      <div className="relative z-10 border-b border-slate-800/80 bg-[#060a12]/90">
        <div className="mx-auto flex max-w-[1600px] items-center gap-1.5 overflow-x-auto px-3 py-1.5 sm:px-6">
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-widest text-slate-600">{tr("nav.newTools", s.language)}</span>
          <span className="h-4 w-px shrink-0 bg-slate-800" />
          {NEW_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                title={t.hint}
                className={`flex shrink-0 items-center gap-1.5 rounded border px-2.5 py-1 font-display text-[11.5px] font-semibold transition-colors ${
                  active
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tr(`tab.${t.id}`, s.language)}
              </button>
            );
          })}
        </div>
      </div>

      <main key={tab} className="rise relative z-10 mx-auto max-w-[1600px] space-y-3 px-4 py-5 sm:px-6">
        <ProvenanceBar tab={tab} />

        {tab === "dashboard" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Satellite className="h-5 w-5 text-cyan-400" />
                  {s.language === "tr" ? "HEASARC Arşiv Kontrol Paneli" : "HEASARC Archive Control Panel"}
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                  NASA Goddard Uzay Uçuş Merkezi'ndeki Yüksek Enerji Astrofizik Bilim Arşivi'nin FTP sunucusunun
                  interaktif arayüzü: 1970'lerden bugüne X-ışını ve gama ışını görevlerinin 62 TB'lık verisi,
                  900'den fazla katalog tablosu ve kalibrasyon arşivi tek panelde.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => go("ftps")}
                  className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20"
                >
                  FTPS Bağlantı Sihirbazı →
                </button>
                <a
                  href="ftp://heasarc.gsfc.nasa.gov/"
                  title="NASA HEASARC FTP sunucusu · Port 21 · FTPS (Auth TLS) · kullanıcı: anonymous"
                  className="rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 font-mono text-[11px] text-cyan-300 transition-colors hover:bg-cyan-500/20"
                >
                  {tr("header.openFtp", s.language)} ↗
                </a>
              </div>
            </div>
            <Dashboard onOpenSkyMap={() => go("sky")} onOpenVolume={() => go("volume")} onOpenDir={openDirInExplorer} />
          </div>
        )}

        {tab === "sky" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Orbit className="h-5 w-5 text-cyan-400" /> Gerçek X-Işını Gökyüzü Haritası
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">{SKYMAP_DESC}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => go("hips")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
                  Aladin / HiPS Katmanları →
                </button>
                {focus && (
                  <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-200">
                    Seçili: {focus.name}
                  </span>
                )}
              </div>
            </div>
            <SkyMap focus={focus} onOpenDir={openDirInExplorer} colorBlind={s.colorBlindPalette} />
          </div>
        )}

        {tab === "image" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <Clapperboard className="h-5 w-5 text-pink-400" /> FITS Görüntü İşleme Laboratuvarı
              </h2>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                Ham sayım (counts) verisinden yayın-görüntüsüne giden gerçek bilimsel işlem zinciri: piksel birleştirme,
                sıcak piksel reddi, median/box/Gauss filtreleme, arka plan çıkarımı, asinh/log/sqrt gerilme (stretch),
                görsel palet ataması, σ-eşik bindirmesi, WCS overlay'i ve otomatik kaynak tespiti. Sağdaki FITS başlığı
                uyguladığınız her adımı HISTORY satırları olarak kaydeder. Altta kendi <span className="text-slate-200">.fits</span> dosyanızı
                yükleyip tarayıcıda ayrıştırabileceğiniz görüntüleyici bulunur; yüklenen veri diğer laboratuvarlara otomatik aktarılır.
              </p>
            </div>
            <ImageProcessor />
            <FitsViewer />
          </div>
        )}

        {tab === "lab" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-800 pb-3">
              <p className="max-w-3xl text-[13px] leading-relaxed text-slate-400">
                Zaman serisi ve spektrum analizi: HEASARC arşivinden indirdiğiniz FITS verilerini anlamak için
                gereken iki temel araç. FitsViewer'dan yüklenen gerçek FITS piksel verisi otomatik olarak burada
                1B ışık eğrisi ve ampirik spektrum olarak kullanılabilir; aksi halde fiziksel modellerle sentetik veri üretilir.
              </p>
              <div className="flex gap-1.5 rounded border border-slate-700 bg-[#0a101d] p-1">
                {([["timing", "Zamanlama (PSD · QPO)", Waves], ["spectrum", "Spektrum (χ² · Fe çizgisi)", LineChart]] as const).map(([k, label, Icon]) => (
                  <button
                    key={k}
                    onClick={() => setLabTab(k)}
                    className={`flex items-center gap-2 rounded px-3 py-1.5 font-mono text-[11px] transition-colors ${
                      labTab === k ? "bg-cyan-500/15 text-cyan-200" : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {label}
                  </button>
                ))}
              </div>
            </div>
            {labTab === "timing" ? <TimingLab /> : <SpectrumLab />}
          </div>
        )}

        {tab === "explorer" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <FolderTree className="h-5 w-5 text-amber-400" /> Sanal FTP Dosya Gezgini
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                Gerçek dizin yapısının aynısı: {explorerDir ? `“${explorerDir}” görevine atlandınız. ` : ""}
                Çift tıklayarak dizinlere girin, arama kutusuyla tüm arşivde tarama yapın. Seçtiğiniz dosya/dizini{" "}
                <button onClick={() => go("downloads")} className="text-cyan-300 underline">+ Planla</button> ile indirme betiğine ekleyin.
              </p>
            </div>
            <FileExplorer
              key={`${explorerDir ?? "root"}-${querySeed}`}
              initialPath={explorerDir ? [explorerDir] : []}
              onAddToDownloads={addDownload}
            />
          </div>
        )}

        {tab === "terminal" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <TerminalSquare className="h-5 w-5 text-emerald-400" /> FTP Terminal Emülatörü
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                Gerçek FTP/FTPS komutlarıyla çalışan sanal terminal. Önce{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">open heasarc.gsfc.nasa.gov</code>{" "}
                yazın, <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">auth tls</code>{" "}
                ve <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">help</code> ile komutları görün. NASA gerçek bağlantıda şifreli FTPS (Port 21, pasif) ister.
              </p>
            </div>
            <FtpTerminal />
          </div>
        )}

        {tab === "volume" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <HardDrive className="h-5 w-5 text-orange-400" /> Arşiv Hacmi — Veriyi Görmek
              </h2>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                62 TB'lık bir arşivi soyut bir sayı olmaktan çıkaran dört görünüm: görev bazında treemap, 250 GB'lık
                disk karoları, bant genişliğine göre indirme simülatörü ve 1990'dan bugüne kümülatif büyüme eğrisi.
              </p>
            </div>
            <DataVolume onOpenDir={openDirInExplorer} />
          </div>
        )}

        {tab === "missions" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Rocket className="h-5 w-5 text-orange-400" /> Görev Kataloğu
                </h2>
                <p className="mt-1 text-[13px] text-slate-400">
                  Arşivdeki başlıca X-ışını ve gama ışını görevleri. Her karttan doğrudan FTP dizinine veya gerçek arşive geçebilirsiniz.
                </p>
              </div>
              <button onClick={() => go("compare")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
                Görev Karşılaştır →
              </button>
            </div>
            <Missions onOpenDir={openDirInExplorer} />
          </div>
        )}

        {tab === "query" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Radar className="h-5 w-5 text-lime-400" /> Katalog Sorgusu (Cone Search)
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                  HEASARC Browse'ün mantığı: bir konum ve yarıçap verin, arşivin katalog tablolarında açılan bir
                  koniyle eşleşen gözlemleri alın. Sonuçlar TDAT (pipe-delimited) biçiminde önizlenir.
                </p>
              </div>
              <button onClick={() => go("tap")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
                Gerçek Canlı ADQL →
              </button>
            </div>
            <CatalogQuery onShowOnMap={showOnMap} />
          </div>
        )}

        {tab === "access" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <KeyRound className="h-5 w-5 text-lime-400" /> Erişim Yöntemleri
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                HEASARC verilerine ulaşmanın 6 yolu: şifreli anonim FTPS'ten Python astroquery'sine,
                XAMIN web arayüzünden Virtual Observatory protokollerine.
              </p>
            </div>
            <AccessMethods />
          </div>
        )}

        {/* ---- Onaylanan yeni araçlar ---- */}
        {tab === "ftps" && <FtpsWizard />}
        {tab === "tap" && (
          <LiveTap
            profile={profile}
            onSaveQuery={(label, query) => {
              setProfile((p) => ({
                ...p,
                savedQueries: [{ id: `${Date.now()}`, label, query, created: new Date().toISOString() }, ...p.savedQueries].slice(0, 30),
              }));
              setToast("ADQL sorgusu kaydedildi");
            }}
            onShowOnMap={showOnMap}
          />
        )}
        {tab === "downloads" && (
          <DownloadBuilder selected={profile.selectedDownloads} onChange={(next) => setProfile((p) => ({ ...p, selectedDownloads: next }))} />
        )}
        {tab === "tools" && <AstroTools />}
        {tab === "hips" && <HiPSSky colorBlind={s.colorBlindPalette} onShowOnMap={showOnMap} />}
        {tab === "compare" && <MissionCompare onOpenDir={openDirInExplorer} />}
        {tab === "planner" && <ObservationPlanner />}
        {tab === "crossmatch" && <CrossMatch onShowOnMap={showOnMap} />}
        {tab === "favorites" && (
          <FavoritesNotes
            profile={profile}
            onToggleFavorite={(id) => setProfile((p) => ({
              ...p,
              favorites: p.favorites.includes(id) ? p.favorites.filter((x) => x !== id) : [...p.favorites, id],
            }))}
            onSetNote={(id, text) => setProfile((p) => {
              const notes = { ...p.notes };
              if (text.trim()) notes[id] = text;
              else delete notes[id];
              return { ...p, notes };
            })}
            onImport={setProfile}
            onDeleteQuery={(id) => setProfile((p) => ({ ...p, savedQueries: p.savedQueries.filter((q) => q.id !== id) }))}
            onShowOnMap={showOnMap}
          />
        )}
        {tab === "settings" && (
          <SettingsPwa
            profile={profile}
            onUpdate={patchSettings}
            canInstall={!!installEvt}
            onInstall={async () => {
              if (!installEvt) return;
              await installEvt.prompt();
              const res = await installEvt.userChoice;
              setInstallEvt(null);
              if (res.outcome === "accepted") setToast("Uygulama ana ekrana eklendi");
            }}
          />
        )}
        {tab === "tour" && <GuidedTour onSelect={go} onFinish={() => go("dashboard")} />}
      </main>

      <footer className="relative z-10 border-t border-slate-800 bg-[#070b14]/80">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 font-mono text-[10px] text-slate-500 sm:px-6">
          <span>{tr("footer.line", s.language)}</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Sunucu: heasarc.gsfc.nasa.gov (NASA GSFC)
          </span>
          <a href="https://heasarc.gsfc.nasa.gov/" target="_blank" rel="noreferrer" className="text-cyan-400 hover:text-cyan-300">
            heasarc.gsfc.nasa.gov ↗
          </a>
          <span className="ml-auto">{tr("nav.active", s.language)}: {activeTabLabel} · Ctrl/⌘+K · {tr("footer.data", s.language)}</span>
        </div>
      </footer>

      {paletteOpen && (
        <CommandPalette
          tabs={paletteTabs}
          onSelectTab={go}
          onSelectSource={showOnMap}
          onCommand={runCommand}
          onClose={() => setPaletteOpen(false)}
        />
      )}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded border border-emerald-500/50 bg-[#08121f] px-4 py-2.5 font-mono text-[11px] text-emerald-300 shadow-xl">
          {toast}
        </div>
      )}
    </div>
    </LangContext.Provider>
  );
}

const SKYMAP_DESC =
  `J2000 koordinatlarıyla 60+ gerçek X-ışını ve gama ışını kaynağı (4U, 1RXS, Chandra/XMM kaynak listeleri, Fermi-LAT, ` +
  `GRB arşivleri) Hammer-Aitoff projeksiyonunda çizilir. Samanyolu difüz bandı galaktik disk modelinden üretilir; ` +
  `Fermi baloncukları, Magellan Akıntısı/Önder Kol ve Loop I kabuğu gerçek sınırların yaklaşık aktarımıdır. ` +
  `Galaktik ⇄ dik koordinat, projeksiyon ve katman geçişleri ile kaynak filtreleri etkileşimli çalışır.`;
