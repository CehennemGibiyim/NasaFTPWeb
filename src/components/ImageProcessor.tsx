import { useEffect, useMemo, useRef, useState } from "react";
import {
  Sliders,
  Wand2,
  ScanSearch,
  FileDown,
  Copy,
  Check,
  Layers3,
  Crosshair,
  FolderOpen,
  RotateCcw,
} from "lucide-react";
import { useBridgedFits } from "../lib/fitsStore";
import { publishDerived } from "../lib/derivedStore";
import { downloadFits } from "../lib/fitsWriter";
import { tr, useT } from "../lib/i18n";
import { DataBadge } from "./ui/Bits";

/* ------------------------------------------------------------------ */
/*  Gözleme dayalı sentetik FITS sahneleri                             */
/* ------------------------------------------------------------------ */

interface Preset {
  id: string;
  label: [string, string];
  mission: string;
  instr: string;
  ra: number;
  dec: number;
  cdelt: number; // derece/piksel
  exp: number; // ks
  date: string;
  file: string;
  bg: number;
  nFaint: number;
  seed: number;
  gauss: { x: number; y: number; a: number; s: number }[];
  shell?: { x: number; y: number; r: number; w: number; a: number };
  jet?: { x: number; y: number; len: number; ang: number; a: number }[];
  ridge?: boolean;
  note: [string, string];
}

const N = 460;

const PRESETS: Preset[] = [
  {
    id: "crab",
    label: ["Yengeç Nebulası — PWN + halkalar + jet", "Crab Nebula — PWN + rings + jet"],
    mission: "chandra",
    instr: "ACIS-I",
    ra: 83.633,
    dec: 22.014,
    cdelt: 18.5 / 3600,
    exp: 1500,
    date: "2000-02-27",
    file: "/FTP/chandra/data/acis/obsid_09546/acisf09546_img3.fits.gz",
    bg: 4,
    nFaint: 26,
    seed: 1054,
    gauss: [
      { x: 230, y: 230, a: 420, s: 7 },
      { x: 230, y: 230, a: 90, s: 22 },
      { x: 230, y: 230, a: 30, s: 46 },
    ],
    shell: { x: 230, y: 230, r: 120, w: 22, a: 16 },
    jet: [{ x: 230, y: 230, len: 120, ang: -1.15, a: 34 }],
    note: ["Chandra'nın ilk ışık-görme dönemi görüntülerinden: merkezî pulsar, iç halka, dış halka ve kutupsal jet.", "From Chandra's first-light observations: central pulsar, inner ring, outer ring and polar jet."],
  },
  {
    id: "casa",
    label: ["Cassiopeia A — genç Fe kabuklu SNR", "Cassiopeia A — young Fe-shell SNR"],
    mission: "chandra",
    instr: "ACIS-S",
    ra: 350.492,
    dec: 58.948,
    cdelt: 16.8 / 3600,
    exp: 1080,
    date: "2004-03-23",
    file: "/FTP/chandra/data/acis/obsid_06611/acisf06611_img3.fits.gz",
    bg: 3,
    nFaint: 14,
    seed: 1947,
    gauss: [{ x: 222, y: 210, a: 110, s: 14 }],
    shell: { x: 230, y: 232, r: 155, w: 34, a: 78 },
    note: ["Batı kenarında parlak Fe/Si zengin döküntüler; doğu kenarı ters şok ısıtması.", "Bright Fe/Si-rich ejecta on the western limb; reverse-shock heating on the eastern limb."],
  },
  {
    id: "m87",
    label: ["M87 — AGN çekirdek + 1,5 kpc jet", "M87 — AGN core + 1.5 kpc jet"],
    mission: "xmm",
    instr: "EPIC-pn",
    ra: 187.706,
    dec: 12.391,
    cdelt: 21 / 3600,
    exp: 640,
    date: "2005-02-24",
    file: "/FTP/xmm/data/epic/obs_0302160101/P0302160101_EPN_IMAGINGFULL.fits.gz",
    bg: 5,
    nFaint: 40,
    seed: 274,
    gauss: [
      { x: 230, y: 235, a: 620, s: 6 },
      { x: 230, y: 235, a: 120, s: 16 },
    ],
    jet: [{ x: 230, y: 235, len: 170, ang: 0.72, a: 55 }],
    note: ["Çekirdek düğümü, düğüm (H1) ve düzensiz jet yapısı; halkalar AGN faaliyeti geçmişini gösterir.", "Core knot, knot H1 and knotty jet structure; rings trace past AGN activity."],
  },
  {
    id: "gc",
    label: ["Galaktik Merkez — Sgr A* + yoğun kaynak alanı", "Galactic Center — Sgr A* + dense source field"],
    mission: "nustar",
    instr: "FPMA",
    ra: 266.417,
    dec: -28.936,
    cdelt: 12 / 3600,
    exp: 2200,
    date: "2013-09-29",
    file: "/FTP/nustar/data/fpmb/obs_90001232001/nu90001232001_img.fits.gz",
    bg: 12,
    nFaint: 120,
    seed: 41,
    gauss: [
      { x: 230, y: 230, a: 90, s: 5 },
      { x: 236, y: 226, a: 45, s: 4 },
    ],
    ridge: true,
    note: ["Kuzeydemir (Non-thermal) filamanları, 17 HMXB ve yüzlerce LMXB/altyazı kaynağı.", "Non-thermal filaments, 17 HMXBs and hundreds of LMXB / background sources."],
  },
  {
    id: "cygnus",
    label: ["Cygnus Loop — yaşlı kabuk SNR + ısıtma", "Cygnus Loop — old shell SNR + heating"],
    mission: "rosat",
    instr: "PSPC",
    ra: 311.5,
    dec: 30.7,
    cdelt: 34 / 3600,
    exp: 260,
    date: "1992-07-11",
    file: "/FTP/rosat/data/pspc/processed_data/rp600123_img.fits.gz",
    bg: 6,
    nFaint: 30,
    seed: 78,
    gauss: [{ x: 200, y: 250, a: 60, s: 10 }],
    shell: { x: 230, y: 235, r: 170, w: 46, a: 40 },
    note: ["Kuzeydoğu kenarında moleküler bulut etkileşimi; ince O VIII şeritleri.", "Molecular cloud interaction on the northeastern limb; thin O VIII filaments."],
  },
];

