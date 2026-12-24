import { useState } from "react";
import { Crosshair, FileUp, Loader2, Search } from "lucide-react";
import { SKY_SOURCES } from "../data/skyCatalog";
import { TAP_URL } from "../lib/tapConfig";
import { angSep, formatDec, formatRA, parseDec, parseRA } from "../lib/astroTools";
import { CopyButton, DataBadge, DownloadTextButton, PanelTitle } from "./ui/Bits";

interface InputSource {
  name: string;
  ra: number;
  dec: number;
}

interface Match {
  name: string;
  ra: number;
  dec: number;
  matchName: string;
  matchRa: number;
  matchDec: number;
  sep: number;
  cat: string;
  band: string;
  flux: number;
}

const SAMPLE = `name,ra,dec
Crab Nebula,83.6331,22.0145
Cas A,350.8578,58.8033
3C 273,187.2499,2.0524
Cyg X-1,299.5903,35.2016
Sgr A*,266.4168,-29.0078
Vela Pulsar,128.8360,-45.1764`;

export default function CrossMatch({ onShowOnMap }: { onShowOnMap: (id: string, name: string) => void }) {
  const [text, setText] = useState(SAMPLE);
  const [radius, setRadius] = useState(0.2);
  const [mode, setMode] = useState<"local" | "tap">("local");
  const [busy, setBusy] = useState(false);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tapCatalog, setTapCatalog] = useState("chanmaster");

  function parseInput(): InputSource[] {
    const lines = text.trim().split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#"));
    const out: InputSource[] = [];
    lines.forEach((line, i) => {
      const parts = line.split(/[,\t;]/).map((s) => s.trim().replace(/^"|"$/g, ""));
      const ra = parseRA(parts[1] ?? "");
      const dec = parseDec(parts[2] ?? "");
      if (ra !== null && dec !== null) out.push({ name: parts[0] || `Hedef ${i + 1}`, ra, dec });
    });
    return out;
  }

  const inputs = parseInput();

  async function run() {
    setError(null);
    setMatches(null);
    if (!inputs.length) {
      setError("En az bir geçerli RA/Dec satırı girin (name,ra,dec).");
      return;
    }
    if (mode === "local") {
      const out: Match[] = [];
      for (const s of inputs) {
        for (const c of SKY_SOURCES) {
          const sep = angSep(s.ra, s.dec, c.ra, c.dec);
          if (sep <= radius) out.push({ ...s, matchName: c.name, matchRa: c.ra, matchDec: c.dec, sep, cat: c.cat, band: c.band, flux: c.flux });
        }
      }
      setMatches(out.sort((a, b) => a.sep - b.sep));
      return;
    }

    // Live TAP cone search per input source; errors are reported, not silently faked
    setBusy(true);
    try {
      const out: Match[] = [];
      for (const s of inputs) {
        const query = `SELECT TOP 30 name, ra, dec FROM ${tapCatalog} WHERE CONTAINS(POINT('ICRS',${s.ra},${s.dec}), CIRCLE('ICRS',${s.ra},${s.dec},${radius}))=1`;
        const url = new URL(TAP_URL);
        url.searchParams.set("REQUEST", "doQuery");
        url.searchParams.set("LANG", "ADQL");
        url.searchParams.set("FORMAT", "votable");
        url.searchParams.set("QUERY", query);
        const resp = await fetch(url.toString());
        if (!resp.ok) throw new Error(`TAP HTTP ${resp.status}`);
        const doc = new DOMParser().parseFromString(await resp.text(), "text/xml");
        const errNode = doc.querySelector("INFO[value=ERROR]");
        if (errNode) throw new Error(errNode.textContent?.trim() || "TAP sorgu hatası");
        const fields = Array.from(doc.querySelectorAll("TABLE FIELD")).map((f) => f.getAttribute("name")?.toLowerCase() ?? "");
        const raIdx = fields.indexOf("ra");
        const decIdx = fields.indexOf("dec");
        const nameIdx = fields.indexOf("name");
        if (raIdx < 0 || decIdx < 0) continue;
        for (const tr of Array.from(doc.querySelectorAll("TABLEDATA TR"))) {
          const tds = Array.from(tr.querySelectorAll("TD")).map((td) => (td.textContent ?? "").trim());
          const tra = parseFloat(tds[raIdx]);
          const tdec = parseFloat(tds[decIdx]);
          if (!Number.isFinite(tra) || !Number.isFinite(tdec)) continue;
          const sep = angSep(s.ra, s.dec, tra, tdec);
          if (sep <= radius) {
            out.push({ ...s, matchName: tds[nameIdx] ?? "TAP kaynağı", matchRa: tra, matchDec: tdec, sep, cat: tapCatalog, band: "—", flux: 0 });
          }
        }
      }
      setMatches(out.sort((a, b) => a.sep - b.sep));
    } catch (e) {
      setError(`Canlı TAP başarısız: ${e instanceof Error ? e.message : String(e)}. Yerel katalogla eşleştirmeyi deneyin.`);
    } finally {
      setBusy(false);
    }
  }

  const csv = matches
    ? ["input,ra,dec,match,sep_arcmin,catalog,band", ...matches.map((m) =>
        [m.name, m.ra.toFixed(6), m.dec.toFixed(6), m.matchName, (m.sep * 60).toFixed(3), m.cat, m.band].join(",")
      )].join("\n")
    : "";

  return (
    <div className="space-y-4">
      <PanelTitle
        title="Katalog Çapraz Eşleştirme (Cross-Match)"
        sub="Kendi RA/Dec listenizi (CSV veya TSV) yükleyin; açısal mesafeyle yerel 71 kaynaklı X-ışını kataloğu veya canlı HEASARC TAP tablosuyla eşleştirin."
        right={<DataBadge kind={mode === "local" ? "model" : "real"} detail={mode === "local" ? "Yerleşik HEASARC tabanlı katalog" : `Canlı TAP: ${tapCatalog}`} />}
      />

      <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <FileUp className="h-4 w-4 text-cyan-400" /> Hedef Listesi
            </h3>
            <label className="cursor-pointer rounded border border-slate-700 px-2 py-1 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50">
              CSV Yükle
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) setText(await f.text());
                }}
              />
            </label>
          </div>
          <p className="mt-1 font-mono text-[10px] text-slate-500">Biçim: <span className="text-slate-300">ad,ra,dec</span> (derece veya 12h 30m 00s / +22° 01′) · {inputs.length} geçerli satır</p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            rows={9}
            className="input-dark mt-2 w-full resize-y font-mono text-[11px]"
          />
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="font-mono text-[10px] text-slate-400">
              Eşleştirme yarıçapı: {radius.toFixed(2)}°
              <input type="range" min={0.01} max={2} step={0.01} value={radius} onChange={(e) => setRadius(parseFloat(e.target.value))} className="mt-1 w-full accent-cyan-400" />
            </label>
          </div>
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => setMode("local")}
              className={`flex-1 rounded border px-2 py-1.5 font-mono text-[10px] ${mode === "local" ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"}`}
            >
              Yerel Katalog
            </button>
            <button
              onClick={() => setMode("tap")}
              className={`flex-1 rounded border px-2 py-1.5 font-mono text-[10px] ${mode === "tap" ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200" : "border-slate-700 text-slate-400"}`}
            >
              Canlı HEASARC TAP
            </button>
          </div>
          {mode === "tap" && (
            <select value={tapCatalog} onChange={(e) => setTapCatalog(e.target.value)} className="input-dark mt-2 w-full font-mono text-[10px]">
              {["chanmaster", "rosmaster", "xmmmaster", "fermigtrig", "swiftmaster"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
          <button
            disabled={busy}
            onClick={() => void run()}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 font-mono text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {busy ? "TAP sorgulanıyor…" : "Eşleştirmeyi Çalıştır"}
          </button>
          {error && <p className="mt-2 rounded border border-rose-500/40 bg-rose-500/10 p-2 font-mono text-[10px] text-rose-300">{error}</p>}
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
            <Crosshair className="h-4 w-4 text-cyan-400" />
            <span className="font-mono text-[11px] text-slate-200">
              {matches ? `${matches.length} eşleşme bulundu` : "Sonuç bekleniyor"}
            </span>
            {csv && <div className="ml-auto flex gap-2"><CopyButton text={csv} /><DownloadTextButton text={csv} filename="crossmatch.csv" label="CSV İndir" /></div>}
          </div>
          {matches && matches.length > 0 ? (
            <div className="max-h-[520px] overflow-auto">
              <table className="w-full border-collapse text-left font-mono text-[10.5px]">
                <thead className="sticky top-0 bg-[#0d1526] text-slate-400">
                  <tr>
                    <th className="border-b border-slate-800 px-3 py-2">Girdi</th>
                    <th className="border-b border-slate-800 px-3 py-2">Eşleşen Kaynak</th>
                    <th className="border-b border-slate-800 px-3 py-2">Mesafe</th>
                    <th className="border-b border-slate-800 px-3 py-2">Sınıf</th>
                    <th className="border-b border-slate-800 px-3 py-2">Harita</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {matches.slice(0, 100).map((m, i) => (
                    <tr key={i} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-1.5 text-slate-300">{m.name}</td>
                      <td className="px-3 py-1.5 text-cyan-300">{m.matchName}</td>
                      <td className="px-3 py-1.5 text-amber-300">{(m.sep * 60).toFixed(2)}′</td>
                      <td className="px-3 py-1.5 text-slate-400">{m.cat}</td>
                      <td className="px-3 py-1.5">
                        <button onClick={() => onShowOnMap("", m.matchName)} className="text-cyan-300 hover:underline">odakla</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-5 font-mono text-[11px] text-slate-500">
              {matches ? "Eşleşme yok — yarıçapı büyütmeyi veya farklı katalog seçmeyi deneyin." : "Eşleştirme sonuçları burada listelenir."}
              {inputs.length > 0 && (
                <div className="mt-3 border-t border-slate-800 pt-3 text-slate-600">
                  İlk hedef: {inputs[0].name} · {formatRA(inputs[0].ra)} · {formatDec(inputs[0].dec)}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
