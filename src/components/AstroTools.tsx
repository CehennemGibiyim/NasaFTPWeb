import { useState } from "react";
import { Calculator, Clock, Compass, Orbit } from "lucide-react";
import {
  CRAB_ERG_CM2_S,
  KEV_TO_ANGSTROM,
  KEV_TO_HZ,
  dateToMjd,
  eqToGal,
  ergToMcrab,
  formatDec,
  formatRA,
  galToEq,
  jyToPhoton,
  luminosityDistance,
  mcrabToErg,
  mjdToDate,
  parseDec,
  parseRA,
  photonToJy,
} from "../lib/astroTools";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function AstroTools() {
  return (
    <div className="space-y-4">
      <PanelTitle
        title="Astro Araçlar & Birim Dönüştürücü"
        sub="X-ışını astronomisinde sık kullanılan akı, enerji, koordinat, kırmızıya kayma ve MJD dönüşümleri — tamamen tarayıcıda, formül şeffaf."
        right={<DataBadge kind="real" detail="Standart astrofizik sabitleri ve J2000 dönüş matrisi" />}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <FluxTool />
        <EnergyTool />
        <CoordsTool />
        <CosmoTimeTool />
      </div>
    </div>
  );
}

function Card({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Calculator;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
        <Icon className="h-4 w-4 text-cyan-400" /> {title}
      </h3>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}

function FluxTool() {
  const [unit, setUnit] = useState<"mcrab" | "erg" | "ph" | "jy">("mcrab");
  const [value, setValue] = useState(10);
  const [energy, setEnergy] = useState(2); // keV, for Jy/photon
  const v = Number.isFinite(value) ? value : 0;
  let erg = 0;
  let ph = 0;
  let jy = 0;
  if (unit === "mcrab") {
    erg = mcrabToErg(v);
    ph = v * 2.4;
    jy = photonToJy(ph, energy);
  } else if (unit === "erg") {
    erg = v;
    ph = erg / (energy * 1.602176634e-9);
    jy = photonToJy(ph, energy);
  } else if (unit === "ph") {
    ph = v;
    erg = ph * energy * 1.602176634e-9;
    jy = photonToJy(ph, energy);
  } else {
    jy = v;
    ph = jyToPhoton(v, energy);
    erg = ph * energy * 1.602176634e-9;
  }
  const mcrab = ergToMcrab(erg);
  return (
    <Card title="X-ışını Akısı (2–10 keV)" icon={Calculator}>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] text-slate-500">
          Değer
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(parseFloat(e.target.value))}
            className="input-dark mt-1 w-full font-mono"
          />
        </label>
        <label className="text-[10px] text-slate-500">
          Birim
          <select value={unit} onChange={(e) => setUnit(e.target.value as typeof unit)} className="input-dark mt-1 w-full font-mono">
            <option value="mcrab">mCrab</option>
            <option value="erg">erg cm⁻² s⁻¹</option>
            <option value="ph">ph cm⁻² s⁻¹</option>
            <option value="jy">Jansky (Jy)</option>
          </select>
        </label>
      </div>
      <label className="text-[10px] text-slate-500">
        Temsilî foton enerjisi (Jy ↔ ph için): {energy} keV
        <input
          type="range"
          min={0.2}
          max={20}
          step={0.1}
          value={energy}
          onChange={(e) => setEnergy(parseFloat(e.target.value))}
          className="mt-1 w-full accent-cyan-400"
        />
      </label>
      <div className="space-y-1.5 rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
        <Row k="mCrab" v={fmt(mcrab)} highlight={unit === "mcrab"} />
        <Row k="erg cm⁻² s⁻¹" v={erg.toExponential(4)} highlight={unit === "erg"} />
        <Row k="ph cm⁻² s⁻¹" v={fmt(ph)} highlight={unit === "ph"} />
        <Row k={`Jy (@${energy} keV)`} v={jy.toExponential(4)} highlight={unit === "jy"} />
      </div>
      <p className="font-mono text-[9.5px] leading-relaxed text-slate-600">
        1 Crab ≈ {CRAB_ERG_CM2_S.toExponential(1)} erg cm⁻² s⁻¹ (2–10 keV). Jy dönüşümü tek enerjili yaklaşımıdır.
      </p>
    </Card>
  );
}

