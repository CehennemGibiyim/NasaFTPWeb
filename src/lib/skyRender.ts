// Tüm gökyüzü projeksiyonu + katman render motoru
// Hammer-Aitoff ve dikdörtgen (equirectangular) projeksiyon, galaktik/dik koordinat sistemleri.

import {
  CAT_MAP,
  eqToGal,
  galToEq,
  FERMI_BUBBLES_N,
  FERMI_BUBBLES_S,
  MAGELLANIC_STREAM,
  LEADING_ARM,
  LOOP_I,
  type SkySource,
} from "../data/skyCatalog";

export type ProjMode = "hammer" | "rect";
export type CoordSystem = "gal" | "eq";

export interface MapGeom {
  w: number;
  h: number;
  mode: ProjMode;
  system: CoordSystem;
  astro: boolean;
}

export interface LayerFlags {
  band: boolean;
  grid: boolean;
  bubbles: boolean;
  stream: boolean;
  loops: boolean;
  background: boolean;
}

const D2R = Math.PI / 180;

function wrap180(x: number): number {
  let v = ((x + 180) % 360 + 360) % 360 - 180;
  if (v === -180) v = 180;
  return v;
}

/** Galaktik (l,b) veya ekvatoryal (ra,dec) → ekran koordinatı. */
export function lonLatToXY(lonDeg: number, latDeg: number, g: MapGeom): { x: number; y: number; inside: boolean } {
  let L = wrap180(lonDeg);
  if (g.astro) L = -L;
  const B = latDeg;
  const lam = L * D2R;
  const phi = B * D2R;

  if (g.mode === "rect") {
    const x = ((L + 180) / 360) * g.w;
    const y = ((90 - B) / 180) * g.h;
    return { x, y, inside: true };
  }

  const z = Math.sqrt(1 + Math.cos(phi) * Math.cos(lam / 2));
  const X = (2 * Math.SQRT2 * Math.cos(phi) * Math.sin(lam / 2)) / z;
  const Y = (Math.SQRT2 * Math.sin(phi)) / z;
  const x = g.w / 2 + X * (g.w / (4 * Math.SQRT2));
  const y = g.h / 2 - Y * (g.h / (2 * Math.SQRT2));
  const inside = (X * X) / 8 + (Y * Y) / 2 <= 1.0001;
  return { x, y, inside };
}

/** Kaynağın (RA/Dec J2000) haritadaki konumu. */
export function sourceToXY(ra: number, dec: number, g: MapGeom) {
  if (g.system === "gal") {
    const { l, b } = eqToGal(ra, dec);
    return lonLatToXY(l, b, g);
  }
  return lonLatToXY(ra, dec, g);
}

export function mapOutline(ctx: CanvasRenderingContext2D, g: MapGeom) {
  ctx.beginPath();
  if (g.mode === "rect") {
    ctx.rect(0, 0, g.w, g.h);
  } else {
    ctx.ellipse(g.w / 2, g.h / 2, g.w / 2, g.h / 2, 0, 0, Math.PI * 2);
  }
}

// ---- Sahte ama deterministik RCG (kozmik arka plan noktacıkları için) ----
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Samanyolu düzlem emisyonu — galaktik enine göre üstel disk + şiş + kollar. */
function bandIntensity(l: number, b: number): number {
  const L = wrap180(l);
  const disk = 0.85 * Math.exp(-Math.abs(b) / 5.5);
  const thin = 0.7 * Math.exp(-Math.abs(b) / 1.7);
  const bulge = 1.5 * Math.exp(-Math.pow(L / 22, 2) - Math.pow(b / 11, 2));
  const cygnus = 0.75 * Math.exp(-Math.pow(wrap180(l - 80), 2) / 480 - Math.pow(b / 9, 2));
  const carina = 0.55 * Math.exp(-Math.pow(wrap180(l - 285) / 17, 2) - Math.pow(b / 7, 2));
  const crux = 0.45 * Math.exp(-Math.pow(wrap180(l - 272) / 14, 2) - Math.pow(b / 8, 2));
  const wob = 1 + 0.22 * Math.sin(l * D2R * 3) + 0.14 * Math.sin(l * D2R * 7 + 1.2) + 0.1 * Math.sin(l * D2R * 13 + 0.4);
  return Math.min(1.7, (disk + thin + bulge + cygnus + carina + crux) * wob * 0.55);
}

