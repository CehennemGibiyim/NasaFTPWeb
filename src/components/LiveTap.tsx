import { useEffect, useRef, useState } from "react";
import { Database, ExternalLink, Loader2, Play, Save, Wifi, WifiOff, Crosshair } from "lucide-react";
import { SKY_SOURCES } from "../data/skyCatalog";
import { angSep } from "../lib/astroTools";
import type { TapHistoryEntry, UserProfile } from "../lib/storage";
import { CopyButton, DataBadge, DownloadTextButton, PanelTitle } from "./ui/Bits";

import { TAP_URL } from "../lib/tapConfig";
import { publishTapResult } from "../lib/tapStore";
import { useT } from "../lib/i18n";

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

export interface TapSeed {
  ra: number;
  dec: number;
  radius: number;
  name: string;
  nonce: number;
}

export default function LiveTap({
  profile,
  onSaveQuery,
  onShowOnMap,
  seed,
  adqlSeed,
  onInspect,
  onRecordHistory,
  onClearHistory,
}: {
  profile: UserProfile;
  onSaveQuery: (label: string, query: string) => void;
  onShowOnMap: (id: string, name: string) => void;
  seed?: TapSeed | null;
  adqlSeed?: { query: string; label: string; nonce: number } | null;
  onInspect?: (ra: number, dec: number, name: string) => void;
  onRecordHistory?: (entry: TapHistoryEntry) => void;
  onClearHistory?: () => void;
}) {
  const [query, setQuery] = useState(PRESETS[0].query);
  const [label, setLabel] = useState(PRESETS[0].label);
  const [maxrec, setMaxrec] = useState(50);
  const [endpoint, setEndpoint] = useState(TAP_URL);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TapResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [helperTable, setHelperTable] = useState("chanmaster");
  const [helperRa, setHelperRa] = useState("83.633");
  const [helperDec, setHelperDec] = useState("22.014");
  const [helperRadius, setHelperRadius] = useState("0.5");
  const { t, lang } = useT();

  // Source Inspector -> Live TAP handoff
  useEffect(() => {
    if (!seed) return;
    setHelperRa(seed.ra.toFixed(5));
    setHelperDec(seed.dec.toFixed(5));
    setHelperRadius(String(seed.radius));
    const q = `SELECT TOP 50 name, ra, dec, exposure, instrument FROM ${helperTable} WHERE CONTAINS(POINT('ICRS',${seed.ra.toFixed(5)},${seed.dec.toFixed(5)}), CIRCLE('ICRS',${seed.ra.toFixed(5)},${seed.dec.toFixed(5)},${seed.radius}))=1`;
    setQuery(q);
    setLabel(`${seed.name} · ${seed.radius}°`);
    setResult(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.nonce]);

  // Visual ADQL Builder -> Live TAP handoff
  useEffect(() => {
    if (!adqlSeed) return;
    setQuery(adqlSeed.query);
    setLabel(adqlSeed.label);
    setResult(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adqlSeed?.nonce]);

  const record = (source: TapHistoryEntry["source"], rows: number, elapsedMs: number) => {
    onRecordHistory?.({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label, query, created: new Date().toISOString(), source, rows, elapsedMs,
    });
  };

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
      message: t("tap.fallbackMsg"),
      elapsedMs: 0,
    };
  }

  async function run(useFallbackIfFail = true) {
    setBusy(true);
    setResult(null);
    const t0 = performance.now();
    const controller = new AbortController();
    abortRef.current = controller;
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
      const elapsedMs = Math.round(performance.now() - t0);
      const r: TapResult = {
        ...parsed,
        source: "live",
        message: `HEASARC TAP'tan ${parsed.rows.length} satır alındı.`,
        elapsedMs,
      };
      setResult(r);
      publishTapResult({ columns: r.columns, rows: r.rows, source: r.source, query, capturedAt: new Date().toISOString() });
      record("live", parsed.rows.length, elapsedMs);
    } catch (e) {
      const elapsedMs = Math.round(performance.now() - t0);
      if (useFallbackIfFail) {
        const fb = localResults();
        setResult(fb);
        publishTapResult({ columns: fb.columns, rows: fb.rows, source: fb.source, query, capturedAt: new Date().toISOString() });
        record("local", fb.rows.length, elapsedMs);
      } else {
        setResult({
          columns: [], rows: [], source: "live",
          message: `TAP hatası: ${e instanceof Error ? e.message : String(e)} (CORS / ağ / sorgu sözdizimi)`,
          elapsedMs,
        });
        record("error", 0, elapsedMs);
      }
    } finally {
      window.clearTimeout(timer);
      abortRef.current = null;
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
        title={t("tap.title")}
        sub={t("tap.sub")}
        right={<DataBadge kind="real" detail="Canlı VOTable: https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync" />}
      />

      <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/[0.06] p-3 font-mono text-[11px] text-cyan-100/80">
        {t("ui.adcba0db")}<span className="text-cyan-300">{endpoint}</span> · FORMAT=votable ·{" "}
        <a
          href="https://heasarc.gsfc.nasa.gov/docs/archive/vo/instructions.html"
          target="_blank"
          rel="noreferrer"
          className="text-cyan-300 underline"
        >
          {t("ui.b938a553")}</a>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("tap.presets")}</span>
          {PRESETS.map((p) => (
            <button
              key={lang === "en" ? (PRESET_EN[p.label] ?? p.label) : p.label}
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
              {lang === "en" ? (PRESET_EN[p.label] ?? p.label) : p.label}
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
            {busy ? t("tap.running") : t("tap.run")}
          </button>
          {busy && (
            <button
              onClick={() => abortRef.current?.abort()}
              className="inline-flex items-center gap-1 rounded border border-rose-500/50 bg-rose-500/10 px-2.5 py-1.5 font-mono text-[10px] text-rose-300"
            >
              ✕ {t("tapbridge.cancel")}
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => void run(false)}
            className="rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-400 hover:text-slate-200 disabled:opacity-50"
          >
            {t("tap.liveOnly")}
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
            <Save className="h-3 w-3" /> {t("common.save")}
          </button>
          <CopyButton text={query} label={t("common.copy")} />
        </div>
        {profile.savedQueries.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-800 pt-3">
            <span className="font-mono text-[10px] text-slate-500">{t("tap.saved")}</span>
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
                <Wifi className="h-3.5 w-3.5" /> {t("tap.live")} · {result.elapsedMs} ms
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-300">
                <WifiOff className="h-3.5 w-3.5" /> {t("tap.fallback")}
              </span>
            )}
            <span className="font-mono text-[11px] text-slate-300">{result.message}</span>
            {csv && <DownloadTextButton text={csv} filename="heasarc_tap_result.csv" label={t("tap.csv")} />}
          </div>
          {result.rows.length > 0 ? (
            <div className="max-h-[460px] overflow-auto">
              <table className="w-full border-collapse text-left font-mono text-[10.5px]">
                <thead className="sticky top-0 bg-[#0d1526] text-slate-400">
                  <tr>
                    {result.columns.map((c, i) => (
                      <th key={i} className="border-b border-slate-800 px-3 py-2 uppercase">{c}</th>
                    ))}
                    {raIdx >= 0 && decIdx >= 0 && <th className="border-b border-slate-800 px-3 py-2">{t("tap.map")}</th>}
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
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onShowOnMap("", row[nameIdx] || `TAP #${i + 1}`)}
                              className="text-cyan-300 hover:underline"
                              title={t("tap.sendMap")}
                            >
                              °
                            </button>
                            <button
                              onClick={() => onInspect?.(Number.parseFloat(row[raIdx]), Number.parseFloat(row[decIdx]), row[nameIdx] || `TAP #${i + 1}`)}
                              className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                              title={t("tap.sendInspector")}
                            >
                              <Crosshair className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center gap-2 p-4 font-mono text-[11px] text-slate-500">
              <Database className="h-4 w-4" /> {t("tap.empty")}
            </div>
          )}
        </section>
      )}

      {result && raIdx >= 0 && decIdx >= 0 && result.rows.length > 0 && (
        <TapScatter rows={result.rows} raIdx={raIdx} decIdx={decIdx} title={t("tap.scatter")} />
      )}

      {/* ADQL Yardımcısı */}
      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">{t("tap.adqlHelper")}</h3>
          <span className="font-mono text-[10px] text-slate-500">{t("tap.circleHint")}</span>
        </div>
        <div className="mt-2 flex flex-wrap items-end gap-2 font-mono text-[10px]">
          <label className="text-slate-500">
            table
            <select value={helperTable} onChange={(e) => setHelperTable(e.target.value)} className="input-dark mt-1 block !w-32">
              {["chanmaster", "rosmaster", "xmmmaster", "fermigtrig", "swiftmaster"].map((tb) => (
                <option key={tb} value={tb}>{tb}</option>
              ))}
            </select>
          </label>
          <label className="text-slate-500">RA (°) <input value={helperRa} onChange={(e) => setHelperRa(e.target.value)} className="input-dark mt-1 block !w-24" /></label>
          <label className="text-slate-500">Dec (°) <input value={helperDec} onChange={(e) => setHelperDec(e.target.value)} className="input-dark mt-1 block !w-24" /></label>
          <label className="text-slate-500">r (°) <input value={helperRadius} onChange={(e) => setHelperRadius(e.target.value)} className="input-dark mt-1 block !w-16" /></label>
          <button
            onClick={() => {
              const ra = parseFloat(helperRa) || 83.633;
              const dec = parseFloat(helperDec) || 22.014;
              const rad = parseFloat(helperRadius) || 0.5;
              setQuery(`SELECT TOP 50 name, ra, dec, exposure, instrument FROM ${helperTable} WHERE CONTAINS(POINT('ICRS',${ra},${dec}), CIRCLE('ICRS',${ra},${dec},${rad}))=1`);
              setLabel(`${helperTable} cone (${ra}, ${dec}, ${rad}°)`);
            }}
            className="rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan-300 hover:bg-cyan-500/20"
          >
            {t("tap.insert")} CONTAINS
          </button>
          <button
            onClick={() => setQuery((q) => `${q.trim().replace(/;\s*$/, "")} ORDER BY ra`)}
            className="rounded border border-slate-700 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 hover:text-cyan-200"
          >
            + ORDER BY
          </button>
        </div>
      </section>

      {/* Sorgu Geçmişi */}
      <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
          <h3 className="font-mono text-[10px] uppercase tracking-wider text-slate-400">{t("tap.history")}</h3>
          <span className="font-mono text-[10px] text-slate-600">{profile.tapHistory.length}</span>
          {onClearHistory && profile.tapHistory.length > 0 && (
            <button onClick={onClearHistory} className="ml-auto font-mono text-[10px] text-rose-400 hover:text-rose-300">
              {t("common.clear")}
            </button>
          )}
        </div>
        {profile.tapHistory.length ? (
          <div className="divide-y divide-slate-800/60">
            {profile.tapHistory.slice(0, 10).map((h) => (
              <div key={h.id} className="flex flex-wrap items-center gap-2 px-4 py-2 font-mono text-[10px]">
                <span className={`rounded border px-1.5 py-0.5 text-[9px] ${h.source === "live" ? "border-emerald-500/40 text-emerald-300" : h.source === "local" ? "border-amber-500/40 text-amber-300" : "border-rose-500/40 text-rose-300"}`}>
                  {h.source.toUpperCase()}
                </span>
                <span className="min-w-0 flex-1 truncate text-slate-300" title={h.query}>{h.query}</span>
                <span className="text-slate-500">{h.rows} satır · {h.elapsedMs} ms</span>
                <button
                  onClick={() => { setQuery(h.query); setLabel(h.label); void run(true); }}
                  className="rounded border border-slate-700 px-2 py-0.5 text-cyan-300 hover:border-cyan-500/50"
                >
                  {lang === "tr" ? "Tekrarla" : "Replay"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="px-4 py-3 font-mono text-[10px] text-slate-600">
            {lang === "tr" ? "Henüz çalıştırılan sorgu yok." : "No queries executed yet."}
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-2">
        <a
          href="https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-cyan-300"
        >
          {t("tap.examples")} <ExternalLink className="h-3 w-3" />
        </a>
        <a
          href="https://heasarc.gsfc.nasa.gov/xamin/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-cyan-300"
        >
          {t("tap.xamin")} <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

/** Simple RA/Dec scatter of TAP results (real VOTable coordinates only). */
function TapScatter({ rows, raIdx, decIdx, title }: { rows: string[][]; raIdx: number; decIdx: number; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width = 720, H = c.height = 240;
    ctx.fillStyle = "#05080f";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(148,163,184,0.25)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (H / 4) * i;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const x = (W / 6) * i;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    ctx.fillStyle = "rgba(148,163,184,0.8)";
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillText("RA 0°", 6, H - 6);
    ctx.fillText("360°", W - 36, H - 6);
    ctx.fillText("+90°", 6, 14);
    ctx.fillText("−90°", 6, H / 2 + 4);
    ctx.fillStyle = "#22d3ee";
    for (const row of rows) {
      const ra = Number.parseFloat(row[raIdx]);
      const dec = Number.parseFloat(row[decIdx]);
      if (!Number.isFinite(ra) || !Number.isFinite(dec)) continue;
      const x = (((ra % 360) + 360) % 360) / 360 * W;
      const y = ((90 - Math.max(-90, Math.min(90, dec))) / 180) * H;
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }, [rows, raIdx, decIdx]);
  return (
    <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
      <h3 className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-400">{title} · {rows.length}</h3>
      <canvas ref={canvas} className="w-full rounded border border-slate-800" style={{ aspectRatio: "3 / 1" }} />
    </section>
  );
}

const PRESET_EN: Record<string, string> = {
  "Crab etrafındaki Chandra gözlemleri": "Chandra observations around the Crab",
  "Cassiopeia A çevresi (1°)": "Cassiopeia A surroundings (1°)",
  "ROSAT parlak kaynaklar (en yüksek sayaç)": "Bright ROSAT sources (highest count rate)",
  "Enum / tablo listesi (TAP_SCHEMA)": "Enum / table list (TAP_SCHEMA)",
};