function EnergyTool() {
  const [kev, setKev] = useState(6.4);
  const v = Number.isFinite(kev) && kev > 0 ? kev : 0.001;
  return (
    <Card title="Enerji ↔ Dalga Boyu ↔ Frekans" icon={Orbit}>
      <label className="text-[10px] text-slate-500">
        Enerji (keV)
        <div className="mt-1 flex items-center gap-2">
          <input
            type="number"
            min={0.0001}
            value={kev}
            onChange={(e) => setKev(parseFloat(e.target.value))}
            className="input-dark flex-1 font-mono"
          />
          <span className="font-mono text-[10px] text-amber-300">
            {kev === 6.4 ? "Fe Kα!" : kev >= 10 ? "Sert X-ışını" : kev >= 2 ? "Orta X-ışını" : "Yumuşak X-ışını"}
          </span>
        </div>
      </label>
      <div className="space-y-1.5 rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
        <Row k="eV" v={fmt(v * 1000)} />
        <Row k="Ångström (Å)" v={fmt(KEV_TO_ANGSTROM / v)} />
        <Row k="nm" v={fmt((KEV_TO_ANGSTROM / v) / 10)} />
        <Row k="Hz" v={(v * KEV_TO_HZ).toExponential(4)} />
        <Row k="Joule" v={(v * 1.602176634e-16).toExponential(4)} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {[0.5, 1.49, 6.4, 15, 50, 511].map((e) => (
          <button
            key={e}
            onClick={() => setKev(e)}
            className="rounded border border-slate-700 px-2 py-0.5 font-mono text-[10px] text-slate-400 hover:border-cyan-500/40 hover:text-cyan-200"
          >
            {e === 1.49 ? "Al Kα" : e === 6.4 ? "Fe Kα" : e === 511 ? "e⁻ annihilation" : `${e} keV`}
          </button>
        ))}
      </div>
    </Card>
  );
}

