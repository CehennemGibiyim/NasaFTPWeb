import { useState } from "react";
import { ArrowRightLeft, ExternalLink, FolderOpen } from "lucide-react";
import { MISSIONS, STATUS_LABEL, STATUS_LABEL_EN, missionDesc, type Mission } from "../data/missions";
import { DataBadge, PanelTitle } from "./ui/Bits";
import { useT } from "../lib/i18n";

function roleOf(m: Mission, lang: "tr" | "en"): string {
  const L = (tr: string, en: string) => (lang === "en" ? en : tr);
  if (m.energyMin >= 10000) return L("Gama ışını gökyüzü / GRB", "Gamma-ray sky / GRB");
  if (m.energyMin >= 3 && m.energyMax <= 100) return L("Sert X-ışını · kara delik spektroskopisi", "Hard X-ray · black-hole spectroscopy");
  if (m.energyMax <= 3) return L("Yumuşak X-ışını · tüm gökyüzü taraması", "Soft X-ray · all-sky survey");
  if (m.energyMax >= 100) return L("Geniş bant · transient / GRB takibi", "Broad band · transient / GRB follow-up");
  return L("Orta X-ışını · yıldız ve küme astrofiziği", "Medium X-ray · stellar and cluster astrophysics");
}

// Approximate published instrument performance for comparison (order-of-magnitude).
const SPECS: Record<string, { resolution: string; area: string }> = {
  chandra: { resolution: '0,5″ (HRMA/ACIS)', area: '~600 cm² @ 1 keV' },
  xmm: { resolution: '~6″ (EPIC)', area: '~4300 cm² @ 1 keV (3 teleskop)' },
  nustar: { resolution: '~9,5″ (HPD)', area: '~9 cm² @ 10 keV → 50 cm² @ 60 keV' },
  fermi: { resolution: '~0,1° (LAT @ >1 GeV)', area: '~6500 cm² etkin alan' },
  swift: { resolution: '~3,5″ (XRT)', area: '~120 cm² @ 1,5 keV' },
  xte: { resolution: '~15′ (PCA kolimasyon)', area: '~6500 cm² (5 PCA modülü)' },
  integral: { resolution: '~2′ (IBIS/ISGRI)', area: '~2600 cm² (CsI)' },
  suzaku: { resolution: '~15″ (XRT)', area: '~100 cm² @ 1,5 keV (XIS)' },
  erosita: { resolution: '~15″ (HPD)', area: '~2000 cm² @ 1 keV' },
  einstein: { resolution: '~4″ (HRI)', area: '~150 cm² @ 1 keV' },
};
const SPEC_EN: Record<string, { resolution: string; area: string }> = {
  chandra: { resolution: '0.5″ (HRMA/ACIS)', area: '~600 cm² @ 1 keV' },
  xmm: { resolution: '~6″ (EPIC)', area: '~4300 cm² @ 1 keV (3 telescopes)' },
  nustar: { resolution: '~9.5″ (HPD)', area: '~9 cm² @ 10 keV → 50 cm² @ 60 keV' },
  fermi: { resolution: '~0.1° (LAT @ >1 GeV)', area: '~6500 cm² effective area' },
  swift: { resolution: '~3.5″ (XRT)', area: '~120 cm² @ 1.5 keV' },
  xte: { resolution: '~15′ (PCA collimation)', area: '~6500 cm² (5 PCA modules)' },
  integral: { resolution: '~2′ (IBIS/ISGRI)', area: '~2600 cm² (CsI)' },
  suzaku: { resolution: '~15″ (XRT)', area: '~100 cm² @ 1.5 keV (XIS)' },
  erosita: { resolution: '~15″ (HPD)', area: '~2000 cm² @ 1 keV' },
  einstein: { resolution: '~4″ (HRI)', area: '~150 cm² @ 1 keV' },
};
const specOf = (m: Mission, lang: "tr" | "en") => lang === "en"
  ? (SPEC_EN[m.id] ?? { resolution: "mission-specific", area: "see mission documentation" })
  : (SPECS[m.id] ?? { resolution: "göreve özgü", area: "bkz. misyon belgesi" });

