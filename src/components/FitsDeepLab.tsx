import { useEffect, useMemo, useState } from "react";
import { Download, Globe2 } from "lucide-react";
import { useBridgedFits } from "../lib/fitsStore";
import { useDerived, downloadBlob } from "../lib/derivedStore";
import { verifyPhysicsRefs } from "../lib/physicsRef";
import { coordRoundTripError, galToIcrs, icrsToGal, project, type Projection } from "../lib/coordLab";
import { buildBintableFits } from "../lib/fitsBintable";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

interface Hdu { index: number; kind: string; extname: string; cards: number; naxis1: number; naxis2: number; tfields: number }

function parseHdus(buf: ArrayBuffer): Hdu[] {
  const bytes = new Uint8Array(buf);
  const dec = new TextDecoder("latin1");
  const out: Hdu[] = [];
  let pos = 0, idx = 0;
  while (pos + 2880 <= bytes.length && idx < 16) {
    const text = dec.decode(bytes.subarray(pos, Math.min(bytes.length, pos + 2880)));
    const cards: string[] = [];
    for (let i = 0; i < text.length; i += 80) {
      const c = text.slice(i, i + 80);
      if (!c.trim()) continue;
      cards.push(c);
      if (c.trim() === "END") break;
    }
    const kv: Record<string, string> = {};
    for (const c of cards) {
      if (/^HISTORY\s|^COMMENT|^END/.test(c)) continue;
      const k = c.slice(0, 8).trim();
      let v = c[8] === "=" ? c.slice(10).split("/")[0].trim() : "";
      v = v.replace(/^'|'$/g, "").trim();
      if (k) kv[k] = v;
    }
    const bp = Number.parseInt(kv.BITPIX ?? "8", 10);
    const na = Number.parseInt(kv.NAXIS ?? "0", 10);
    let np = na === 0 ? 0 : 1;
    for (let i = 1; i <= na; i++) np *= Number.parseInt(kv[`NAXIS${i}`] ?? "1", 10);
    const dataLen = Math.ceil((Math.abs(bp) / 8) * np / 2880) * 2880 + (kv.PCOUNT ? Number(kv.PCOUNT) : 0);
    out.push({ index: idx, kind: kv.XTENSION ?? "PRIMARY", extname: kv.EXTNAME ?? "—", cards: cards.length, naxis1: Number(kv.NAXIS1 ?? 0), naxis2: Number(kv.NAXIS2 ?? 0), tfields: Number(kv.TFIELDS ?? 0) });
    pos += Math.ceil((cards.length * 80) / 2880) * 2880 + dataLen;
    idx++;
  }
  return out;
}

