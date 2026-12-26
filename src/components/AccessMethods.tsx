import { useT } from "../lib/i18n";
import { useState } from "react";
import {
  Terminal,
  Globe,
  Code2,
  Search,
  Copy,
  Check,
  KeyRound,
  FileDown,
  Database,
  ShieldCheck,
} from "lucide-react";

interface Method {
  id: string;
  icon: typeof Terminal;
  title: string;
  subtitle: string;
  color: string;
  description: string;
  code: string;
  lang: string;
  steps: string[];
}

const METHODS: Method[] = [
  {
    id: "ftp",
    icon: Terminal,
    title: "FTPS (Şifreli FTP)",
    subtitle: "Port 21 · Explicit TLS · Pasif",
    color: "#22d3ee",
    description:
      "NASA HEASARC şifrelenmemiş FTP'yi 2019'da kapattı; güncel erişim yolu açık/passive FTPS'tir. Kullanıcı adı 'anonymous', şifre olarak e-posta adresiniz yeterli. FileZilla'da Sunucu: heasarc.gsfc.nasa.gov, Port: 21, Şifreleme: FTP over explicit TLS (AUTH TLS), Mod: Pasif seçin.",
    code: `# FileZilla / lftp / curl / wget ile FTPS

# 1) curl (ftp:// + --ftp-ssl zorunlu)
curl --ftp-ssl -u anonymous:sizin.eposta@ornek.com -O \\
  ftp://heasarc.gsfc.nasa.gov/fermi/README

# 2) wget (ftps:// şeması)
wget ftps://heasarc.gsfc.nasa.gov/fermi/README

# 3) lftp (etkileşimli)
lftp -u anonymous,sizin.eposta@ornek.com heasarc.gsfc.nasa.gov
lftp> set ftp:ssl-force true; set ftp:ssl-protect-data true
lftp> set ftp:passive-mode true
lftp> cd fermi/data/lat/photon && ls && get lat_photon_2025.fits.gz`,
    lang: "bash",
    steps: [
      "FTP istemcisinde Port 21 + Explicit FTPS (AUTH TLS) + Pasif mod seçin",
      "Kullanıcı adı: anonymous, şifre: e-posta adresiniz",
      "Kök dizin /FTP değil, doğrudan görev dizinleridir (fermi/, xte/ …)",
      "'cd <görev>/data' ile dizinlere girip FITS dosyalarını indirin",
    ],
  },
  {
    id: "https",
    icon: Globe,
    title: "HTTPS / Web",
    subtitle: "Tarayıcı ile gezinme",
    color: "#34d399",
    description:
      "FTP dizinleri HTTPS üzerinden de görüntülenebilir. Tarayıcıda dizin ağacında gezinebilir, dosyaları tek tıkla indirebilirsiniz. Bu paneldeki 'Gerçek FTP' bağlantıları bu yolla açılır.",
    code: `https://heasarc.gsfc.nasa.gov/FTP/
https://heasarc.gsfc.nasa.gov/FTP/fermi/data/
https://heasarc.gsfc.nasa.gov/FTP/xte/data/archive/

# wget ile toplu indirme:
wget -r -nd -np -A "*.fits.gz" \\
  https://heasarc.gsfc.nasa.gov/FTP/nustar/data/`,
    lang: "bash",
    steps: [
      "Tarayıcıda https://heasarc.gsfc.nasa.gov/FTP/ açın",
      "Görev dizinine tıklayarak alt klasörlere inin",
      "Dosyaya tıklayın — indirme başlar",
      "Toplu indirme için wget -r kullanın",
    ],
  },
  {
    id: "astroquery",
    icon: Code2,
    title: "astroquery (Python)",
    subtitle: "Programatik erişim",
    color: "#f59e0b",
    description:
      "Astropy'nin astroquery modülü, HEASARC kataloglarını Python'dan sorgulamanızı sağlar. Katalog tablolarını doğrudan pandas DataFrame'e dönüştürebilir, XAMIN ve SkyView servislerine de aynı arayüzden erişebilirsiniz.",
    code: `from astroquery.heasarc import Heasarc
from astropy.table import Table

# Katalog listele
heasarc = Heasarc()
tables = heasarc.list_tables()
print(tables[:10])

# Tablo sorgula (örn. Fermi LAT kaynakları)
result = heasarc.query(table="fermi3fgl", radius=1.0)
print(result)

# DataFrame'e çevir
df = result.to_pandas()
print(df.head())`,
    lang: "python",
    steps: [
      "'pip install astroquery astropy' ile kurun",
      "Heasarc().list_tables() ile 900+ kataloğu görün",
      "query() ile konuma/tabloya göre sorgulayın",
      "Sonucu pandas DataFrame olarak analiz edin",
    ],
  },
  {
    id: "xamin",
    icon: Search,
    title: "XAMIN / Browse",
    subtitle: "Görsel katalog arayüzü",
    color: "#f472b6",
    description:
      "HEASARC'ın birincil grafik portalı. Hedef adı yazarak tüm görevlerdeki gözlemleri tek seferde arayabilir, sonuçları filtreleyip tek tıkla tar.gz paketi oluşturabilirsiniz. 'D' kısayolu doğrudan indirme başlatır.",
    code: `# XAMIN web arayüzü
https://heasarc.gsfc.nasa.gov/xamin/

# Adım adım:
# 1. Hedef adı yazın (örn. "Crab Nebula")
# 2. Görev kataloglarını işaretleyin
# 3. "Start Search" → sonuç tablosu
# 4. İlgilendiğiniz gözlemleri seçin
# 5. "Retrieve" → otomatik tar.gz oluşturulur`,
    lang: "text",
    steps: [
      "heasarc.gsfc.nasa.gov/xamin adresini açın",
      "Hedef adı ve görevleri seçin",
      "Sonuçları tarih, sayaç hızı vb. ile filtreleyin",
      "Seçili gözlemleri tek tar.gz olarak indirin",
    ],
  },
  {
    id: "fits",
    icon: FileDown,
    title: "FITS Veri Analizi",
    subtitle: "HEASoft / XSPEC",
    color: "#fb923c",
    description:
      "İndirilen FITS dosyaları HEASoft paketiyle (ftools, xspec) analiz edilir. HEASARC, tüm görevler için kalibrasyon dosyalarını CALDB üzerinden sunar; yanıt matrisleri ve etkin alan dosyaları hazırdır.",
    code: `# HEASoft kurulumu
wget https://heasarc.gsfc.nasa.gov/FTP/software/heasoft/heasoft_v6.34.tar.gz
tar xzf heasoft_v6.34.tar.gz && cd heasoft && ./configure

# XSPEC ile spektral analiz
xspec
XSPEC> data 1:1 nu80001001001_spec.fits
XSPEC> model phabs*(powerlaw+gaussian)
XSPEC> fit`,
    lang: "bash",
    steps: [
      "HEASoft paketini /FTP/software altından indirin",
      "CALDB kalibrasyon dosyalarını ayarlayın",
      "ftools ile veri çıkarın (xselect, ximage)",
      "XSPEC ile spektral modelleme yapın",
    ],
  },
  {
    id: "vo",
    icon: Database,
    title: "Virtual Observatory",
    subtitle: "VO protokolleri",
    color: "#a3e635",
    description:
      "HEASARC katalogları, IVOA standartlarına uygun VO servisleri (TAP, SIAP, ConeSearch) üzerinden de sunulur. TOPCAT, Aladin gibi araçlarla doğrudan çapraz eşleştirme ve görselleştirme yapılabilir.",
    code: `# TAP (Table Access Protocol) sorgusu
https://heasarc.gsfc.nasa.gov/vo/tap

# TOPCAT ile:
# 1. VO → TAP → heasarc.gsfc.nasa.gov/vo/tap
# 2. Tablo seçin (örn. heasarc_fermi3fgl)
# 3. ADQL sorgusu çalıştırın:
SELECT TOP 100 * FROM heasarc_fermi3fgl
WHERE CONTAINS(POSITION('ICRS',RA,DEC),
               CIRCLE('ICRS',83.63,22.01,1.0))=1`,
    lang: "sql",
    steps: [
      "TOPCAT/Aladin gibi VO istemcisi kullanın",
      "TAP uç noktasına bağlanın",
      "ADQL ile katalogları sorgulayın",
      "Sonuçları doğrudan görselleştirin",
    ],
  },
];

