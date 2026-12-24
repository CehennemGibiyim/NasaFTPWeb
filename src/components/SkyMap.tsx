import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Globe2,
  Maximize2,
  Search,
  Layers,
  ExternalLink,
  FolderOpen,
  Crosshair,
  Sparkles,
  Info,
} from "lucide-react";
import {
  CATEGORIES,
  CAT_MAP,
  SKY_SOURCES,
  eqToGal,
  fmtDec,
  fmtFlux,
  fmtRa,
  type Band,
  type SkyCategory,
  type SkySource,
} from "../data/skyCatalog";
import { buildBase, drawSources, sourceToXY, type CoordSystem, type Hit, type LayerFlags, type MapGeom, type ProjMode } from "../lib/skyRender";

export interface SkyFocus {
  id: string;
  name: string;
}

interface Props {
  focus?: SkyFocus | null;
  onOpenDir?: (dir: string) => void;
  colorBlind?: boolean;
}

const CB_COLORS = [
  "#0072B2", "#E69F00", "#009E73", "#D55E00", "#56B4E9", "#CC79A7", "#F0E442", "#8DA0CB",
  "#66C2A5", "#FC8D62", "#A6D854", "#FFD92F", "#B3B3B3",
];

const BAND_LABEL: Record<Band | "all", string> = {
  all: "Tüm bantlar",
  soft: "Yumuşak 0,1–2 keV",
  med: "Orta 2–10 keV",
  hard: "Sert 10–100 keV",
  multi: "Çok bantlı",
};

function layerKey(k: keyof LayerFlags, label: string): { k: keyof LayerFlags; label: string } {
  return { k, label };
}

const LAYER_UI: { k: keyof LayerFlags; label: string }[] = [
  layerKey("band", "Samanyolu difüz emisyonu"),
  layerKey("grid", "Koordinat ızgarası"),
  layerKey("bubbles", "Fermi baloncukları"),
  layerKey("stream", "Magellan Akıntısı"),
  layerKey("loops", "Loop I kabuğu"),
  layerKey("background", "Kozmik X-ışını arka planı"),
];

