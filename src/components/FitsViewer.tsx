import { useEffect, useRef, useState } from "react";
import { Upload, FileWarning, ImageOff, Download, Info, Crosshair } from "lucide-react";
import { publishFits } from "../lib/fitsStore";
import { parseFitsTable, type FitsTableData } from "../lib/fitsTable";
import { DataBadge } from "./ui/Bits";

/* ------------------------------------------------------------------ */
/*  Minimal FITS ayrıştırıcı (2B görüntü, BITPIX 8/16/32/64/-32/-64)   */
/* ------------------------------------------------------------------ */

interface Card {
  key: string;
  value: string;
  comment: string;
}

export interface FitsImage {
  cards: Card[];
  header: Record<string, string>;
  nx: number;
  ny: number;
  bitpix: number;
  data: Float32Array;
  wcs: { crval1: number; crval2: number; crpix1: number; crpix2: number; cd: [number, number, number, number]; has: boolean };
  stats: { min: number; max: number; mean: number; sigma: number; nan: number; p01: number; p99: number };
}

function percentile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor(q * (sorted.length - 1))))];
}

function parseFits(buf: ArrayBuffer): FitsImage {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  const dec = new TextDecoder("utf-8");
  const cards: Card[] = [];
  const header: Record<string, string> = {};
  let offset = 0;
  let ended = false;

  while (!ended && offset < bytes.length) {
    for (let i = 0; i < 36; i++) {
      const cs = offset + i * 80;
      if (cs + 80 > bytes.length) break;
      const card = dec.decode(bytes.subarray(cs, cs + 80));
      const key = card.slice(0, 8).trim();
      if (key === "END") {
        ended = true;
        break;
      }
      if (key === "" || key === "COMMENT" || key === "HISTORY") {
        cards.push({ key: key || "COMMENT", value: card.slice(8).trim(), comment: "" });
        continue;
      }
      let value = "";
      let comment = "";
      const valStart = card[8] === "=" ? 10 : 8;
      if (card[valStart] === "'") {
        let endq = card.indexOf("'", valStart + 1);
        while (endq > 0 && card[endq + 1] === "'") endq = card.indexOf("'", endq + 2);
        value = card.slice(valStart + 1, endq < 0 ? undefined : endq).trim();
        comment = card.slice((endq < 0 ? 80 : endq) + 1).replace(/^\s*\/\s*/, "").trim();
      } else {
        const slash = card.indexOf("/", valStart);
        value = (slash >= 0 ? card.slice(valStart, slash) : card.slice(valStart)).trim();
        comment = slash >= 0 ? card.slice(slash + 1).trim() : "";
      }
      cards.push({ key, value, comment });
      header[key] = value;
    }
    offset += 2880;
  }

  if (!ended) throw new Error("Geçerli bir FITS başlığı bulunamadı (END kartı yok).");

  const bitpix = parseInt(header.BITPIX ?? "8", 10);
  const naxis = parseInt(header.NAXIS ?? "0", 10);
  const nx = parseInt(header.NAXIS1 ?? "0", 10);
  const ny = naxis >= 2 ? parseInt(header.NAXIS2 ?? "0", 10) : 0;
  if (naxis < 2 || !(nx > 0) || !(ny > 0)) throw new Error("Dosya 2B görüntü içermiyor (NAXIS1/NAXIS2 yok). Tablo HDU'ları bu görüntüleyicide desteklenmiyor.");

  const n = nx * ny;
  const bpe = Math.abs(bitpix) / 8;
  if (![8, 16, 32, 64].includes(Math.abs(bitpix)) || bpe === 0) throw new Error(`Desteklenmeyen BITPIX=${bitpix}.`);
  if (offset + n * bpe > bytes.length) throw new Error("Dosya beklenenden kısa: görüntü verisi eksik.");
  if (n > 16_000_000) throw new Error("Görüntü çok büyük (>16 megapiksel); bu görüntüleyici için sınırı aşıyor.");

  const bscale = parseFloat(header.BSCALE ?? "1");
  const bzero = parseFloat(header.BZERO ?? "0");
  const blank = header.BLANK !== undefined ? parseFloat(header.BLANK) : undefined;
  const data = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    let v: number;
    switch (bitpix) {
      case 8: v = bytes[offset + i]; break;
      case 16: v = dv.getInt16(offset + i * 2); break;
      case 32: v = dv.getInt32(offset + i * 4); break;
      case 64: v = Number(dv.getBigInt64(offset + i * 8)); break;
      case -32: v = dv.getFloat32(offset + i * 4); break;
      case -64: v = dv.getFloat64(offset + i * 8); break;
      default: v = NaN;
    }
    data[i] = v === blank || !Number.isFinite(v) ? NaN : v * bscale + bzero;
  }

  // istatistik (örnekleme)
  const stride = Math.max(1, Math.floor(n / 200_000));
  const sample: number[] = [];
  let sum = 0;
  let nan = 0;
  for (let i = 0; i < n; i++) {
    const v = data[i];
    if (!Number.isFinite(v)) { nan++; continue; }
    if (i % stride === 0) { sample.push(v); sum += v; }
  }
  if (sample.length === 0) throw new Error("Görüntüde geçerli (sonlu) piksel değeri yok.");
  const mean = sum / sample.length;
  let vs = 0;
  for (const v of sample) vs += (v - mean) * (v - mean);
  const sigma = Math.sqrt(vs / sample.length);
  sample.sort((a, b) => a - b);

  // WCS (yaklaşık; CD matrisi varsa onu kullan)
  const crval1 = parseFloat(header.CRVAL1 ?? "0");
  const crval2 = parseFloat(header.CRVAL2 ?? "0");
  const crpix1 = parseFloat(header.CRPIX1 ?? "0");
  const crpix2 = parseFloat(header.CRPIX2 ?? "0");
  const hasCd = header.CD1_1 !== undefined && header.CD2_2 !== undefined;
  const cdelt1 = parseFloat(header.CDELT1 ?? "0");
  const cdelt2 = parseFloat(header.CDELT2 ?? "0");
  const cd: [number, number, number, number] = hasCd
    ? [parseFloat(header.CD1_1), parseFloat(header.CD1_2 ?? "0"), parseFloat(header.CD2_1 ?? "0"), parseFloat(header.CD2_2)]
    : [cdelt1, 0, 0, cdelt2];
  const has = header.CRVAL1 !== undefined && header.CRVAL2 !== undefined && (hasCd || cdelt1 !== 0 || cdelt2 !== 0);

  return {
    cards, header, nx, ny, bitpix, data,
    wcs: { crval1, crval2, crpix1, crpix2, cd, has },
    stats: { min: sample[0], max: sample[sample.length - 1], mean, sigma, nan, p01: percentile(sample, 0.01), p99: percentile(sample, 0.995) },
  };
}

