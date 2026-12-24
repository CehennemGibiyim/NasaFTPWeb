import { useEffect, useMemo, useRef, useState } from "react";
import { CornerDownLeft, Search, Terminal } from "lucide-react";
import { SKY_SOURCES } from "../data/skyCatalog";
import { useT } from "../lib/i18n";

export interface PaletteTab {
  id: string;
  label: string;
  shortcut: string;
}

export default function CommandPalette({
  tabs,
  onSelectTab,
  onSelectSource,
  onCommand,
  onClose,
}: {
  tabs: PaletteTab[];
  onSelectTab: (id: string) => void;
  onSelectSource: (id: string, name: string) => void;
  onCommand: (cmd: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const { t, lang } = useT();
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const items = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out: { key: string; group: string; title: string; sub: string; run: () => void }[] = [];
    tabs.forEach((tb) => {
      if (!s || tb.label.toLowerCase().includes(s) || tb.id.includes(s)) {
        out.push({ key: `tab:${tb.id}`, group: t("palette.tabs"), title: tb.label, sub: tb.shortcut, run: () => onSelectTab(tb.id) });
      }
    });
    SKY_SOURCES.forEach((src) => {
      if (s && (src.name.toLowerCase().includes(s) || src.id.toLowerCase().includes(s))) {
        out.push({ key: `src:${src.id}`, group: t("palette.sources"), title: src.name, sub: `${src.cat.toUpperCase()} · RA ${src.ra.toFixed(2)}° Dec ${src.dec.toFixed(2)}°`, run: () => onSelectSource(src.id, src.name) });
      }
    });
    [
      { cmd: "ftps", title: lang === "en" ? "Open FTPS Connection Wizard" : "FTPS Bağlantı Sihirbazını aç", sub: "Port 21 · Explicit TLS · Pasif" },
      { cmd: "curl", title: lang === "en" ? "Copy curl FTPS command" : "curl FTPS komutunu kopyala", sub: "curl --ftp-ssl -u anonymous:email ..." },
      { cmd: "wget", title: lang === "en" ? "Copy wget ftps:// command" : "wget ftps:// komutunu kopyala", sub: "wget ftps://heasarc.gsfc.nasa.gov/..." },
      { cmd: "lftp", title: lang === "en" ? "Copy lftp session commands" : "lftp oturum komutlarını kopyala", sub: "set ftp:ssl-force true; passive" },
      { cmd: "tour", title: lang === "en" ? "Start First 5 Minutes tour" : "İlk 5 Dakika rehberli turunu başlat", sub: "Adım adım tanıtım" },
      { cmd: "theme:cb", title: lang === "en" ? "Toggle colorblind-friendly palette" : "Renk körü dostu paleti aç/kapat", sub: "Erişilebilirlik" },
      { cmd: "theme:motion", title: lang === "en" ? "Toggle reduced motion" : "Azaltılmış hareketi aç/kapat", sub: "Erişilebilirlik" },
      { cmd: "lang", title: lang === "en" ? "Switch TR / EN language" : "TR / EN dilini değiştir", sub: "Arayüz dili" },
    ].forEach((c) => {
      if (!s || c.title.toLowerCase().includes(s) || c.cmd.includes(s)) {
        out.push({ key: `cmd:${c.cmd}`, group: t("palette.commands"), title: c.title, sub: c.sub, run: () => onCommand(c.cmd) });
      }
    });
    return out.slice(0, 40);
  }, [q, t, tabs, onSelectTab, onSelectSource, onCommand]);

  useEffect(() => setIdx(0), [q]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[min(640px,92vw)] overflow-hidden rounded-xl border border-cyan-500/40 bg-[#080e1a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-cyan-400" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(items.length - 1, i + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
              else if (e.key === "Enter" && items[idx]) { items[idx].run(); onClose(); }
              else if (e.key === "Escape") onClose();
            }}
            placeholder={t("palette.placeholder")}
            className="flex-1 bg-transparent font-mono text-[13px] text-slate-100 outline-none placeholder:text-slate-600"
          />
          <kbd className="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">ESC</kbd>
        </div>
        <div className="max-h-[380px] overflow-y-auto p-2">
          {items.length === 0 && <p className="p-4 font-mono text-[11px] text-slate-500">Eşleşme bulunamadı.</p>}
          {items.map((it, i) => (
            <button
              key={it.key}
              onMouseEnter={() => setIdx(i)}
              onClick={() => { it.run(); onClose(); }}
              className={`flex w-full items-center gap-3 rounded px-3 py-2 text-left font-mono text-[11.5px] ${
                i === idx ? "bg-cyan-500/15 text-cyan-100" : "text-slate-300 hover:bg-slate-800/50"
              }`}
            >
              <span className="w-16 shrink-0 text-[9px] uppercase tracking-wider text-slate-500">{it.group}</span>
              <span className="min-w-0 flex-1 truncate">{it.title}</span>
              <span className="hidden max-w-[200px] truncate text-[9.5px] text-slate-500 sm:block">{it.sub}</span>
              {i === idx && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-cyan-400" />}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-slate-800 px-4 py-2 font-mono text-[9.5px] text-slate-600">
          <Terminal className="h-3 w-3" /> {t("palette.hint")}
        </div>
      </div>
    </div>
  );
}
