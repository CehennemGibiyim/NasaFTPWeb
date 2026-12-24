import { useState } from "react";
import { Database, ExternalLink, Loader2, Play, Save, Wifi, WifiOff } from "lucide-react";
import { SKY_SOURCES } from "../data/skyCatalog";
import { angSep } from "../lib/astroTools";
import type { UserProfile } from "../lib/storage";
import { CopyButton, DataBadge, DownloadTextButton, PanelTitle } from "./ui/Bits";

import { TAP_URL } from "../lib/tapConfig";

const PRESETS = [
  {
    label: "Crab etrafındaki Chandra gözlemleri",
    query: "SELECT TOP 50 name, ra, dec, exposure, obsid, instrument FROM chanmaster WHERE CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',83.633,22.014,0.5))=1",
  },
  {
    label: "Cassiopeia A çevresi (1°)",
    query: "SELECT TOP 50 name, ra, dec, exposure, instrument FROM chanmaster WHERE CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',350.858,58.803,1.0))=1",
  },
  {
    label: "ROSAT parlak kaynaklar (en yüksek sayaç)",
    query: "SELECT TOP 50 name, ra, dec, count_rate FROM rosmaster WHERE count_rate > 10 ORDER BY count_rate DESC",
  },
  {
    label: "Enum / tablo listesi (TAP_SCHEMA)",
    query: "SELECT TOP 30 table_name, description FROM TAP_SCHEMA.tables WHERE table_name LIKE '%master%'",
  },
];

interface TapResult {
  columns: string[];
  rows: string[][];
  source: "live" | "local";
  message: string;
  elapsedMs: number;
}

/** Parse IVOA VOTable XML (TABLEDATA) into a simple string matrix. */
function parseVotable(xml: string): { columns: string[]; rows: string[][] } {
  const doc = new DOMParser().parseFromString(xml, "text/xml");
  const err = doc.querySelector("INFO[name=QUERY_STATUS][value=ERROR], INFO[value=ERROR]");
  if (err) throw new Error(err.textContent?.trim() || "TAP sorgu hatası");
  const table = doc.querySelector("TABLE");
  if (!table) throw new Error("VOTable içinde TABLE bulunamadı");
  const columns = Array.from(table.querySelectorAll("FIELD")).map(
    (f) => f.getAttribute("name") || f.getAttribute("ID") || "col"
  );
  const rows = Array.from(table.querySelectorAll("TABLEDATA TR")).map((tr) =>
    Array.from(tr.querySelectorAll("TD")).map((td) => (td.textContent ?? "").trim())
  );
  return { columns, rows };
}

/** Parse simple CSV result as fallback. */
function parseCsv(text: string): { columns: string[]; rows: string[][] } {
  const lines = text.trim().split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
  if (!lines.length) return { columns: [], rows: [] };
  const split = (l: string) => l.split(",").map((v) => v.replace(/^"|"$/g, "").trim());
  return { columns: split(lines[0]), rows: lines.slice(1).map(split) };
}

