import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Globe2,
  Maximize2,
  Search,
  Layers,
  Sparkles,
  Info,
} from "lucide-react";
import {
  CATEGORIES,
  CAT_MAP,
  SKY_SOURCES,
  eqToGal,
  fmtDec,
  fmtRa,
  type Band,
  type SkyCategory,
  type SkySource, sourceName , categoryLabel, categoryDesc } from "../data/skyCatalog";
import { buildBase, drawSources, sourceToXY, type CoordSystem, type Hit, type LayerFlags, type MapGeom, type ProjMode } from "../lib/skyRender";
import SourceInspector from "./SourceInspector";
import TouchViewport from "./TouchViewport";
import { useT } from "../lib/i18n";
import { DEFAULT_PROFILE, type UserProfile } from "../lib/storage";

export interface SkyFocus {
  id: string;
  name: string;
  ra?: number;
  dec?: number;
}

interface Props {
  focus?: SkyFocus | null;
  onOpenDir?: (dir: string) => void;
  colorBlind?: boolean;
  profile?: UserProfile;
  onTapQuery?: (ra: number, dec: number, radius: number, name: string) => void;
  onObserve?: (ra: number, dec: number, name: string) => void;
  onToggleFavorite?: (id: string) => void;
  onSetNote?: (id: string, text: string) => void;
  onAddDownload?: (path: string) => void;
  batchIds?: string[];
  batchMode?: boolean;
  onToggleBatch?: (id: string) => void;
  onToggleBatchMode?: () => void;
}

const CB_COLORS = [
  "#0072B2", "#E69F00", "#009E73", "#D55E00", "#56B4E9", "#CC79A7", "#F0E442", "#8DA0CB",
  "#66C2A5", "#FC8D62", "#A6D854", "#FFD92F", "#B3B3B3",
];

const BAND_LABEL: Record<Band | "all", [string, string]> = {
  all: ["Tüm bantlar", "All bands"],
  soft: ["Yumuşak 0,1–2 keV", "Soft 0.1–2 keV"],
  med: ["Orta 2–10 keV", "Medium 2–10 keV"],
  hard: ["Sert 10–100 keV", "Hard 10–100 keV"],
  multi: ["Çok bantlı", "Multi-band"],
};

function layerKey(k: keyof LayerFlags, label: [string, string]): { k: keyof LayerFlags; label: [string, string] } {
  return { k, label };
}

const LAYER_UI: { k: keyof LayerFlags; label: [string, string] }[] = [
  layerKey("band", ["Samanyolu difüz emisyonu", "Milky Way diffuse emission"]),
  layerKey("grid", ["Koordinat ızgarası", "Coordinate grid"]),
  layerKey("bubbles", ["Fermi baloncukları", "Fermi bubbles"]),
  layerKey("stream", ["Magellan Akıntısı", "Magellanic Stream"]),
  layerKey("loops", ["Loop I kabuğu", "Loop I shell"]),
  layerKey("background", ["Kozmik X-ışını arka planı", "Cosmic X-ray background"]),
];

