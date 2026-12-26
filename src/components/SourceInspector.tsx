import { useState } from "react";
import {
  CalendarDays,
  Crosshair,
  Database,
  Download,
  ExternalLink,
  FolderOpen,
  Star,
  Bookmark,
} from "lucide-react";
import { CAT_MAP, type SkySource, sourceName, categoryLabel, categoryDesc, SOURCE_NOTE_EN } from "../data/skyCatalog";
import { eqToGal, formatDec, formatRA } from "../lib/astroTools";
import { useT } from "../lib/i18n";
import type { UserProfile } from "../lib/storage";

const BAND_LABEL: Record<string, [string, string]> = {
  all: ["Tüm bantlar", "All bands"],
  soft: ["Yumuşak 0,1–2 keV", "Soft 0.1–2 keV"],
  med: ["Orta 2–10 keV", "Medium 2–10 keV"],
  hard: ["Sert 10–100 keV", "Hard 10–100 keV"],
  multi: ["Çok bantlı", "Multi-band"],
};

function fmtFlux(f: number): string {
  return `${f.toExponential(2)} ph cm⁻² s⁻¹`;
}

export function browseUrl(s: SkySource): string {
  const p = new URL("https://heasarc.gsfc.nasa.gov/db-perl/W3Browse/w3query.pl");
  p.searchParams.set("Basic", "on");
  p.searchParams.set("Coordinates", "Equatorial: R.A. Dec");
  p.searchParams.set("Entry", `${s.ra.toFixed(5)} ${s.dec.toFixed(5)}`);
  p.searchParams.set("Equinox", "2000");
  p.searchParams.set("Fields", "Standard");
  p.searchParams.set("GIFsize", "0");
  p.searchParams.set("NR", "NED");
  p.searchParams.set("Radius", "30'");
  p.searchParams.set("tablehead", "name=@All_Archives");
  return p.toString();
}

