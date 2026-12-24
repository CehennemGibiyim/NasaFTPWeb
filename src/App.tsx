import { useState } from "react";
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

type Tab = "dashboard" | "sky" | "image" | "lab" | "explorer" | "terminal" | "volume" | "missions" | "query" | "access";

const TABS: { id: Tab; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { id: "dashboard", label: "Kontrol Paneli", icon: LayoutDashboard, hint: "arşiv özeti" },
  { id: "sky", label: "Gökyüzü Haritası", icon: Orbit, hint: "gerçek kaynak kataloğu" },
  { id: "image", label: "Görüntü İşleme", icon: Clapperboard, hint: "FITS laboratuvarı" },
  { id: "lab", label: "Analiz Laboratuvarı", icon: FlaskConical, hint: "zamanlama · spektrum" },
  { id: "explorer", label: "Dosya Gezgini", icon: FolderTree, hint: "sanal FTP" },
  { id: "terminal", label: "FTP Terminali", icon: TerminalSquare, hint: "komut satırı" },
  { id: "volume", label: "Arşiv Hacmi", icon: HardDrive, hint: "62 TB" },
  { id: "missions", label: "Görevler", icon: Rocket, hint: "uydu kataloğu" },
  { id: "query", label: "Katalog Sorgusu", icon: Radar, hint: "cone search" },
  { id: "access", label: "Erişim", icon: KeyRound, hint: "6 yöntem" },
];

