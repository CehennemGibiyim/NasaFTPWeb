import { useMemo, useState } from "react";
import { CheckCircle2, ExternalLink, Link2, ShieldAlert } from "lucide-react";
import { TAP_URL } from "../lib/tapConfig";
import { useT } from "../lib/i18n";
import { CopyButton, DataBadge, PanelTitle } from "./ui/Bits";

interface Entry {
  label: [string, string];
  url: string;
  group: "FTP/FTPS" | "HTTPS" | "VO / Servis";
  note: [string, string];
}

const ENTRIES: Entry[] = [
  { label: ["HEASARC FTP kökü", "HEASARC FTP root"], url: "ftp://heasarc.gsfc.nasa.gov/", group: "FTP/FTPS", note: ["Port 21 · Explicit TLS (AUTH TLS) · Pasif · anonymous + e-posta", "Port 21 · Explicit TLS (AUTH TLS) · Passive · anonymous + email"] },
  { label: ["Fermi dizini", "Fermi directory"], url: "ftp://heasarc.gsfc.nasa.gov/fermi/", group: "FTP/FTPS", note: ["FTPS kökünde /FTP ön eki yoktur", "FTPS kökünde /FTP ön eki yoktur"] },
  { label: ["Chandra dizini", "Chandra directory"], url: "ftp://heasarc.gsfc.nasa.gov/chandra/", group: "FTP/FTPS", note: ["Gerçek FTP istemcisi gerekir", "Requires a real FTP client"] },
  { label: ["XMM dizini", "XMM directory"], url: "ftp://heasarc.gsfc.nasa.gov/xmm/", group: "FTP/FTPS", note: ["Gerçek FTP istemcisi gerekir", "Requires a real FTP client"] },
  { label: ["NuSTAR veri dizini", "NuSTAR data directory"], url: "ftp://heasarc.gsfc.nasa.gov/nustar/data/", group: "FTP/FTPS", note: ["Gerçek FTP istemcisi gerekir", "Requires a real FTP client"] },
  { label: ["HEASARC FTP duyurusu (FTPS)", "HEASARC FTP notice (FTPS)"], url: "https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html", group: "HTTPS", note: ["Şifresiz FTP'nin 2019'da kapatılması", "Unencrypted FTP shutdown in 2019"] },
  { label: ["Komut satırı indirme kılavuzu", "Command-line download cookbook"], url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html", group: "HTTPS", note: ["curl --ftp-ssl / wget ftps:// / lftp", "curl --ftp-ssl / wget ftps:// / lftp"] },
  { label: ["HEASARC /FTP/ HTTPS yansısı", "HEASARC /FTP/ HTTPS mirror"], url: "https://heasarc.gsfc.nasa.gov/FTP/", group: "HTTPS", note: ["Tarayıcıda dizin listesi · yalnızca isteğe bağlı", "Browser directory listing · optional only"] },
  { label: ["HEASARC ana sayfa", "HEASARC homepage"], url: "https://heasarc.gsfc.nasa.gov/", group: "HTTPS", note: ["NASA GSFC arşiv portalı", "NASA GSFC archive portal"] },
  { label: ["Görev kataloğu", "Mission catalog"], url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/missions.html", group: "HTTPS", note: ["Görev meta verileri", "Mission metadata"] },
  { label: ["VO servisleri", "VO services"], url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/", group: "VO / Servis", note: ["TAP, Cone Search, SIA, SSA", "TAP, Cone Search, SIA, SSA"] },
  { label: ["TAP / ADQL kılavuzu", "TAP / ADQL instructions"], url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/instructions.html", group: "VO / Servis", note: ["ADQL sözdizimi ve örnekler", "ADQL syntax and examples"] },
  { label: ["Canlı TAP uç noktası", "Live TAP endpoint"], url: TAP_URL, group: "VO / Servis", note: ["REQUEST=doQuery&LANG=ADQL&FORMAT=votable", "REQUEST=doQuery&LANG=ADQL&FORMAT=votable"] },
  { label: ["XAMIN arayüzü", "XAMIN interface"], url: "https://heasarc.gsfc.nasa.gov/xamin/", group: "VO / Servis", note: ["Web tabanlı ADQL sorgu aracı", "Web-based ADQL query tool"] },
  { label: ["TAP örnekleri", "TAP examples"], url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples", group: "VO / Servis", note: ["Hazır ADQL sorguları", "Sample ADQL queries"] },
  { label: ["SkyView (NASA)", "SkyView (NASA)"], url: "https://skyview.gsfc.nasa.gov/", group: "VO / Servis", note: ["RASS / DSS / PanSTARRS görüntü servisi", "RASS / DSS / PanSTARRS image service"] },
  { label: ["CDS Aladin Lite", "CDS Aladin Lite"], url: "https://aladin.cds.unistra.fr/AladinLite/", group: "VO / Servis", note: ["HiPS gökyüzü mozaikleri", "HiPS sky mosaics"] },
  { label: ["SIMBAD (CDS)", "SIMBAD (CDS)"], url: "https://simbad.u-strasbg.fr/simbad/", group: "VO / Servis", note: ["Nesne koordinat çözümleme", "Object coordinate resolution"] },
];

export default function LinkAudit() {
  const { t, lang } = useT();
  const [group, setGroup] = useState<"all" | Entry["group"]>("all");
  const L = (pair: [string, string]) => pair[lang === "tr" ? 0 : 1];
  const list = useMemo(() => (group === "all" ? ENTRIES : ENTRIES.filter((e) => e.group === group)), [group]);
  const issues = useMemo(() => ENTRIES.filter((e) => e.url.startsWith("ftp://") && e.url.includes("/FTP/")), []);

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("links.title")}
        sub={t("links.sub")}
        right={<DataBadge kind="real" detail="Tüm bağlantılar gerçek NASA / CDS / VO uç noktalarıdır" />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3 font-mono text-[10px]">
        {(["all", "FTP/FTPS", "HTTPS", "VO / Servis"] as const).map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            className={`rounded border px-2.5 py-1 ${group === g ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400 hover:text-slate-200"}`}
          >
            {g === "all" ? (lang === "tr" ? "Tümü" : "All") : g}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-2">
          <span>{ENTRIES.length} {t("links.total")}</span>
          <span className="text-emerald-300">{ENTRIES.filter((e) => e.group === "FTP/FTPS").length} {t("links.ftp")}</span>
          <span className="text-cyan-300">{ENTRIES.filter((e) => e.group === "HTTPS").length} {t("links.https")}</span>
        </span>
      </div>

      <div className={`flex items-center gap-2 rounded border px-3 py-2 font-mono text-[10.5px] ${issues.length ? "border-amber-500/40 bg-amber-500/10 text-amber-300" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"}`}>
        {issues.length ? <ShieldAlert className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
        {issues.length
          ? `${issues.length} ${t("links.issue")}: ${issues.map((i) => i.url).join(", ")}`
          : t("links.ok") + (lang === "tr" ? " — ftp:// yollarında /FTP/ ön eki yok, HTTPS yansısı yalnızca isteğe bağlı." : " — no /FTP/ prefix on ftp:// paths; HTTPS mirror is optional only.")}
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
          <Link2 className="h-4 w-4 text-cyan-400" />
          <span className="font-mono text-[11px] text-slate-300">{list.length} {t("links.total")}</span>
        </div>
        <div className="divide-y divide-slate-800/60">
          {list.map((e) => {
            const isFtp = e.url.startsWith("ftp://");
            return (
              <div key={L(e.label)} className="flex flex-wrap items-center gap-2 px-4 py-2 font-mono text-[10.5px]">
                <span className={`rounded border px-1.5 py-0.5 text-[9px] ${isFtp ? "border-amber-500/40 text-amber-300" : "border-cyan-500/40 text-cyan-300"}`}>
                  {isFtp ? "FTPS" : e.group === "VO / Servis" ? "VO" : "HTTPS"}
                </span>
                <span className="w-48 shrink-0 text-slate-200">{L(e.label)}</span>
                <span className="min-w-0 flex-1 truncate text-slate-400" title={e.url}>{e.url}</span>
                <span className="hidden max-w-[220px] truncate text-slate-600 xl:block" title={L(e.note)}>{L(e.note)}</span>
                <CopyButton text={e.url} label={t("common.copy")} />
                <a
                  href={e.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-1 text-cyan-300 hover:border-cyan-500/50"
                >
                  <ExternalLink className="h-3 w-3" /> {t("common.open")}
                </a>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