export default function SourceInspector({
  source,
  profile,
  onTapQuery,
  onObserve,
  onToggleFavorite,
  onSetNote,
  onOpenDir,
  onAddDownload,
  onToggleBatch,
  inBatch,
}: {
  source: SkySource;
  profile: UserProfile;
  onTapQuery?: (ra: number, dec: number, radius: number, name: string) => void;
  onObserve?: (ra: number, dec: number, name: string) => void;
  onToggleFavorite?: (id: string) => void;
  onSetNote?: (id: string, text: string) => void;
  onOpenDir?: (dir: string) => void;
  onAddDownload?: (path: string) => void;
  onToggleBatch?: (id: string) => void;
  inBatch?: boolean;
}) {
  const { t, lang } = useT();
  const [radius, setRadius] = useState(0.5);
  const [noteOpen, setNoteOpen] = useState(false);
  const gal = eqToGal(source.ra, source.dec);
  const cat = CAT_MAP[source.cat];
  const catLabel = source.cat === "tap" ? (lang === "tr" ? "TAP VOTable kaynağı" : "TAP VOTable source") : categoryLabel(cat, lang);
  const fav = profile.favorites.includes(source.id);
  const note = profile.notes[source.id] ?? "";

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
      <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
        <Crosshair className="h-4 w-4" style={{ color: cat.color }} />
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">
          {lang === "tr" ? "Seçili kaynak" : "Selected source"}
        </span>
        {onToggleBatch && (
          <button
            onClick={() => onToggleBatch(source.id)}
            aria-pressed={!!inBatch}
            className={`ml-auto rounded border px-2 py-0.5 font-mono text-[9px] ${inBatch ? "border-amber-500/60 bg-amber-500/15 text-amber-200" : "border-slate-700 text-slate-400 hover:text-slate-200"}`}
          >
            {inBatch ? "✓ " : "☐ "}{t("batch.batchMode")}
          </button>
        )}
        {fav && <Star className={`h-3.5 w-3.5 fill-amber-400 text-amber-400 ${onToggleBatch ? "" : "ml-auto"}`} />}
      </div>
      <div className="p-4">
        <h4 className="font-display text-lg font-bold leading-tight text-slate-100">{sourceName(source, lang)}</h4>
        <p className="mt-1 font-mono text-[10px] text-slate-500">{source.alt ?? source.id}</p>
        <span
          className="mt-2 inline-block rounded border px-2 py-0.5 font-mono text-[10px]"
          style={{ borderColor: cat.color + "66", backgroundColor: cat.color + "14", color: cat.color }}
        >
          {catLabel}
        </span>

        <dl className="mt-4 space-y-1.5 font-mono text-[11px]">
          {[
            ["RA (J2000)", formatRA(source.ra)],
            ["Dec (J2000)", formatDec(source.dec)],
            [lang === "tr" ? "Galaktik l, b" : "Galactic l, b", `${gal.l.toFixed(2)}°, ${gal.b.toFixed(2)}°`],
            [lang === "tr" ? "Akı (2–10 keV)" : "Flux (2–10 keV)", fmtFlux(source.flux)],
            [lang === "tr" ? "Mesafe" : "Distance", source.dist],
            [lang === "tr" ? "Bant" : "Band", BAND_LABEL[source.band][lang === "tr" ? 0 : 1]],
            [lang === "tr" ? "Araç" : "Instrument", source.instr],
            [lang === "tr" ? "Keşif / ilk" : "Discovery / first", String(source.year)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-slate-800/70 pb-1.5">
              <dt className="shrink-0 text-slate-500">{k}</dt>
              <dd className="text-right text-slate-200">{v}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-3 text-[12px] leading-relaxed text-slate-400">{lang === "en" ? (SOURCE_NOTE_EN[source.id] ?? categoryDesc(cat, lang)) : source.note}</p>

        {/* Cross-tool actions */}
        <div className="mt-4 space-y-2 rounded border border-cyan-500/25 bg-cyan-500/[0.05] p-3">
          <div className="flex items-center justify-between font-mono text-[10px] text-cyan-200">
            <span className="flex items-center gap-1.5"><Database className="h-3.5 w-3.5" /> {t("inspector.tap")}</span>
            <label className="flex items-center gap-1 text-slate-400">
              r =
              <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="input-dark !py-0.5 !text-[10px]">
                {[0.1, 0.25, 0.5, 1, 2].map((r) => <option key={r} value={r}>{r}°</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {onTapQuery && (
              <button
                onClick={() => onTapQuery(source.ra, source.dec, radius, source.name)}
                className="flex items-center justify-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1.5 font-mono text-[10px] text-emerald-300 hover:bg-emerald-500/20"
              >
                <Database className="h-3 w-3" /> {t("inspector.runTap")}
              </button>
            )}
            {onObserve && (
              <button
                onClick={() => onObserve(source.ra, source.dec, source.name)}
                className="flex items-center justify-center gap-1 rounded border border-slate-700 px-2 py-1.5 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50"
              >
                <CalendarDays className="h-3 w-3" /> {t("inspector.plan")}
              </button>
            )}
            {onToggleFavorite && (
              <button
                onClick={() => onToggleFavorite(source.id)}
                className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono text-[10px] ${fav ? "border-amber-500/50 bg-amber-500/10 text-amber-300" : "border-slate-700 text-slate-400 hover:text-amber-200"}`}
              >
                <Star className={`h-3 w-3 ${fav ? "fill-amber-400" : ""}`} /> {fav ? t("inspector.unstar") : t("inspector.star")}
              </button>
            )}
            {onSetNote && (
              <button
                onClick={() => setNoteOpen((v) => !v)}
                className={`flex items-center justify-center gap-1 rounded border px-2 py-1.5 font-mono text-[10px] ${note ? "border-cyan-500/40 text-cyan-300" : "border-slate-700 text-slate-400 hover:text-cyan-200"}`}
              >
                <Bookmark className="h-3 w-3" /> {noteOpen ? t("common.close") : (note ? t("inspector.editNote") : t("inspector.addNote"))}
              </button>
            )}
          </div>
          {noteOpen && onSetNote && (
            <textarea
              value={note}
              onChange={(e) => onSetNote(source.id, e.target.value)}
              rows={3}
              placeholder={t("inspector.notePlaceholder")}
              className="input-dark w-full resize-y text-[11px]"
            />
          )}
        </div>

        <div className="mt-3">
          <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
            {t("inspector.archiveDirs")}
          </div>
          <div className="flex flex-wrap gap-1">
            {source.missions.map((m) => {
              const dir = m.trim();
              return (
                <span key={m} className="flex items-center gap-0.5 rounded border border-slate-700 bg-slate-900">
                  <button
                    onClick={() => onOpenDir?.(dir)}
                    className="flex items-center gap-1 px-1.5 py-1 font-mono text-[10px] text-amber-300 hover:border-amber-500/50 hover:bg-amber-500/10"
                    title="Dosya Gezgini'nde aç"
                  >
                    <FolderOpen className="h-3 w-3" /> /{dir}
                  </button>
                  {onAddDownload && (
                    <button
                      onClick={() => onAddDownload(`/${dir}`)}
                      className="px-1 py-1 font-mono text-[10px] text-cyan-400 hover:text-emerald-300"
                      title="İndirme planına ekle"
                    >
                      +
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {[
            {
              label: "SkyView",
              url: `https://skyview.gsfc.nasa.gov/current/cgi/runquery.pl?Position=${source.ra}%20${source.dec}&Coordinates=Equatorial&Era=J2000&Dezoom=4&Returns=HTML&Survey=RASS2&Survey=DSS`,
            },
            { label: "SIMBAD", url: `https://simbad.u-strasbg.fr/simbad/sim-coo?Coord=${source.ra}+${source.dec}&Radius=0,1667&Radius.unit=deg` },
            {
              label: "HEASARC Browse",
              url: browseUrl(source),
              title: `${sourceName(source, lang)} · 30′ koni araması`,
            },
            { label: "XAMIN", url: "https://heasarc.gsfc.nasa.gov/xamin/" },
            { label: "NASA FTPS", url: `ftp://heasarc.gsfc.nasa.gov/${source.missions[0]?.trim() ?? ""}/`, title: "Port 21 · Explicit TLS · Pasif · anonymous" },
            { label: "Data provenance", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
          ].map((l) => (
            <a
              key={l.label}
              href={l.url}
              target="_blank"
              rel="noreferrer"
              title={l.title}
              className="flex items-center justify-center gap-1.5 rounded border border-slate-700 px-2 py-2 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-200"
            >
              <ExternalLink className="h-3 w-3" /> {l.label}
            </a>
          ))}
        </div>
        {onAddDownload && (
          <button
            onClick={() => onAddDownload(`/${source.missions[0]?.trim() ?? "fermi"}`)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded border border-cyan-500/30 bg-cyan-500/[0.06] px-2 py-1.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/15"
          >
            <Download className="h-3 w-3" /> {t("inspector.addDownload")}
          </button>
        )}
      </div>
    </div>
  );
}