/* ------------------------------------------------------------------ */
/*  Yardımcılar: RNG, kolormap, istatistik                             */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tamsayı dizisini Float32Array'e sabit faktörle çevirir (filtre normalizasyonu). */
function scaleBy(src: Float32Array, k: number): Float32Array {
  const out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = src[i] * k;
  return out;
}

function hexToRgb(h: string): [number, number, number] {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

interface CMap {
  name: [string, string];
  stops: string[];
}

const COLORMAPS: Record<string, CMap> = {
  gray: { name: ["Gri · Chandra ters", "Gray · Chandra inverted"], stops: ["#000000", "#4a4a5e", "#b9c2d6", "#ffffff"] },
  rainbow: { name: ["Gökkuşağı · ROSAT", "Rainbow · ROSAT"], stops: ["#000020", "#1a1aff", "#00e0ff", "#20ff40", "#fff020", "#ff6000", "#ffffff"] },
  inferno: { name: ["Inferno", "Inferno"], stops: ["#000004", "#420a68", "#932667", "#dd513a", "#fca50a", "#fcffa4"] },
  viridis: { name: ["Viridis", "Viridis"], stops: ["#440154", "#3b528b", "#21918c", "#5ec962", "#fde725"] },
  heat: { name: ["Isı Haritası", "Heat map"], stops: ["#000000", "#5a0000", "#d1332e", "#ff9d2e", "#ffe97a", "#ffffff"] },
  div: { name: ["Mavi–Turuncu (residual)", "Blue–Orange (residual)"], stops: ["#1e3a8a", "#60a5fa", "#0b1220", "#fb923c", "#f97316"] },
};

function cmapSample(cmap: CMap, v: number): [number, number, number] {
  const x = Math.max(0, Math.min(0.9999, v)) * (cmap.stops.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = hexToRgb(cmap.stops[i]);
  const b = hexToRgb(cmap.stops[Math.min(cmap.stops.length - 1, i + 1)]);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/* ------------------------------------------------------------------ */
/*  Ham görüntü üretimi (FITS counts benzeri)                          */
/* ------------------------------------------------------------------ */

function buildCounts(p: Preset): Float32Array {
  const rnd = mulberry32(p.seed);
  const arr = new Float32Array(N * N);

  // dağınık arka plan + hafif gradyan
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const g = 1 + 0.25 * (x / N) + 0.15 * (y / N);
      arr[y * N + x] = p.bg * g;
    }
  }

  const addGauss = (cx: number, cy: number, a: number, s: number, stretch = 1, ang = 0) => {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rad = Math.max(3, s * 4);
    const x0 = Math.max(0, Math.floor(cx - rad));
    const x1 = Math.min(N - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad));
    const y1 = Math.min(N - 1, Math.ceil(cy + rad));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const u = (dx * ca + dy * sa) / s;
        const v = (-dx * sa + dy * ca) / (s * stretch);
        arr[y * N + x] += a * Math.exp(-0.5 * (u * u + v * v));
      }
    }
  };

  p.gauss.forEach((g) => addGauss(g.x, g.y, g.a, g.s));

  if (p.shell) {
    const { x: cx, y: cy, r, w, a } = p.shell;
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - cx, y - cy);
        const ring = Math.exp(-Math.pow((d - r) / w, 2));
        const az = Math.atan2(y - cy, x - cx);
        const asym = 0.55 + 0.65 * Math.pow(Math.max(0, Math.cos(az - 2.1)), 2) + 0.35 * Math.abs(Math.sin(3 * az));
        arr[y * N + x] += a * ring * asym;
      }
    }
  }

  p.jet?.forEach((j) => {
    const ca = Math.cos(j.ang);
    const sa = Math.sin(j.ang);
    for (let t = -0.15; t < 1; t += 0.004) {
      const dist = t * j.len;
      const cx = j.x + ca * dist;
      const cy = j.y + sa * dist;
      const width = 3 + Math.abs(t) * 9;
      const amp = j.a * (t < 0 ? 0.25 : Math.exp(-Math.abs(t) * 1.3)) * (0.75 + 0.5 * Math.abs(Math.sin(t * 9)));
      addGauss(cx, cy, amp, width, 0.45, j.ang);
    }
  });

  if (p.ridge) {
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = x - 230;
        const dy = y - 230;
        const band = Math.exp(-Math.pow(dy / 26, 2)) * (0.55 + 0.45 * Math.sin(dx * 0.05));
        arr[y * N + x] += 26 * Math.max(0, band) * (x > 150 && x < 330 ? 1 : 0.35);
      }
    }
  }

  // soluk nokta kaynakları (kataloğun alt limiti)
  for (let i = 0; i < p.nFaint; i++) {
    addGauss(rnd() * N, rnd() * N, 6 + rnd() * 40, 1.6 + rnd() * 1.1);
  }

  // Poisson benzeri gürültü + sıcak pikseller
  for (let i = 0; i < arr.length; i++) {
    const lam = Math.max(0.05, arr[i]);
    const u1 = rnd() || 1e-7;
    const u2 = rnd();
    const gauss = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    arr[i] = Math.max(0, lam + Math.sqrt(lam) * gauss);
  }
  const hot = Math.floor(40 + rnd() * 60);
  for (let i = 0; i < hot; i++) {
    const idx = Math.floor(rnd() * arr.length);
    arr[idx] += 60 + rnd() * 900;
  }
  return arr;
}