export default function App() {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [explorerDir, setExplorerDir] = useState<string | null>(null);
  const [focus, setFocus] = useState<SkyFocus | null>(null);
  const [querySeed, setQuerySeed] = useState(0);
  const [labTab, setLabTab] = useState<"timing" | "spectrum">("timing");

  const openDirInExplorer = (dir: string) => {
    const clean = dir.trim();
    setExplorerDir(clean);
    setQuerySeed((n) => n + 1);
    setTab("explorer");
  };

  const showOnMap = (id: string, name: string) => {
    setFocus({ id, name });
    setTab("sky");
  };

  return (
    <div className="min-h-screen bg-[#05080f] text-slate-200">
      <Starfield />
      <Header />

      {/* Sekme navigasyonu */}
      <div className="relative z-10 border-b border-slate-800 bg-[#070b14]/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] gap-0.5 overflow-x-auto px-3 sm:px-6">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`group relative flex shrink-0 flex-col items-start gap-0.5 px-3 py-2.5 transition-colors sm:px-4 ${
                  active ? "text-cyan-300" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2 font-display text-[13px] font-semibold">
                  <Icon className={`h-4 w-4 ${active ? "text-cyan-400" : "text-slate-500 group-hover:text-slate-300"}`} />
                  {t.label}
                </span>
                <span className={`pl-6 font-mono text-[9px] sm:pl-6 ${active ? "text-cyan-500/80" : "text-slate-600"}`}>{t.hint}</span>
                {active && <span className="absolute inset-x-2 bottom-0 h-0.5 bg-cyan-400" />}
              </button>
            );
          })}
        </div>
      </div>

      <main key={tab} className="rise relative z-10 mx-auto max-w-[1600px] px-4 py-5 sm:px-6">
        {tab === "dashboard" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Satellite className="h-5 w-5 text-cyan-400" />
                  HEASARC Arşiv Kontrol Paneli
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                  NASA Goddard Uzay Uçuş Merkezi'ndeki Yüksek Enerji Astrofizik Bilim Arşivi'nin FTP sunucusunun
                  interaktif arayüzü: 1970'lerden bugüne X-ışını ve gama ışını görevlerinin 62 TB'lık verisi,
                  900'den fazla katalog tablosu ve kalibrasyon arşivi tek panelde.
                </p>
              </div>
              <a
                href="ftp://heasarc.gsfc.nasa.gov/"
                title="NASA HEASARC FTP sunucusu · Port 21 · FTPS (Auth TLS) · kullanıcı: anonymous"
                className="rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 font-mono text-[11px] text-cyan-300 transition-colors hover:bg-cyan-500/20"
              >
                Gerçek FTP'yi Aç ↗
              </a>
            </div>
            <Dashboard onOpenSkyMap={() => setTab("sky")} onOpenVolume={() => setTab("volume")} onOpenDir={openDirInExplorer} />
          </div>
        )}

        {tab === "sky" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                  <Orbit className="h-5 w-5 text-cyan-400" /> Gerçek X-Işını Gökyüzü Haritası
                </h2>
                <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                  {SKYMAP_DESC}
                </p>
              </div>
              {focus && (
                <span className="rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-200">
                  Seçili: {focus.name}
                </span>
              )}
            </div>
            <SkyMap focus={focus} onOpenDir={openDirInExplorer} />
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
                uyguladığınız her adımı HISTORY satırları olarak kaydeder. Altta ayrıca kendi <span className="text-slate-200">.fits</span> dosyanızı
                yükleyip tarayıcıda ayrıştırabileceğiniz bir görüntüleyici bulunur.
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
                gereken iki temel araç. Her ikisi de tarayıcıda gerçek zamanlı hesaplama yapar; girdi verisi
                sentetik olarak üretilir, analiz yöntemleri gerçektir.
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
                Çift tıklayarak dizinlere girin, arama kutusuyla tüm arşivde tarama yapın.
              </p>
            </div>
            <FileExplorer key={`${explorerDir ?? "root"}-${querySeed}`} initialPath={explorerDir ? [explorerDir] : []} />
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
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <Rocket className="h-5 w-5 text-orange-400" /> Görev Kataloğu
              </h2>
              <p className="mt-1 text-[13px] text-slate-400">
                Arşivdeki başlıca X-ışını ve gama ışını görevleri. Her karttan doğrudan FTP dizinine
                veya gerçek arşive geçebilirsiniz.
              </p>
            </div>
            <Missions onOpenDir={openDirInExplorer} />
          </div>
        )}

        {tab === "query" && (
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-100">
                <Radar className="h-5 w-5 text-lime-400" /> Katalog Sorgusu (Cone Search)
              </h2>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-slate-400">
                HEASARC Browse'ün mantığı: bir konum ve yarıçap verin, arşivin katalog tablolarında açılan bir
                koniyle eşleşen gözlemleri alın. Sonuçlar TDAT (pipe-delimited) biçiminde önizlenir.
              </p>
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
      </main>

      <footer className="relative z-10 border-t border-slate-800 bg-[#070b14]/80">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 font-mono text-[10px] text-slate-500 sm:px-6">
          <span>HEASARC FTP Kontrol Paneli — eğitim amaçlı sanal arşiv arayüzü</span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Sunucu: heasarc.gsfc.nasa.gov (NASA GSFC)
          </span>
          <a href="https://heasarc.gsfc.nasa.gov/" target="_blank" rel="noreferrer" className="text-cyan-400 hover:text-cyan-300">
            heasarc.gsfc.nasa.gov ↗
          </a>
          <span className="ml-auto">Veri: NASA / ESA / JAXA / MPE açık arşivleri</span>
        </div>
      </footer>
    </div>
  );
}

const SKYMAP_DESC =
  `J2000 koordinatlarıyla 60+ gerçek X-ışını ve gama ışını kaynağı (4U, 1RXS, Chandra/XMM kaynak listeleri, Fermi-LAT, ` +
  `GRB arşivleri) Hammer-Aitoff projeksiyonunda çizilir. Samanyolu difüz bandı galaktik disk modelinden üretilir; ` +
  `Fermi baloncukları, Magellan Akıntısı/Önder Kol ve Loop I kabuğu gerçek sınırların yaklaşık aktarımıdır. ` +
  `Galaktik ⇄ dik koordinat, projeksiyon ve katman geçişleri ile kaynak filtreleri etkileşimli çalışır.`;
