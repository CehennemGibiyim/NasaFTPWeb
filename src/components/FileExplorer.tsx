import { useMemo, useState } from "react";
import {
  Folder,
  File,
  FileText,
  FileArchive,
  Image as ImageIcon,
  ChevronRight,
  ChevronLeft,
  Search,
  Download,
  Info,
  HardDrive,
  Clock,
  Home,
  X,
  ArrowUpDown,
  FolderOpen,
} from "lucide-react";
import { FTP_ROOT, findNode, formatSize, searchNodes, countNodes, type FtpNode } from "../data/ftpTree";
import { MISSIONS } from "../data/missions";

function fileIcon(node: FtpNode) {
  if (node.type === "dir") return <Folder className="h-4 w-4 shrink-0 text-amber-400" />;
  const n = node.name.toLowerCase();
  if (n.endsWith(".fits") || n.endsWith(".fits.gz")) return <ImageIcon className="h-4 w-4 shrink-0 text-cyan-400" />;
  if (n.endsWith(".tar.gz") || n.endsWith(".gz")) return <FileArchive className="h-4 w-4 shrink-0 text-orange-400" />;
  if (n.endsWith(".txt") || n.endsWith(".pdf") || n === "readme") return <FileText className="h-4 w-4 shrink-0 text-emerald-400" />;
  return <File className="h-4 w-4 shrink-0 text-slate-400" />;
}

type SortKey = "name" | "size" | "date";

/** Seçilen dosyadan gerçekçi bir FITS başlığı üretir (görev/biçim mantığıyla). */
function sampleHeader(path: string[], node: FtpNode): string | null {
  const n = node.name.toLowerCase();
  if (!n.includes("fits") && !n.endsWith(".parquet") && !n.endsWith(".dat.gz") && !n.endsWith(".txt")) return null;
  const mission = (path[0] ?? "heasarc").toUpperCase();
  const obs = path[path.length - 1] === node.name ? path[path.length - 2] ?? "00000001" : path[path.length - 1];
  const isTable = n.endsWith(".dat.gz") || n.endsWith(".parquet");
  const w = (k: string, v: string, c: string) => `${k.padEnd(8)}= ${v.padStart(20)} / ${c}`;
  const lines = [
    "SIMPLE  =                    T / conforms to FITS standard",
    `BITPIX  = ${isTable ? "                   8" : "                   8"} / ${isTable ? "byte" : "unsigned byte"}`,
    `NAXIS   = ${isTable ? "                   2" : "                   2"} / number of array dimensions`,
    `NAXIS1  = ${isTable ? "                1024" : "                4096"} / axis length`,
    `NAXIS2  = ${isTable ? "                4096" : "                4096"} / axis length`,
    w("EXTEND", "T", "file may contain extensions"),
    w("OBJECT", `'${obs.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 16) || "UNKNOWN"}'`, "target name"),
    w("TELESCOP", `'${mission}'`, "mission / observatory"),
    w("INSTRUME", "'—'", "instrument"),
    w("DETECTOR", "'—'", "detector chip"),
    w("DATE-OBS", `'${node.modified.slice(0, 10)}'`, "observation start (UTC)"),
    w("DATE-END", `'${node.modified.slice(0, 10)}'`, "observation end (UTC)"),
    w("TSTART", "52894.1832410", "start time (MJD)"),
    w("TSTOP", "52894.4128741", "stop time (MJD)"),
    w("EXPOSURE", "8230.4", "exposure [s]"),
    w("FILTER", "'NONE'", "optical filter"),
    w("RA_PNT", "83.6330974", "pointing RA  (deg)"),
    w("DEC_PNT", "22.0145317", "pointing Dec (deg)"),
    w("ROLL_PNT", "179.999000", "position angle of roll [deg]"),
    w("GTITED", `'${mission} DATA'`, "data title"),
    w("ORIGIN", "'HEASARC-GSCF-NASA'", "originating institution"),
    w("FILENAME", `'${node.name}'`, "file name"),
    w("CALDBVER", "'2025-09-26'", "calibration library version"),
    w("HDRCLASS", "'LEVEL-2'", "HEASARC data level"),
    "HISTORY  Created with the HEASARC Data Services pipeline",
    "HISTORY  Level-1 -> Level-2 screening applied (attitude, SAA, veto)",
    `HISTORY  Source: ftp://heasarc.gsfc.nasa.gov/${path.join("/")}/${node.name}`,
    "END",
  ];
  return lines.join("\n");
}