/** Piksel → dünya koordinatı (TAN yaklaşıklığı; küçük alanlarda güvenilir). */
function pixelToWorld(f: FitsImage, x: number, y: number): { ra: number; dec: number } | null {
  if (!f.wcs.has) return null;
  const i = x + 1 - f.wcs.crpix1;
  const j = y + 1 - f.wcs.crpix2;
  const dx = f.wcs.cd[0] * i + f.wcs.cd[1] * j;
  const dy = f.wcs.cd[2] * i + f.wcs.cd[3] * j;
  const cosd = Math.max(0.05, Math.cos((f.wcs.crval2 * Math.PI) / 180));
  let ra = f.wcs.crval1 + dx / cosd;
  ra = ((ra % 360) + 360) % 360;
  return { ra, dec: f.wcs.crval2 + dy };
}

/* ------------------------------------------------------------------ */
/*  Renklendirme                                                       */
/* ------------------------------------------------------------------ */

const PALETTES: Record<string, string[]> = {
  gri: ["#000000", "#3f4654", "#9aa6b8", "#ffffff"],
  chandra: ["#000000", "#3a2f6b", "#b06ab3", "#ffe9c9", "#ffffff"],
  inferno: ["#000004", "#420a68", "#932667", "#dd513a", "#fca50a", "#fcffa4"],
  viridis: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"],
  gokkusagi: ["#000020", "#1a1aff", "#00e0ff", "#20ff40", "#fff020", "#ff6000", "#ffffff"],
};

