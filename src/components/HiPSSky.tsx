import { useEffect, useRef, useState } from "react";
import { ExternalLink, Globe2, Layers, RotateCcw } from "lucide-react";
import { SKY_SOURCES, CATEGORIES, CAT_MAP } from "../data/skyCatalog";
import { DataBadge, PanelTitle } from "./ui/Bits";

interface HiPSSurvey {
  id: string;
  label: string;
  hips: string;
  desc: string;
}

const SURVEYS: HiPSSurvey[] = [
  { id: "rass", label: "RASS (ROSAT All-Sky, 0.1–2.4 keV)", hips: "https://aladin.cds.unistra.fr/hips/CDS/P/ROSAT/rass_full.fits", desc: "Yumuşak X-ışını tüm gökyüzü" },
  { id: "fermi", label: "Fermi-LAT 4FGL (gama)", hips: "https://aladin.cds.unistra.fr/hips/CDS/P/Fermi/fermi_lat_4fgl", desc: "Gama ışını kaynakları" },
  { id: "dss", label: "DSS / PanSTARRS (optik)", hips: "https://aladin.cds.unistra.fr/hips/image/CDS/P/DSS/DSS2color", desc: "Optik gökyüzü arka planı" },
  { id: "gal", label: "Galaktik / IR (" + "2MASS)", hips: "https://aladin.cds.unistra.fr/hips/image/CDS/P/2MASS/2MASS-Kband", desc: "Kırmızıaltı Samanyolu" },
];

declare global {
  interface Window {
    A?: {
      aladin: (div: string | HTMLElement, options?: Record<string, unknown>) => {
        addOverlay: (url: string, opts?: Record<string, unknown>) => void;
        removeOverlay: (url: string) => void;
        addMarker: (ra: number, dec: number, opts?: Record<string, unknown>) => void;
        goto: (target: string, opts?: Record<string, unknown>) => void;
        zoomTo: (fov: number, opts?: Record<string, unknown>) => void;
        setBaseImageLayer: (url: string) => void;
        on: (event: string, cb: (...args: unknown[]) => void) => void;
      };
    };
  }
}

