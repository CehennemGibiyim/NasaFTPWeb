import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, Sparkles } from "lucide-react";
import { tr, type Lang } from "../lib/i18n";

const STEPS = [
  {
    key: "dashboard",
    title: "1 · Kontrol Paneli ve Gerçek FTP Bağlantısı",
    body: "Üstteki 'Gerçek FTP'yi Aç düğmesi heasarc.gsfc.nasa.gov FTPS sunucusuna gider. Tarayıcılar FTP/FTPS açamaz; bu nedenle FileZilla / lftp / curl ile bağlanmak için FTPS Sihirbazı'nı kullanın. Şifresiz FTP 2019'da kapatıldı.",
    tip: "Port 21 · Explicit TLS (AUTH TLS) · Pasif · kullanıcı: anonymous · şifre: e-posta",
  },
  {
    key: "ftps",
    title: "2 · FTPS Bağlantı Sihirbazı",
    body: "Sunucu, port, dizin ve e-posta şifrenizi girin; FileZilla Site Yöneticisi XML'i, lfp/curl/wget komutları ve hata kodlarının çözümleri anında üretilsin.",
    tip: "530 / 534 / 425 / 550 hatalarının her biri için doğrudan çözüm var.",
  },
  {
    key: "tap",
    title: "3 · Canlı HEASARC TAP / ADQL",
    body: "Hazır ADQL sorgularından birini seçip çalıştırın: tarayıcı doğrudan NASA xamin/vo/tap/sync uç noktasına VOTable isteği gönderir. Ağ veya CORS engeli varsa yerel 71 kaynaklı katalog otomatik devreye girer.",
    tip: "Sorgularınızı Favoriler & Notlar sekmesine kaydedebilirsiniz.",
  },
  {
    key: "sky",
    title: "4 · Gökyüzü Haritası ve HiPS Katmanları",
    body: "Aitoff projeksiyonunda 71 gerçek X-ışını/gama kaynağını kategorilere göre inceleyin; Aladin Lite / HiPS sekmesinde RASS, Fermi-LAT ve DSS katmanlarını üst üste bindirin.",
    tip: "Ctrl/⌘+K ile herhangi bir kaynağı veya sekmeyi saniyeler içinde bulun.",
  },
  {
    key: "fits",
    title: "5 · Gerçek FITS → Laboratuvarlar",
    body: "FitsViewer'da bir .fits dosyası açın (veya örnek FITS üretin). Piksel verisi otomatik olarak Görüntü İşleme, 1B ışık eğrisi Zaman Laboratuvarı ve spektrum Spektrum Laboratuvarı ile paylaşılır.",
    tip: "Dosya yalnızca tarayıcınızda ayrıştırılır; hiçbir sunucuya yüklenmez.",
  },
];

export default function GuidedTour({
  lang,
  onSelect,
  onFinish,
}: {
  lang: Lang;
  onSelect: (id: string) => void;
  onFinish: () => void;
}) {
  const [step, setStep] = useState(0);
  const cur = STEPS[step];
  const done = step >= STEPS.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-cyan-500/40 bg-cyan-500/[0.07] p-4">
        <Sparkles className="h-6 w-6 text-cyan-400" />
        <div>
          <h2 className="font-display text-xl font-bold text-slate-100">{tr("tab.guide", lang)} · İlk 5 Dakika</h2>
          <p className="mt-0.5 text-[12px] text-slate-400">HEASARC FTP kontrol panelini 5 adımda keşfedin.</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${i === step ? "w-6 bg-cyan-400" : i < step ? "w-2 bg-emerald-400" : "w-2 bg-slate-700"}`}
            />
          ))}
        </div>
      </div>

      {!done ? (
        <div className="max-w-3xl rounded-lg border border-slate-800 bg-[#0a101d] p-6">
          <div className="font-mono text-[10px] uppercase tracking-wider text-cyan-400">Adım {step + 1} / {STEPS.length}</div>
          <h3 className="mt-2 font-display text-lg font-bold text-slate-100">{cur.title}</h3>
          <p className="mt-3 text-[13px] leading-relaxed text-slate-300">{cur.body}</p>
          <div className="mt-4 rounded border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2 font-mono text-[11px] text-amber-200">
            💡 {cur.tip}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              onClick={() => onSelect(cur.key)}
              className="inline-flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/15 px-3 py-1.5 font-mono text-[11px] text-cyan-200"
            >
              <Compass className="h-3.5 w-3.5" /> İlgili Sekmeye Git
            </button>
            <div className="ml-auto flex gap-2">
              <button
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-slate-300 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Geri
              </button>
              <button
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] text-emerald-300"
              >
                {step === STEPS.length - 1 ? "Turu Bitir" : "İleri"} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl rounded-lg border border-emerald-500/40 bg-emerald-500/[0.08] p-6 text-center">
          <Check className="mx-auto h-8 w-8 text-emerald-400" />
          <h3 className="mt-3 font-display text-lg font-bold text-slate-100">Tur tamamlandı!</h3>
          <p className="mt-2 text-[12px] text-slate-400">
            Artık Ctrl/⌘+K komut paletini, 1–0 sekme kısayollarını ve Favoriler sekmesindeki JSON yedeklemeyi kullanabilirsiniz.
          </p>
          <button onClick={onFinish} className="mt-4 rounded border border-cyan-500/50 bg-cyan-500/15 px-4 py-2 font-mono text-[11px] text-cyan-200">
            Panele Dön
          </button>
        </div>
      )}
    </div>
  );
}
