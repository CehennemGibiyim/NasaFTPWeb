import { useMemo, useState } from "react";
import {
  Radar,
  Search,
  MapPin,
  ExternalLink,
  Table2,
  Copy,
  Check,
  Layers,
  Target,
  MoveUpRight,
} from "lucide-react";
import {
  CATEGORIES,
  CAT_MAP,
  SKY_SOURCES,
  coneSearch,
  eqToGal,
  fmtDec,
  fmtRa,
  resolveName,
  type ConeHit,
} from "../data/skyCatalog";

const QUICK = ["Crab Nebula", "Cygnus X-1", "Sagittarius A*", "M87", "Cassiopeia A", "GRB 221009A", "M31", "LMC", "Vela X-1", "Mrk 421"];

const RADII = [0.1, 0.25, 0.5, 1, 2, 5, 10, 20];

export default function CatalogQuery({ onShowOnMap }: { onShowOnMap: (id: string, name: string) => void }) {
  const [name, setName] = useState("Crab Nebula");
  const [ra, setRa] = useState(83.633);
  const [dec, setDec] = useState(22.014);
  const [radius, setRadius] = useState(5);
  const [hits, setHits] = useState<ConeHit[] | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [lastQuery, setLastQuery] = useState<{ ra: number; dec: number; r: number; label: string } | null>(null);

  const run = (rA: number, dE: number, r: number, label: string) => {
    setHits(coneSearch(rA, dE, r));
    setLastQuery({ ra: rA, dec: dE, r, label });
    setChosen(null);
  };

  const byName = () => {
    const s = resolveName(name);
    if (s) {
      setRa(s.ra);
      setDec(s.dec);
      run(s.ra, s.dec, radius, s.name);
    } else {
      run(ra, dec, radius, `${ra.toFixed(3)} ${dec.toFixed(3)}`);
    }
  };

  const useManual = () => run(ra, dec, radius, `${ra.toFixed(3)} ${dec.toFixed(3)}`);

  const catCounts = useMemo(() => {
    const m: Record<string, number> = {};
    hits?.forEach((h) => (m[h.source.cat] = (m[h.source.cat] ?? 0) + 1));
    return m;
  }, [hits]);

  const sel = hits?.find((h) => h.source.id === chosen) ?? null;

  const tdat = useMemo(() => {
    if (!hits || hits.length === 0 || !lastQuery) return "";
    const rows = hits.map(
      (h) =>
        `${h.source.name.padEnd(26)}|${h.source.ra.toFixed(5)}|${h.source.dec.toFixed(5)}|${h.gal.l.toFixed(3)}|${h.gal.b.toFixed(3)}|${h.sep.toFixed(4)}|${h.source.flux.toExponential(3)}|${h.source.band.toUpperCase().padEnd(5)}|${h.source.cat.toUpperCase()}|${h.source.missions.join(",")}`
    );
    return [
      "# HEASARC TDAT v2026.12 — sanal katalog çıktısı (cone search)",
      `# query: RA=${lastQuery.ra.toFixed(5)} Dec=${lastQuery.dec.toFixed(5)} radius=${lastQuery.r} deg`,
      `# date: ${new Date().toISOString().slice(0, 19)}Z · tables_searched: 912 · matched: ${hits.length}`,
      "# coldefs: name|ra_deg|dec_deg|gl_deg|gb_deg|sep_deg|flux_photon_cm2_s|band|class|missions",
      ...rows,
    ].join("\n");
  }, [hits, lastQuery]);

  const copyTdat = async () => {
    try {
      await navigator.clipboard.writeText(tdat);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* yok say */
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[380px_1fr]">
      {/* sorgu formu */}
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Radar className="h-4 w-4 text-cyan-400" /> CONE SEARCH
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
            Bir gökyüzü konumu ve yarıçap verin; arşivdeki {SKY_SOURCES.length} referans kaynağı ve bağlı görev dizinlerini döndürür.
            Gerçek HEASARC Browse 912+ tabloyu tarar.
          </p>

          <label className="mt-4 block font-mono text-[10px] uppercase tracking-wider text-slate-500">Obje adı</label>
          <div className="mt-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && byName()}
                placeholder="örn. Cygnus X-1"
                className="w-full rounded border border-slate-700 bg-slate-900 py-2 pl-7 pr-2 font-mono text-[11px] text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
            </div>
            <button onClick={byName} className="flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-2 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20">
              <MapPin className="h-3.5 w-3.5" /> çöz
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-1">
            {QUICK.map((q) => (
              <button
                key={q}
                onClick={() => {
                  setName(q);
                  const s = resolveName(q);
                  if (s) {
                    setRa(s.ra);
                    setDec(s.dec);
                    run(s.ra, s.dec, radius, s.name);
                  }
                }}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[9px] text-slate-400 hover:border-slate-500 hover:text-slate-200"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3 border-t border-slate-800 pt-3">
            <div>
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                <span>RA (deg)</span>
                <span className="text-slate-200">{ra.toFixed(4)}</span>
              </div>
              <input type="range" min={0} max={360} step={0.01} value={ra} onChange={(e) => setRa(+e.target.value)} className="mt-1 w-full accent-cyan-400" />
            </div>
            <div>
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                <span>Dec (deg)</span>
                <span className="text-slate-200">{dec.toFixed(4)}</span>
              </div>
              <input type="range" min={-90} max={90} step={0.01} value={dec} onChange={(e) => setDec(+e.target.value)} className="mt-1 w-full accent-cyan-400" />
            </div>
            <div>
              <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                <span>Arama yarıçapı</span>
                <span className="text-slate-200">{radius}°</span>
              </div>
              <input type="range" min={0.05} max={30} step={0.05} value={radius} onChange={(e) => setRadius(+e.target.value)} className="mt-1 w-full accent-amber-400" />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {RADII.map((r) => (
                  <button
                    key={r}
                    onClick={() => setRadius(r)}
                    className={`rounded border px-1.5 py-0.5 font-mono text-[9px] ${radius === r ? "border-amber-500/50 bg-amber-500/10 text-amber-200" : "border-slate-700 text-slate-500 hover:text-slate-300"}`}
                  >
                    {r}°
                  </button>
                ))}
              </div>
            </div>
            <button onClick={useManual} className="flex w-full items-center justify-center gap-2 rounded border border-emerald-500/50 bg-emerald-500/10 px-3 py-2 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/20">
              <Target className="h-4 w-4" /> Bu koordinatta ara
            </button>
          </div>
        </div>

        {/* özet dağılım */}
        {hits && (
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h4 className="font-display text-xs font-semibold tracking-wider text-slate-200">SINIF DAĞILIMI</h4>
            <div className="mt-2 space-y-1.5">
              {CATEGORIES.filter((c) => catCounts[c.key]).map((c) => (
                <div key={c.key} className="flex items-center gap-2 font-mono text-[10px]">
                  <span className="w-14 shrink-0 truncate text-slate-400">{c.short}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded bg-slate-800">
                    <span className="block h-full" style={{ width: `${(catCounts[c.key] / hits.length) * 100}%`, backgroundColor: c.color }} />
                  </span>
                  <span className="w-5 shrink-0 text-right text-slate-300">{catCounts[c.key]}</span>
                </div>
              ))}
              {hits.length === 0 && <p className="font-mono text-[11px] text-slate-500">Bu yarıçapta kaynak yok — yarıçapı büyütün.</p>}
            </div>
            {lastQuery && (
              <p className="mt-3 border-t border-slate-800 pt-2 font-mono text-[10px] leading-relaxed text-slate-500">
                Merkez: α {fmtRa(lastQuery.ra)} · δ {fmtDec(lastQuery.dec)}
                <br />
                Galaktik: l {eqToGal(lastQuery.ra, lastQuery.dec).l.toFixed(2)}° · b {eqToGal(lastQuery.ra, lastQuery.dec).b.toFixed(2)}°
                <br />
                "{lastQuery.label}" etrafında {lastQuery.r}° → {hits.length} eşleşme
              </p>
            )}
          </div>
        )}
      </div>

      {/* sonuçlar */}
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-800 px-4 py-2.5">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <Table2 className="h-4 w-4 text-emerald-400" /> EŞLEŞEN KAYNAKLAR
            </h3>
            <span className="font-mono text-[10px] text-slate-500">{hits ? `${hits.length} satır` : "sorgu bekleniyor"}</span>
            {hits && hits.length > 0 && (
              <a
                href={`https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=${lastQuery?.ra.toFixed(4)}%20${lastQuery?.dec.toFixed(4)}&Coordinates=Equatorial&Era=J2000&Dezoom=4&Returns=HTML&Survey=RASS2&Survey=DSS`}
                target="_blank"
                rel="noreferrer"
                className="ml-auto flex items-center gap-1.5 rounded border border-slate-700 px-2 py-1 font-mono text-[10px] text-cyan-300 hover:bg-slate-800"
              >
                <ExternalLink className="h-3 w-3" /> SkyView / Browse'te çalıştır
              </a>
            )}
          </div>

          {!hits ? (
            <div className="px-4 py-16 text-center font-mono text-xs text-slate-500">
              <Layers className="mx-auto mb-3 h-8 w-8 text-slate-700" />
              Soldan bir obje çözün ya da koordinat + yarıçap verin.
            </div>
          ) : hits.length === 0 ? (
            <div className="px-4 py-16 text-center font-mono text-xs text-slate-500">Eşleşme yok.</div>
          ) : (
            <div className="max-h-[380px] overflow-auto">
              <table className="w-full font-mono text-[11px]">
                <thead className="sticky top-0 bg-[#0a101d]">
                  <tr className="border-b border-slate-800 text-slate-500">
                    {["Kaynak", "Sınıf", "Δ (deg)", "α", "δ", "l", "b", "Akı", "Görevler"].map((h) => (
                      <th key={h} className="px-2.5 py-2 text-left font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {hits.map((h) => (
                    <tr
                      key={h.source.id}
                      onClick={() => setChosen(h.source.id)}
                      className={`cursor-pointer border-b border-slate-800/50 transition-colors ${chosen === h.source.id ? "bg-cyan-500/10" : "hover:bg-slate-800/40"}`}
                    >
                      <td className="px-2.5 py-1.5 text-slate-100">{h.source.name}</td>
                      <td className="px-2.5 py-1.5">
                        <span style={{ color: CAT_MAP[h.source.cat].color }}>{CAT_MAP[h.source.cat].short}</span>
                      </td>
                      <td className="px-2.5 py-1.5 text-amber-300">{h.sep.toFixed(3)}</td>
                      <td className="px-2.5 py-1.5 text-slate-400">{h.source.ra.toFixed(3)}</td>
                      <td className="px-2.5 py-1.5 text-slate-400">{h.source.dec.toFixed(3)}</td>
                      <td className="px-2.5 py-1.5 text-slate-400">{h.gal.l.toFixed(1)}</td>
                      <td className="px-2.5 py-1.5 text-slate-400">{h.gal.b.toFixed(1)}</td>
                      <td className="px-2.5 py-1.5 text-slate-300">{h.source.flux.toExponential(1)}</td>
                      <td className="px-2.5 py-1.5 text-slate-500">{h.source.missions.slice(0, 3).join(", ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* seçili kaynak detayı */}
        {sel && (
          <div className="rounded-lg border border-cyan-500/30 bg-[#0a101d] p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded" style={{ backgroundColor: CAT_MAP[sel.source.cat].color + "1f" }}>
                <MoveUpRight className="h-4 w-4" style={{ color: CAT_MAP[sel.source.cat].color }} />
              </span>
              <div>
                <h4 className="font-display text-base font-bold text-slate-100">{sel.source.name}</h4>
                <p className="font-mono text-[10px] text-slate-500">
                  {CAT_MAP[sel.source.cat].label} · {sel.sep.toFixed(3)}° ayrım · {sel.source.instr}
                </p>
              </div>
              <button
                onClick={() => onShowOnMap(sel.source.id, sel.source.name)}
                className="ml-auto flex items-center gap-1.5 rounded border border-cyan-500/50 bg-cyan-500/10 px-3 py-1.5 font-mono text-[11px] text-cyan-300 hover:bg-cyan-500/20"
              >
                <MapPin className="h-3.5 w-3.5" /> Haritada göster
              </button>
            </div>
            <p className="mt-3 text-[12px] leading-relaxed text-slate-400">{sel.source.note}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {sel.source.missions.map((m) => (
                <a
                  key={m}
                  href={`https://heasarc.gsfc.nasa.gov/FTP/${m}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-amber-300 hover:border-amber-500/50"
                >
                  /FTP/{m}
                </a>
              ))}
            </div>
          </div>
        )}

        {/* TDAT çıktısı */}
        {hits && hits.length > 0 && (
          <div className="rounded-lg border border-slate-800 bg-[#05080f]">
            <div className="flex items-center gap-3 border-b border-slate-800 px-4 py-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">TDAT önizleme · pipe-delimited</span>
              <button onClick={copyTdat} className="ml-auto flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:text-cyan-200">
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? "kopyalandı" : "kopyala"}
              </button>
            </div>
            <pre className="max-h-64 overflow-auto p-3 font-mono text-[10px] leading-relaxed text-emerald-200/90">{tdat}</pre>
          </div>
        )}
      </div>
    </div>
  );
}
