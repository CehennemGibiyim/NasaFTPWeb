import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Compass, Moon, Satellite, Sun } from "lucide-react";
import { SKY_SOURCES } from "../data/skyCatalog";
import { DEG, RAD, angSep, clamp, parseDec, parseRA } from "../lib/astroTools";
import { DataBadge, PanelTitle } from "./ui/Bits";
import { useT } from "../lib/i18n";
import { sourceName } from "../data/skyCatalog";

const SITES = [
  { name: "Araklı, Trabzon (TR)", nameEn: "Arakli, Trabzon (TR)", lat: 41.02, lon: 40.21, alt: 20 },
  { name: "TÜBİTAK TUG, Antalya (TR)", nameEn: "TUBITAK TUG, Antalya (TR)", lat: 36.82, lon: 30.35, alt: 2450 },
  { name: "Roque de los Muchachos (ES)", lat: 28.76, lon: -17.89, alt: 2396 },
  { name: "Paranal (CL)", lat: -24.63, lon: -70.40, alt: 2635 },
  { name: "Mauna Kea (US)", lat: 19.82, lon: -155.47, alt: 4205 },
];

const SPACE_CONSTRAINTS = [
  { name: "Chandra", min: 45, max: 120 },
  { name: "XMM-Newton", min: 70, max: 110 },
  { name: "NuSTAR", min: 30, max: 120 },
  { name: "Swift / XRT", min: 40, max: 130 },
];

/** Low-precision solar ephemeris (good to ~0.5°) for planning. */
function sunPosition(date: Date): { ra: number; dec: number } {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * DEG;
  const lambda = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * DEG;
  const eps = (23.439 - 0.0000004 * n) * DEG;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda)) * RAD;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda)) * RAD;
  return { ra: (ra + 360) % 360, dec };
}

function gmst(date: Date): number {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  return (280.46061837 + 360.98564736629 * d) % 360;
}

export interface PlanSeed {
  id?: string;
  name: string;
  ra: number;
  dec: number;
  nonce: number;
}