function MethodCard({ m }: { m: Method }) {
  const { t, lang } = useT();
  const m2 = lang === "en" ? (METHOD_EN[m.id] ?? m) : m;
  const [copied, setCopied] = useState(false);
  const Icon = m.icon;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(m2.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* yoksay */
    }
  };

  return (
    <article className="panel-lift flex flex-col rounded-lg border border-slate-800 bg-[#0a101d]">
      <div className="border-b border-slate-800 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md border" style={{ borderColor: m.color + "55", backgroundColor: m.color + "14" }}>
            <Icon className="h-5 w-5" style={{ color: m.color }} />
          </span>
          <div>
            <h3 className="font-display text-base font-bold text-slate-100">{m2.title}</h3>
            <p className="font-mono text-[10px] text-slate-500">{m2.subtitle}</p>
          </div>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-slate-400">{m2.description}</p>
      </div>

      <div className="relative flex-1 bg-[#05080f]">
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
          <span className="font-mono text-[10px] text-slate-500">{t("acc.example")} {m.lang}</span>
          <button
            onClick={copy}
            className="flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 hover:border-slate-500"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? t("acc.copied") : t("acc.copy")}
          </button>
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-emerald-200/90">{m2.code}</pre>
      </div>

      <ol className="space-y-1.5 border-t border-slate-800 p-4">
        {m2.steps.map((s, i) => (
          <li key={i} className="flex items-start gap-2 font-mono text-[11px] text-slate-400">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-slate-700 text-[9px] text-cyan-400">
              {i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </article>
  );
}


const METHOD_EN: Record<string, Omit<Method, "icon" | "color">> = {
  ftp: {
    id: "ftp", lang: "bash",
    title: "FTPS (Encrypted FTP)",
    subtitle: "Port 21 · Explicit TLS · Passive",
    description: "NASA HEASARC disabled unencrypted FTP in 2019; the current access method is explicit/passive FTPS. Username 'anonymous' and your email address as password. In FileZilla set Server: heasarc.gsfc.nasa.gov, Port: 21, Encryption: FTP over explicit TLS (AUTH TLS), Mode: Passive.",
    code: `# FTPS with FileZilla / lftp / curl / wget

# 1) curl (ftp:// + --ftp-ssl required)
curl --ftp-ssl -u anonymous:you@example.com -O \\
  ftp://heasarc.gsfc.nasa.gov/fermi/README

# 2) wget (ftps:// scheme)
wget ftps://heasarc.gsfc.nasa.gov/fermi/README

# 3) lftp (interactive)
lftp -u anonymous,you@example.com heasarc.gsfc.nasa.gov
lftp> set ftp:ssl-force true; set ftp:ssl-protect-data true
lftp> set ftp:passive-mode true
lftp> cd fermi/data/lat/photon && ls && get lat_photon_2025.fits.gz`,
    steps: [
      "Select Port 21 + Explicit FTPS (AUTH TLS) + Passive mode in your FTP client",
      "Username: anonymous, password: your email address",
      "The root is not /FTP but the mission directories directly (fermi/, xte/ …)",
      "Use 'cd <mission>/data' to enter directories and download FITS files",
    ],
  },
  https: {
    id: "https", lang: "bash",
    title: "HTTPS / Web",
    subtitle: "Browse in a web browser",
    description: "FTP directories can also be browsed over HTTPS. Navigate the directory tree in your browser and download files with a single click. The 'Real FTP' links in this panel open the HTTPS mirror (https://heasarc.gsfc.nasa.gov/FTP/).",
    code: `# Open the HTTPS mirror in a browser
https://heasarc.gsfc.nasa.gov/FTP/

# Recursive batch download (HTTPS)
wget -r -np -nH --cut-dirs=1 https://heasarc.gsfc.nasa.gov/FTP/fermi/`,
    steps: [
      "Open https://heasarc.gsfc.nasa.gov/FTP/ in your browser",
      "Click a mission directory to enter subfolders",
      "Click a file to start the download",
      "Use wget -r for bulk downloads",
    ],
  },
  astroquery: {
    id: "astroquery", lang: "python",
    title: "Python / astroquery",
    subtitle: "Programmatic access",
    description: "Astropy's astroquery module queries HEASARC catalogs from Python. Tables convert directly into pandas DataFrames; combine with XAMIN and SkyView services for reproducible workflows.",
    code: `from astroquery.heasarc import Heasarc
h = Heasarc()

# List catalogs
print(h.list_tables()[:10])

# Query a table (e.g. Fermi LAT sources)
t = h.query_object("Crab Nebula", catalog="fermilat")
# Convert to a pandas DataFrame
df = t.to_pandas()`,
    steps: [
      "List 900+ catalogs with Heasarc().list_tables()",
      "Query by position or table with query()",
    ],
  },
  xamin: {
    id: "xamin", lang: "text",
    title: "XAMIN Browse",
    subtitle: "Visual catalog interface",
    description: "HEASARC's primary graphical portal. Search observations across all missions by target name in one go, filter the results and create a single tar.gz bundle with one click.",
    code: `# XAMIN web interface
# Step by step:
# 1. Enter a target name (e.g. "Crab Nebula")
# 2. Select mission catalogs
# 3. "Start Search" -> result table
# 4. Select observations of interest
# 5. "Retrieve" -> automatic tar.gz creation`,
    steps: [
      "Open heasarc.gsfc.nasa.gov/xamin",
      "Enter the target name and choose missions",
      "Filter results by date, count rate, etc.",
      "Download selected observations as one tar.gz",
    ],
  },
  fits: {
    id: "fits", lang: "bash",
    title: "HEASoft / CALDB",
    subtitle: "Local analysis",
    description: "Downloaded FITS files are analyzed with the HEASoft suite (ftools, XSPEC). HEASARC provides calibration files for all missions through CALDB, including response matrices and effective areas.",
    code: `# Download HEASoft from /FTP/software and set up CALDB
export CALDB=/path/to/caldb
xselect   # extract light curves and spectra
xspec     # spectral modeling`,
    steps: [
      "Download HEASoft from /FTP/software",
      "Configure CALDB calibration files",
      "Extract data with ftools (xselect, ximage)",
      "Perform spectral modeling with XSPEC",
    ],
  },
  vo: {
    id: "vo", lang: "sql",
    title: "VO / TAP & ADQL",
    subtitle: "IVOA services",
    description: "HEASARC catalogs are also served through IVOA-compliant VO services (TAP, SIAP, ConeSearch). Use tools like TOPCAT and Aladin for cross-matching and visualization, or query directly from this panel.",
    code: `-- TAP / ADQL sample
SELECT TOP 20 name, ra, dec, exposure
FROM chanmaster
WHERE CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',83.633,22.014,0.5))=1`,
    steps: [
      "Use a VO client such as TOPCAT / Aladin",
      "Connect to the TAP endpoint",
      "Query catalogs with ADQL",
      "Visualize results directly",
    ],
  },
};
export default function AccessMethods() {
  const { t, lang } = useT();
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-amber-500/40 bg-amber-500/[0.08] p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-[12px] leading-relaxed text-amber-100/90">
            <strong className="text-amber-300">{t("ui.347c9cfe")}</strong> NASA HEASARC,
            {t("acc.faq1")}{" "}
            <strong>{t("ui.051928f0")}</strong> {t("ui.d7f6f63c")}<code className="font-mono">ftp://</code>{" "}
            {t("acc.faq2")}{" "}
            {lang === "en" ? <strong>Explicit FTPS (Port 21, Passive, user <code className="font-mono">anonymous</code>, password = email)</strong> : <strong>Explicit FTPS (Port 21, Pasif, kullanıcı <code className="font-mono">anonymous</code>, şifre e-posta)</strong>}{" "}
            <a
              href="https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline hover:text-cyan-200"
            >
              {t("acc.faq4")}
            </a>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <ShieldCheck className="h-5 w-5 text-emerald-400" />
        <p className="text-[12px] leading-relaxed text-slate-400">
          {t("ui.f9df536f")}<span className="text-slate-200">{t("ui.bdb2a687")}</span> {t("acc.open1")}
          {t("acc.open2")}
        </p>
        <span className="ml-auto flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300">
          <KeyRound className="h-3 w-3 text-amber-400" /> {t("ui.a9766228")}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {METHODS.map((m) => (
          <MethodCard key={m.id} m={m} />
        ))}
      </div>
    </div>
  );
}
