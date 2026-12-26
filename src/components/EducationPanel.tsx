import { useState } from "react";
import { Award, CheckCircle2, Download, ExternalLink } from "lucide-react";
import { HEASOFT_TEMPLATES } from "../lib/heasoftTemplates";
import { angSep } from "../lib/astroTools";
import { downloadBlob } from "../lib/derivedStore";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

const QUIZ: { q: [string, string]; opts: [string, string][]; ans: number }[] = [
  { q: ["NASA HEASARC FTPS hangi port ve modu kullanır?", "Which port and mode does NASA HEASARC FTPS use?"], opts: [["Port 21 · Explicit TLS · Pasif", "Port 21 · Explicit TLS · Passive"], ["Port 990 · Implicit TLS", "Port 990 · Implicit TLS"], ["Port 21 · Şifresiz", "Port 21 · Unencrypted"], ["Port 80 · HTTP", "Port 80 · HTTP"]], ans: 0 },
  { q: ["FITS veri blokları kaç bayt hizalanır?", "FITS data blocks are aligned to how many bytes?"], opts: [["1024", "1024"], ["2880", "2880"], ["4096", "4096"], ["512", "512"]], ans: 1 },
  { q: ["phabs modelinin nH parametresi hangi birimdedir?", "What is the unit of the phabs nH parameter?"], opts: [["keV", "keV"], ["MJD", "MJD"], ["10²² cm⁻²", "10²² cm⁻²"], ["mJy", "mJy"]], ans: 2 },
  { q: ["1 keV yaklaşık kaç Å'dır?", "1 keV is approximately how many Å?"], opts: [["0.806", "0.806"], ["12.398", "12.398"], ["124", "124"], ["2.418", "2.418"]], ans: 1 },
];

const REF_PAIRS: { name: [string, string]; ra: number; dec: number; known: [string, string]; kra: number; kdec: number }[] = [
  { name: ["Crab Nebula", "Crab Nebula"], ra: 83.6331, dec: 22.0145, known: ["1RXS J0534.5+2201", "1RXS J0534.5+2201"], kra: 83.6331, kdec: 22.0145 },
  { name: ["Sco X-1", "Sco X-1"], ra: 244.9796, dec: -15.6406, known: ["4U 1617-15", "4U 1617-15"], kra: 244.9792, kdec: -15.6405 },
  { name: ["Cyg X-1", "Cyg X-1"], ra: 299.5903, dec: 35.2016, known: ["1RXS J1958.2+3512", "1RXS J1958.2+3512"], kra: 299.5845, kdec: 35.2094 },
];

export default function EducationPanel() {
  const { t, lang } = useT();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [tpl, setTpl] = useState(0);
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];
  const correct = QUIZ.filter((q, i) => answers[i] === q.ans).length;
  const tplData = HEASOFT_TEMPLATES[tpl];

  const badge = () => downloadBlob(new Blob([JSON.stringify({
    tool: "HEASARC Panel", quiz: `${correct}/${QUIZ.length}`, correct: correct === QUIZ.length,
    answers, date: new Date().toISOString(), note: "Local self-assessment only — no account or server.",
  }, null, 2)], { type: "application/json" }), "heasarc_learning_badge.json");

  return (
    <div className="space-y-4">
      <PanelTitle title={t("edu.title")} sub={t("edu.sub")} right={<DataBadge kind="real" detail={t("edu.local")} />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <div className="mb-3 flex items-center gap-2"><Award className="h-4 w-4 text-amber-400" /><span className="text-amber-300">{t("edu.quiz")} · {correct}/{QUIZ.length}</span></div>
          <div className="space-y-3">
            {QUIZ.map((q, qi) => (
              <div key={qi}>
                <div className="text-slate-200">{L(q.q)}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {q.opts.map((o, oi) => (
                    <button key={oi} onClick={() => setAnswers((a) => ({ ...a, [qi]: oi }))} className={`rounded border px-2 py-1 text-[9.5px] ${answers[qi] === oi ? (oi === q.ans ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200" : "border-rose-500/60 bg-rose-500/15 text-rose-200") : "border-slate-700 text-slate-400"}`}>{L(o)}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <button onClick={badge} className="mt-3 inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-emerald-300"><Download className="h-3 w-3" /> {t("edu.badge")}</button>
        </section>

        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
          <h3 className="mb-2 text-cyan-300">{t("edu.refPairs")}</h3>
          <ul className="space-y-2">
            {REF_PAIRS.map((p) => {
              const sep = angSep(p.ra, p.dec, p.kra, p.kdec);
              return (
                <li key={p.name[0]} className="rounded border border-slate-800 bg-[#05080f] p-2">
                  <div className="text-slate-200">{L(p.name)} ↔ {L(p.known)}</div>
                  <div className="text-emerald-300">{sep.toFixed(4)}° · {sep < 0.1 ? "✓" : "⚠"} {t("edu.sep")}</div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-slate-500">{t("edu.refNote")}</p>
        </section>
      </div>

      <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4 font-mono text-[10.5px]">
        <h3 className="mb-2 text-orange-300">{t("edu.pipelines")}</h3>
        <div className="flex flex-wrap gap-1.5">
          {HEASOFT_TEMPLATES.map((x, i) => (
            <button key={x.mission} onClick={() => setTpl(i)} className={`rounded border px-2.5 py-1 ${tpl === i ? "border-orange-500/60 bg-orange-500/15 text-orange-200" : "border-slate-700 text-slate-400"}`}>{x.mission} · {x.instrument}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-slate-400">
          <span>{t("edu.products")}: {tplData.products.join(", ")}</span>
          <a href={tplData.docs} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan-300 hover:underline"><ExternalLink className="h-3 w-3" /> {t("edu.docs")}</a>
        </div>
        <div className="mt-3 space-y-2">
          {tplData.steps.map((s) => (
            <div key={s.command} className="rounded border border-slate-800 bg-[#05080f] p-2.5">
              <div className="flex items-center gap-1.5 text-slate-200"><CheckCircle2 className="h-3 w-3 text-emerald-400" /> {L(s.title)}</div>
              <pre className="mt-1.5 overflow-x-auto text-[9.5px] text-emerald-300">{s.command}</pre>
              <div className="mt-1 text-[9.5px] text-amber-300/80">{L(s.note)}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
