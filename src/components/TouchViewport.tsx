import { useRef, useState } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import { useT } from "../lib/i18n";

/** Pinch-to-zoom / one-finger pan viewport with explicit zoom controls. */
export default function TouchViewport({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const { t } = useT();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const gesture = useRef<{ dist: number; cx: number; cy: number; zoom: number; panX: number; panY: number } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    const ts = e.touches;
    if (ts.length === 2) {
      const dist = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
      gesture.current = {
        dist: Math.max(1, dist),
        cx: (ts[0].clientX + ts[1].clientX) / 2,
        cy: (ts[0].clientY + ts[1].clientY) / 2,
        zoom, panX: pan.x, panY: pan.y,
      };
    } else if (ts.length === 1) {
      gesture.current = { dist: 0, cx: ts[0].clientX, cy: ts[0].clientY, zoom, panX: pan.x, panY: pan.y };
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    const g = gesture.current;
    if (!g) return;
    const ts = e.touches;
    if (ts.length === 2) {
      const dist = Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
      const next = Math.min(4, Math.max(1, g.zoom * (dist / g.dist)));
      setZoom(next);
      setPan({
        x: g.panX + ((ts[0].clientX + ts[1].clientX) / 2 - g.cx),
        y: g.panY + ((ts[0].clientY + ts[1].clientY) / 2 - g.cy),
      });
    } else if (ts.length === 1) {
      if (zoom <= 1) return;
      setPan({
        x: Math.min(400, Math.max(-400, g.panX + (ts[0].clientX - g.cx))),
        y: Math.min(400, Math.max(-400, g.panY + (ts[0].clientY - g.cy))),
      });
    }
  };

  const reset = () => { setZoom(1); setPan({ x: 0, y: 0 }); gesture.current = null; };
  const step = (d: number) => setZoom((z) => Math.min(4, Math.max(1, +(z + d).toFixed(2))));

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ touchAction: "none" }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={() => { gesture.current = null; }}
      onTouchCancel={() => { gesture.current = null; }}
    >
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: "center center",
          transition: gesture.current ? "none" : "transform 120ms ease-out",
        }}
      >
        {children}
      </div>
      <div className="absolute bottom-2 right-2 z-30 flex items-center gap-1 rounded border border-slate-700 bg-[#05080f]/90 p-1 font-mono text-[10px]">
        <button onClick={() => step(0.25)} aria-label={t("touch.zoomIn")} title={t("touch.zoomIn")} className="rounded p-1 text-cyan-300 hover:bg-slate-800"><Plus className="h-3.5 w-3.5" /></button>
        <span className="min-w-[38px] text-center text-slate-300">{Math.round(zoom * 100)}%</span>
        <button onClick={() => step(-0.25)} aria-label={t("touch.zoomOut")} title={t("touch.zoomOut")} className="rounded p-1 text-cyan-300 hover:bg-slate-800"><Minus className="h-3.5 w-3.5" /></button>
        <button onClick={reset} aria-label={t("touch.reset")} title={t("touch.reset")} className="rounded p-1 text-slate-400 hover:bg-slate-800"><Maximize2 className="h-3.5 w-3.5" /></button>
      </div>
      <span className="pointer-events-none absolute left-2 top-2 z-30 hidden rounded bg-black/60 px-1.5 py-0.5 font-mono text-[9px] text-slate-400 sm:inline">{t("touch.hint")}</span>
    </div>
  );
}