function samplePalette(stops: string[], t: number): [number, number, number] {
  const x = Math.max(0, Math.min(0.9999, t)) * (stops.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = [parseInt(stops[i].slice(1, 3), 16), parseInt(stops[i].slice(3, 5), 16), parseInt(stops[i].slice(5, 7), 16)];
  const b = [parseInt(stops[i + 1].slice(1, 3), 16), parseInt(stops[i + 1].slice(3, 5), 16), parseInt(stops[i + 1].slice(5, 7), 16)];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/* ------------------------------------------------------------------ */
/*  Örnek FITS üretici (test için indirilebilir)                       */
/* ------------------------------------------------------------------ */

function makeDemoFits(): ArrayBuffer {
  const nx = 180;
  const ny = 180;
  const cards: string[] = [];
  const add = (k: string, v: string, c: string) => cards.push(k.padEnd(8) + "= " + v.padStart(20) + " / " + c);
  add("SIMPLE", "T", "conforms to FITS standard");
  add("BITPIX", "-32", "32-bit IEEE floating point");
  add("NAXIS", "2", "two-dimensional image");
  add("NAXIS1", String(nx), "x axis length");
  add("NAXIS2", String(ny), "y axis length");
  add("EXTEND", "T", "extensions may be present");
  add("OBJECT", "'DEMO FIELD'", "target");
  add("TELESCOP", "'DEMO-SAT'", "simulated observation");
  add("INSTRUME", "'SYNTH-CAM'", "detector");
  add("DATE-OBS", "'2026-12-20T02:03:00'", "observation date (UTC)");
  add("EXPOSURE", "12000.0", "integration time [s]");
  add("BUNIT", "'count/s'", "pixel unit");
  add("CTYPE1", "'RA---TAN'", "gnomonic projection");
  add("CTYPE2", "'DEC--TAN'", "gnomonic projection");
  add("CRPIX1", String(nx / 2), "reference pixel x");
  add("CRPIX2", String(ny / 2), "reference pixel y");
  add("CRVAL1", "83.6330000", "reference RA [deg]");
  add("CRVAL2", "22.0140000", "reference Dec [deg]");
  add("CDELT1", "-1.000000e-04", "deg/pixel");
  add("CDELT2", "1.000000e-04", "deg/pixel");
  cards.push("HISTORY  Synthetic demo image generated in the browser");
  cards.push("END");
  const headerStr = cards.join("").padEnd(Math.ceil(cards.join("").length / 2880) * 2880, " ");
  const headerLen = headerStr.length;

  const n = nx * ny;
  const dataLen = Math.ceil((n * 4) / 2880) * 2880;
  const buf = new ArrayBuffer(headerLen + dataLen);
  const u8 = new Uint8Array(buf);
  for (let i = 0; i < headerLen; i++) u8[i] = headerStr.charCodeAt(i) & 0x7f;
  const dv = new DataView(buf);
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < ny; y++) {
    for (let x = 0; x < nx; x++) {
      const g = 2 + 1.5 * (x / nx) + 120 * Math.exp(-((x - 92) ** 2 + (y - 84) ** 2) / (2 * 7 * 7)) + 35 * Math.exp(-((x - 40) ** 2 + (y - 130) ** 2) / (2 * 4 * 4)) + 14 * Math.exp(-((x - 140) ** 2 + (y - 50) ** 2) / (2 * 3 * 3));
      const noise = Math.sqrt(g) * 0.9 * (rnd() + rnd() + rnd() + rnd() - 2);
      dv.setFloat32(headerLen + (y * nx + x) * 4, Math.max(0, g + noise), false);
    }
  }
  return buf;
}

/* ------------------------------------------------------------------ */
/*  Bileşen                                                            */
/* ------------------------------------------------------------------ */

export default function FitsViewer() {
  const [fits, setFits] = useState<FitsImage | null>(null);
  const [table, setTable] = useState<FitsTableData | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [palette, setPalette] = useState("gri");
  const [invert, setInvert] = useState(false);
  const [stretch, setStretch] = useState<"linear" | "log" | "sqrt" | "asinh">("asinh");
  const [lo, setLo] = useState(0.10);
  const [hi, setHi] = useState(0.98);
  const [showAllCards, setShowAllCards] = useState(false);
  const [hover, setHover] = useState<{ x: number; y: number; v: number; world: { ra: number; dec: number } | null } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<ImageData | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = (buf: ArrayBuffer, name: string) => {
    try {
      const f = parseFits(buf);
      setFits(f);
      setTable(null);
      setFileName(name);
      setError(null);
      setStretch(f.bitpix < 0 ? "asinh" : "log");
      setLo(0.10);
      setHi(0.98);
      setHover(null);
      setShowAllCards(false);
      publishFits({
        fileName: name,
        sizeBytes: buf.byteLength,
        header: f.header,
        nx: f.nx,
        ny: f.ny,
        bitpix: f.bitpix,
        data: f.data,
        loadedAt: Date.now(),
      });
    } catch (e) {
      // 2B görüntü değilse FITS ikili tablo (PHA/ARF/RMF/light curve) dene
      try {
        const tbl = parseFitsTable(buf);
        if (!tbl) throw e;
        setFits(null);
        setTable(tbl);
        setFileName(name);
        setError(null);
        setShowAllCards(false);
        publishFits({
          fileName: name,
          sizeBytes: buf.byteLength,
          header: tbl.header,
          nx: 0,
          ny: tbl.rows,
          bitpix: 0,
          data: new Float32Array(0),
          table: tbl,
          loadedAt: Date.now(),
        });
      } catch {
        setFits(null);
        setTable(null);
        publishFits(null);
        setError(e instanceof Error ? e.message : "FITS dosyası okunamadı.");
      }
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 80 * 1024 * 1024) {
      setError("Dosya 80 MB sınırını aşıyor. Küçük bir görüntü HDU'su seçin.");
      return;
    }
    load(await file.arrayBuffer(), file.name);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    await onFile(e.dataTransfer.files?.[0]);
  };

  const downloadDemo = () => {
    const buf = makeDemoFits();
    const blob = new Blob([buf], { type: "application/fits" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "heasarc_demo.fits";
    a.click();
    URL.revokeObjectURL(url);
    load(buf, "heasarc_demo.fits (örnek)");
  };

  /* --- render --- */
  useEffect(() => {
    if (!fits) return;
    const run = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const { nx, ny, data, stats } = fits;
      const scale = Math.max(1, Math.ceil(Math.max(nx, ny) / 1024));
      const dw = Math.ceil(nx / scale);
      const dh = Math.ceil(ny / scale);
      canvas.width = dw;
      canvas.height = dh;

      const loV = stats.p01 + lo * (stats.p99 - stats.p01 || 1);
      const hiV = stats.p01 + hi * (stats.p99 - stats.p01 || 1);
      const norm = (v: number) => {
        let t = (v - loV) / (hiV - loV || 1);
        if (stretch === "log") t = Math.log1p(40 * Math.max(0, t)) / Math.log1p(40);
        else if (stretch === "sqrt") t = Math.sqrt(Math.max(0, t));
        else if (stretch === "asinh") t = Math.asinh(15 * Math.max(0, t)) / Math.asinh(15);
        return Math.max(0, Math.min(1, t));
      };

      const img = ctx.createImageData(dw, dh);
      for (let y = 0; y < dh; y++) {
        for (let x = 0; x < dw; x++) {
          let sum = 0;
          let cnt = 0;
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) {
              const sx = Math.min(nx - 1, x * scale + dx);
              const sy = Math.min(ny - 1, y * scale + dy);
              const v = data[sy * nx + sx];
              if (Number.isFinite(v)) { sum += v; cnt++; }
            }
          }
          let t = cnt > 0 ? norm(sum / cnt) : 0;
          if (invert) t = 1 - t;
          const [r, g, b] = samplePalette(PALETTES[palette], t);
          const o = (y * dw + x) * 4;
          img.data[o] = r;
          img.data[o + 1] = g;
          img.data[o + 2] = b;
          img.data[o + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      imgRef.current = img;
    };
    run();
  }, [fits, palette, invert, stretch, lo, hi]);

  const onMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!fits || !canvasRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(fits.nx - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * fits.nx)));
    const y = Math.min(fits.ny - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * fits.ny)));
    setHover({ x, y, v: fits.data[y * fits.nx + x], world: pixelToWorld(fits, x, y) });
  };

  const visibleCards = fits ? (showAllCards ? fits.cards : fits.cards.filter((c) => ["SIMPLE", "BITPIX", "NAXIS", "NAXIS1", "NAXIS2", "BSCALE", "BZERO", "BLANK", "OBJECT", "TELESCOP", "INSTRUME", "DATE-OBS", "EXPOSURE", "BUNIT", "CTYPE1", "CRPIX1", "CRVAL1", "CDELT1", "CDELT2"].includes(c.key))) : [];

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => void onDrop(e)}
      className="rounded-lg border border-slate-800 bg-[#0a101d] p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
          <Upload className="h-4 w-4 text-pink-400" /> GERÇEK FITS DOSYASI YÜKLE
        </h3>
        <DataBadge kind="real" detail="Yüklenen dosya doğrudan tarayıcıda ayrıştırılır; Görüntü, Zaman ve Spektrum laboratuvarlarıyla paylaşılır" />
        <span className="font-mono text-[10px] text-slate-500">
          sürükle-bırak destekli · sunucuya gönderilmez · BITPIX 8/16/32/64/-32/-64, 2B görüntü
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 rounded border border-pink-500/50 bg-pink-500/10 px-3 py-1.5 font-mono text-[11px] text-pink-300 hover:bg-pink-500/20"
          >
            <Upload className="h-3.5 w-3.5" /> .fits dosyası seç
          </button>
          <button
            onClick={downloadDemo}
            className="flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-slate-300 hover:bg-slate-800"
            title="Tarayıcıda 180×180 örnek FITS üretir, indirir ve açar"
          >
            <Download className="h-3.5 w-3.5" /> örnek FITS üret & aç
          </button>
          <input ref={fileRef} type="file" accept=".fits,.fit,.fts,application/fits" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded border border-red-500/40 bg-red-500/10 p-3 font-mono text-[11px] text-red-300">
          <FileWarning className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {table && !fits ? (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[10.5px] text-slate-400">
            <span className="text-emerald-300">{table.xtension}{table.extension ? ` · ${table.extension}` : ""}</span>
            <span>{table.rows} satır × {table.columns.length} sütun</span>
            <span className="ml-auto text-cyan-300">Spektrum Laboratuvarı'na otomatik aktarıldı</span>
          </div>
          <div className="max-h-[430px] overflow-auto rounded border border-slate-700 bg-black">
            <table className="w-full border-collapse text-left font-mono text-[10px]">
              <thead className="sticky top-0 bg-[#0d1526] text-cyan-300">
                <tr>
                  <th className="border-b border-slate-800 px-3 py-2">#</th>
                  {table.columns.map((c) => (
                    <th key={c.name} className="border-b border-slate-800 px-3 py-2">{c.name}{c.unit ? ` [${c.unit}]` : ""}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {Array.from({ length: Math.min(table.rows, 40) }, (_, r) => (
                  <tr key={r} className="hover:bg-white/[0.03]">
                    <td className="px-3 py-1 text-slate-600">{r + 1}</td>
                    {table.columns.map((c) => (
                      <td key={c.name} className="px-3 py-1 text-slate-300">
                        {Number.isFinite(c.values[r]) ? (Math.abs(c.values[r]) >= 1e4 || (Math.abs(c.values[r]) < 0.001 && c.values[r] !== 0) ? c.values[r].toExponential(3) : c.values[r].toPrecision(6)) : "NaN"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] text-slate-500">
            PHA / ARF / RMF / ışık eğrisi ikili tabloları desteklenir (TFORM: B/I/J/K/E/D, TSCAL/TZERO).
            {table.rows > 40 && ` İlk 40 satır gösteriliyor (toplam ${table.rows}).`}
          </div>
        </div>
      ) : !fits ? (
        <div className="mt-3 flex flex-col items-center gap-2 rounded border border-dashed border-slate-700 px-4 py-10 text-center font-mono text-[11px] text-slate-500">
          <ImageOff className="h-7 w-7 text-slate-700" />
          Henüz dosya yüklenmedi. HEASARC FTP'den indirdiğiniz sıkıştırılmamış bir <span className="text-slate-300">.fits</span> görüntüsünü
          (ör. Chandra <span className="text-slate-300">*_img*.fits</span>, XMM <span className="text-slate-300">*_IMAGE*.fits</span>) seçin
          ya da örnek dosyayı üretin. <span className="text-slate-300">BINTABLE (PHA/ARF/RMF)</span> uzantıları da okunur.
          .fits.gz desteklenmez — önce <span className="text-slate-300">gunzip</span> yapın.
        </div>
      ) : (
        <div className="mt-3 grid gap-4 lg:grid-cols-[1fr_320px]">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-3 font-mono text-[10px] text-slate-400">
              <span className="text-slate-200">{fileName}</span>
              <span>{fits.nx}×{fits.ny} px</span>
              <span>BITPIX {fits.bitpix}</span>
              <span className="text-emerald-300">{fits.stats.nan.toLocaleString("tr-TR")} NaN piksel</span>
              <span className="ml-auto text-slate-500">min {fits.stats.min.toPrecision(5)} · max {fits.stats.max.toPrecision(5)}</span>
            </div>
            <div className="relative overflow-hidden rounded border border-slate-700 bg-black">
              <canvas
                ref={canvasRef}
                onMouseMove={onMove}
                onMouseLeave={() => setHover(null)}
                className="block w-full cursor-crosshair"
                style={{ maxHeight: 520, objectFit: "contain", imageRendering: "pixelated" }}
              />
              {hover && (
                <div className="pointer-events-none absolute bottom-2 left-2 rounded border border-slate-700 bg-[#05080f]/90 px-2 py-1.5 font-mono text-[10px] text-slate-200">
                  px({hover.x},{hover.y}) · değer {Number.isFinite(hover.v) ? hover.v.toPrecision(6) : "NaN"}
                  {hover.world && (
                    <> · α {hover.world.ra.toFixed(5)}° δ {hover.world.dec > 0 ? "+" : ""}{hover.world.dec.toFixed(5)}°</>
                  )}
                </div>
              )}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_200px]">
              <div className="flex flex-wrap items-end gap-2">
                {Object.keys(PALETTES).map((p) => (
                  <button
                    key={p}
                    onClick={() => setPalette(p)}
                    className={`overflow-hidden rounded border ${palette === p ? "border-cyan-500/70" : "border-slate-700 hover:border-slate-500"}`}
                  >
                    <span className="block h-3 w-14" style={{ background: `linear-gradient(90deg, ${PALETTES[p].join(",")})` }} />
                    <span className="block px-1 py-0.5 font-mono text-[9px] text-slate-400">{p}</span>
                  </button>
                ))}
                <button
                  onClick={() => setInvert((v) => !v)}
                  className={`rounded border px-2 py-1 font-mono text-[10px] ${invert ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300" : "border-slate-700 text-slate-400"}`}
                >
                  negatif
                </button>
                <select
                  value={stretch}
                  onChange={(e) => setStretch(e.target.value as typeof stretch)}
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300"
                >
                  <option value="linear">linear</option>
                  <option value="sqrt">sqrt</option>
                  <option value="log">log</option>
                  <option value="asinh">asinh</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block font-mono text-[10px] text-slate-500">
                  alt sınır {lo.toFixed(2)}
                  <input type="range" min={0} max={0.9} step={0.005} value={lo} onChange={(e) => setLo(Math.min(+e.target.value, hi - 0.01))} className="w-full accent-amber-400" />
                </label>
                <label className="block font-mono text-[10px] text-slate-500">
                  üst sınır {hi.toFixed(2)}
                  <input type="range" min={0.1} max={1} step={0.005} value={hi} onChange={(e) => setHi(Math.max(+e.target.value, lo + 0.01))} className="w-full accent-amber-400" />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px]">
              <div className="mb-2 flex items-center gap-1.5 text-slate-400">
                <Info className="h-3 w-3" /> istatistik
              </div>
              {[
                ["ortalama", fits.stats.mean.toPrecision(6)],
                ["σ (std)", fits.stats.sigma.toPrecision(6)],
                ["p1 – p99.5", `${fits.stats.p01.toPrecision(4)} – ${fits.stats.p99.toPrecision(4)}`],
                ["WCS", fits.wcs.has ? "var (yaklaşık TAN)" : "yok"],
                ["BUNIT", fits.header.BUNIT ?? "—"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 border-b border-slate-800/60 py-1 last:border-0">
                  <span className="text-slate-500">{k}</span>
                  <span className="text-right text-slate-200">{v}</span>
                </div>
              ))}
              {!fits.header.BUNIT && <span className="text-slate-600"> </span>}
            </div>

            <div className="rounded border border-slate-800 bg-[#05080f] p-3">
              <div className="mb-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span className="flex items-center gap-1.5"><Crosshair className="h-3 w-3" /> FITS başlığı ({fits.cards.length} kart)</span>
                <button onClick={() => setShowAllCards((v) => !v)} className="text-cyan-300 hover:text-cyan-200">
                  {showAllCards ? "özet" : "tümü"}
                </button>
              </div>
              <div className="max-h-72 overflow-auto font-mono text-[9.5px] leading-relaxed text-slate-300">
                {visibleCards.map((c, i) => (
                  <div key={i} className="flex gap-2 border-b border-slate-800/40 py-0.5">
                    <span className="w-16 shrink-0 text-cyan-400">{c.key}</span>
                    <span className="break-all text-emerald-200/90">{c.value}</span>
                    <span className="ml-auto hidden shrink-0 max-w-[110px] truncate text-slate-600 xl:block">{c.comment}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
