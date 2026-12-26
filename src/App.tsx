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
  Menu,
  X,
  Link2,
  Activity,
  Braces,
  GraduationCap,
  FolderDown,
  Accessibility,
  PackageSearch,
  FileCheck2,
  Columns3,
  ListChecks,
  Atom,
  ActivitySquare,
  Layers3,
  Stethoscope,
  GitBranch,
  CalendarClock,
  History,
  Wifi,
  BadgeCheck,
  Layers,
  Compass,
  CloudOff,
  FileCode2,
  Timer,
  Share2,
  BookMarked,
  HardDriveDownload,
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
import DownloadBuilder from "./components/DownloadBuilder";
import AstroTools from "./components/AstroTools";
import HiPSSky from "./components/HiPSSky";
import MissionCompare from "./components/MissionCompare";
import CrossMatch from "./components/CrossMatch";
import FavoritesNotes from "./components/FavoritesNotes";
import CommandPalette from "./components/CommandPalette";
import SettingsPwa from "./components/SettingsPwa";
import GuidedTour from "./components/GuidedTour";
import ProvenanceBar from "./components/ui/ProvenanceBar";
import { loadProfile, saveProfile, type UserProfile } from "./lib/storage";
import { ftpsCommands, DEFAULT_FTPS, NASA_FTP_CTA } from "./lib/ftpsBuilder";
import { LangContext, tr } from "./lib/i18n";
import LiveTap, { type TapSeed } from "./components/LiveTap";
import ObservationPlanner, { type PlanSeed } from "./components/ObservationPlanner";
import LinkAudit from "./components/LinkAudit";
import ServiceHealth from "./components/ServiceHealth";
import AdqlBuilder, { type AdqlSeed } from "./components/AdqlBuilder";
import Exercises from "./components/Exercises";
import SessionExport from "./components/SessionExport";
import FitsHeaderEditor from "./components/FitsHeaderEditor";
import AccessibilityAudit from "./components/AccessibilityAudit";
import { OfflineBanner } from "./components/NetworkStatus";
import ObsidGuide from "./components/ObsidGuide";
import FitsIntegrity from "./components/FitsIntegrity";
import ColumnDictionary from "./components/ColumnDictionary";
import BatchPanel from "./components/BatchPanel";
import XspecGuide from "./components/XspecGuide";
import DynamicSpectrogram from "./components/DynamicSpectrogram";
import Workspaces from "./components/Workspaces";
import SelfDiagnostics from "./components/SelfDiagnostics";
import TapBridge from "./components/TapBridge";
import SpectrumFitPanel from "./components/SpectrumFitPanel";
import ObservationTimeline from "./components/ObservationTimeline";
import VersionHistory from "./components/VersionHistory";
import AccessibleDataNav from "./components/AccessibleDataNav";
import DownloadSimulator from "./components/DownloadSimulator";
import EducationPanel from "./components/EducationPanel";
import CatalogVerify from "./components/CatalogVerify";
import TransparencyHub from "./components/TransparencyHub";
import FitsDeepLab from "./components/FitsDeepLab";
import FieldMode from "./components/FieldMode";
import FitsBridge from "./components/FitsBridge";
import TimingAdvanced from "./components/TimingAdvanced";
import SpectrumAdvanced from "./components/SpectrumAdvanced";
import SharingAndSearch from "./components/SharingAndSearch";
import DocsAndValidation from "./components/DocsAndValidation";
import CacheAndControls from "./components/CacheAndControls";