export default function SkyMap({ focus, onOpenDir, colorBlind = false }: Props) {
  const reducedMotion = document.documentElement.dataset.reducedMotion === "true";
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const baseRef = useRef<HTMLCanvasElement | null>(null);
  const hitsRef = useRef<Hit[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [mode, setMode] = useState<ProjMode>("hammer");
  const [system, setSystem] = useState<CoordSystem>("gal");
  const [astro, setAstro] = useState(true);
  const [layers, setLayers] = useState<LayerFlags>({ band: true, grid: true, bubbles: true, stream: true, loops: true, background: true });
  const [labels, setLabels] = useState(true);
  const [band, setBand] = useState<Band | "all">("all");
  const [cats, setCats] = useState<Set<SkyCategory>>(new Set(CATEGORIES.map((c) => c.key)));
  const [q, setQ] = useState("");
  const [hovered, setHovered] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>("crab");
  const [tip, setTip] = useState<{ x: number; y: number; s: SkySource } | null>(null);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return SKY_SOURCES.filter(
      (s) =>
        cats.has(s.cat) &&
        (band === "all" || s.band === band || (band !== "multi" && s.band === "multi")) &&
        (!query || s.name.toLowerCase().includes(query) || s.id.includes(query) || (s.alt ?? "").toLowerCase().includes(query))
    );
  }, [cats, band, q]);

  useEffect(() => {
    if (!focus) return;
    setSelected(focus.id);
    setQ("");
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

  const sel = SKY_SOURCES.find((s) => s.id === selected) ?? null;
  const selGal = sel ? eqToGal(sel.ra, sel.dec) : null;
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
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 p-1">
              {(["hammer", "rect"] as ProjMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`rounded px-2 py-1 font-mono text-[10px] transition-colors ${mode === m ? "bg-cyan-500/20 text-cyan-200" : "text-slate-400 hover:text-slate-200"}`}
                >
                  {m === "hammer" ? "HAMMER-AITOFF" : "DİKDÖRTGEN"}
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
                  {sy === "gal" ? "GALAKTİK (l,b)" : "DIK (α,δ J2000)"}
                </button>
              ))}
            </div>
            <button
              onClick={() => setAstro((a) => !a)}
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-slate-600"
              title="Gökbilimsel görünüm: boylam sola artar"
            >
              <Globe2 className="h-3.5 w-3.5" /> Yön: {astro ? "gökbilimsel" : "coğrafi"}
            </button>
            <button
              onClick={() =>
                setLayers(({ band: true, grid: true, bubbles: true, stream: true, loops: true, background: true }))
              }
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-slate-600"
            >
              <Layers className="h-3.5 w-3.5" /> Tüm katmanlar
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
                  {BAND_LABEL[b]}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 font-mono text-[10px] text-slate-400">
              <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} className="accent-cyan-400" />
              kaynak etiketleri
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
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Harita */}
        <div className="relative overflow-hidden rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-800 px-4 py-2.5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
              <Sparkles className="h-4 w-4 text-cyan-400" /> GERÇEK X-IŞINI GÖKYÜZÜ HARİTASI
            </h3>
            <span className="font-mono text-[10px] text-slate-500">
              {system === "gal" ? "Galaktik koordinatalar · GC merkezde" : "J2000 dik koordinatalar"} · {filtered.length}/{SKY_SOURCES.length} kaynak
            </span>
            <span className="ml-auto font-mono text-[10px] text-slate-500">daire boyutu ≈ 2–10 keV akısı</span>
          </div>
          <div ref={wrapRef} className="relative w-full" onMouseMove={onMove} onMouseLeave={() => { setTip(null); setHovered(null); }} onClick={(e) => { const h = pick(e.clientX, e.clientY); if (h) setSelected(h.s.id); }}>
            <canvas ref={canvasRef} className="block w-full cursor-crosshair" style={{ aspectRatio: "2 / 1" }} />
            {tip && (
              <div
                className="pointer-events-none absolute z-20 w-60 rounded border border-slate-700 bg-[#05080f]/95 p-2.5 font-mono text-[10px] leading-relaxed shadow-xl"
                style={{ left: Math.min(tip.x + 14, (size.w || 400) - 250), top: Math.max(6, tip.y - 60) }}
                dangerouslySetInnerHTML={{
                  __html: `<div style="color:${CAT_MAP[tip.s.cat].color};font-weight:700">${tip.s.name}</div>
                    <div style="color:#94a3b8">${CAT_MAP[tip.s.cat].label}</div>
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
                  title={c.desc}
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

      {/* Detay paneli */}
      <aside className="space-y-4">
        {sel && selGal ? (
          <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
            <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
              <Crosshair className="h-4 w-4" style={{ color: CAT_MAP[sel.cat].color }} />
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Seçili kaynak</span>
            </div>
            <div className="p-4">
              <h4 className="font-display text-lg font-bold leading-tight text-slate-100">{sel.name}</h4>
              <p className="mt-1 font-mono text-[10px] text-slate-500">{sel.alt ?? sel.id}</p>
              <span
                className="mt-2 inline-block rounded border px-2 py-0.5 font-mono text-[10px]"
                style={{ borderColor: CAT_MAP[sel.cat].color + "66", backgroundColor: CAT_MAP[sel.cat].color + "14", color: CAT_MAP[sel.cat].color }}
              >
                {CAT_MAP[sel.cat].label}
              </span>

              <dl className="mt-4 space-y-1.5 font-mono text-[11px]">
                {[
                  ["RA (J2000)", fmtRa(sel.ra)],
                  ["Dec (J2000)", fmtDec(sel.dec)],
                  ["Galaktik l, b", `${selGal.l.toFixed(2)}°, ${selGal.b.toFixed(2)}°`],
                  ["Akı (2–10 keV)", fmtFlux(sel.flux)],
                  ["Mesafe", sel.dist],
                  ["Bant", BAND_LABEL[sel.band]],
                  ["Araç", sel.instr],
                  ["Keşif / ilk", String(sel.year)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 border-b border-slate-800/70 pb-1.5">
                    <dt className="shrink-0 text-slate-500">{k}</dt>
                    <dd className="text-right text-slate-200">{v}</dd>
                  </div>
                ))}
              </dl>

              <p className="mt-3 text-[12px] leading-relaxed text-slate-400">{sel.note}</p>

              <div className="mt-3">
                <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">Bu kaynağı içeren arşiv dizinleri</div>
                <div className="flex flex-wrap gap-1">
                  {sel.missions.map((m) => (
                    <button
                      key={m}
                      onClick={() => onOpenDir?.(m.trim())}
                      className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-1 font-mono text-[10px] text-amber-300 hover:border-amber-500/50 hover:bg-amber-500/10"
                    >
                      <FolderOpen className="h-3 w-3" /> /FTP/{m.trim()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <a
                  href={`https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=${sel.ra}%20${sel.dec}&Coordinates=Equatorial&Era=J2000&Dezoom=4&Returns=HTML&Survey=RASS2&Survey=DSS`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-2 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20"
                >
                  <ExternalLink className="h-3 w-3" /> SkyView
                </a>
                <a
                  href={`http://simbad.u-strasbg.fr/simbad/sim-coo?Coord=${sel.ra}+${sel.dec}&Radius=0,1667&Radius.unit=deg`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded border border-slate-700 px-2 py-2 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
                >
                  <ExternalLink className="h-3 w-3" /> SIMBAD
                </a>
                <a
                  href="https://heasarc.gsfc.nasa.gov/xamin/"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded border border-slate-700 px-2 py-2 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
                >
                  <ExternalLink className="h-3 w-3" /> XAMIN
                </a>
                <a
                  href={`https://heasarc.gsfc.nasa.gov/cgi-bin/W3Browse/w3query.pl?TableList=all_scs&Action=Submit`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded border border-slate-700 px-2 py-2 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
                >
                  <ExternalLink className="h-3 w-3" /> Browse
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[11px] text-slate-400">
            <Info className="mb-2 h-4 w-4 text-cyan-400" /> Haritadaki bir daireye tıklayarak seçin; detayları burada görünür.
          </div>
        )}

        {/* listedeki kaynaklar */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="border-b border-slate-800 px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            Görünen kaynaklar ({filtered.length})
          </div>
          <div className="max-h-72 overflow-y-auto">
            {[...filtered]
              .sort((a, b) => b.flux - a.flux)
              .map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelected(s.id)}
                  onMouseEnter={() => setHovered(s.id)}
                  onMouseLeave={() => setHovered(null)}
                  className={`flex w-full items-center gap-2 border-b border-slate-800/50 px-3 py-1.5 text-left font-mono text-[11px] transition-colors ${
                    selected === s.id ? "bg-cyan-500/10 text-cyan-200" : "text-slate-300 hover:bg-slate-800/50"
                  }`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CAT_MAP[s.cat].color }} />
                  <span className="truncate">{s.name}</span>
                  <span className="ml-auto shrink-0 text-[9px] text-slate-500">{fmtFlux(s.flux).replace(" ph cm⁻² s⁻¹", "")}</span>
                </button>
              ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h5 className="font-display text-xs font-semibold tracking-wider text-slate-200">HARİTA NOTLARI</h5>
          <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-slate-400">
            <li>• Daire çapı, kataloikteki <span className="text-slate-200">2–10 keV akısı</span> ile logaritmik ölçeklidir.</li>
            <li>• Samanyolu bandı, galaktik diskin üstel profilli modelidir (|b|≈5,5° skala yüksekliği + şiş kabarması); ROSAT/eROSITA tüm gökyüzü taramalarına nitel benzerlik taşır.</li>
            <li>• Fermi baloncukları Su et al. 2010 sınır eğrisinden, Magellan Akıntısı/Önder Kol Neri et al. ve Putman et al. HI haritalarından yaklaşık aktarılmıştır.</li>
            <li>• Konumlar J2000.0; akı/mesafe değerleri derleme ortalmasıdır, gözlem bazında değişir.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}

/** Dashboard için kompakt, animasyonlu gerçek gökyüzü önizlemesi. */
export function SkyPreview({ onOpen }: { onOpen: () => void }) {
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
        <Maximize2 className="h-3.5 w-3.5" /> Tam Harita · {SKY_SOURCES.length} gerçek kaynak
      </button>
    </div>
  );
}

/** Belirli konuma göre piksel konumu (bileşenler arası bağlantı için). */
export function pxFor(ra: number, dec: number, g: MapGeom) {
  return sourceToXY(ra, dec, g);
}