function strokeGalacticPath(ctx: CanvasRenderingContext2D, g: MapGeom, pts: [number, number][], close = false) {
  ctx.beginPath();
  pts.forEach(([l, b], i) => {
    const p = lonLatToXY(l, b, g);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  if (close) ctx.closePath();
  ctx.stroke();
}

function label(ctx: CanvasRenderingContext2D, g: MapGeom, l: number, b: number, text: string, color: string, size = 10) {
  const p = lonLatToXY(l, b, g);
  if (!p.inside) return;
  ctx.font = `${size}px "JetBrains Mono", monospace`;
  ctx.fillStyle = color;
  ctx.fillText(text, p.x + 4 * (g.w / 1400), p.y - 4 * (g.h / 350));
}

/** Statik katmanları (banda, ızgara, overlay) bir canvas'a çizer; animasyon frames'inde yeniden kullanılır. */
export function buildBase(canvas: HTMLCanvasElement, g: MapGeom, layers: LayerFlags) {
  canvas.width = g.w;
  canvas.height = g.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, g.w, g.h);

  const s = g.w / 1400; // ölçek faktörü

  // --- taban ---
  ctx.save();
  mapOutline(ctx, g);
  ctx.clip();

  const grad = ctx.createRadialGradient(g.w / 2, g.h / 2, 0, g.w / 2, g.h / 2, g.w * 0.62);
  grad.addColorStop(0, "#0b1226");
  grad.addColorStop(1, "#05070f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, g.w, g.h);

  // --- kozmik X-ışını arka planı (dağınık, sönük noktalar) ---
  if (layers.background) {
    const rnd = mulberry32(20261220);
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 900; i++) {
      const lon = rnd() * 360;
      const lat = Math.asin(rnd() * 2 - 1) / D2R;
      const p = g.system === "gal" ? lonLatToXY(lon, lat, g) : lonLatToXY(lon, lat, g);
      if (!p.inside) continue;
      const a = 0.05 + rnd() * 0.22;
      ctx.fillStyle = `rgba(${170 + Math.floor(rnd() * 60)}, ${180 + Math.floor(rnd() * 50)}, 255, ${a})`;
      ctx.fillRect(p.x, p.y, Math.max(1, 1.3 * s), Math.max(1, 1.3 * s));
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // --- Samanyolu difüz emisyonu ---
  if (layers.band) {
    ctx.globalCompositeOperation = "lighter";
    const stepL = 3;
    const stepB = 3;
    for (let l = -180; l < 180; l += stepL) {
      for (let b = -33; b <= 33; b += stepB) {
        const inten = bandIntensity(l, b);
        if (inten < 0.02) continue;
        const p = g.system === "gal" ? lonLatToXY(l, b, g) : (() => { const e = galToEq(l, b); return lonLatToXY(e.ra, e.dec, g); })();
        if (!p.inside) continue;
        const p2 = g.system === "gal" ? lonLatToXY(l + stepL, b, g) : (() => { const e = galToEq(l + stepL, b); return lonLatToXY(e.ra, e.dec, g); })();
        const rad = Math.max(3 * s, Math.hypot(p2.x - p.x, p2.y - p.y) * 1.9);
        const warm = Math.max(0, 1 - Math.abs(wrap180(l)) / 70);
        const rC = Math.round(120 + 120 * warm);
        const gC = Math.round(120 + 55 * warm);
        const bC = Math.round(220 - 40 * warm);
        const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        rg.addColorStop(0, `rgba(${rC},${gC},${bC},${Math.min(0.34, inten * 0.2)})`);
        rg.addColorStop(1, `rgba(${rC},${gC},${bC},0)`);
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }

  // --- ızgara ---
  if (layers.grid) {
    ctx.lineWidth = Math.max(1, 1 * s);
    ctx.strokeStyle = "rgba(148,163,184,0.22)";
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      let started = false;
      for (let lon = -180; lon <= 180; lon += 2) {
        const p = lonLatToXY(lon, lat, g);
        if (!p.inside) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath();
      let started = false;
      for (let lat = -90; lat <= 90; lat += 2) {
        const p = lonLatToXY(lon, lat, g);
        if (!p.inside) { started = false; continue; }
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    // ana ekvator / düzlem çizgisi
    ctx.strokeStyle = "rgba(34,211,238,0.45)";
    ctx.lineWidth = Math.max(1, 1.4 * s);
    ctx.beginPath();
    let started = false;
    for (let lon = -180; lon <= 180; lon += 1) {
      const p = lonLatToXY(lon, 0, g);
      if (!p.inside) { started = false; continue; }
      if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // koordinat etiketleri
    ctx.font = `${Math.round(10 * s * 1.1)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = "rgba(148,163,184,0.75)";
    const tickUnit = g.system === "gal" ? "l" : "α";
    for (let lon = -150; lon <= 150; lon += 30) {
      const p = lonLatToXY(lon, 0, g);
      if (!p.inside) continue;
      const shown = g.astro ? wrap180(-lon) : lon;
      const deg = (shown + 360) % 360;
      ctx.fillText(`${tickUnit}${Math.round(deg)}°`, p.x - 12 * s, p.y + 13 * s);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      if (lat === 0) continue;
      const p = lonLatToXY(g.astro ? 0 : 0, lat, g);
      ctx.fillText(`${lat > 0 ? "+" : ""}${lat}°`, p.x + 4 * s, p.y - 3 * s);
    }
  }

  // --- Fermi baloncukları ---
  if (layers.bubbles) {
    ctx.setLineDash([6 * s, 5 * s]);
    ctx.lineWidth = Math.max(1, 1.3 * s);
    ctx.strokeStyle = "rgba(232,121,249,0.75)";
    strokeGalacticPath(ctx, g, FERMI_BUBBLES_N, true);
    strokeGalacticPath(ctx, g, FERMI_BUBBLES_S, true);
    ctx.setLineDash([]);
    label(ctx, g, 0, 57, "Fermi Baloncuğu (kuzey)", "rgba(232,121,249,0.9)", 10 * s * 1.1);
    label(ctx, g, 0, -57, "Fermi Baloncuğu (güney)", "rgba(232,121,249,0.9)", 10 * s * 1.1);
  }

  // --- Magellan Akıntısı ---
  if (layers.stream) {
    ctx.setLineDash([5 * s, 4 * s]);
    ctx.lineWidth = Math.max(1, 1.6 * s);
    ctx.strokeStyle = "rgba(56,189,248,0.8)";
    strokeGalacticPath(ctx, g, MAGELLANIC_STREAM);
    ctx.strokeStyle = "rgba(163,230,53,0.8)";
    strokeGalacticPath(ctx, g, LEADING_ARM);
    ctx.setLineDash([]);
    label(ctx, g, 300, -50, "Magellan Akıntısı (HI)", "rgba(56,189,248,0.9)", 10 * s * 1.1);
    label(ctx, g, 128, -26, "Önder Kol (Leading Arm)", "rgba(163,230,53,0.9)", 10 * s * 1.1);
  }

  // --- Loop I ---
  if (layers.loops) {
    ctx.setLineDash([3 * s, 4 * s]);
    ctx.strokeStyle = "rgba(45,212,191,0.7)";
    ctx.lineWidth = Math.max(1, 1.4 * s);
    strokeGalacticPath(ctx, g, LOOP_I);
    ctx.setLineDash([]);
    label(ctx, g, 150, 60, "Loop I / Yerel Baloncuk", "rgba(45,212,191,0.9)", 10 * s * 1.1);
  }

  ctx.restore();

  // --- harita çerçevesi ---
  ctx.strokeStyle = "rgba(51,65,85,0.9)";
  ctx.lineWidth = Math.max(1, 1 * s);
  mapOutline(ctx, g);
  ctx.stroke();
}

export interface Hit {
  s: SkySource;
  x: number;
  y: number;
  r: number;
}

export interface DrawOpts {
  labels: boolean;
  hovered: string | null;
  selected: string | null;
  t: number;
  minLabelFlux?: number;
  pulse?: boolean;
  colorBlind?: boolean;
}

// Okabe–Ito colourblind-safe palette (distinct for deuteranopia/protanopia/tritanopia).
const CB_PALETTE = [
  "#0072B2", "#E69F00", "#009E73", "#D55E00",
  "#56B4E9", "#CC79A7", "#F0E442", "#8DA0CB",
  "#66C2A5", "#FC8D62", "#A6D854", "#FFD92F", "#B3B3B3",
];

export function sourceRadius(flux: number, scale: number): number {
  const base = 2.6 + 3.4 * Math.log10(Math.max(1e-3, flux * 1e9));
  return Math.max(2.2, Math.min(13, base)) * scale;
}

/** Kaynakları çizer; hit-test listesi döndürür. */
export function drawSources(ctx: CanvasRenderingContext2D, g: MapGeom, list: SkySource[], o: DrawOpts): Hit[] {
  const scale = Math.max(0.55, g.w / 1400);
  const hits: Hit[] = [];
  ctx.save();
  mapOutline(ctx, g);
  ctx.clip();
  ctx.globalCompositeOperation = "lighter";

  for (const s of list) {
    const p = sourceToXY(s.ra, s.dec, g);
    if (!p.inside) continue;
    const cat = CAT_MAP[s.cat];
    const catIdx = Object.keys(CAT_MAP).indexOf(s.cat);
    const col = o.colorBlind ? CB_PALETTE[Math.max(0, catIdx) % CB_PALETTE.length] : cat.color;
    const r = sourceRadius(s.flux, scale);
    const isHov = o.hovered === s.id;
    const isSel = o.selected === s.id;
    const seedPhase = (s.name.charCodeAt(0) * 7 + s.name.length * 13) % 100;
    const pulse = o.pulse === false ? 1 : 0.72 + 0.28 * Math.sin(o.t / 620 + seedPhase * 0.7);

    // hale
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * (isHov || isSel ? 4.2 : 3));
    halo.addColorStop(0, col + "cc");
    halo.addColorStop(0.45, col + "44");
    halo.addColorStop(1, col + "00");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * (isHov || isSel ? 4.2 : 3) * pulse, 0, Math.PI * 2);
    ctx.fill();

    // çekirdek
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = isSel ? "#ffffff" : col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * (isHov || isSel ? 1.3 : 1) * pulse, 0, Math.PI * 2);
    ctx.fill();

    if (isSel || isHov) {
      ctx.strokeStyle = isSel ? "#22d3ee" : "rgba(255,255,255,0.8)";
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 2.6 + 6 * scale, 0, Math.PI * 2);
      ctx.stroke();
      // hedef çaprazı
      const cl = r * 4 + 12 * scale;
      ctx.beginPath();
      ctx.moveTo(p.x - cl, p.y); ctx.lineTo(p.x - r * 2.6 - 2, p.y);
      ctx.moveTo(p.x + r * 2.6 + 2, p.y); ctx.lineTo(p.x + cl, p.y);
      ctx.moveTo(p.x, p.y - cl); ctx.lineTo(p.x, p.y - r * 2.6 - 2);
      ctx.moveTo(p.x, p.y + r * 2.6 + 2); ctx.lineTo(p.x, p.y + cl);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "lighter";

    hits.push({ s, x: p.x, y: p.y, r: Math.max(r * 2, 8 * scale) });
  }

  ctx.globalCompositeOperation = "source-over";

  // etiketler
  if (o.labels) {
    const th = o.minLabelFlux ?? 1.2e-7;
    ctx.font = `${Math.round(10.5 * Math.max(0.7, scale))}px "JetBrains Mono", monospace`;
    for (const h of hits) {
      const emph = h.s.id === o.hovered || h.s.id === o.selected;
      if (!emph && h.s.flux < th) continue;
      const txt = emph ? h.s.name : h.s.name.length > 22 ? h.s.name.slice(0, 21) + "…" : h.s.name;
      ctx.fillStyle = emph ? "#ffffff" : "rgba(226,232,240,0.78)";
      ctx.strokeStyle = "rgba(5,8,15,0.85)";
      ctx.lineWidth = 3;
      ctx.strokeText(txt, h.x + h.r + 6, h.y - h.r - 2);
      ctx.fillText(txt, h.x + h.r + 6, h.y - h.r - 2);
    }
  }
  ctx.restore();
  return hits;
}