export default function MissionCompare({ onOpenDir }: { onOpenDir: (dir: string) => void }) {
  const [ids, setIds] = useState<string[]>(["chandra", "xmm", "nustar"]);
  const { t, lang } = useT();

  const toggle = (id: string) =>
    setIds((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      return prev.length < 3 ? [...prev, id] : [...prev.slice(1), id];
    });

  const chosen = ids.map((id) => MISSIONS.find((m) => m.id === id)).filter(Boolean) as Mission[];
  const maxVol = Math.max(...chosen.map((m) => m.dataVolumeTB), 1);
  const logMax = Math.log10(Math.max(...chosen.map((m) => m.energyMax), 100));
  const logMin = Math.log10(Math.min(...chosen.map((m) => m.energyMin), 0.1));

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("cmp.title")}
        sub={t("cmp.sub")}
        right={<DataBadge kind="real" detail="HEASARC görev kataloğu meta verileri" />}
      />

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-3">
        <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
          {t("cmp.select")} ({chosen.length}/3)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MISSIONS.map((m) => {
            const on = ids.includes(m.id);
            return (
              <button
                key={m.id}
                onClick={() => toggle(m.id)}
                className="flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] transition-colors"
                style={{
                  borderColor: on ? `${m.color}aa` : "#1e293b",
                  backgroundColor: on ? `${m.color}18` : "transparent",
                  color: on ? m.color : "#94a3b8",
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: m.color }} />
                {m.dir}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {chosen.map((m) => {
          const left = ((Math.log10(Math.max(m.energyMin, 0.01)) - logMin) / Math.max(logMax - logMin, 0.1)) * 100;
          const width = Math.max(4, ((Math.log10(m.energyMax) - Math.log10(Math.max(m.energyMin, 0.01))) / Math.max(logMax - logMin, 0.1)) * 100);
          return (
            <article
              key={m.id}
              className="flex flex-col rounded-lg border bg-[#0a101d]"
              style={{ borderColor: `${m.color}55` }}
            >
              <div className="border-b border-slate-800 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-100">{m.name}</h3>
                    <p className="font-mono text-[10px] text-slate-500">
                      {m.agency} · {m.launch}–{m.end ?? (lang === "en" ? "today" : "bugün")} · {lang === "en" ? STATUS_LABEL_EN[m.status] : STATUS_LABEL[m.status]}
                    </p>
                  </div>
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: m.color }} />
                </div>
                <p className="mt-3 text-[11.5px] leading-relaxed text-slate-400">{missionDesc(m, lang)}</p>
              </div>

              <div className="space-y-3 p-4 font-mono text-[11px]">
                <div>
                  <div className="flex justify-between text-slate-500">
                    <span>{t("ui.802cdc4c")}</span>
                    <span style={{ color: m.color }}>{m.energyMin}–{m.energyMax >= 1000 ? `${(m.energyMax / 1000).toFixed(0)} MeV` : `${m.energyMax} keV`}</span>
                  </div>
                  <div className="relative mt-2 h-2 rounded-full bg-slate-900">
                    <div
                      className="absolute h-2 rounded-full"
                      style={{ left: `${Math.min(left, 96)}%`, width: `${Math.min(width, 100 - Math.min(left, 96))}%`, backgroundColor: m.color }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[9px] text-slate-600"><span>0.1 keV</span><span>10 keV</span><span>1 MeV</span></div>
                </div>

                <div className="rounded border border-slate-800 bg-[#05080f] p-2.5">
                  <div className="flex justify-between"><span className="text-slate-500">{t("ui.3deefcfb")}</span><span className="text-slate-200">{m.dataVolumeTB} TB</span></div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-800">
                    <div className="h-full rounded-full" style={{ width: `${(m.dataVolumeTB / maxVol) * 100}%`, backgroundColor: m.color }} />
                  </div>
                  <div className="mt-2 flex justify-between"><span className="text-slate-500">{t("ui.5c7a0eeb")}</span><span className="text-slate-200">{m.observations ? m.observations.toLocaleString("tr-TR") : "katalog taraması"}</span></div>
                  <div className="mt-1 flex justify-between"><span className="text-slate-500">Aletler</span><span className="text-right text-slate-200">{m.instruments.join(", ")}</span></div>
                  <div className="mt-1 flex justify-between gap-2"><span className="shrink-0 text-slate-500">{t("ui.c6277dde")}</span><span className="text-right text-slate-200">{specOf(m, lang).resolution}</span></div>
                  <div className="mt-1 flex justify-between gap-2"><span className="shrink-0 text-slate-500">{t("ui.f1412646")}</span><span className="text-right text-slate-200">{specOf(m, lang).area}</span></div>
                  <div className="mt-1 flex justify-between gap-2"><span className="shrink-0 text-slate-500">{t("ui.e48e8ad8")}</span><span className="text-right text-cyan-300/90">{roleOf(m, lang)}</span></div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => onOpenDir(m.dir)}
                    className="flex flex-1 items-center justify-center gap-1 rounded border border-slate-700 px-2 py-1.5 text-[10px] text-amber-300 hover:border-amber-500/50"
                  >
                    <FolderOpen className="h-3 w-3" /> {t("cmp.openFtp")}
                  </button>
                  <a
                    href={`ftp://heasarc.gsfc.nasa.gov/${m.dir}/`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-1 items-center justify-center gap-1 rounded border border-slate-700 px-2 py-1.5 text-[10px] text-cyan-300 hover:border-cyan-500/50"
                  >
                    <ExternalLink className="h-3 w-3" /> {t("cmp.realFtp")}
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
        <ArrowRightLeft className="h-4 w-4 text-cyan-400" />
        {t("ui.dfae8b11")}<span className="ml-auto text-[9.5px] text-slate-600">
          {t("mc.approx")} ·{" "}
          <a href="https://heasarc.gsfc.nasa.gov/docs/heasarc/missions.html" target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline">
            {t("ui.14d60893")}</a>
        </span>
      </div>
    </div>
  );
}
