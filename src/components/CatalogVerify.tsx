import { useEffect, useState } from "react";
import { ExternalLink, Globe, RefreshCw } from "lucide-react";
import { useBridgedFits } from "../lib/fitsStore";
import { SKY_SOURCES, type SkySource } from "../data/skyCatalog";
import { angSep } from "../lib/astroTools";
import { browseUrl } from "./SourceInspector";
import { cacheGet, cacheSet, isFresh, type CacheEntry } from "../lib/cacheStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function CatalogVerify() {
  const { t } = useT();
  const fits = useBridgedFits();
  const [name, setName] = useState("");
  const [ra, setRa] = useState("");
  const [dec, setDec] = useState("");
  const [dirUrl, setDirUrl] = useState("https://heasarc.gsfc.nasa.gov/FTP/");
  const [newsUrl, setNewsUrl] = useState("https://heasarc.gsfc.nasa.gov/docs/heasarc/heasarc_news.html");
  const [dirCache, setDirCache] = useState<CacheEntry<string[]> | null>(null);
  const [newsCache, setNewsCache] = useState<CacheEntry<string[]> | null>(null);
  const [dirStatus, setDirStatus] = useState("");
  const [newsStatus, setNewsStatus] = useState("");

  useEffect(() => {
    if (!fits) return;
    const h = fits.header;
    setName(h.OBJECT ?? h.OBJECT_ ?? "");
    setRa(h.CRVAL1 ?? h.RA ?? "");
    setDec(h.CRVAL2 ?? h.DEC ?? "");
  }, [fits]);

  const r = Number(ra), d = Number(dec);
  const hasCoords = ra.trim() !== "" && dec.trim() !== "" && Number.isFinite(r) && Number.isFinite(d);
  const nearest = hasCoords
    ? SKY_SOURCES.map((s) => ({ s, sep: angSep(r, d, s.ra, s.dec) })).sort((a, b) => a.sep - b.sep)[0]
    : null;

  const fetchList = async (url: string, kind: "dir" | "news") => {
    const key = `${kind}:${url}`;
    const cached = await cacheGet<string[]>(key);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const re = kind === "dir" ? /href="([^"]+\/)"[^>]*>([^<]+)</gi : /<(?:h[23]|title)[^>]*>([^<]{6,140})<\/(?:h[23]|title)>/gi;
      const items: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = re.exec(html)) && items.length < 40) {
        const v = (kind === "dir" ? `${m[1]} (${m[2]})` : m[1]).replace(/&amp;/g, "&").trim();
        if (v && !items.includes(v)) items.push(v);
      }
      await cacheSet(key, items, 3600000);
      if (kind === "dir") { setDirCache({ key, value: items, fetchedAt: new Date().toISOString(), ttlMs: 3600000 }); setDirStatus(t("catverify.fetched")); }
      else { setNewsCache({ key, value: items, fetchedAt: new Date().toISOString(), ttlMs: 3600000 }); setNewsStatus(t("catverify.fetched")); }
    } catch {
      if (cached) {
        if (kind === "dir") { setDirCache(cached); setDirStatus(t("catverify.cached")); }
        else { setNewsCache(cached); setNewsStatus(t("catverify.cached")); }
      } else {
        if (kind === "dir") { setDirCache(null); setDirStatus(t("catverify.unverified")); }
        else { setNewsCache(null); setNewsStatus(t("catverify.unverified")); }
      }
    }
  };

  return (
    <div className="space-y-4">
      <PanelTitle title={t("catverify.title")} sub={t("catverify.sub")} right={<DataBadge kind="real" detail={t("catverify.honest")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("catverify.headerCheck")}</h3>
          <div className="grid grid-cols-3 gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="OBJECT" className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" />
            <input value={ra} onChange={(e) => setRa(e.target.value)} placeholder="CRVAL1 / RA" className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" />
            <input value={dec} onChange={(e) => setDec(e.target.value)} placeholder="CRVAL2 / DEC" className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" />
          </div>
          {hasCoords && (
            <div className="mt-3 space-y-2">
              <div className="text-slate-400">{t("catverify.nearestLocal")}: <span className="text-emerald-300">{nearest?.s.name} ({nearest?.sep.toFixed(3)}°)</span></div>
              {name && nearest && <div className={name.toLowerCase().includes(nearest.s.name.toLowerCase().split(" ")[0]) ? "text-emerald-300" : "text-amber-300"}>
                OBJECT ↔ {nearest.s.name}: {name.toLowerCase().includes(nearest.s.name.toLowerCase().split(" ")[0]) ? "✓" : "⚠ " + t("catverify.mismatch")}
              </div>}
              <div className="flex flex-wrap gap-2">
                <a href={browseUrl({ id: "fits", name: name || "FITS target", ra: r, dec: d, cat: "agn", band: "med", flux: 0, dist: "", instr: "", year: 0, note: "", missions: [] } as unknown as SkySource)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300"><ExternalLink className="h-3 w-3" /> W3Browse 30′</a>
                <a href={`https://simbad.cds.unistra.fr/simbad/sim-coo?Coord=${r}+${d}&Radius=30&Radius.unit=arcmin`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded border border-slate-700 px-2.5 py-1 text-slate-300"><ExternalLink className="h-3 w-3" /> SIMBAD</a>
              </div>
            </div>
          )}
          <p className="mt-3 text-slate-500">{t("catverify.localOnly")}</p>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 flex items-center gap-1.5 text-emerald-300"><Globe className="h-3.5 w-3.5" /> {t("catverify.dirCache")}</h3>
          <div className="flex gap-2">
            <input value={dirUrl} onChange={(e) => setDirUrl(e.target.value)} className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" />
            <button onClick={() => void fetchList(dirUrl, "dir")} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300"><RefreshCw className="h-3 w-3" /> {t("catverify.probe")}</button>
          </div>
          <div className="mt-2 text-slate-400">{dirStatus} {dirCache && <span className="text-slate-500">· {dirCache.fetchedAt.slice(0, 19)} · {isFresh(dirCache) ? t("catverify.fresh") : t("catverify.stale")}</span>}</div>
          {dirCache?.value.length ? <ul className="mt-2 max-h-28 overflow-auto text-[9.5px] text-slate-500">{dirCache.value.slice(0, 15).map((x) => <li key={x}>• {x}</li>)}</ul> : null}
        </section>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
        <h3 className="mb-2 text-orange-300">{t("catverify.news")}</h3>
        <div className="flex gap-2">
          <input value={newsUrl} onChange={(e) => setNewsUrl(e.target.value)} className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-200" />
          <button onClick={() => void fetchList(newsUrl, "news")} className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 text-cyan-300"><RefreshCw className="h-3 w-3" /> {t("catverify.probe")}</button>
        </div>
        <div className="mt-2 text-slate-400">{newsStatus} {newsCache && <span className="text-slate-500">· {newsCache.fetchedAt.slice(0, 19)}</span>}</div>
        {newsCache?.value.length ? <ul className="mt-2 max-h-40 space-y-1 overflow-auto text-slate-300">{newsCache.value.slice(0, 12).map((x) => <li key={x}>• {x}</li>)}</ul> : <p className="mt-2 text-slate-500">{t("catverify.unverified")}</p>}
      </section>
    </div>
  );
}
