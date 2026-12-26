import { ExternalLink } from "lucide-react";
import { useT } from "../../lib/i18n";
import { DataBadge } from "./Bits";

const INFO: Record<string, { kind: "real" | "sim" | "model"; key: string; url: string }> = {
  dashboard: { kind: "real", key: "prov.dashboard", url: "https://heasarc.gsfc.nasa.gov/FTP/" },
  sky: { kind: "real", key: "prov.sky", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  image: { kind: "model", key: "prov.image", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
  lab: { kind: "sim", key: "prov.lab", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/" },
  explorer: { kind: "real", key: "prov.explorer", url: "https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html" },
  terminal: { kind: "sim", key: "prov.terminal", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
  volume: { kind: "model", key: "prov.volume", url: "https://heasarc.gsfc.nasa.gov/docs/archive/overview.html" },
  missions: { kind: "real", key: "prov.missions", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/missions.html" },
  query: { kind: "model", key: "prov.query", url: "https://heasarc.gsfc.nasa.gov/xamin/" },
  access: { kind: "real", key: "prov.access", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
  health: { kind: "real", key: "prov.health", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  adql: { kind: "real", key: "prov.adql", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples" },
  exercises: { kind: "sim", key: "prov.exercises", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/" },
  session: { kind: "real", key: "prov.session", url: "https://heasarc.gsfc.nasa.gov/FTP/" },
  a11y: { kind: "real", key: "prov.a11y", url: "https://www.w3.org/WAI/WCAG21/quickref/" },
  obsid: { kind: "model", key: "prov.obsid", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
  fitscheck: { kind: "real", key: "prov.fitscheck", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
  columns: { kind: "real", key: "prov.columns", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/tables" },
  batch: { kind: "real", key: "prov.batch", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  xspec: { kind: "model", key: "prov.xspec", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html" },
  dynspec: { kind: "sim", key: "prov.dynspec", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/" },
  workspaces: { kind: "real", key: "prov.workspaces", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  diagnostics: { kind: "real", key: "prov.diagnostics", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
  tapbridge: { kind: "real", key: "prov.tapbridge", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples" },
  specfit: { kind: "sim", key: "prov.specfit", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html" },
  timeline: { kind: "model", key: "prov.timeline", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  vhistory: { kind: "real", key: "prov.vhistory", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  adnav: { kind: "real", key: "prov.adnav", url: "https://www.w3.org/WAI/WCAG21/quickref/" },
  dlsim: { kind: "model", key: "prov.dlsim", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
  edu: { kind: "model", key: "prov.edu", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/missions.html" },
  catverify: { kind: "real", key: "prov.catverify", url: "https://heasarc.gsfc.nasa.gov/W3Browse/w3browseNonTable/w3browse-help.html" },
  trans: { kind: "real", key: "prov.trans", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
  deep: { kind: "real", key: "prov.deep", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
  field: { kind: "real", key: "prov.field", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
};

export default function ProvenanceBar({ tab }: { tab: string }) {
  const { t } = useT();
  const i = INFO[tab];
  if (!i) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded border border-slate-800/80 bg-[#070b14]/60 px-3 py-1.5 font-mono text-[9.5px] text-slate-500">
      <span className="uppercase tracking-wider text-slate-600">{t("provenance.label")}</span>
      <DataBadge kind={i.kind} detail={t(i.key)} />
      <span className="truncate">{t(i.key)}</span>
      <a href={i.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300">
        {t("provenance.source")} <ExternalLink className="h-2.5 w-2.5" />
      </a>
    </div>
  );
}