export default function HiPSSky({
  colorBlind,
  onShowOnMap,
}: {
  colorBlind: boolean;
  onShowOnMap: (id: string, name: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const aladinRef = useRef<ReturnType<NonNullable<Window["A"]>["aladin"]> | null>(null);
  const [scriptState, setScriptState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [active, setActive] = useState<string[]>(["rass", "dss"]);
  const [base, setBase] = useState("dss");
  const [selected, setSelected] = useState(SKY_SOURCES[0]);

  // Load Aladin Lite v3 from CDS (external HTTPS; no NASA FTP rewriting)
  useEffect(() => {
    if (window.A?.aladin) {
      setScriptState("ready");
      return;
    }
    setScriptState("loading");
    const s = document.createElement("script");
    s.src = "https://aladin.cds.unistra.fr/AladinLite/api/v3/latest/aladin.js";
    s.async = true;
    s.onload = () => (window.A?.aladin ? setScriptState("ready") : setScriptState("error"));
    s.onerror = () => setScriptState("error");
    document.head.appendChild(s);
  }, []);

  useEffect(() => {
    if (scriptState !== "ready" || !containerRef.current || aladinRef.current) return;
    try {
      const aladin = window.A!.aladin(containerRef.current, {
        survey: SURVEYS.find((x) => x.id === base)?.hips ?? SURVEYS[2].hips,
        target: `${selected.ra} ${selected.dec}`,
        fov: 6,
        cooFrame: "ICRSd",
        backgroundColor: "#05080f",
        showCooGridControl: true,
        showFovControl: true,
      });
      aladinRef.current = aladin;
      active.forEach((id) => {
        const s = SURVEYS.find((x) => x.id === id);
        if (s && s.id !== base) aladin.addOverlay(s.hips, { opacity: 0.55 });
      });
    } catch {
      setScriptState("error");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptState]);

  const toggle = (id: string) => {
    const a = aladinRef.current;
    const survey = SURVEYS.find((x) => x.id === id);
    if (!a || !survey) return;
    if (active.includes(id)) {
      a.removeOverlay(survey.hips);
      setActive((p) => p.filter((x) => x !== id));
    } else {
      a.addOverlay(survey.hips, { opacity: 0.55 });
      setActive((p) => [...p, id]);
    }
  };

  const setSurveyBase = (id: string) => {
    const survey = SURVEYS.find((x) => x.id === id);
    if (!survey) return;
    setBase(id);
    try {
      aladinRef.current?.setBaseImageLayer(survey.hips);
    } catch {
      // ignore if Aladin not initialised
    }
  };

  const goto = (ra: number, dec: number, label: string) => {
    try {
      aladinRef.current?.goto(`${ra} ${dec}`, { fov: 2 });
    } catch {
      // ignore
    }
    setSelected({ ...selected, ra, dec, name: label });
  };

  // Fallback SVG all-sky canvas when Aladin CDN is unavailable
  const W = 820, H = 410;
  const proj = (ra: number, dec: number) => {
    const lam = ((ra + 180) % 360 - 180) * Math.PI / 180;
    const phi = dec * Math.PI / 180;
    const x = (1 - Math.cos(phi) * Math.cos(lam / 2)) * (H / 2);
    const y = (1 + Math.cos(phi) * Math.sin(lam / 2)) * (H / 2);
    return { x: W / 2 - x, y: H / 2 + y };
  };

  return (
    <div className="space-y-4">
      <PanelTitle
        title="Aladin Lite / HiPS Gökyüzü Katmanları"
        sub="CDS Aladin Lite v3 ile gerçek HiPS gökyüzü mozaiklerini (RASS X-ışını, Fermi-LAT gama, DSS/PanSTARRS optik, 2MASS K-bandı) üst üste bindirin ve X-ışını kaynaklarını işaretleyin."
        right={<DataBadge kind="real" detail="CDS Aladin Lite + IVOA HiPS; internet erişimi gerekir" />}
      />

      <div className="grid gap-4 lg:grid-cols-[290px_1fr]">
        <section className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Layers className="h-4 w-4 text-cyan-400" /> HiPS Katmanları
          </h3>
          {SURVEYS.map((s) => (
            <div key={s.id} className="rounded border border-slate-800 bg-[#05080f] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] text-slate-200">{s.label}</span>
                <input
                  type="checkbox"
                  checked={active.includes(s.id)}
                  onChange={() => toggle(s.id)}
                  className="accent-cyan-400"
                />
              </div>
              <div className="mt-1 flex items-center justify-between font-mono text-[9px] text-slate-500">
                <span>{s.desc}</span>
                <button onClick={() => setSurveyBase(s.id)} className={base === s.id ? "text-emerald-300" : "text-slate-500 hover:text-cyan-300"}>
                  {base === s.id ? "● temel" : "temel yap"}
                </button>
              </div>
            </div>
          ))}

          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">Kaynak işaretle</div>
            <div className="flex flex-wrap gap-1">
              {SKY_SOURCES.slice(0, 16).map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setSelected(s); goto(s.ra, s.dec, s.name); onShowOnMap(s.id, s.name); }}
                  className="rounded border border-slate-700 px-1.5 py-0.5 font-mono text-[9.5px]"
                  style={{ color: colorBlind ? "#38bdf8" : CAT_MAP[s.cat].color }}
                  title={`${s.name} · ${s.cat}`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <a
            href="https://aladin.cds.unistra.fr/AladinLite/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:underline"
          >
            Aladin Lite'ı ayrı sekmede aç <ExternalLink className="h-3 w-3" />
          </a>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#05080f]">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-4 py-2.5 font-mono text-[10.5px]">
            <Globe2 className="h-4 w-4 text-cyan-400" />
            <span className="text-slate-200">{selected.name}</span>
            <span className="text-slate-500">RA {selected.ra.toFixed(3)}° · Dec {selected.dec.toFixed(3)}°</span>
            <span className="ml-auto text-slate-500">
              {scriptState === "ready" ? "Aladin Lite v3 yüklendi" : scriptState === "loading" ? "Aladin Lite yükleniyor…" : "Çevrimdışı Aitoff görünümü"}
            </span>
            <button onClick={() => goto(selected.ra, selected.dec, selected.name)} className="rounded border border-slate-700 px-2 py-0.5 text-slate-400 hover:text-cyan-300">
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>

          {scriptState === "ready" ? (
            <div ref={containerRef} className="h-[460px] w-full" />
          ) : (
            <div className="relative p-3">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
                <ellipse cx={W / 2} cy={H / 2} rx={H / 2} ry={H / 2} fill="#060b16" stroke="#1e3a5f" />
                {[-60, -30, 0, 30, 60].map((d) => (
                  <g key={d}>
                    <path
                      d={Array.from({ length: 73 }, (_, i) => {
                        const p = proj(i * 5, d);
                        return `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                      }).join(" ")}
                      fill="none" stroke="#1e293b" strokeWidth="0.6"
                    />
                  </g>
                ))}
                {SKY_SOURCES.map((s) => {
                  const p = proj(s.ra, s.dec);
                  return <circle key={s.id} cx={p.x} cy={p.y} r={1.8} fill={colorBlind ? "#38bdf8" : CAT_MAP[s.cat].color} />;
                })}
              </svg>
              <div className="mt-2 font-mono text-[10px] text-amber-300">
                {scriptState === "loading" ? "Aladin Lite (CDS) yükleniyor…" : "CDS Aladin Lite yüklenemedi (ağ engeli); yerel Aitoff önizlemesi gösteriliyor."}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2 border-t border-slate-800 px-4 py-2 font-mono text-[9.5px] text-slate-500">
            {CATEGORIES.slice(0, 7).map((c) => (
              <span key={c.key} className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: colorBlind ? "#38bdf8" : c.color }} />{c.short}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
