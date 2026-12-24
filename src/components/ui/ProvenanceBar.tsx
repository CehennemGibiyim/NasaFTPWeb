import { ExternalLink } from "lucide-react";
import { DataBadge } from "./Bits";

const INFO: Record<string, { kind: "real" | "sim" | "model"; src: string; url: string }> = {
  dashboard: { kind: "real", src: "NASA HEASARC FTP dizin listesi (72 görev dizini)", url: "https://heasarc.gsfc.nasa.gov/FTP/" },
  sky: { kind: "real", src: "HEASARC Browse / 1RXS / 4U / Fermi-LAT J2000 katalogları", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  image: { kind: "model", src: "Sentetik FITS sahneleri + gerçek FITS yükleyici / işlem zinciri", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
  lab: { kind: "sim", src: "Fiziksel modele dayalı Monte Carlo zaman serisi ve tayf", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/" },
  explorer: { kind: "real", src: "HEASARC FTP dizin ağacının yerel yansısı + gerçek FTPS bağlantı bilgisi", url: "https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html" },
  terminal: { kind: "sim", src: "FTP/FTPS komut emülatörü (gerçek sunucuya bağlanmaz)", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
  volume: { kind: "model", src: "Görev başına yaklaşık arşiv hacmi tahminleri", url: "https://heasarc.gsfc.nasa.gov/docs/archive/overview.html" },
  missions: { kind: "real", src: "HEASARC görev meta verileri", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/missions.html" },
  query: { kind: "model", src: "Yerel örnek katalog üzerinde cone-search simülasyonu", url: "https://heasarc.gsfc.nasa.gov/xamin/" },
  access: { kind: "real", src: "NASA resmi FTPS / komut satırı / VO erişim kılavuzları", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
};

export default function ProvenanceBar({ tab }: { tab: string }) {
  const i = INFO[tab];
  if (!i) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded border border-slate-800/80 bg-[#070b14]/60 px-3 py-1.5 font-mono text-[9.5px] text-slate-500">
      <span className="uppercase tracking-wider text-slate-600">Veri kökeni</span>
      <DataBadge kind={i.kind} detail={i.src} />
      <span className="truncate">{i.src}</span>
      <a href={i.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300">
        Kaynak <ExternalLink className="h-2.5 w-2.5" />
      </a>
    </div>
  );
}