function CoordsTool() {
  const [dir, setDir] = useState<"eq2gal" | "gal2eq">("eq2gal");
  const [a, setA] = useState("83.633");
  const [b, setB] = useState("22.014");

  const out: { ra: number; dec: number; l: number; b: number; raFmt: string; decFmt: string } | null = (() => {
    if (dir === "eq2gal") {
      const ra = parseRA(a);
      const dec = parseDec(b);
      if (ra === null || dec === null) return null;
      const g = eqToGal(ra, dec);
      return { ra, dec, l: g.l, b: g.b, raFmt: formatRA(ra), decFmt: formatDec(dec) };
    }
    const l = parseFloat(a.replace("°", ""));
    const bb = parseFloat(b.replace("°", ""));
    if (!Number.isFinite(l) || !Number.isFinite(bb) || Math.abs(bb) > 90) return null;
    const eq = galToEq(l, bb);
    return { l: ((l % 360) + 360) % 360, b: bb, ra: eq.ra, dec: eq.dec, raFmt: formatRA(eq.ra), decFmt: formatDec(eq.dec) };
  })();

  return (
    <Card title="Koordinat Dönüştürücü (J2000)" icon={Compass}>
      <div className="flex gap-2">
        <button
          onClick={() => { setDir("eq2gal"); setA("83.633"); setB("22.014"); }}
          className={`flex-1 rounded border px-2 py-1.5 font-mono text-[10px] ${dir === "eq2gal" ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}
        >
          RA/Dec → l,b
        </button>
        <button
          onClick={() => { setDir("gal2eq"); setA("184.56"); setB("-5.78"); }}
          className={`flex-1 rounded border px-2 py-1.5 font-mono text-[10px] ${dir === "gal2eq" ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}
        >
          l,b → RA/Dec
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-[10px] text-slate-500">
          {dir === "eq2gal" ? "RA (° veya 12h 30m)" : "Galaktik l (°)"}
          <input value={a} onChange={(e) => setA(e.target.value)} className="input-dark mt-1 w-full font-mono" />
        </label>
        <label className="text-[10px] text-slate-500">
          {dir === "eq2gal" ? "Dec (° veya +22° 01′)" : "Galaktik b (°)"}
          <input value={b} onChange={(e) => setB(e.target.value)} className="input-dark mt-1 w-full font-mono" />
        </label>
      </div>
      {out ? (
        <div className="space-y-1.5 rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
          <Row k="RA (J2000)" v={`${out.ra.toFixed(5)}° · ${out.raFmt}`} />
          <Row k="Dec (J2000)" v={`${out.dec.toFixed(5)}° · ${out.decFmt}`} />
          <Row k="Galaktik l" v={`${out.l.toFixed(4)}°`} />
          <Row k="Galaktik b" v={`${out.b.toFixed(4)}°`} />
        </div>
      ) : (
        <p className="font-mono text-[11px] text-rose-400">Geçersiz koordinat girişi.</p>
      )}
    </Card>
  );
}

function CosmoTimeTool() {
  const [z, setZ] = useState(0.158); // 3C 273
  const [h0, setH0] = useState(70);
  const [mjd, setMjd] = useState("60000.5");
  const dm = luminosityDistance(z, h0);
  const date = mjdToDate(parseFloat(mjd));
  const validMjd = Number.isFinite(parseFloat(mjd)) && !Number.isNaN(date.getTime());
  return (
    <Card title="Kozmoloji & MJD ↔ UTC" icon={Clock}>
      <label className="text-[10px] text-slate-500">
        Kırmızıya kayma z (3C 273 ≈ 0.158)
        <input type="number" step={0.001} min={0} value={z} onChange={(e) => setZ(Math.max(0, parseFloat(e.target.value) || 0))} className="input-dark mt-1 w-full font-mono" />
      </label>
      <label className="text-[10px] text-slate-500">
        H₀ = {h0} km/s/Mpc (Ωm=0,3 · ΩΛ=0,7)
        <input type="range" min={50} max={90} step={1} value={h0} onChange={(e) => setH0(Number(e.target.value))} className="mt-1 w-full accent-cyan-400" />
      </label>
      <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[11px]">
        <Row k="Işık mesafesi (≈)" v={`${(dm / (1 + z)).toFixed(1)} Mpc`} />
        <Row k="Parlaklık mesafesi" v={`${dm.toFixed(1)} Mpc = ${(dm * 3.26156).toFixed(0)} Mly`} />
        <Row k="Gecikme süresi" v={`${(dm / (1 + z) / 306.6).toFixed(2)} Gyr`} />
      </div>
      <div className="flex gap-2">
        <label className="flex-1 text-[10px] text-slate-500">
          MJD
          <input value={mjd} onChange={(e) => setMjd(e.target.value)} className="input-dark mt-1 w-full font-mono" />
        </label>
        <label className="flex-1 text-[10px] text-slate-500">
          UTC (şimdi → MJD)
          <div className="mt-1 flex gap-1">
            <button
              onClick={() => setMjd(dateToMjd(new Date()).toFixed(5))}
              className="input-dark flex-1 font-mono hover:border-cyan-500/50"
            >
              {dateToMjd(new Date()).toFixed(3)}
            </button>
          </div>
        </label>
      </div>
      <div className="rounded border border-slate-800 bg-[#05080f] px-3 py-2 font-mono text-[11px]">
        <Row k="UTC" v={validMjd ? date.toISOString().replace("T", " ").slice(0, 19) : "geçersiz MJD"} />
      </div>
    </Card>
  );
}

function fmt(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  if (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3) return v.toExponential(4);
  return v.toPrecision(5);
}

function Row({ k, v, highlight }: { k: string; v: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-slate-500">{k}</span>
      <span className={highlight ? "text-cyan-300" : "text-slate-200"}>{v}</span>
    </div>
  );
}