export default function FitsDeepLab({ onCheckFits }: { onCheckFits: () => void }) {
  const { t, lang } = useT();
  const fits = useBridgedFits();
  const derived = useDerived();
  const [proj, setProj] = useState<Projection>("hammer");
  const [l, setL] = useState(184.56);
  const [b, setB] = useState(-5.78);

  const demoBuf = useMemo(() => {
    const { bytes } = {
      bytes: new TextEncoder().encode("SIMPLE  =                    T / demo\nBITPIX  =                    8\nNAXIS   =                    0\nEXTEND  =                    T\nEND\n".padEnd(2880, " ")),
    };
    // Build a real demo BINTABLE HDU asynchronously below; keep primary-only as fallback
    return bytes.buffer as ArrayBuffer;
  }, []);
  const [hdus, setHdus] = useState<Hdu[]>([]);
  useEffect(() => {
    if (fits?.rawBytes) { setHdus(parseHdus(fits.rawBytes)); return; }
    const demo = buildBintableFits(["NAME", "RA", "DEC"], [["Crab", "83.633", "22.014"], ["Sco X-1", "244.980", "-15.641"]]);
    setHdus(parseHdus(demo.buffer as ArrayBuffer));
  }, [fits, demoBuf]);

  const refs = verifyPhysicsRefs();
  const ico = galToIcrs(l, b);
  const back = icrsToGal(ico.ra, ico.dec);
  const rt = coordRoundTripError(l, b);
  const xy = project(l, b, proj);

  const exportSvg = (fmt: "svg" | "png") => {
    const d = derived.spectrum?.data ?? derived.lightCurve?.counts ?? [40, 55, 70, 62, 88, 95, 74, 60, 48, 52];
    const W = 960, H = 540;
    const pts = d.slice(0, 220).map((v, i) => `${80 + (i / Math.min(220, d.length)) * 800},${440 - (v / Math.max(1, ...d)) * 340}`).join(" ");
    const stamp = `${t("deep.stamp")} · ${new Date().toISOString().slice(0, 19)} · ${lang === "tr" ? "YAKLAŞIK MODEL" : "APPROXIMATE MODEL"}`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<rect width="100%" height="100%" fill="#05080f"/>
<text x="80" y="52" fill="#e2e8f0" font-family="monospace" font-size="22">HEASARC Control Panel · ${lang === "tr" ? "Türetilmiş Veri Grafiği" : "Derived Data Plot"}</text>
<text x="80" y="78" fill="#64748b" font-family="monospace" font-size="12">${stamp}</text>
<line x1="80" y1="440" x2="880" y2="440" stroke="#475569"/><line x1="80" y1="100" x2="80" y2="440" stroke="#475569"/>
<polyline fill="none" stroke="#22d3ee" stroke-width="2.5" points="${pts}"/>
<text x="80" y="490" fill="#94a3b8" font-family="monospace" font-size="12">${t("deep.exportNote")}</text></svg>`;
    if (fmt === "svg") { downloadBlob(new Blob([svg], { type: "image/svg+xml" }), "heasarc_plot.svg"); return; }
    const cv = document.createElement("canvas");
    cv.width = W * 2; cv.height = H * 2;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    img.onload = () => { ctx.drawImage(img, 0, 0, W * 2, H * 2); URL.revokeObjectURL(url); cv.toBlob((bl) => { if (bl) downloadBlob(bl, "heasarc_plot.png"); }, "image/png"); };
    img.src = url;
  };

  return (
    <div className="space-y-4">
      <PanelTitle title={t("deep.title")} sub={t("deep.sub")} right={<DataBadge kind="real" detail={t("deep.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-emerald-300">{t("deep.hdu")}</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[10px]">
              <thead className="text-slate-500"><tr><th className="pb-1">#</th><th>XTENSION</th><th>EXTNAME</th><th>NAXIS1×2</th><th>TFIELDS</th><th>Cards</th></tr></thead>
              <tbody className="divide-y divide-slate-800/60">
                {hdus.map((h) => <tr key={h.index}><td className="py-1 text-slate-500">{h.index}</td><td className="text-cyan-300">{h.kind}</td><td className="text-emerald-300">{h.extname}</td><td>{h.naxis1}×{h.naxis2}</td><td>{h.tfields}</td><td>{h.cards}</td></tr>)}
              </tbody>
            </table>
          </div>
          <button onClick={onCheckFits} className="mt-2 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300">{t("deep.toIntegrity")}</button>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("deep.export")}</h3>
          <p className="text-slate-400">{t("deep.exportSub")}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => exportSvg("svg")} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300"><Download className="h-3 w-3" /> SVG</button>
            <button onClick={() => exportSvg("png")} className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300"><Download className="h-3 w-3" /> PNG (2×)</button>
          </div>
          <h4 className="mt-4 mb-2 text-amber-300">{t("deep.refs")}</h4>
          <ul className="space-y-1 text-[10px]">
            {refs.map((r) => <li key={r.id} className={r.ok ? "text-emerald-300" : "text-rose-300"}>{r.ok ? "✓" : "✕"} {r.id}: {r.detail}</li>)}
          </ul>
        </section>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
        <h3 className="mb-2 flex items-center gap-1.5 text-cyan-300"><Globe2 className="h-3.5 w-3.5" /> {t("deep.proj")}</h3>
        <div className="flex flex-wrap items-end gap-3">
          <select value={proj} onChange={(e) => setProj(e.target.value as Projection)} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200">
            <option value="hammer">Hammer</option><option value="mollweide">Mollweide</option><option value="rect">Rectangular</option>
          </select>
          <label className="text-slate-400">Galaktik l <input type="number" value={l} onChange={(e) => setL(Number(e.target.value))} className="ml-1 w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" /></label>
          <label className="text-slate-400">b <input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="ml-1 w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" /></label>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="rounded border border-slate-800 bg-[#05080f] p-2">ICRS: <span className="text-emerald-300">RA {ico.ra.toFixed(4)}° · Dec {ico.dec.toFixed(4)}°</span></div>
          <div className="rounded border border-slate-800 bg-[#05080f] p-2">{t("deep.roundTrip")}: <span className="text-cyan-300">l {back.l.toFixed(4)}° · b {back.b.toFixed(4)}°</span></div>
          <div className="rounded border border-slate-800 bg-[#05080f] p-2">{t("deep.error")}: <span className="text-amber-300">Δl {rt.dL.toExponential(2)}° · Δb {rt.dB.toExponential(2)}°</span></div>
        </div>
        <div className="mt-3 font-mono text-[10px] text-slate-500">{proj} (x, y) = ({xy ? xy[0].toFixed(4) : "—"}, {xy ? xy[1].toFixed(4) : "—"})</div>
      </section>
    </div>
  );
}
