import { Satellite, Radio, Server, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { tr, type Lang } from "../lib/i18n";

export default function Header({ language = "tr" }: { language?: Lang }) {
  const [now, setNow] = useState(new Date());
  const [rate, setRate] = useState(412);
  const [queue, setQueue] = useState(37);
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 18 }, () => 0.2 + Math.random() * 0.6));

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    const rateId = setInterval(() => {
      setRate((r) => Math.max(120, Math.min(940, r + (Math.random() - 0.5) * 90)));
      setQueue((q) => Math.max(4, Math.min(120, q + Math.round((Math.random() - 0.5) * 9))));
      setBars((b) => [...b.slice(1), Math.max(0.12, Math.min(1, b[b.length - 1] + (Math.random() - 0.5) * 0.34))]);
    }, 900);
    return () => {
      clearInterval(id);
      clearInterval(rateId);
    };
  }, []);

  const utc = now.toISOString().replace("T", " ").slice(0, 19);

  return (
    <header className="relative z-10 border-b border-slate-800 bg-[#070b14]/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10">
            <Satellite className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="font-display text-lg font-bold leading-tight tracking-wide text-slate-100">
              HEASARC <span className="text-cyan-400">FTP</span> KONTROL PANELİ
            </h1>
            <p className="font-mono text-[11px] text-slate-400">
              heasarc.gsfc.nasa.gov · NASA Goddard Uzay Uçuş Merkezi
            </p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span
            title="NASA HEASARC 2019'dan beri yalnızca TLS şifreli FTPS destekliyor (Port 21, pasif mod)"
            className="flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-emerald-300"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {tr("header.online", language)}
          </span>
          <span
            title="Anonim giriş: kullanıcı anonymous, şifre e-posta adresiniz"
            className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800/60 px-2 py-1 text-slate-300"
          >
            <Server className="h-3 w-3 text-slate-400" />
            anonymous@heasarc.gsfc.nasa.gov
          </span>
          <span className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800/60 px-2 py-1 text-slate-300">
            <Clock className="h-3 w-3 text-slate-400" />
            {utc} UTC
          </span>
          <span className="hidden items-center gap-1.5 rounded border border-slate-700 bg-slate-800/60 px-2 py-1 text-slate-300 md:flex">
            <Radio className="h-3 w-3 text-amber-400" />
            {tr("header.passive", language)}
          </span>
          <span className="flex items-center gap-2 rounded border border-slate-700 bg-slate-800/60 px-2 py-1 text-slate-300">
            <span className="flex items-baseline gap-1">
              <span className="font-display text-sm font-bold text-cyan-300">{rate.toFixed(0)}</span>
              <span className="text-[9px] text-slate-500">MB/s</span>
            </span>
            <span className="flex h-4 items-end gap-[2px]">
              {bars.map((b, i) => (
                <span
                  key={i}
                  className="w-[3px] rounded-sm bg-gradient-to-t from-cyan-500/40 to-cyan-300 transition-all duration-700"
                  style={{ height: `${b * 100}%`, opacity: 0.35 + b * 0.65 }}
                />
              ))}
            </span>
            <span className="hidden text-[10px] text-slate-500 lg:inline">kuyruk {queue}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