export default function LiveTap({
  profile,
  onSaveQuery,
  onShowOnMap,
}: {
  profile: UserProfile;
  onSaveQuery: (label: string, query: string) => void;
  onShowOnMap: (id: string, name: string) => void;
}) {
  const [query, setQuery] = useState(PRESETS[0].query);
  const [label, setLabel] = useState(PRESETS[0].label);
  const [maxrec, setMaxrec] = useState(50);
  const [endpoint, setEndpoint] = useState(TAP_URL);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TapResult | null>(null);

  function localResults(): TapResult {
    // Extract a CIRCLE('ICRS',ra,dec,radius) if present and match built-in catalog
    const m = query.match(/CIRCLE\(\s*'ICRS'\s*,\s*([\d.]+)\s*,\s*([+-]?[\d.]+)\s*,\s*([\d.]+)\s*\)/i);
    const ra = m ? parseFloat(m[1]) : 83.633;
    const dec = m ? parseFloat(m[2]) : 22.014;
    const rad = m ? parseFloat(m[3]) : 2;
    const matches = SKY_SOURCES.map((s) => ({ s, d: angSep(ra, dec, s.ra, s.dec) }))
      .filter((x) => x.d <= rad)
      .sort((a, b) => a.d - b.d)
      .slice(0, maxrec);
    return {
      columns: ["name", "ra", "dec", "sep_deg", "cat", "flux_ph_cm2_s"],
      rows: matches.map(({ s, d }) => [s.name, s.ra.toFixed(4), s.dec.toFixed(4), d.toFixed(3), s.cat, String(s.flux)]),
      source: "local",
      message: "Canlı TAP erişilemedi — yerel 71 kaynaklı katalogla eşleştirildi (çevrimdışı yedek).",
      elapsedMs: 0,
    };
  }

  async function run(useFallbackIfFail = true) {
    setBusy(true);
    setResult(null);
    const t0 = performance.now();
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 15000);
    try {
      const url = new URL(endpoint);
      url.searchParams.set("REQUEST", "doQuery");
      url.searchParams.set("LANG", "ADQL");
      url.searchParams.set("FORMAT", "votable");
      url.searchParams.set("MAXREC", String(maxrec));
      url.searchParams.set("QUERY", query);
      const resp = await fetch(url.toString(), { signal: controller.signal });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
      const text = await resp.text();
      let parsed: { columns: string[]; rows: string[][] };
      try {
        parsed = parseVotable(text);
      } catch {
        parsed = parseCsv(text);
      }
      setResult({
        ...parsed,
        source: "live",
        message: `HEASARC TAP'tan ${parsed.rows.length} satır alındı.`,
        elapsedMs: Math.round(performance.now() - t0),
      });
    } catch (e) {
      if (useFallbackIfFail) setResult(localResults());
      else
        setResult({
          columns: [],
          rows: [],
          source: "live",
          message: `TAP hatası: ${e instanceof Error ? e.message : String(e)} (CORS / ağ / sorgu sözdizimi)`,
          elapsedMs: Math.round(performance.now() - t0),
        });
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  const csv = result
    ? [result.columns.join(","), ...result.rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))].join("\n")
    : "";

  const raIdx = result?.columns.findIndex((c) => c.toLowerCase() === "ra") ?? -1;
  const decIdx = result?.columns.findIndex((c) => c.toLowerCase() === "dec") ?? -1;
  const nameIdx = result?.columns.findIndex((c) => c.toLowerCase() === "name") ?? -1;

  return (
    <div className="space-y-4">
      <PanelTitle
        title="Canlı HEASARC TAP / ADQL"
        sub="Tarayıcıdan doğrudan NASA HEASARC Virtual Observatory TAP servisine ADQL sorgusu gönderin. Ağ/CORS engellenirse otomatik olarak yerel 71 kaynaklı kataloğa düşer. Sunucu veya API anahtarı gerekmez."
        right={<DataBadge kind="real" detail="Canlı VOTable: https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync" />}
      />

      <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/[0.06] p-3 font-mono text-[11px] text-cyan-100/80">
        Uç nokta: <span className="text-cyan-300">{endpoint}</span> · FORMAT=votable ·{" "}
        <a
          href="https://heasarc.gsfc.nasa.gov/docs/archive/vo/instructions.html"
          target="_blank"
          rel="noreferrer"
          className="text-cyan-300 underline"
        >
          NASA ADQL kılavuzu ↗
        </a>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">Hazır sorgular:</span>
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => {
                setQuery(p.query);
                setLabel(p.label);
              }}
              className={`rounded border px-2 py-1 font-mono text-[10px] transition-colors ${
                label === p.label
                  ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                  : "border-slate-700 text-slate-400 hover:text-slate-200"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          spellCheck={false}
          rows={4}
          className="input-dark mt-3 w-full resize-y font-mono text-[11.5px] leading-relaxed"
          placeholder="SELECT TOP 50 name, ra, dec FROM chanmaster ..."
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            disabled={busy}
            onClick={() => void run(true)}
            className="inline-flex items-center gap-1.5 rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
            {busy ? "Sorgulanıyor…" : "ADQL Çalıştır"}
          </button>
          <button
            disabled={busy}
            onClick={() => void run(false)}
            className="rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 hover:text-slate-200 disabled:opacity-50"
          >
            Yalnızca Canlı (yedek yok)
          </button>
          <label className="flex items-center gap-2 font-mono text-[10px] text-slate-500">
            MAXREC
            <input
              type="number"
              min={1}
              max={1000}
              value={maxrec}
              onChange={(e) => setMaxrec(Math.min(1000, Math.max(1, Number(e.target.value))))}
              className="input-dark !w-20"
            />
          </label>
          <input
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            className="input-dark min-w-[240px] flex-1"
            title="TAP uç noktası"
          />
          <button
            onClick={() => onSaveQuery(label || "ADQL sorgusu", query)}
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:border-amber-500/50 hover:text-amber-200"
          >
            <Save className="h-3 w-3" /> Kaydet
          </button>
          <CopyButton text={query} />
        </div>
        {profile.savedQueries.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-800 pt-3">
            <span className="font-mono text-[10px] text-slate-500">Kayıtlı:</span>
            {profile.savedQueries.slice(0, 8).map((q) => (
              <button
                key={q.id}
                onClick={() => {
                  setQuery(q.query);
                  setLabel(q.label);
                }}
                className="rounded border border-slate-700 bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-amber-300 hover:border-amber-500/50"
              >
                {q.label}
              </button>
            ))}
          </div>
        )}
      </section>

      {result && (
        <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 px-4 py-2.5">
            {result.source === "live" ? (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-300">
                <Wifi className="h-3.5 w-3.5" /> CANLI TAP · {result.elapsedMs} ms
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300">
                <WifiOff className="h-3.5 w-3.5" /> YEREL YEDEK
              </span>
            )}
            <span className="font-mono text-[11px] text-slate-300">{result.message}</span>
            {csv && <DownloadTextButton text={csv} filename="heasarc_tap_result.csv" label="CSV" />}
          </div>
          {result.rows.length > 0 ? (
            <div className="max-h-[460px] overflow-auto">
              <table className="w-full border-collapse text-left font-mono text-[10.5px]">
                <thead className="sticky top-0 bg-[#0d1526] text-slate-400">
                  <tr>
                    {result.columns.map((c, i) => (
                      <th key={i} className="border-b border-slate-800 px-3 py-2 uppercase">{c}</th>
                    ))}
                    {raIdx >= 0 && decIdx >= 0 && <th className="border-b border-slate-800 px-3 py-2">Harita</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {result.rows.map((row, i) => (
                    <tr key={i} className="hover:bg-white/[0.03]">
                      {row.map((v, j) => (
                        <td key={j} className="max-w-[220px] truncate px-3 py-1.5 text-slate-300" title={v}>{v}</td>
                      ))}
                      {raIdx >= 0 && decIdx >= 0 && (
                        <td className="px-3 py-1.5">
                          <button
                            onClick={() => onShowOnMap("", row[nameIdx] || `TAP #${i + 1}`)}
                            className="text-cyan-300 hover:underline"
                            title="Gökyüzü haritasında odakla"
                          >
                            °
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-4 font-mono text-[11px] text-slate-500">
              <Database className="h-4 w-4" /> Sonuç yok veya sorgu hatası.
            </div>
          )}
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <a
          href="https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-cyan-300"
        >
          TAP Örnekleri <ExternalLink className="h-3 w-3" />
        </a>
        <a
          href="https://heasarc.gsfc.nasa.gov/xamin/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-cyan-300"
        >
          XAMIN Web Arayüzü <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
