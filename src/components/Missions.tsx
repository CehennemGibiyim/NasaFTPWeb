import { useT } from "../lib/i18n";
import { useMemo, useState } from "react";
import {
  Rocket,
  Calendar,
  Zap,
  Cpu,
  HardDrive,
  Telescope,
  FolderOpen,
  ExternalLink,
  Search,
} from "lucide-react";
import { MISSIONS, STATUS_LABEL, STATUS_LABEL_EN, missionDesc, type Mission } from "../data/missions";

const STATUS_STYLE: Record<Mission["status"], string> = {
  active: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  archived: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  legacy: "border-slate-500/40 bg-slate-500/10 text-slate-400",
};

function MissionCard({ m, onOpen }: { m: Mission; onOpen: (dir: string) => void }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const min = -1;
  const max = 6;
  const span = max - min;
  const pos = (kev: number) => ((Math.log10(kev) - min) / span) * 100;

  return (
    <article className="panel-lift group flex flex-col rounded-lg border border-slate-800 bg-[#0a101d] transition-colors hover:border-slate-600">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md border" style={{ borderColor: m.color + "55", backgroundColor: m.color + "14" }}>
              <Rocket className="h-4 w-4" style={{ color: m.color }} />
            </span>
            <div>
              <h3 className="font-display text-sm font-bold leading-tight text-slate-100">{m.name}</h3>
              <p className="font-mono text-[10px] text-slate-500">
                /FTP/{m.dir}/ · {m.agency}
              </p>
            </div>
          </div>
          <span className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9px] uppercase ${STATUS_STYLE[m.status]}`}>
            {lang === "en" ? STATUS_LABEL_EN[m.status] : STATUS_LABEL[m.status]}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-500" /> {m.launch}–{m.end ?? "…"}</span>
          <span className="flex items-center gap-1"><HardDrive className="h-3 w-3 text-slate-500" /> {m.dataVolumeTB} TB</span>
          <span className="flex items-center gap-1"><Telescope className="h-3 w-3 text-slate-500" /> {m.observations > 0 ? `${m.observations.toLocaleString("tr-TR")} obs` : "—"}</span>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-slate-500">
            <span className="flex items-center gap-1"><Zap className="h-3 w-3" /> {t("mis.energy")}</span>
            <span>{m.energyMin}–{m.energyMax >= 1000 ? `${m.energyMax / 1000} MeV` : `${m.energyMax} keV`}</span>
          </div>
          <div className="relative h-2 rounded bg-slate-800">
            <div
              className="absolute top-0 h-full rounded"
              style={{ left: `${pos(m.energyMin)}%`, width: `${Math.max(2, pos(m.energyMax) - pos(m.energyMin))}%`, backgroundColor: m.color }}
            />
          </div>
          <div className="mt-1 flex justify-between font-mono text-[8px] text-slate-600">
            <span>0.1</span><span>1</span><span>10</span><span>100</span><span>1k</span><span>10k</span><span>100k</span><span>1M</span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {m.instruments.map((i) => (
            <span key={i} className="flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
              <Cpu className="h-2.5 w-2.5 text-slate-500" /> {i}
            </span>
          ))}
        </div>

        <button
          onClick={() => setOpen((o) => !o)}
          className="mt-3 font-mono text-[10px] text-cyan-400 hover:text-cyan-300"
        >
          {open ? t("mis.hideDesc") : t("mis.showDesc")}
        </button>
        {open && <p className="mt-2 text-[12px] leading-relaxed text-slate-400">{missionDesc(m, lang)}</p>}
      </div>

      <div className="mt-auto flex border-t border-slate-800">
        <button
          onClick={() => onOpen(m.dir)}
          className="flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 font-mono text-[11px] text-amber-300 transition-colors hover:bg-amber-500/10"
        >
          <FolderOpen className="h-3.5 w-3.5" /> {t("mis.openFtp")}
        </button>
        <a
          href={`ftp://heasarc.gsfc.nasa.gov/${m.dir}/`}
          target="_blank"
          rel="noreferrer"
          className="flex flex-1 items-center justify-center gap-1.5 border-l border-slate-800 px-3 py-2.5 font-mono text-[11px] text-cyan-300 transition-colors hover:bg-cyan-500/10"
        >
          <ExternalLink className="h-3.5 w-3.5" /> {t("mis.realFtp")}
        </a>
      </div>
    </article>
  );
}

export default function Missions({ onOpenDir }: { onOpenDir: (dir: string) => void }) {
  const { t } = useT();
  const [filter, setFilter] = useState<"all" | Mission["status"]>("all");
  const [query, setQuery] = useState("");

  const list = useMemo(
    () =>
      MISSIONS.filter((m) => (filter === "all" || m.status === filter)).filter(
        (m) =>
          !query ||
          m.name.toLowerCase().includes(query.toLowerCase()) ||
          m.dir.includes(query.toLowerCase()) ||
          m.instruments.some((i) => i.toLowerCase().includes(query.toLowerCase()))
      ),
    [filter, query]
  );

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("mis.searchPh")}
            className="w-64 rounded border border-slate-700 bg-[#0a101d] py-2 pl-8 pr-3 font-mono text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <div className="flex gap-1.5">
          {(
            [
              ["all", t("mis.all")],
              ["active", "Aktif"],
              ["archived", t("mis.archived")],
              ["legacy", "Tarihsel"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded border px-3 py-2 font-mono text-[11px] transition-colors ${
                filter === key
                  ? "border-cyan-500/50 bg-cyan-500/10 text-cyan-300"
                  : "border-slate-700 bg-[#0a101d] text-slate-400 hover:border-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="ml-auto font-mono text-[11px] text-slate-500">{list.length} {t("mis.missions")}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((m) => (
          <MissionCard key={m.id} m={m} onOpen={onOpenDir} />
        ))}
      </div>
      {list.length === 0 && (
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] py-12 text-center font-mono text-xs text-slate-500">
          {t("mis.noMatch")}
        </div>
      )}
    </div>
  );
}