export default function ObservationPlanner({ seed }: { seed?: PlanSeed | null }) {
  const [mode, setMode] = useState<"ground" | "space">("ground");
  const { t, lang } = useT();
  const [sourceId, setSourceId] = useState(SKY_SOURCES[0].id);
  const [customRa, setCustomRa] = useState("");
  const [customDec, setCustomDec] = useState("");
  const [dateStr, setDateStr] = useState(() => new Date().toISOString().slice(0, 10));
  const [siteIdx, setSiteIdx] = useState(0);
  const [missionIdx, setMissionIdx] = useState(0);

  useEffect(() => {
    if (!seed) return;
    setCustomRa(seed.ra.toFixed(5));
    setCustomDec(seed.dec.toFixed(5));
    setMode("ground");
  }, [seed?.nonce]);

  const target = (() => {
    if (customRa.trim() && customDec.trim()) {
      const ra = parseRA(customRa);
      const dec = parseDec(customDec);
      if (ra !== null && dec !== null) return { name: "Özel hedef", ra, dec };
    }
    const s = SKY_SOURCES.find((x) => x.id === sourceId) ?? SKY_SOURCES[0];
    return { name: sourceName(s, lang), ra: s.ra, dec: s.dec };
  })();

  const midnight = new Date(`${dateStr}T00:00:00Z`);
  const sun = sunPosition(midnight);
  const site = SITES[siteIdx];
  const constraint = SPACE_CONSTRAINTS[missionIdx];

  const hours = useMemo(() => {
    const arr = [];
    for (let h = 0; h <= 24; h += 0.5) {
      const t = new Date(midnight.getTime() + h * 3600000);
      const lst = gmst(t) + site.lon;
      const H = (lst - target.ra) * DEG;
      const alt = Math.asin(
        clamp(
          Math.sin(site.lat * DEG) * Math.sin(target.dec * DEG) +
            Math.cos(site.lat * DEG) * Math.cos(target.dec * DEG) * Math.cos(H),
          -1,
          1
        )
      ) * RAD;
      const sunH = (lst - sun.ra) * DEG;
      const sunAlt = Math.asin(
        clamp(
          Math.sin(site.lat * DEG) * Math.sin(sun.dec * DEG) +
            Math.cos(site.lat * DEG) * Math.cos(sun.dec * DEG) * Math.cos(sunH),
          -1,
          1
        )
      ) * RAD;
      arr.push({ h, alt, sunAlt });
    }
    return arr;
  }, [dateStr, siteIdx, target.ra, target.dec, sun.ra, sun.dec]);

  const nightHours = hours.filter((p) => p.sunAlt < -12 && p.alt > 30).length * 0.5;
  const maxAlt = Math.max(...hours.map((p) => p.alt));

  const months = useMemo(() => {
    const year = midnight.getUTCFullYear();
    return Array.from({ length: 12 }, (_, m) => {
      const d = new Date(Date.UTC(year, m, 15));
      const sep = angSep(target.ra, target.dec, sunPosition(d).ra, sunPosition(d).dec);
      return { m, sep, ok: sep >= constraint.min && sep <= constraint.max };
    });
  }, [dateStr, target.ra, target.dec, constraint.min, constraint.max]);

  const W = 820;
  const H = 250;
  const x = (h: number) => 40 + (h / 24) * (W - 60);
  const y = (alt: number) => 20 + ((90 - alt) / 120) * (H - 45);
  const path = hours.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.h).toFixed(1)},${y(p.alt).toFixed(1)}`).join(" ");
  const sunPath = hours.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.h).toFixed(1)},${y(p.sunAlt).toFixed(1)}`).join(" ");

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("planner.title")}
        sub={t("planner.sub")}
        right={<DataBadge kind="model" detail="Düşük hassasiyetli Güneş efemeri + J2000 yükseklik geometrisi" />}
      />

      <section className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[11px]">
        <button
          onClick={() => setMode("ground")}
          className={`flex items-center gap-1.5 rounded border px-3 py-1.5 ${mode === "ground" ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}
        >
          <Compass className="h-3.5 w-3.5" /> {t("planner.ground")}
        </button>
        <button
          onClick={() => setMode("space")}
          className={`flex items-center gap-1.5 rounded border px-3 py-1.5 ${mode === "space" ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}
        >
          <Satellite className="h-3.5 w-3.5" /> {t("planner.space")}
        </button>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select value={sourceId} onChange={(e) => { setSourceId(e.target.value); setCustomRa(""); setCustomDec(""); }} className="input-dark">
            {SKY_SOURCES.slice(0, 30).map((s) => (
              <option key={s.id} value={s.id}>{sourceName(s, lang)}</option>
            ))}
          </select>
          <input value={customRa} onChange={(e) => setCustomRa(e.target.value)} placeholder="RA özel" className="input-dark !w-28" />
          <input value={customDec} onChange={(e) => setCustomDec(e.target.value)} placeholder="Dec özel" className="input-dark !w-24" />
          <label className="flex items-center gap-1 text-slate-400">
            <CalendarDays className="h-3.5 w-3.5" />
            <input type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} className="input-dark" />
          </label>
        </div>
      </section>

      {mode === "ground" ? (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 px-4 py-2.5">
            <span className="font-mono text-[11px] text-slate-200">{lang === "en" ? SITES[siteIdx].nameEn ?? target.name : target.name}</span>
            <select value={siteIdx} onChange={(e) => setSiteIdx(Number(e.target.value))} className="input-dark">
              {SITES.map((s, i) => (
                <option key={s.name} value={i}>{s.name}</option>
              ))}
            </select>
            <span className="ml-auto flex items-center gap-2 font-mono text-[10px] text-slate-400">
              <Moon className="h-3.5 w-3.5 text-indigo-300" /> Gece + &gt;30°: <strong className="text-emerald-300">{nightHours} saat</strong>
              <Sun className="ml-2 h-3.5 w-3.5 text-amber-400" /> {t("ui.27ad7877")}<strong className="text-cyan-300">{maxAlt.toFixed(1)}°</strong>
            </span>
          </div>
          <div className="overflow-x-auto p-3">
            <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[560px] w-full" role="img" aria-label="Hedef yükseklik grafiği">
              {[90, 60, 30, 0, -30, -60].map((a) => (
                <g key={a}>
                  <line x1={40} y1={y(a)} x2={W - 20} y2={y(a)} stroke="#1e293b" strokeDasharray="3 4" />
                  <text x={32} y={y(a) + 4} textAnchor="end" fill="#64748b" fontSize="10" className="font-mono">{a}°</text>
                </g>
              ))}
              {Array.from({ length: 13 }, (_, i) => i * 2).map((h) => (
                <text key={h} x={x(h)} y={H - 6} textAnchor="middle" fill="#64748b" fontSize="10" className="font-mono">
                  {String(h).padStart(2, "0")}:00
                </text>
              ))}
              <path d={sunPath} fill="none" stroke="#f59e0b" strokeOpacity="0.5" strokeWidth="1.3" strokeDasharray="4 3" />
              <path d={path} fill="none" stroke="#22d3ee" strokeWidth="2.2" />
              <text x={W - 24} y={20} textAnchor="end" fill="#22d3ee" fontSize="10" className="font-mono">─ Hedef</text>
              <text x={W - 24} y={34} textAnchor="end" fill="#f59e0b" fontSize="10" className="font-mono">{t("ui.d9875b5f")}</text>
            </svg>
          </div>
          <p className="border-t border-slate-800 px-4 py-2 font-mono text-[10px] text-slate-500">
            {t("ui.f7b222d4")}</p>
        </section>
      ) : (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] text-slate-200">{lang === "en" ? SITES[siteIdx].nameEn ?? target.name : target.name}</span>
            <select value={missionIdx} onChange={(e) => setMissionIdx(Number(e.target.value))} className="input-dark">
              {SPACE_CONSTRAINTS.map((c, i) => (
                <option key={c.name} value={i}>{c.name} ({t("plan.sunAngle")} {c.min}°–{c.max}°)</option>
              ))}
            </select>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {months.map(({ m, sep, ok }) => (
              <div
                key={m}
                className="rounded border p-2.5 font-mono text-[10.5px]"
                style={{ borderColor: ok ? "rgba(52,211,153,.45)" : "#1e293b", backgroundColor: ok ? "rgba(52,211,153,.08)" : "#05080f" }}
              >
                <div className="font-semibold text-slate-200">{new Date(2000, m, 1).toLocaleString("tr-TR", { month: "short" })}</div>
                <div className="mt-1 text-slate-400">Güneş: {sep.toFixed(0)}°</div>
                <div className={ok ? "text-emerald-300" : "text-slate-600"}>{ok ? "GÖZLENEBİLİR" : "kısıtlı"}</div>
              </div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] text-slate-500">
            {t("ui.a3adf776")}</p>
        </section>
      )}
    </div>
  );
}