/* ------------------------------------------------------------------ */
/*  İşlem zinciri                                                      */
/* ------------------------------------------------------------------ */

type SmoothKind = "none" | "box3" | "gauss3" | "gauss5" | "median3";
type StretchKind = "linear" | "sqrt" | "log" | "asinh";

/** Normalise an arbitrary square/rectangular FITS pixel array onto an N×N working grid. */
function normaliseGrid(src: Float32Array, nx: number, ny: number): Float32Array {
  if (nx === N && ny === N) return src.slice();
  const out = new Float32Array(N * N);
  for (let y = 0; y < N; y++) {
    const sy = Math.min(ny - 1, Math.floor((y / N) * ny));
    for (let x = 0; x < N; x++) {
      const sx = Math.min(nx - 1, Math.floor((x / N) * nx));
      out[y * N + x] = src[sy * nx + sx] ?? NaN;
    }
  }
  return out;
}

function convolve(src: Float32Array, k: number[], ks: number): Float32Array {
  const out = new Float32Array(src.length);
  const half = Math.floor(ks / 2);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let sum = 0;
      for (let ky = -half; ky <= half; ky++) {
        const yy = Math.min(N - 1, Math.max(0, y + ky));
        for (let kx = -half; kx <= half; kx++) {
          const xx = Math.min(N - 1, Math.max(0, x + kx));
          sum += (Number.isFinite(src[yy * N + xx]) ? src[yy * N + xx] : 0) * k[(ky + half) * ks + (kx + half)];
        }
      }
      out[y * N + x] = sum;
    }
  }
  return out;
}

function median3(src: Float32Array): Float32Array {
  const out = new Float32Array(src.length);
  const buf = new Array<number>(9);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let i = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = Math.min(N - 1, Math.max(0, y + dy));
        for (let dx = -1; dx <= 1; dx++) {
          const xx = Math.min(N - 1, Math.max(0, x + dx));
          buf[i++] = src[yy * N + xx];
        }
      }
      const finite = buf.filter(Number.isFinite).sort((a, b) => a - b);
      out[y * N + x] = finite.length ? finite[Math.floor(finite.length / 2)] : 0;
    }
  }
  return out;
}

function binning(src: Float32Array, bin: number): Float32Array {
  if (bin <= 1) return src;
  const out = new Float32Array(src.length);
  for (let y = 0; y < N; y += bin) {
    for (let x = 0; x < N; x += bin) {
      let sum = 0;
      for (let dy = 0; dy < bin; dy++)
        for (let dx = 0; dx < bin; dx++) sum += Number.isFinite(src[Math.min(N - 1, y + dy) * N + Math.min(N - 1, x + dx)]) ? src[Math.min(N - 1, y + dy) * N + Math.min(N - 1, x + dx)] : 0;
      for (let dy = 0; dy < bin; dy++)
        for (let dx = 0; dx < bin; dx++) out[Math.min(N - 1, y + dy) * N + Math.min(N - 1, x + dx)] = sum / (bin * bin);
    }
  }
  return out;
}

function stats(a: Float32Array) {
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] < min) min = a[i];
    if (a[i] > max) max = a[i];
    sum += a[i];
  }
  const mean = sum / a.length;
  let vs = 0;
  for (let i = 0; i < a.length; i++) vs += Math.pow(a[i] - mean, 2);
  const sigma = Math.sqrt(vs / a.length);
  return { min, max, mean, sigma };
}

/* ------------------------------------------------------------------ */