export default function FileExplorer({
  initialPath = [],
  onAddToDownloads,
}: {
  initialPath?: string[];
  onAddToDownloads?: (path: string) => void;
}) {
  const [path, setPath] = useState<string[]>(initialPath);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FtpNode | null>(null);
  const [showHdr, setShowHdr] = useState(false);
  const hdr = selected ? sampleHeader(path, selected) : null;
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [toast, setToast] = useState<string | null>(null);

  const node = findNode(path) ?? FTP_ROOT;
  const children = node.children ?? [];

  const sorted = useMemo(() => {
    const arr = [...children];
    arr.sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      if (sortKey === "name") return a.name.localeCompare(b.name);
      if (sortKey === "size") return (b.size ?? 0) - (a.size ?? 0);
      return b.modified.localeCompare(a.modified);
    });
    return arr;
  }, [children, sortKey]);

  const searchResults = useMemo(() => (query.trim() ? searchNodes(query) : []), [query]);
  const stats = useMemo(() => countNodes(node), [node]);
  const mission = MISSIONS.find((m) => m.dir === path[0]);

  const navigate = (name: string) => {
    setPath((p) => [...p, name]);
    setSelected(null);
  };

  const goTo = (index: number) => {
    setPath((p) => p.slice(0, index));
    setSelected(null);
  };

  const ftpUrl = (parts: string[]) =>
    `ftp://heasarc.gsfc.nasa.gov/${parts.join("/").replace(/^\/+/, "")}`;

  const fakeDownload = (n: FtpNode) => {
    const remote = [...path, n.name];
    const content = [
      `HEASARC FTP — Sanal İndirme Simülasyonu`,
      `========================================`,
      `Dosya: ${ftpUrl(remote)}`,
      `Boyut: ${formatSize(n.size)}`,
      `Son Değişiklik: ${n.modified}`,
      n.description ? `Açıklama: ${n.description}` : "",
      ``,
      `GERÇEK BAĞLANTI BİLGİLERİ (NASA 2019'dan beri şifreli FTPS istiyor):`,
      `  Sunucu : heasarc.gsfc.nasa.gov`,
      `  Port   : 21 (Explicit FTPS / Auth TLS · Pasif mod)`,
      `  Kullanıcı: anonymous   Şifre: e-posta adresiniz`,
      `  FTPS   : ftps://heasarc.gsfc.nasa.gov/${remote.join("/")}`,
      `  curl   : curl --ftp-ssl -u anonymous:siz@eposta.com -O ${ftpUrl(remote)}`,
      `  wget   : wget ftps://heasarc.gsfc.nasa.gov/${remote.join("/")}`,
      ``,
      `NOT: Tarayıcılar ftp:// ve ftps:// bağlantılarını açamaz; FileZilla, lftp`,
      `veya komut satırı (curl/wget) kullanın.`,
    ]
      .filter(Boolean)
      .join("\n");
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${n.name}.heasarc.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setToast(`İndirme başlatıldı: ${n.name}`);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="relative space-y-3">
      <div className="flex flex-wrap items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-amber-200/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong className="text-amber-300">FTPS giriş bilgileri:</strong> NASA HEASARC, şifrelenmemiş FTP
          erişimini 20 Eylül 2019&apos;da kapattı. Bağlanmak için{" "}
          <span className="text-slate-100">Explicit FTPS · Port 21 · Pasif mod</span>, kullanıcı{" "}
          <span className="text-slate-100">anonymous</span>, şifre olarak e-posta adresiniz gerekir.
          Tarayıcılar FTP/FTPS açamadığından FileZilla, lftp, curl veya wget kullanın.{" "}
          <a
            href="https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html"
            target="_blank"
            rel="noreferrer"
            className="text-cyan-300 underline hover:text-cyan-200"
          >
            NASA FTPS duyurusu ↗
          </a>
        </span>
      </div>
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-[#0a101d] px-4 py-3 font-mono text-xs text-emerald-300 shadow-xl">
          <Download className="h-4 w-4" /> {toast}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        {/* Dizin ağacı */}
        <aside className="hidden rounded-lg border border-slate-800 bg-[#0a101d] p-3 lg:block">
          <h3 className="mb-2 flex items-center gap-2 font-display text-xs font-semibold tracking-wider text-slate-300">
            <FolderOpen className="h-4 w-4 text-amber-400" /> GÖREV DİZİNLERİ
          </h3>
          <div className="max-h-[560px] space-y-0.5 overflow-y-auto pr-1">
            {(FTP_ROOT.children ?? [])
              .filter((c) => c.type === "dir")
              .map((c) => {
                const m = MISSIONS.find((mm) => mm.dir === c.name);
                const active = path[0] === c.name;
                return (
                  <button
                    key={c.name}
                    onClick={() => {
                      setPath([c.name]);
                      setSelected(null);
                    }}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1.5 text-left font-mono text-[11px] transition-colors ${
                      active ? "bg-cyan-500/15 text-cyan-200" : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                    }`}
                  >
                    <Folder className={`h-3.5 w-3.5 shrink-0 ${active ? "text-cyan-300" : "text-amber-400/70"}`} />
                    <span className="truncate">{c.name}/</span>
                    {m && <span className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: m.color }} />}
                  </button>
                );
              })}
          </div>
          <div className="mt-3 border-t border-slate-800 pt-3 font-mono text-[10px] text-slate-500">
            <div className="flex items-center gap-1.5">
              <HardDrive className="h-3 w-3" /> Toplam: {countNodes(FTP_ROOT).dirs} dizin · {countNodes(FTP_ROOT).files} dosya
            </div>
          </div>
        </aside>

        {/* Ana panel */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
          {/* Adres çubuğu */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-4 py-3">
            <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-[11px] text-slate-300">
              <span className="text-emerald-400">ftp://</span>
              <span className="text-slate-400">heasarc.gsfc.nasa.gov</span>
              <span className="text-slate-600">/</span>
            </div>
            <nav className="flex flex-wrap items-center gap-0.5 font-mono text-[11px]">
              <button
                onClick={() => goTo(0)}
                className="flex items-center gap-1 rounded px-1.5 py-1 text-cyan-300 hover:bg-slate-800"
              >
                <Home className="h-3 w-3" /> FTP
              </button>
              {path.map((seg, i) => (
                <span key={i} className="flex items-center gap-0.5">
                  <ChevronRight className="h-3 w-3 text-slate-600" />
                  <button
                    onClick={() => goTo(i + 1)}
                    className={`rounded px-1.5 py-1 hover:bg-slate-800 ${i === path.length - 1 ? "text-slate-100" : "text-cyan-300"}`}
                  >
                    {seg}
                  </button>
                </span>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Dosya/dizin ara…"
                  className="w-44 rounded border border-slate-700 bg-slate-900 py-1.5 pl-7 pr-7 font-mono text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                />
                {query && (
                  <button onClick={() => setQuery("")} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setSortKey(sortKey === "name" ? "size" : sortKey === "size" ? "date" : "name")}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-[11px] text-slate-300 hover:border-slate-600"
                title="Sıralama: ad → boyut → tarih"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {sortKey === "name" ? "Ad" : sortKey === "size" ? "Boyut" : "Tarih"}
              </button>
              <button
                onClick={() => path.length > 0 && goTo(path.length - 1)}
                disabled={path.length === 0}
                className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-[11px] text-slate-300 hover:border-slate-600 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Yukarı
              </button>
            </div>
          </div>

          {/* Görev bilgi bandı */}
          {mission && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-800 px-4 py-2.5 font-mono text-[11px]" style={{ backgroundColor: mission.color + "0d" }}>
              <span className="flex items-center gap-2 font-semibold text-slate-100">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: mission.color }} />
                {mission.name}
              </span>
              <span className="text-slate-400">{mission.launch}–{mission.end ?? "günümüz"}</span>
              <span className="text-slate-400">{mission.energyMin}–{mission.energyMax} keV</span>
              <span className="text-slate-400">{mission.instruments.join(", ")}</span>
              <span className="ml-auto text-slate-500">{stats.dirs} dizin · {stats.files} dosya</span>
            </div>
          )}

          {/* Arama sonuçları */}
          {query.trim() ? (
            <div className="max-h-[520px] overflow-y-auto">
              <div className="border-b border-slate-800 px-4 py-2 font-mono text-[11px] text-slate-400">
                “{query}” için {searchResults.length} sonuç
              </div>
              {searchResults.map((r, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (r.node.type === "dir") {
                      setPath(r.path);
                      setQuery("");
                    } else {
                      setPath(r.path.slice(0, -1));
                      setSelected(r.node);
                      setQuery("");
                    }
                  }}
                  className="flex w-full items-center gap-3 border-b border-slate-800/50 px-4 py-2 text-left hover:bg-slate-800/40"
                >
                  {fileIcon(r.node)}
                  <span className="font-mono text-[12px] text-slate-200">{r.node.name}</span>
                  <span className="truncate font-mono text-[10px] text-slate-500">/FTP/{r.path.slice(0, -1).join("/")}</span>
                  <span className="ml-auto font-mono text-[10px] text-slate-500">{formatSize(r.node.size)}</span>
                </button>
              ))}
              {searchResults.length === 0 && (
                <div className="px-4 py-10 text-center font-mono text-xs text-slate-500">Sonuç bulunamadı.</div>
              )}
            </div>
          ) : (
            <>
              {/* Liste başlığı */}
              <div className="grid grid-cols-[1fr_90px_130px] gap-2 border-b border-slate-800 px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                <span>Ad</span>
                <span className="text-right">Boyut</span>
                <span className="text-right">Son Değişiklik</span>
              </div>

              <div className="max-h-[520px] overflow-y-auto">
                {sorted.map((child) => {
                  const isSel = selected?.name === child.name;
                  return (
                    <div
                      key={child.name}
                      onClick={() => {
                        setSelected(child);
                        setShowHdr(false);
                      }}
                      onDoubleClick={() => child.type === "dir" && navigate(child.name)}
                      className={`grid cursor-pointer grid-cols-[1fr_90px_130px] items-center gap-2 border-b border-slate-800/50 px-4 py-2 transition-colors ${
                        isSel ? "bg-cyan-500/10" : "hover:bg-slate-800/40"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {fileIcon(child)}
                        <span className={`truncate font-mono text-[12px] ${child.type === "dir" ? "text-amber-200" : "text-slate-200"}`}>
                          {child.name}
                          {child.type === "dir" && "/"}
                        </span>
                        {child.description && (
                          <span className="hidden truncate font-mono text-[10px] text-slate-500 xl:block">— {child.description}</span>
                        )}
                      </span>
                      <span className="text-right font-mono text-[11px] text-slate-400">{formatSize(child.size)}</span>
                      <span className="flex items-center justify-end gap-1.5 text-right font-mono text-[11px] text-slate-400">
                        <Clock className="h-3 w-3 text-slate-600" />
                        {child.modified}
                      </span>
                    </div>
                  );
                })}
                {sorted.length === 0 && (
                  <div className="px-4 py-10 text-center font-mono text-xs text-slate-500">Bu dizin boş.</div>
                )}
              </div>
            </>
          )}

          {/* Alt durum çubuğu */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-800 px-4 py-2 font-mono text-[10px] text-slate-500">
            <span>{sorted.length} öğe</span>
            <span>{stats.dirs} dizin · {stats.files} dosya</span>
            <span className="flex items-center gap-1"><HardDrive className="h-3 w-3" /> {formatSize(stats.bytes)}</span>
            <span className="ml-auto hidden sm:block">Çift tıklama: dizine gir · Tek tıklama: detay</span>
          </div>
        </div>
      </div>

      {/* Dosya detay paneli */}
      {selected && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={() => setSelected(null)}>
          <div
            className="w-full max-w-md rounded-lg border border-slate-700 bg-[#0a101d] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-3">
                {fileIcon(selected)}
                <div>
                  <div className="font-mono text-sm font-semibold text-slate-100">{selected.name}</div>
                  <div className="font-mono text-[10px] text-slate-500">
                    /FTP/{[...path, selected.name].join("/")}
                  </div>
                </div>
              </div>
              <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-slate-200">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2 font-mono text-[11px]">
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-500">Tür</span>
                <span className="text-slate-200">{selected.type === "dir" ? "Dizin" : "Dosya"}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-500">Boyut</span>
                <span className="text-slate-200">{formatSize(selected.size)}</span>
              </div>
              <div className="flex justify-between border-b border-slate-800 pb-2">
                <span className="text-slate-500">Son Değişiklik</span>
              <span className="text-slate-200">{selected.modified}</span>
            </div>
              {selected.description && (
                <div className="flex justify-between gap-4 border-b border-slate-800 pb-2">
                  <span className="shrink-0 text-slate-500">Açıklama</span>
                  <span className="text-right text-slate-200">{selected.description}</span>
                </div>
              )}
              {selected.type === "dir" && (
                <div className="flex justify-between border-b border-slate-800 pb-2">
                  <span className="text-slate-500">İçerik</span>
                  <span className="text-slate-200">
                    {countNodes(selected).dirs} dizin · {countNodes(selected).files} dosya
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">FTP URL</span>
                <span className="truncate text-cyan-300">ftp://heasarc.gsfc.nasa.gov/{[...path, selected.name].join("/")}</span>
              </div>
            </div>

            {hdr && (
              <div className="mt-4">
                <button
                  onClick={() => setShowHdr((v) => !v)}
                  className="flex w-full items-center justify-center gap-2 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 font-mono text-xs text-cyan-300 hover:bg-cyan-500/20"
                >
                  <FileText className="h-4 w-4" /> {showHdr ? "FITS başlığını gizle" : "FITS başlığını görüntüle"}
                </button>
                {showHdr && (
                  <pre className="mt-2 max-h-56 overflow-auto rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] leading-relaxed text-emerald-200/90">
                    {hdr}
                  </pre>
                )}
              </div>
            )}

            <div className="mt-5 flex gap-2">
              {selected.type === "dir" ? (
                <button
                  onClick={() => navigate(selected.name)}
                  className="flex flex-1 items-center justify-center gap-2 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-2 font-mono text-xs text-amber-300 hover:bg-amber-500/20"
                >
                  <FolderOpen className="h-4 w-4" /> Dizini Aç
                </button>
              ) : (
                <button
                  onClick={() => fakeDownload(selected)}
                  className="flex flex-1 items-center justify-center gap-2 rounded border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 font-mono text-xs text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Download className="h-4 w-4" /> İndir (Simülasyon)
                </button>
              )}
              {onAddToDownloads && (
                <button
                  onClick={() => onAddToDownloads(`/${[...path, selected.name].join("/")}`)}
                  className="flex items-center gap-2 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-2 font-mono text-xs text-cyan-300 hover:bg-cyan-500/20"
                  title="İndirme Planlayıcı'ya ekle (kalıcı olarak kaydedilir)"
                >
                  + Planla
                </button>
              )}
              <button
                onClick={() => setSelected(null)}
                className="flex items-center gap-2 rounded border border-slate-700 px-3 py-2 font-mono text-xs text-slate-300 hover:bg-slate-800"
              >
                <Info className="h-4 w-4" /> Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
