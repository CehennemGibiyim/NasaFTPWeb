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
    title: "Anonim FTP",
    subtitle: "Klasik dosya aktarımı",
    color: "#22d3ee",
    description:
      "Arşivin en doğrudan erişim yolu. Kullanıcı adı 'anonymous', şifre olarak e-posta adresiniz yeterli. Dizin yapısını biliyorsanız en hızlı yöntemdir; büyük veri setleri için tar.gz paketleri otomatik oluşturulur.",
    code: `ftp heasarc.gsfc.nasa.gov
# kullanıcı: anonymous
# şifre: sizin.eposta@ornek.com

ftp> cd fermi/data/lat/photon
ftp> ls
ftp> get lat_photon_2025.fits.gz
ftp> bye`,
    lang: "bash",
    steps: [
      "Terminalde 'ftp heasarc.gsfc.nasa.gov' yazın",
      "Kullanıcı adı: anonymous, şifre: e-posta adresiniz",
      "'cd <görev>/data' ile dizinlere girin",
      "'get <dosya>' ile FITS dosyalarını indirin",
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
  const [copied, setCopied] = useState(false);
  const Icon = m.icon;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(m.code);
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
            <h3 className="font-display text-base font-bold text-slate-100">{m.title}</h3>
            <p className="font-mono text-[10px] text-slate-500">{m.subtitle}</p>
          </div>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-slate-400">{m.description}</p>
      </div>

      <div className="relative flex-1 bg-[#05080f]">
        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5">
          <span className="font-mono text-[10px] text-slate-500">örnek · {m.lang}</span>
          <button
            onClick={copy}
            className="flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 hover:border-slate-500"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? "Kopyalandı" : "Kopyala"}
          </button>
        </div>
        <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-emerald-200/90">{m.code}</pre>
      </div>

      <ol className="space-y-1.5 border-t border-slate-800 p-4">
        {m.steps.map((s, i) => (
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

export default function AccessMethods() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <ShieldCheck className="h-5 w-5 text-emerald-400" />
        <p className="text-[12px] leading-relaxed text-slate-400">
          HEASARC arşivi tamamen <span className="text-slate-200">açık erişim</span> politikasıyla çalışır: kayıt gerekmez,
          tüm veriler kamu malıdır. Aşağıdaki 6 yöntemden ihtiyacınıza uygun olanı seçin.
        </p>
        <span className="ml-auto flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300">
          <KeyRound className="h-3 w-3 text-amber-400" /> Kayıt gerekmez · Anonim erişim
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {METHODS.map((m) => (
          <MethodCard key={m.id} m={m} />
        ))}
      </div>
    </div>
  );
}