type Tab =
  | "dashboard" | "sky" | "image" | "lab" | "explorer" | "terminal" | "volume" | "missions" | "query" | "access"
  | "ftps" | "tap" | "downloads" | "tools" | "hips" | "compare" | "planner" | "crossmatch" | "favorites" | "settings" | "tour" | "links" | "health" | "adql" | "exercises" | "session" | "a11y"
  | "obsid" | "fitscheck" | "columns" | "batch" | "xspec" | "dynspec" | "workspaces" | "diagnostics"
  | "tapbridge" | "specfit" | "timeline" | "vhistory" | "adnav" | "dlsim" | "edu" | "catverify" | "trans" | "deep" | "field"
  | "fitsbridge" | "timingadv" | "specadv" | "share" | "dval" | "cc";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard; hint: string; shortcut?: string }[] = [
  { id: "dashboard", label: "Kontrol Paneli", icon: LayoutDashboard, hint: "hint.dashboard", shortcut: "1" },
  { id: "sky", label: "Gökyüzü Haritası", icon: Orbit, hint: "hint.sky", shortcut: "2" },
  { id: "image", label: "Görüntü İşleme", icon: Clapperboard, hint: "hint.image", shortcut: "3" },
  { id: "lab", label: "Analiz Laboratuvarı", icon: FlaskConical, hint: "hint.lab", shortcut: "4" },
  { id: "explorer", label: "Dosya Gezgini", icon: FolderTree, hint: "hint.explorer", shortcut: "5" },
  { id: "terminal", label: "FTP Terminali", icon: TerminalSquare, hint: "hint.terminal", shortcut: "6" },
  { id: "volume", label: "Arşiv Hacmi", icon: HardDrive, hint: "hint.volume", shortcut: "7" },
  { id: "missions", label: "Görevler", icon: Rocket, hint: "hint.missions", shortcut: "8" },
  { id: "query", label: "Katalog Sorgusu", icon: Radar, hint: "hint.query", shortcut: "9" },
  { id: "access", label: "Erişim", icon: KeyRound, hint: "hint.access", shortcut: "0" },
];