export default function SkyMap({
  focus, onOpenDir, colorBlind = false, profile,
  onTapQuery, onObserve, onToggleFavorite, onSetNote, onAddDownload,
  batchIds, batchMode, onToggleBatch, onToggleBatchMode,
}: Props) {
  const reducedMotion = document.documentElement.dataset.reducedMotion === "true";
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const hitsRef = useRef<Hit[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const { t, lang } = useT();
  const [mode, setMode] = useState<ProjMode>("hammer");
  const [system, setSystem] = useState<CoordSystem>("gal");
  const [astro, setAstro] = useState(true);
  const [layers, setLayers] = useState<LayerFlags>({ band: true, grid: true, bubbles: true, stream: true, loops: true, background: true });
  const [labels, setLabels] = useState(true);
  const [band, setBand] = useState<Band | "all">("all");
  const [cats, setCats] = useState<Set<SkyCategory>>(new Set(CATEGORIES.map((c) => c.key)));
  const [q, setQ] = useState("");
  const [yearCut, setYearCut] = useState(2027);
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>("crab");
  const [tapSource, setTapSource] = useState<SkySource | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; s: SkySource } | null>(null);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return SKY_SOURCES.filter(
      (s) =>
        cats.has(s.cat) &&
        (band === "all" || s.band === band || (band !== "multi" && s.band === "multi")) &&
        (!s.year || s.year <= yearCut) &&
        (!query || s.name.toLowerCase().includes(query) || s.id.includes(query) || (s.alt ?? "").toLowerCase().includes(query))
    );
  }, [cats, band, q, yearCut]);

  useEffect(() => {
    if (!focus) return;
    setSelected(focus.id);
    setQ("");
    if (focus.ra !== undefined && focus.dec !== undefined) {
      setTapSource({
        id: focus.id, name: focus.name, ra: focus.ra, dec: focus.dec,
        cat: "tap", band: "multi", flux: 0, dist: "—", instr: "TAP", year: 0,
        note: "Canlı TAP VOTable sonucu / Live TAP VOTable result", missions: [],
      });
    } else {
      setTapSource(null);
    }
  }, [focus]);

  // --- yeniden boyutlandırma ---
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      const h = Math.round(w / 2);
      setSize({ w, h });
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  const geom: MapGeom = useMemo(
    () => ({ w: Math.round(size.w * Math.min(2, window.devicePixelRatio || 1)), h: Math.round(size.h * Math.min(2, window.devicePixelRatio || 1)), mode, system, astro }),
    [size, mode, system, astro]
  );

  // --- statik katmanlar ---
  useEffect(() => {
    if (!size.w) return;
    if (!baseRef.current) baseRef.current = document.createElement("canvas");
    buildBase(baseRef.current, geom, layers);
  }, [geom, layers, size.w]);

  // --- animasyon döngüsü ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = geom.w;
    canvas.height = geom.h;
    let raf = 0;
    const loop = (t: number) => {
      ctx.clearRect(0, 0, geom.w, geom.h);
      if (baseRef.current) ctx.drawImage(baseRef.current, 0, 0);
      hitsRef.current = drawSources(ctx, geom, filtered, {
        labels,
        hovered,
        selected,
        t,
        minLabelFlux: 1.2e-7,
        colorBlind,
        pulse: !reducedMotion,
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [geom, filtered, labels, hovered, selected, size.w]);

  const pick = useCallback((clientX: number, clientY: number): Hit | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const sx = (clientX - rect.left) * (canvas.width / rect.width);
    const sy = (clientY - rect.top) * (canvas.height / rect.height);
    let best: Hit | null = null;
    let bestD = Infinity;
    for (const h of hitsRef.current) {
      const d = Math.hypot(sx - h.x, sy - h.y);
      if (d < h.r * 1.6 && d < bestD) { best = h; bestD = d; }
    }
    return best;
  }, []);

  const onMove = (e: React.MouseEvent) => {
    const hit = pick(e.clientX, e.clientY);
    setHovered(hit?.s.id ?? null);
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setTip(hit ? { x: e.clientX - rect.left, y: e.clientY - rect.top, s: hit.s } : null);
  };

  const sel = tapSource ?? SKY_SOURCES.find((s) => s.id === selected) ?? null;
  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    filtered.forEach((s) => (m[s.cat] = (m[s.cat] ?? 0) + 1));
    return m;
  }, [filtered]);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_330px]">
      <div className="space-y-4">
        {/* Kontroller */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2 font-mono text-[10px]">
            <span className="text-slate-400">{t("sky.year")}: {yearCut}</span>
            <input type="range" min={1970} max={2027} step={1} value={yearCut} onChange={(e) => setYearCut(Number(e.target.value))} className="w-44 accent-cyan-400" aria-label={t("sky.year")} />
            <span className="text-slate-500">{filtered.length}/{SKY_SOURCES.length} {lang === "tr" ? "sources (TR)" : "sources"}</span>
            <button onClick={() => setYearCut(2027)} className="ml-auto rounded border border-slate-700 px-2 py-0.5 text-slate-400 hover:text-slate-200">{t("common.reset")}</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 p-1">
              {(["hammer", "rect"] as ProjMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded px-2 py-1 font-mono text-[10px] transition-colors ${mode === m ? "bg-cyan-500/20 text-cyan-200" : "text-slate-400 hover:text-slate-200"}`}
                >
                  {m === "hammer" ? "HAMMER-AITOFF" : t("sky.rect")}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 p-1">
              {(["gal", "eq"] as CoordSystem[]).map((sy) => (
                <button
                  key={sy}
                  onClick={() => setSystem(sy)}
                  className={`rounded px-2 py-1 font-mono text-[10px] transition-colors ${system === sy ? "bg-amber-500/20 text-amber-200" : "text-slate-400 hover:text-slate-200"}`}
                >
                  {sy === "gal" ? t("sky.galShort") : "EQ (α,δ J2000)"}
                </button>
              ))}
            </div>
            <button
              onClick={() => setAstro((a) => !a)}
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-slate-600"
              title={t("sky.astroTitle")}
            >
              <Globe2 className="h-3.5 w-3.5" /> {t("sky.dir")}: {astro ? t("sky.astro") : t("sky.geo")}
            </button>
            <button
              onClick={() =>
                setLayers(({ band: true, grid: true, bubbles: true, stream: true, loops: true, background: true }))
              }
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-slate-600"
            >
              <Layers className="h-3.5 w-3.5" /> {t("sky.allLayers")}
            </button>
            <div className="relative ml-auto">
              <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Kaynak ara (Crab, M87, GRB…)"
                className="w-56 rounded border border-slate-700 bg-slate-900 py-1.5 pl-7 pr-2 font-mono text-[11px] text-slate-200 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-800 pt-2.5">
            <div className="flex flex-wrap gap-1">
              {(["all", "soft", "med", "hard"] as (Band | "all")[]).map((b) => (
                <button
                  key={b}
                  onClick={() => setBand(b)}
                  className={`rounded border px-2 py-1 font-mono text-[10px] transition-colors ${
                    band === b ? "border-orange-500/50 bg-orange-500/10 text-orange-200" : "border-slate-700 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {L(BAND_LABEL[b])}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
              <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} className="accent-cyan-400" />
              {t("sky.labels")}
            </label>
            <div className="flex flex-wrap gap-1">
              {LAYER_UI.map(({ k, label }) => (
                <button
                  key={k}
                  onClick={() => setLayers((l) => ({ ...l, [k]: !l[k] }))}
                  className={`rounded border px-2 py-1 font-mono text-[10px] transition-colors ${
                    layers[k] ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200" : "border-slate-700 text-slate-500 hover:text-slate-300"
                  }`}
                >
                  {L(label)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Harita */}
        <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-800 px-4 py-2.5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
              <Sparkles className="h-4 w-4 text-cyan-400" /> {t("sky.mapTitle")}
            </h3>
            <span className="font-mono text-[10px] text-slate-500">
              {system === "gal" ? t("sky.galCoords") : t("sky.eqCoords")} · {filtered.length}/{SKY_SOURCES.length} {t("sky.sources")}
            </span>
            <span className="ml-auto font-mono text-[10px] text-slate-500">{t("sky.markerSize")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-4 py-2 font-mono text-[10px]">
            <button
              onClick={() => onToggleBatchMode?.()}
              aria-pressed={!!batchMode}
              className={`rounded border px-2.5 py-1 ${batchMode ? "border-amber-500/60 bg-amber-500/15 text-amber-200" : "border-slate-700 text-slate-400 hover:text-slate-200"}`}
            >
              ☑ {t("batch.batchMode")} · {(batchIds ?? []).length} {t("batch.count")}
            </button>
            {batchMode && <span className="text-slate-500">{lang === "tr" ? "Haritaya tıklayarak kaynak ekleyin/çıkarın" : "Click sources on the map to add/remove"}</span>}
          </div>
          <div ref={wrapRef} className="relative w-full" onMouseMove={onMove} onMouseLeave={() => { setTip(null); setHovered(null); }} onClick={(e) => { const h = pick(e.clientX, e.clientY); if (!h) return; if (batchMode) onToggleBatch?.(h.s.id); else setSelected(h.s.id); }}>
            <TouchViewport>
              <canvas ref={canvasRef} className="block w-full cursor-crosshair" style={{ aspectRatio: "2 / 1" }} />
            </TouchViewport>
            {tip && (
              <div
                className="pointer-events-none absolute z-20 w-60 rounded border border-slate-700 bg-[#05080f]/95 p-2.5 font-mono text-[10px] leading-relaxed shadow-xl"
                style={{ left: Math.min(tip.x + 14, (size.w || 400) - 250), top: Math.max(6, tip.y - 60) }}
                dangerouslySetInnerHTML={{
                  __html: `<div style="color:${CAT_MAP[tip.s.cat].color};font-weight:700">${sourceName(tip.s, lang)}</div>
                    <div style="color:#94a3b8">${categoryLabel(CAT_MAP[tip.s.cat], lang)}</div>
                    <div style="color:#e2e8f0">α ${fmtRa(tip.s.ra)} · δ ${fmtDec(tip.s.dec)}</div>
                    <div style="color:#e2e8f0">l ${eqToGal(tip.s.ra, tip.s.dec).l.toFixed(1)}° · b ${eqToGal(tip.s.ra, tip.s.dec).b.toFixed(1)}°</div>
                    <div style="color:#7dd3fc">F ≈ ${tip.s.flux.toExponential(1)} ph cm⁻² s⁻¹</div>`,
                }}
              />
            )}
          </div>
          {/* kategori lejantı */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-800 px-4 py-2.5">
            {CATEGORIES.map((c) => {
              const on = cats.has(c.key);
              return (
                <button
                  key={c.key}
                  onClick={() =>
                    setCats((prev) => {
                      const n = new Set(prev);
                      if (n.has(c.key)) n.delete(c.key);
                      else n.add(c.key);
                      return n.size === 0 ? new Set(CATEGORIES.map((x) => x.key)) : n;
                    })
                  }
                  title={categoryDesc(c, lang)}
                  className={`flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] transition-all ${
                    on ? "border-slate-600 bg-slate-800/60 text-slate-200" : "border-slate-800 text-slate-600 line-through"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: on ? (colorBlind ? CB_COLORS[CATEGORIES.indexOf(c) % CB_COLORS.length] : c.color) : "#334155" }} />
                  {c.short}
                  <span className="text-slate-500">{counts[c.key] ?? 0}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Detay paneli — Kaynak Merkezi */}
      <aside className="space-y-4">
        {sel ? (
          <SourceInspector
            source={sel}
            profile={profile ?? DEFAULT_PROFILE}
            onTapQuery={onTapQuery}
            onObserve={onObserve}
            onToggleFavorite={onToggleFavorite}
            onSetNote={onSetNote}
            onOpenDir={onOpenDir}
            onAddDownload={onAddDownload}
            onToggleBatch={onToggleBatch}
            inBatch={!!batchIds?.includes(sel.id)}
          />
        ) : (
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[11px] text-slate-400">
            <Info className="mb-2 h-4 w-4 text-cyan-400" /> {t("sky.clickHint")}
          </div>
        )}
      </aside>
    </div>
  );
}

/** Dashboard için kompakt, animasyonlu gerçek gökyüzü önizlemesi. */
export function SkyPreview({ onOpen }: { onOpen: () => void }) {
  const { t } = useT();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const [w, setW] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => setW(el.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geom: MapGeom = useMemo(() => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const ww = Math.max(320, w);
    return { w: Math.round(ww * dpr), h: Math.round((ww / 2) * dpr), mode: "hammer", system: "gal", astro: true };
  }, [w]);

  useEffect(() => {
    if (!w) return;
    if (!baseRef.current) baseRef.current = document.createElement("canvas");
    buildBase(baseRef.current, geom, { band: true, grid: true, bubbles: true, stream: false, loops: false, background: true });
  }, [geom, w]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !w) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.width = geom.w;
    canvas.height = geom.h;
    let raf = 0;
    const loop = (t: number) => {
      ctx.clearRect(0, 0, geom.w, geom.h);
      if (baseRef.current) ctx.drawImage(baseRef.current, 0, 0);
      drawSources(ctx, geom, SKY_SOURCES, { labels: true, hovered: null, selected: null, t, minLabelFlux: 5e-7 });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [geom, w]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <canvas ref={canvasRef} className="block w-full" style={{ aspectRatio: "2 / 1" }} />
      <button
        onClick={onOpen}
        className="absolute right-3 top-3 flex items-center gap-1.5 rounded border border-cyan-500/50 bg-[#05080f]/85 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300 backdrop-blur transition-colors hover:bg-cyan-500/20"
      >
        <Maximize2 className="h-3.5 w-3.5" /> {t("sky.fullMap")} · {SKY_SOURCES.length} {t("sky.realSources")}
      </button>
    </div>
  );
}

/** Belirli konuma göre piksel konumu (bileşenler arası bağlantı için). */
export function pxFor(ra: number, dec: number, g: MapGeom) {
  return sourceToXY(ra, dec, g);
}