export default function ImageProcessor() {
  const L = (p: string | [string, string]) => Array.isArray(p) ? p[lang === "tr" ? 0 : 1] : p;
  const { t, lang } = useT();
  const [presetId, setPresetId] = useState("crab");
  const [bin, setBin] = useState(1);
  const [smooth, setSmooth] = useState<SmoothKind>("median3");
  const [clipHot, setClipHot] = useState(true);
  const [bgSub, setBgSub] = useState<"none" | "mode">("mode");
  const [stretch, setStretch] = useState<StretchKind>("asinh");
  const [cmap, setCmap] = useState("gray");
  const [invert, setInvert] = useState(true);
  const [lo, setLo] = useState(0.02);
  const [hi, setHi] = useState(0.94);
  const [sigmaClip, setSigmaClip] = useState(0);
  const [showDetect, setShowDetect] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [wipe, setWipe] = useState(1);
  const [hover, setHover] = useState<{ x: number; y: number; v: number; snr: number; ra: number; dec: number } | null>(null);
  const [copied, setCopied] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const histRef = useRef<HTMLCanvasElement>(null);
  const rawRef = useRef<Float32Array | null>(null);
  const workRef = useRef<Float32Array | null>(null);

  const bridged = useBridgedFits();
  const basePreset = PRESETS.find((p) => p.id === presetId)!;
  // FitsViewer'dan yüklenen gerçek FITS görüntüsü bu laboratuvara aktarılır
  const preset = useMemo(() => {
    if (!bridged || presetId !== "__fits__") return basePreset;
    const crpix1 = parseFloat(bridged.header.CRPIX1 ?? String(bridged.nx / 2));
    const crpix2 = parseFloat(bridged.header.CRPIX2 ?? String(bridged.ny / 2));
    const cdelt = Math.abs(parseFloat(bridged.header.CDELT2 ?? bridged.header.CD2_2 ?? "0.000028")) || 0.000028;
    return {
      ...basePreset,
      id: "__fits__",
      label: bridged.fileName,
      mission: bridged.header.TELESCOP ?? "FITS",
      instr: bridged.header.INSTRUME ?? "CAMERA",
      ra: parseFloat(bridged.header.CRVAL1 ?? "0"),
      dec: parseFloat(bridged.header.CRVAL2 ?? "0"),
      cdelt,
      file: `/FITS/${bridged.fileName}`,
      bg: 0,
      nFaint: 0,
      seed: 0,
      gauss: [],
      note: tr("img.bridgedNote", lang).replace("{0}", String(bridged.nx)).replace("{1}", String(bridged.ny)).replace("{2}", String(bridged.bitpix)),
      _crpix: [crpix1, crpix2] as [number, number],
    };
  }, [bridged, basePreset, presetId]);

  const raw = useMemo(() => {
    if (presetId === "__fits__" && bridged) return normaliseGrid(bridged.data, bridged.nx, bridged.ny);
    return buildCounts(basePreset);
  }, [presetId, bridged, basePreset]);
  rawRef.current = raw;

  /* --- işleme zinciri --- */
  const work = useMemo(() => {
    let a: Float32Array = raw.slice();

    // sıcak piksel reddi: yerel medyanın çok üstündeki tek pikselleri değiştir
    if (clipHot) {
      const med = median3(a);
      const s0 = stats(med);
      const out = new Float32Array(a.length);
      for (let i = 0; i < a.length; i++) {
        out[i] = a[i] - med[i] > Math.max(6, 8 * s0.sigma) ? med[i] : a[i];
      }
      a = out;
    }

    a = binning(a, bin);

    if (smooth === "box3") a = scaleBy(convolve(a, [1, 1, 1, 1, 1, 1, 1, 1, 1], 3), 1 / 9);
    else if (smooth === "gauss3") a = scaleBy(convolve(a, [1, 2, 1, 2, 4, 2, 1, 2, 1], 3), 1 / 16);
    else if (smooth === "gauss5")
      a = scaleBy(
        convolve(a, [1, 4, 6, 4, 1, 4, 16, 24, 16, 4, 6, 24, 36, 24, 6, 4, 16, 24, 16, 4, 1, 4, 6, 4, 1], 5),
        1 / 256
      );
    else if (smooth === "median3") a = median3(a);

    if (bgSub === "mode") {
      const off = stats(a).mean;
      const out = new Float32Array(a.length);
      for (let i = 0; i < a.length; i++) out[i] = Math.max(0, a[i] - off);
      a = out;
    }

    workRef.current = a;
    return a;
  }, [raw, bin, smooth, clipHot, bgSub]);

  const st = useMemo(() => stats(work), [work]);

  /* --- kaynak tespiti (tepe bulma) --- */
  const detections = useMemo(() => {
    if (!showDetect) return [];
    const k = 6;
    const minSep = 8;
    const out: { x: number; y: number; peak: number; snr: number; ra: number; dec: number }[] = [];
    const stride = Math.max(1, bin);
    for (let y = 4; y < N - 4; y += stride) {
      for (let x = 4; x < N - 4; x += stride) {
        const v = work[y * N + x];
        if (v < st.mean + k * st.sigma) continue;
        let isMax = true;
        for (let dy = -4; dy <= 4 && isMax; dy += stride) {
          for (let dx = -4; dx <= 4; dx += stride) {
            if (dx === 0 && dy === 0) continue;
            if (work[(y + dy) * N + (x + dx)] > v) { isMax = false; break; }
          }
        }
        if (!isMax) continue;
        if (out.some((o) => Math.hypot(o.x - x, o.y - y) < minSep)) continue;
        // 3 px yarıçapında apertür toplamı
        let ap = 0;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) <= 3) ap += work[(y + dy) * N + (x + dx)];
        out.push({
          x,
          y,
          peak: v,
          snr: (v - st.mean) / st.sigma,
          ra: preset.ra + (N / 2 - x) * preset.cdelt,
          dec: preset.dec + (N / 2 - y) * preset.cdelt,
        });
        if (out.length > 24) break;
      }
      if (out.length > 24) break;
    }
    return out.sort((a, b) => b.peak - a.peak).slice(0, 14);
  }, [work, st, showDetect, bin, preset]);

  /* --- renklendir + çiz --- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = N;
    canvas.height = N;

    const range = st.max - st.min || 1;
    const loV = st.min + lo * range;
    const hiV = st.min + hi * range;
    const map = COLORMAPS[cmap];

    const norm = (v: number) => {
      let t = (v - loV) / (hiV - loV || 1);
      if (stretch === "sqrt") t = Math.sqrt(Math.max(0, t));
      else if (stretch === "log") t = Math.log1p(20 * Math.max(0, t)) / Math.log1p(20);
      else if (stretch === "asinh") t = Math.asinh(12 * Math.max(0, t)) / Math.asinh(12);
      return Math.max(0, Math.min(1, t));
    };

    const img = ctx.createImageData(N, N);
    const imgRaw = ctx.createImageData(N, N);
    for (let i = 0; i < work.length; i++) {
      let t = norm(work[i]);
      if (invert) t = 1 - t;
      const [r, g, b] = cmapSample(map, t);
      let rr = r;
      let gg = g;
      let bb = b;
      if (sigmaClip > 0 && work[i] > st.mean + sigmaClip * st.sigma) {
        rr = Math.min(255, rr * 0.4 + 255 * 0.6);
        gg = Math.min(255, gg * 0.4 + 60 * 0.6);
        bb = bb * 0.4;
      }
      const o = i * 4;
      img.data[o] = rr;
      img.data[o + 1] = gg;
      img.data[o + 2] = bb;
      img.data[o + 3] = 255;

      if (wipe > 0) {
        const tr = 1 - norm(raw[i]);
        const [r2, g2, b2] = cmapSample(COLORMAPS.gray, invert ? 1 - tr : tr);
        imgRaw.data[o] = r2;
        imgRaw.data[o + 1] = g2;
        imgRaw.data[o + 2] = b2;
        imgRaw.data[o + 3] = 255;
      }
    }

    const split = Math.floor((1 - wipe) * N);
    ctx.putImageData(img, 0, 0);
    if (split > 0) {
      const tmp = document.createElement("canvas");
      tmp.width = N;
      tmp.height = N;
      const tctx = tmp.getContext("2d")!;
      tctx.putImageData(imgRaw, 0, 0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, split, N);
      ctx.clip();
      ctx.drawImage(tmp, 0, 0);
      ctx.restore();
      ctx.strokeStyle = "rgba(34,211,238,0.85)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(split + 0.5, 0);
      ctx.lineTo(split + 0.5, N);
      ctx.stroke();
    }

    // WCS ızgarası
    if (showGrid) {
      const step = Math.round(60 / (preset.cdelt * 3600));
      ctx.strokeStyle = "rgba(226,232,240,0.35)";
      ctx.lineWidth = 1;
      ctx.font = "9px 'JetBrains Mono', monospace";
      ctx.fillStyle = "rgba(226,232,240,0.8)";
      for (let x = (N / 2) % step; x < N; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, N);
        ctx.stroke();
        const ra = preset.ra + (N / 2 - x) * preset.cdelt;
        ctx.fillText(`${ra.toFixed(3)}°`, x + 2, 10);
      }
      for (let y = (N / 2) % step; y < N; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(N, y);
        ctx.stroke();
        const dec = preset.dec + (N / 2 - y) * preset.cdelt;
        ctx.fillText(`${dec.toFixed(3)}°`, 2, y - 2);
      }
    }

    // tespit çemberleri
    if (showDetect) {
      detections.forEach((d, i) => {
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "9px 'JetBrains Mono', monospace";
        ctx.fillText(`${i + 1}`, d.x + 9, d.y - 6);
      });
    }

    // ölçek çubuğu
    const arcminPerPx = preset.cdelt * 60;
    const barArcmin = Math.round(2 / arcminPerPx) * arcminPerPx || 1;
    const barPx = barArcmin / arcminPerPx;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(N - barPx - 14, N - 16);
    ctx.lineTo(N - 14, N - 16);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.fillText(`${barArcmin.toFixed(1)}′`, N - barPx - 14, N - 22);
  }, [work, raw, lo, hi, stretch, cmap, invert, sigmaClip, wipe, showGrid, showDetect, detections, preset, st]);

  /* --- histogram --- */
  useEffect(() => {
    const c = histRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.clientWidth * dpr;
    c.height = c.clientHeight * dpr;
    const bins = 128;
    const h = new Array(bins).fill(0);
    const range = st.max - st.min || 1;
    for (let i = 0; i < work.length; i += 3) h[Math.min(bins - 1, Math.floor(((work[i] - st.min) / range) * bins))]++;
    const maxH = Math.max(...h);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(34,211,238,0.55)";
    for (let i = 0; i < bins; i++) {
      const bh = (h[i] / maxH) * (c.height - 6);
      ctx.fillRect((i / bins) * c.width, c.height - bh, c.width / bins + 0.5, bh);
    }
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.5 * dpr;
    [lo, hi].forEach((v) => {
      const x = v * c.width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, c.height);
      ctx.stroke();
    });
  }, [work, st, lo, hi]);

  const exportPng = () => {
    const src = canvasRef.current;
    if (!src) return;
    const big = document.createElement("canvas");
    big.width = N * 2;
    big.height = N * 2;
    const bctx = big.getContext("2d")!;
    bctx.imageSmoothingEnabled = false;
    bctx.drawImage(src, 0, 0, big.width, big.height);
    big.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `heasarc_${preset.id}_processed.png`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const fitsHeader = useMemo(() => {
    const w2 = (k: string, v: string, c: string) => `${k.padEnd(8)}= ${v.padStart(20)} / ${c}`;
    return [
      "SIMPLE  =                    T / conforms to FITS standard",
      "BITPIX  =                  -32 / IEEE single precision floating point",
      "NAXIS   =                    2 / number of array dimensions",
      `NAXIS1  = ${String(N).padStart(20)} / width (pixels)`,
      `NAXIS2  = ${String(N).padStart(20)} / height (pixels)`,
      w2("EXTNAME", "'IMAGE'", "processed band"),
      w2("TELESCOP", `'${preset.mission.toUpperCase()}'`, "mission"),
      w2("INSTRUME", `'${preset.instr}'`, "detector"),
      w2("DATE-OBS", `'${preset.date}'`, "observation date"),
      w2("EXPOSURE", String((preset.exp * 1000).toFixed(0)), "exposure time (s)"),
      w2("FILTER", "'NONE'", "optical filter"),
      w2("BUNIT", "'COUNTS'", "brightness unit"),
      w2("RADESYS", "'FK5'", "equatorial frame"),
      w2("EQUINOX", "2.0000000e+03", "equinox of coordinates"),
      w2("CTYPE1", "'RA---TAN'", "TAN projection in RA"),
      w2("CTYPE2", "'DEC--TAN'", "TAN projection in Dec"),
      w2("CRPIX1", String((N / 2).toFixed(1)), "reference pixel X"),
      w2("CRPIX2", String((N / 2).toFixed(1)), "reference pixel Y"),
      w2("CRVAL1", preset.ra.toFixed(6), "reference RA (deg)"),
      w2("CRVAL2", preset.dec.toFixed(6), "reference Dec (deg)"),
      w2("CDELT1", (-preset.cdelt).toExponential(6), "degrees/pixel RA"),
      w2("CDELT2", preset.cdelt.toExponential(6), "degrees/pixel Dec"),
      w2("GAIN", "4.5000000e+00", "e-/ADU"),
      w2("BACKGRND", st.mean.toFixed(4), "background level (counts/px)"),
      w2("STDSIGMA", st.sigma.toFixed(4), "background sigma"),
      w2("NDETECT", String(detections.length), "sources found by DAOFind-like step"),
      `HISTORY bin=${bin}  smooth=${smooth}  hotpix=${clipHot ? "on" : "off"}  bgsub=${bgSub}`,
      `HISTORY stretch=${stretch}  scale=[${lo.toFixed(2)}..${hi.toFixed(2)}]  cmap=${cmap}${invert ? " inv" : ""}`,
      `HISTORY sigma_clip=${sigmaClip > 0 ? sigmaClip + "sigma" : "off"}  wcs_grid=${showGrid ? "on" : "off"}`,
      "END",
    ].join("\n");
  }, [preset, st, detections, bin, smooth, clipHot, bgSub, stretch, lo, hi, cmap, invert, sigmaClip, showGrid]);

  useEffect(() => {
    publishDerived({
      processedFits: {
        fileName: preset.id === "__fits__" && bridged ? bridged.fileName : `heasarc_${preset.id}_processed.fits`,
        preset: preset.id,
        headerText: fitsHeader,
        data: work,
        params: { bin, smooth, clipHot, bgSub, stretch, cmap, lo, hi, sigmaClip },
      },
    });
  }, [work, fitsHeader, preset.id, bridged, bin, smooth, clipHot, bgSub, stretch, cmap, lo, hi, sigmaClip]);

  const copyHeader = async () => {
    try {
      await navigator.clipboard.writeText(fitsHeader);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* yok say */
    }
  };

  const readout = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * N);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * N);
    if (x < 0 || y < 0 || x >= N || y >= N) return setHover(null);
    const v = work[y * N + x];
    setHover({
      x,
      y,
      v,
      snr: (v - st.mean) / (st.sigma || 1),
      ra: preset.ra + (N / 2 - x) * preset.cdelt,
      dec: preset.dec + (N / 2 - y) * preset.cdelt,
    });
  };

  const reset = () => {
    setBin(1);
    setSmooth("median3");
    setClipHot(true);
    setBgSub("mode");
    setStretch("asinh");
    setCmap("gray");
    setInvert(true);
    setLo(0.02);
    setHi(0.94);
    setSigmaClip(0);
    setWipe(1);
    setShowDetect(true);
    setShowGrid(false);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        {/* gözlem seçimi */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <Layers3 className="h-3.5 w-3.5 text-cyan-400" /> {t("img.select")}
            {bridged && <DataBadge kind="real" detail={`${t("img.bridged")}: ${bridged.fileName}`} />}
          </div>
          <div className="flex flex-wrap gap-2">
            {bridged && (
              <button
                onClick={() => { setPresetId("__fits__"); setHover(null); }}
                className={`rounded border px-3 py-2 text-left font-mono text-[10px] transition-colors ${
                  presetId === "__fits__" ? "border-emerald-500/70 bg-emerald-500/15 text-emerald-200" : "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                }`}
              >
                <div className="font-semibold">★ {t("img.uploadedFits")}</div>
                <div className="text-[9px] text-emerald-300/70">{bridged.fileName} · {bridged.nx}×{bridged.ny}</div>
              </button>
            )}
            {PRESETS.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPresetId(p.id);
                  setHover(null);
                }}
                className={`rounded border px-3 py-2 text-left font-mono text-[10px] transition-colors ${
                  presetId === p.id ? "border-cyan-500/60 bg-cyan-500/10 text-cyan-200" : "border-slate-700 text-slate-400 hover:border-slate-500"
                }`}
              >
                <div className="font-semibold">{String(L(p.label)).split("—")[0].trim()}</div>
                <div className="text-[9px] text-slate-500">{p.instr} · {(p.cdelt * 3600).toFixed(1)}″/px · {p.exp} ks</div>
              </button>
            ))}
          </div>
        </div>

        {/* görüntü */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
          <div className="mb-2 flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] text-slate-300">{preset.file}</span>
            <span className="ml-auto font-mono text-[10px] text-slate-500">
              {wipe < 1 ? t("img.wipeBefore") : t("img.wipeAfter")} · {N}×{N} px
            </span>
          </div>
          <div className="relative overflow-hidden rounded border border-slate-700 bg-black">
            <canvas
              ref={canvasRef}
              onMouseMove={readout}
              onMouseLeave={() => setHover(null)}
              className="block w-full cursor-crosshair"
              style={{ aspectRatio: "1 / 1", imageRendering: "pixelated", maxHeight: 560 }}
            />
            {hover && (
              <div className="pointer-events-none absolute bottom-2 left-2 rounded border border-slate-700 bg-[#05080f]/90 px-2 py-1.5 font-mono text-[10px] text-slate-200">
                px({hover.x},{hover.y}) · {hover.v.toFixed(1)} counts · SNR {hover.snr.toFixed(1)} · α {hover.ra.toFixed(4)}° δ {hover.dec.toFixed(4)}°
              </div>
            )}
          </div>

          {/* histogram + wipe */}
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_200px]">
            <div>
              <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
                <span>pixel histogram (counts)</span>
                <span>
                  min {st.min.toFixed(1)} · μ {st.mean.toFixed(1)} · σ {st.sigma.toFixed(1)} · max {st.max.toFixed(0)}
                </span>
              </div>
              <canvas ref={histRef} className="h-20 w-full rounded border border-slate-800 bg-[#05080f]" />
            </div>
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] text-slate-500">
                {t("img.wipe")}
                <input type="range" min={0} max={1} step={0.01} value={wipe} onChange={(e) => setWipe(+e.target.value)} className="mt-1 w-full accent-cyan-400" />
              </label>
              <label className="block font-mono text-[10px] text-slate-500">
                lo {lo.toFixed(2)}
                <input type="range" min={0} max={0.5} step={0.005} value={lo} onChange={(e) => setLo(+e.target.value)} className="mt-1 w-full accent-amber-400" />
              </label>
              <label className="block font-mono text-[10px] text-slate-500">
                hi {hi.toFixed(2)}
                <input type="range" min={0.5} max={1} step={0.005} value={hi} onChange={(e) => setHi(+e.target.value)} className="mt-1 w-full accent-amber-400" />
              </label>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() => {
                setLo(Math.max(0, (st.mean - 2 * st.sigma - st.min) / (st.max - st.min)));
                setHi(Math.min(1, (st.mean + 6 * st.sigma - st.min) / (st.max - st.min) || 1));
              }}
              className="flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 font-mono text-[10px] text-amber-300 hover:bg-amber-500/20"
            >
              <Wand2 className="h-3.5 w-3.5" /> {t("img.autoScale")}
            </button>
            <button
              onClick={exportPng}
              className="flex items-center gap-1.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-[10px] text-emerald-300 hover:bg-emerald-500/20"
            >
              <FileDown className="h-3.5 w-3.5" /> {t("img.exportPng")}
            </button>
            <button
              onClick={copyHeader}
              className="flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t("common.copied") : t("img.copyHeader")}
            </button>
            <button
              onClick={() => downloadFits(fitsHeader, work, `heasarc_${preset.id}_processed.fits`)}
              className="flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20"
              title={lang === "tr" ? "İşlenmiş piksel verisi + HISTORY başlığı ile gerçek FITS dosyası üretir; FitsViewer'da açılabilir" : "Produces a real FITS file with processed pixel data + HISTORY header; can be opened in FitsViewer"}
            >
              <FileDown className="h-3.5 w-3.5" /> {t("export.fits")}
            </button>
            <a
              href={`ftp://heasarc.gsfc.nasa.gov${preset.file.replace(/^\/FTP/, "")}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
            >
              <FolderOpen className="h-3.5 w-3.5" /> {t("img.showArchive")}
            </a>
            <button onClick={reset} className="ml-auto flex items-center gap-1.5 rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 hover:bg-slate-800">
              <RotateCcw className="h-3.5 w-3.5" /> {t("img.defaults")}
            </button>
          </div>
        </div>

        {/* tespit listesi */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            <ScanSearch className="h-3.5 w-3.5 text-cyan-400" /> {tr("img.detect", lang).replace("{0}", String(detections.length))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full font-mono text-[10px]">
              <thead>
                <tr className="border-b border-slate-800 text-slate-500">
                  {["#", "x", "y", "peak", "SNR", "α (deg)", "δ (deg)"].map((h) => (
                    <th key={h} className="px-2 py-1 text-left font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {detections.map((d, i) => (
                  <tr key={i} className="border-b border-slate-800/50 text-slate-300 hover:bg-slate-800/40">
                    <td className="px-2 py-1 text-cyan-300">{i + 1}</td>
                    <td className="px-2 py-1">{d.x}</td>
                    <td className="px-2 py-1">{d.y}</td>
                    <td className="px-2 py-1">{d.peak.toFixed(1)}</td>
                    <td className="px-2 py-1 text-amber-300">{d.snr.toFixed(1)}</td>
                    <td className="px-2 py-1">{d.ra.toFixed(4)}</td>
                    <td className="px-2 py-1">{d.dec.toFixed(4)}</td>
                  </tr>
                ))}
                {detections.length === 0 && (
                  <tr><td colSpan={7} className="px-2 py-3 text-slate-500">{t("img.noDetect")}</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* kontroller + başlık */}
      <aside className="space-y-4">
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h4 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
            <Sliders className="h-4 w-4 text-cyan-400" /> {t("img.pipeline")}
          </h4>
          <div className="mt-3 space-y-3">
            <Field label={t("img.binning")}>
              <div className="flex gap-1">
                {[1, 2, 4].map((b) => (
                  <Chip key={b} active={bin === b} onClick={() => setBin(b)}>{b}×{b}</Chip>
                ))}
              </div>
            </Field>
            <Field label={t("img.smooth")}>
              <div className="flex flex-wrap gap-1">
                {(["none", "median3", "box3", "gauss3", "gauss5"] as SmoothKind[]).map((s) => (
                  <Chip key={s} active={smooth === s} onClick={() => setSmooth(s)}>
                    {s === "none" ? t("img.none") : s === "median3" ? "median 3²" : s === "box3" ? "box 3²" : s === "gauss3" ? "gauss 3²" : "gauss 5²"}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("img.bgSub")}>
              <div className="flex gap-1">
                {(["none", "mode"] as const).map((s) => (
                  <Chip key={s} active={bgSub === s} onClick={() => setBgSub(s)}>{s === "none" ? t("img.none") : t("img.mean")}</Chip>
                ))}
                <Chip active={clipHot} onClick={() => setClipHot((v) => !v)}>{t("img.hotPix")}</Chip>
              </div>
            </Field>
            <Field label={t("img.stretch")}>
              <div className="flex flex-wrap gap-1">
                {(["linear", "sqrt", "log", "asinh"] as StretchKind[]).map((s) => (
                  <Chip key={s} active={stretch === s} onClick={() => setStretch(s)}>{s}</Chip>
                ))}
              </div>
            </Field>
            <Field label={t("img.cmap")}>
              <div className="grid grid-cols-2 gap-1">
                {Object.entries(COLORMAPS).map(([k, v]) => (
                  <button
                    key={k}
                    onClick={() => setCmap(k)}
                    className={`overflow-hidden rounded border text-left transition-all ${cmap === k ? "border-cyan-500/70" : "border-slate-700 hover:border-slate-500"}`}
                  >
                    <span className="block h-3 w-full" style={{ background: `linear-gradient(90deg, ${v.stops.join(",")})` }} />
                    <span className="block px-1.5 py-1 font-mono text-[9px] text-slate-300">{L(v.name)}</span>
                  </button>
                ))}
              </div>
            </Field>
            <Field label={tr("img.sigmaOverlay", lang).replace("{0}", sigmaClip > 0 ? sigmaClip + "σ" : t("img.off"))}>
              <div className="flex gap-1">
                {[0, 3, 5, 8].map((s) => (
                  <Chip key={s} active={sigmaClip === s} onClick={() => setSigmaClip(s)}>{s === 0 ? t("img.none") : `${s}σ`}</Chip>
                ))}
              </div>
            </Field>
            <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
              <Toggle active={invert} onClick={() => setInvert((v) => !v)}>{t("img.invert")}</Toggle>
              <Toggle active={showDetect} onClick={() => setShowDetect((v) => !v)}>{t("img.circles")}</Toggle>
              <Toggle active={showGrid} onClick={() => setShowGrid((v) => !v)}>{t("img.wcs")}</Toggle>
            </div>
          </div>
          <p className="mt-3 flex items-start gap-1.5 font-mono text-[10px] leading-relaxed text-slate-500">
            <Crosshair className="mt-0.5 h-3 w-3 shrink-0" />
            {L(preset.note)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#05080f]">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("img.prodHeader")}</span>
            <button onClick={copyHeader} className="flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:text-cyan-200">
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} kopyala
            </button>
          </div>
          <pre className="max-h-80 overflow-auto p-3 font-mono text-[10px] leading-relaxed text-emerald-200/90">{fitsHeader}</pre>
        </div>
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded border px-2 py-1 font-mono text-[10px] transition-colors ${
        active ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-200" : "border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500 hover:text-slate-200"
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] transition-colors ${
        active ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300" : "border-slate-700 text-slate-400 hover:text-slate-200"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-400" : "bg-slate-600"}`} />
      {children}
    </button>
  );
}