const NEW_TABS: { id: Tab; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { id: "ftps", label: "FTPS Bağlantı", icon: PlugZap, hint: "hint.ftps" },
  { id: "tap", label: "Canlı TAP", icon: Database, hint: "hint.tap" },
  { id: "downloads", label: "İndirme Planlayıcı", icon: Download, hint: "hint.downloads" },
  { id: "tools", label: "Astro Araçlar", icon: Calculator, hint: "hint.tools" },
  { id: "hips", label: "HiPS / Aladin", icon: Globe2, hint: "hint.hips" },
  { id: "compare", label: "Görev Karşılaştır", icon: GitCompare, hint: "hint.compare" },
  { id: "planner", label: "Gözlem Planlayıcı", icon: CalendarDays, hint: "hint.planner" },
  { id: "crossmatch", label: "Çapraz Eşleştir", icon: Crosshair, hint: "hint.crossmatch" },
  { id: "favorites", label: "Favoriler & Notlar", icon: Bookmark, hint: "hint.favorites" },
  { id: "settings", label: "Ayarlar & PWA", icon: SlidersHorizontal, hint: "hint.settings" },
  { id: "tour", label: "İlk 5 Dakika", icon: Sparkles, hint: "hint.tour" },
  { id: "links", label: "Bağlantı Denetimi", icon: Link2, hint: "hint.links" },
  { id: "health", label: "Servis Sağlığı", icon: Activity, hint: "hint.health" },
  { id: "adql", label: "ADQL Oluşturucu", icon: Braces, hint: "hint.adql" },
  { id: "exercises", label: "Eğitim Senaryoları", icon: GraduationCap, hint: "hint.exercises" },
  { id: "session", label: "Oturum & Dışa Aktarım", icon: FolderDown, hint: "hint.session" },
  { id: "a11y", label: "Erişilebilirlik Denetimi", icon: Accessibility, hint: "hint.a11y" },
  { id: "obsid", label: "ObsID / Ürün Paketi", icon: PackageSearch, hint: "hint.obsid" },
  { id: "fitscheck", label: "FITS Bütünlük", icon: FileCheck2, hint: "hint.fitscheck" },
  { id: "columns", label: "Kolon Sözlüğü", icon: Columns3, hint: "hint.columns" },
  { id: "batch", label: "Toplu Kaynak Seçimi", icon: ListChecks, hint: "hint.batch" },
  { id: "xspec", label: "XSPEC Model Rehberi", icon: Atom, hint: "hint.xspec" },
  { id: "dynspec", label: "Dinamik Spektrum", icon: ActivitySquare, hint: "hint.dynspec" },
  { id: "workspaces", label: "Çalışma Alanları", icon: Layers3, hint: "hint.workspaces" },
  { id: "diagnostics", label: "Öz-Doğrulama", icon: Stethoscope, hint: "hint.diagnostics" },
  { id: "tapbridge", label: "TAP Köprüsü", icon: GitBranch, hint: "hint.tapbridge" },
  { id: "specfit", label: "Model Uyumu", icon: LineChart, hint: "hint.specfit" },
  { id: "timeline", label: "Gözlem Takvimi", icon: CalendarClock, hint: "hint.timeline" },
  { id: "vhistory", label: "Sürüm Geçmişi", icon: History, hint: "hint.vhistory" },
  { id: "adnav", label: "Erişilebilir Gezgin", icon: Accessibility, hint: "hint.adnav" },
  { id: "dlsim", label: "Bant Simülatörü", icon: Wifi, hint: "hint.dlsim" },
  { id: "edu", label: "Eğitim & HEASoft", icon: GraduationCap, hint: "hint.edu" },
  { id: "catverify", label: "Başlık Doğrulama", icon: BadgeCheck, hint: "hint.catverify" },
  { id: "trans", label: "Şeffaflık Merkezi", icon: Layers, hint: "hint.trans" },
  { id: "deep", label: "FITS Derinlik", icon: Compass, hint: "hint.deep" },
  { id: "field", label: "Saha Modu", icon: CloudOff, hint: "hint.field" },
  { id: "fitsbridge", label: "FITS Köprüsü", icon: FileCode2, hint: "hint.fitsbridge" },
  { id: "timingadv", label: "İleri Zamanlama", icon: Timer, hint: "hint.timingadv" },
  { id: "specadv", label: "İleri Spektrum", icon: LineChart, hint: "hint.specadv" },
  { id: "share", label: "Paylaşım & Arama", icon: Share2, hint: "hint.share" },
  { id: "dval", label: "Belgeler & Doğrulama", icon: BookMarked, hint: "hint.dval" },
  { id: "cc", label: "Önbellek & Makrolar", icon: HardDriveDownload, hint: "hint.cc" },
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [tapSeed, setTapSeed] = useState<TapSeed | null>(null);
  const [planSeed, setPlanSeed] = useState<PlanSeed | null>(null);
  const [adqlSeed, setAdqlSeed] = useState<AdqlSeed | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [batchIds, setBatchIds] = useState<string[]>([]);
  const [batchMode, setBatchMode] = useState(false);
  const [columnSeed, setColumnSeed] = useState<{ column: string; table: string; nonce: number } | null>(null);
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
      setMenuOpen(false);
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
      if (e.key === "Escape") {
        if (paletteOpen) { setPaletteOpen(false); return; }
        if (helpOpen) { setHelpOpen(false); return; }
        if (menuOpen) { setMenuOpen(false); return; }
      }
      if (e.key === "?" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setHelpOpen((v) => !v);
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      const idx = "1234567890".indexOf(e.key);
      if (idx >= 0 && TABS[idx]) {
        e.preventDefault();
        go(TABS[idx].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [paletteOpen, menuOpen, helpOpen]);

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
    setToast(`${tr("app.added", s.language)}: ${path}`);
  };

  const toggleFavorite = (id: string) =>
    setProfile((p) => ({
      ...p,
      favorites: p.favorites.includes(id) ? p.favorites.filter((x) => x !== id) : [...p.favorites, id],
    }));

  const setNote = (id: string, text: string) =>
    setProfile((p) => {
      const notes = { ...p.notes };
      if (text.trim()) notes[id] = text;
      else delete notes[id];
      return { ...p, notes };
    });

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
      setToast(`${cmd.toUpperCase()} ${tr("app.copied", s.language)}`);
      return;
    }
    if (cmd === "theme:cb") { patchSettings({ colorBlindPalette: !s.colorBlindPalette }); return; }
    if (cmd === "theme:motion") { patchSettings({ reducedMotion: !s.reducedMotion }); return; }
    if (cmd === "lang") { patchSettings({ language: s.language === "tr" ? "en" : "tr" }); return; }
  };

  const toggleBatch = (id: string) => {
    setBatchIds((prev) => {
      const has = prev.includes(id);
      setToast(has ? tr("batch.removed", s.language) : tr("batch.added", s.language));
      return has ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const activeTabLabel = tr(`tab.${tab}`, s.language);

  return (
    <LangContext.Provider value={s.language}>
    <div className="min-h-screen bg-[#05080f] text-slate-200">
      <a href="#main-content" className="skip-link">{tr("a11y.skip", s.language)}</a>
      <Starfield />
      <Header />
      <OfflineBanner />

      {/* Mobil menü — tüm sekmelere klavye ve dokunmatik erişim */}
      <div className="relative z-20 flex items-center gap-2 border-b border-slate-800 bg-[#070b14]/95 px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={tr("nav.menu", s.language)}
          className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-300"
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          {tr("nav.menu", s.language)}
        </button>
        <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-300">{activeTabLabel}</span>
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          aria-label={tr("nav.palette", s.language)}
          className="rounded border border-slate-700 p-1.5 text-cyan-300"
        >
          <Command className="h-4 w-4" />
        </button>
      </div>
      {menuOpen && (
        <nav id="mobile-nav" aria-label={tr("nav.allTools", s.language)} className="relative z-20 max-h-[70vh] overflow-y-auto border-b border-slate-800 bg-[#070b14] p-3 md:hidden">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {ALL_TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => go(t.id)}
                  className={`flex items-center gap-2 rounded border px-2.5 py-2 text-left font-display text-[12px] font-semibold ${
                    active ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-800 text-slate-300 hover:border-slate-600"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tr(`tab.${t.id}`, s.language)}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Birincil 10 sekme (orijinal kontrol paneli) */}
      <nav aria-label={tr("nav.allTools", s.language)} className="relative z-10 hidden border-b border-slate-800 bg-[#070b14]/80 backdrop-blur md:block">
        <div className="mx-auto flex max-w-[1600px] items-center gap-0.5 overflow-x-auto px-3 sm:px-6">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-current={tab === t.id ? "page" : undefined}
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
                  {tr(t.hint, s.language)}{t.shortcut && ` · ${t.shortcut}`}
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
      </nav>

      {/* İkinci satır: onaylanan 11 yeni araç */}
      <nav aria-label={tr("nav.newTools", s.language)} className="relative z-10 hidden border-b border-slate-800/80 bg-[#060a12]/90 md:block">
        <div className="mx-auto flex max-w-[1600px] items-center gap-1.5 overflow-x-auto px-3 py-1.5 sm:px-6">
          <span className="shrink-0 font-mono text-[9px] uppercase tracking-widest text-slate-600">{tr("nav.newTools", s.language)}</span>
          <span className="h-4 w-px shrink-0 bg-slate-800" />
          {NEW_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                aria-current={tab === t.id ? "page" : undefined}
                onClick={() => go(t.id)}
                title={tr(t.hint, s.language)}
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
      </nav>

      <main id="main-content" tabIndex={-1} key={tab} className="rise relative z-10 mx-auto max-w-[1600px] space-y-3 px-4 py-5 sm:px-6">
        <ProvenanceBar tab={tab} />

        {tab === "dashboard" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Satellite className="h-5 w-5 text-cyan-400" />
                  {tr("app.dash.title", s.language)}
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">{tr("app.dash.intro", s.language)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => go("ftps")}
                  className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20"
                >
                  {tr("app.cta.ftps", s.language)} →
                </button>
                <a
                  href={NASA_FTP_CTA}
                  title={tr("app.ftpTitle", s.language)}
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
                  <Orbit className="h-5 w-5 text-cyan-400" /> {tr("app.sky.title", s.language)}
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">{tr("app.sky.intro", s.language)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => go("hips")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
                  {tr("app.cta.hips", s.language)} →
                </button>
                {focus && (
                  <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-200">
                    {tr("app.selected", s.language)}: {focus.name}
                  </span>
                )}
              </div>
            </div>
            <SkyMap
              focus={focus}
              onOpenDir={openDirInExplorer}
              colorBlind={s.colorBlindPalette}
              profile={profile}
              onTapQuery={(ra, dec, radius, name) => {
                setTapSeed({ ra, dec, radius, name, nonce: Date.now() });
                go("tap");
              }}
              onObserve={(ra, dec, name) => {
                setPlanSeed({ ra, dec, name, nonce: Date.now() });
                go("planner");
              }}
              onToggleFavorite={toggleFavorite}
              onSetNote={setNote}
              onAddDownload={addDownload}
              batchIds={batchIds}
              batchMode={batchMode}
              onToggleBatch={toggleBatch}
              onToggleBatchMode={() => setBatchMode((v) => !v)}
            />
          </div>
        )}

        {tab === "image" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <Clapperboard className="h-5 w-5 text-pink-400" /> {tr("app.image.title", s.language)}
              </h2>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">{tr("app.image.intro", s.language)}</p>
            </div>
            <ImageProcessor />
            <FitsViewer />
            <FitsHeaderEditor />
          </div>
        )}

        {tab === "lab" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-800 pb-3">
              <p className="max-w-3xl text-[13px] leading-relaxed text-slate-400">{tr("app.lab.intro", s.language)}</p>
              <div className="flex gap-1.5 rounded border border-slate-700 bg-[#0a101d] p-1">
                {([["timing", tr("app.lab.timing", s.language), Waves], ["spectrum", tr("app.lab.spectrum", s.language), LineChart]] as const).map(([k, label, Icon]) => (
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
                <FolderTree className="h-5 w-5 text-amber-400" /> {tr("app.explorer.title", s.language)}
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                {tr("app.explorer.intro", s.language)}{" "}
                {explorerDir ? tr("app.explorer.jumped", s.language).replace("{0}", explorerDir) : ""}
                <button onClick={() => go("downloads")} className="text-cyan-300 underline">+ {tr("app.explorer.plan", s.language)}</button>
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
                <TerminalSquare className="h-5 w-5 text-emerald-400" /> {tr("app.terminal.title", s.language)}
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                {tr("app.term1", s.language)}{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">open heasarc.gsfc.nasa.gov</code>{" "}
                {tr("app.term2", s.language)}{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">auth tls</code>{" "}
                {tr("app.term3", s.language)}{" "}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">help</code>{" "}
                {tr("app.term4", s.language)}
              </p>
            </div>
            <FtpTerminal />
          </div>
        )}

        {tab === "volume" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <HardDrive className="h-5 w-5 text-orange-400" /> {tr("app.volume.title", s.language)}
              </h2>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                {tr("app.volume.intro", s.language)}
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
                  <Rocket className="h-5 w-5 text-orange-400" /> {tr("app.missions.title", s.language)}
                </h2>
                <p className="mt-1 text-[13px] text-slate-400">
                  {tr("app.missions.intro", s.language)}
                </p>
              </div>
              <button onClick={() => go("compare")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
                {tr("app.cta.compare", s.language)} →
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
                  <Radar className="h-5 w-5 text-lime-400" /> {tr("app.query.title", s.language)}
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                  {tr("app.query.intro", s.language)}
                </p>
              </div>
              <button onClick={() => go("tap")} className="rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] text-emerald-300">
                {tr("app.cta.tap", s.language)} →
              </button>
            </div>
            <CatalogQuery onShowOnMap={showOnMap} />
          </div>
        )}

        {tab === "access" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <KeyRound className="h-5 w-5 text-lime-400" /> {tr("app.access.title", s.language)}
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                {tr("app.access.intro", s.language)}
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
            seed={tapSeed}
            adqlSeed={adqlSeed}
            onInspect={(ra, dec, name) => {
              if (!Number.isFinite(ra) || !Number.isFinite(dec)) return;
              setFocus({ id: `tap-${ra.toFixed(5)}-${dec.toFixed(5)}`, name, ra, dec });
              go("sky");
            }}
            onRecordHistory={(entry) =>
              setProfile((p) => ({ ...p, tapHistory: [entry, ...p.tapHistory].slice(0, 50) }))
            }
            onClearHistory={() => setProfile((p) => ({ ...p, tapHistory: [] }))}
          />
        )}
        {tab === "downloads" && (
          <DownloadBuilder
            selected={profile.selectedDownloads}
            onChange={(next) => setProfile((p) => ({ ...p, selectedDownloads: next }))}
            plans={profile.downloadPlans}
            onSavePlan={(paths, label) =>
              setProfile((p) => ({
                ...p,
                downloadPlans: [
                  { id: `${Date.now()}`, label, paths, created: new Date().toISOString() },
                  ...p.downloadPlans,
                ].slice(0, 30),
              }))
            }
            onDeletePlan={(id) =>
              setProfile((p) => ({ ...p, downloadPlans: p.downloadPlans.filter((x) => x.id !== id) }))
            }
          />
        )}
        {tab === "tools" && <AstroTools />}
        {tab === "hips" && <HiPSSky colorBlind={s.colorBlindPalette} onShowOnMap={showOnMap} />}
        {tab === "compare" && <MissionCompare onOpenDir={openDirInExplorer} />}
        {tab === "planner" && <ObservationPlanner seed={planSeed} />}
        {tab === "crossmatch" && <CrossMatch onShowOnMap={showOnMap} />}
        {tab === "favorites" && (
          <FavoritesNotes
            profile={profile}
            onToggleFavorite={toggleFavorite}
            onSetNote={setNote}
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
        {tab === "links" && <LinkAudit />}
        {tab === "health" && <ServiceHealth />}
        {tab === "adql" && <AdqlBuilder columnSeed={columnSeed} onRun={(seed) => { setAdqlSeed(seed); go("tap"); }} />}
        {tab === "exercises" && (
          <Exercises
            onGoTool={go}
            onFocusSource={(id, name) => showOnMap(id, name)}
          />
        )}
        {tab === "session" && (
          <SessionExport
            profile={profile}
            onImport={(p) => { setProfile(p); setToast(tr("session.imported", s.language)); }}
            onMessage={(msg) => setToast(msg)}
          />
        )}
        {tab === "a11y" && <AccessibilityAudit settings={s} onShowHelp={() => setHelpOpen(true)} />}
        {tab === "obsid" && <ObsidGuide onAddDownload={addDownload} />}
        {tab === "fitscheck" && <FitsIntegrity />}
        {tab === "columns" && <ColumnDictionary onUseColumn={(column, table) => { setColumnSeed({ column, table, nonce: Date.now() }); go("adql"); }} />}
        {tab === "batch" && (
          <BatchPanel
            ids={batchIds}
            onRemove={(id) => setBatchIds((prev) => prev.filter((x) => x !== id))}
            onClear={() => setBatchIds([])}
            onRunAdql={(query, label) => {
              setAdqlSeed({ query, label, nonce: Date.now() });
              go("tap");
            }}
            onAddDownload={addDownload}
          />
        )}
        {tab === "xspec" && <XspecGuide onTryLab={() => { setLabTab("spectrum"); go("lab"); }} />}
        {tab === "dynspec" && <DynamicSpectrogram />}
        {tab === "workspaces" && <Workspaces profile={profile} onActivate={(p) => { setProfile(p); setToast(tr("workspaces.active", s.language)); }} />}
        {tab === "diagnostics" && <SelfDiagnostics />}
        {tab === "tapbridge" && <TapBridge onBatchFromTap={(ids) => setBatchIds(ids)} onGoBatch={() => go("batch")} />}
        {tab === "specfit" && <SpectrumFitPanel />}
        {tab === "timeline" && <ObservationTimeline onPlan={(ra, dec, name) => { setPlanSeed({ ra, dec, name, nonce: Date.now() }); go("planner"); }} />}
        {tab === "vhistory" && <VersionHistory profile={profile} onRestore={(p) => setProfile(p)} />}
        {tab === "adnav" && <AccessibleDataNav />}
        {tab === "dlsim" && <DownloadSimulator selected={profile.selectedDownloads} />}
        {tab === "edu" && <EducationPanel />}
        {tab === "catverify" && <CatalogVerify />}
        {tab === "trans" && <TransparencyHub allTabs={ALL_TABS.map((x) => x.id)} />}
        {tab === "deep" && <FitsDeepLab onCheckFits={() => go("fitscheck")} />}
        {tab === "field" && <FieldMode onQuickTab={go} />}
        {tab === "fitsbridge" && <FitsBridge onGoLab={(kind) => { setLabTab(kind); go("lab"); }} />}
        {tab === "timingadv" && <TimingAdvanced />}
        {tab === "specadv" && <SpectrumAdvanced />}
        {tab === "share" && <SharingAndSearch tabIds={ALL_TABS.map((x) => x.id)} onRunAdql={(query, label) => { setAdqlSeed({ query, label, nonce: Date.now() }); go("tap"); }} onGoTab={go} />}
        {tab === "dval" && <DocsAndValidation />}
        {tab === "cc" && <CacheAndControls onGoTab={go} />}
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
      {helpOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label={tr("a11y.shortcutHelp", s.language)}>
          <div className="w-full max-w-md rounded-lg border border-cyan-500/40 bg-[#0a101d] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-100">{tr("a11y.shortcuts", s.language)}</h3>
              <button onClick={() => setHelpOpen(false)} aria-label={tr("common.close", s.language)} className="rounded border border-slate-700 p-1 text-slate-300"><X className="h-4 w-4" /></button>
            </div>
            <ul className="space-y-2 font-mono text-[11px]">
              {[
                ["Ctrl/⌘ + K", tr("palette.placeholder", s.language).split("…")[0]],
                ["1 … 0", tr("a11y.shortcuts", s.language)],
                ["?", tr("a11y.shortcutHelp", s.language)],
                ["Tab / Shift+Tab", "Focus order"],
                ["Esc", tr("common.close", s.language)],
              ].map(([k, d]) => (
                <li key={k} className="flex items-center gap-3">
                  <kbd className="min-w-[110px] rounded border border-slate-700 bg-slate-900 px-2 py-1 text-cyan-300">{k}</kbd>
                  <span className="text-slate-400">{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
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

