import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Lock,
  PlugZap,
  Server,
  ShieldAlert,
} from "lucide-react";
import { DEFAULT_FTPS, FTPS_TROUBLESHOOT, ftpsCommands, type FtpsConfig } from "../lib/ftpsBuilder";
import { CopyButton, DataBadge, DownloadTextButton, PanelTitle } from "./ui/Bits";

const DIRS = ["/", "/fermi/data/", "/chandra/data/", "/xmm/data/", "/nustar/data/", "/swift/data/", "/software/"];

export default function FtpsWizard() {
  const [cfg, setCfg] = useState<FtpsConfig>(DEFAULT_FTPS);
  const [tool, setTool] = useState<"filezilla" | "lftp" | "curl" | "wget" | "siteXml">("filezilla");
  const [openIssue, setOpenIssue] = useState<number | null>(0);

  const cmds = ftpsCommands(cfg);
  const set = <K extends keyof FtpsConfig>(k: K, v: FtpsConfig[K]) =>
    setCfg((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="space-y-4">
      <PanelTitle
        title="FTPS Bağlantı Sihirbazı"
        sub="NASA HEASARC şifrelenmemiş FTP'yi 20 Eylül 2019'da kapattı. Aşağıdaki ayarlarla gerçek arşive Annex IV: Explicit FTPS (Port 21, Pasif, AUTH TLS) üzerinden bağlanabilirsiniz."
        right={<DataBadge kind="real" detail="NASA resmi FTPS erişim parametreleri" />}
      />

      <div className="rounded-lg border border-amber-500/40 bg-amber-500/[0.08] p-3.5">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <p className="text-[12px] leading-relaxed text-amber-100/90">
            <strong className="text-amber-300">Düz FTP artık çalışmaz:</strong> Windows Gezgini, klasik{" "}
            <code className="font-mono">ftp</code> komutu veya tarayıcıdaki{" "}
            <code className="font-mono">ftp://</code> bağlantısı "530 / 534" hatası verir. TLS destekli bir
            istemci (FileZilla, WinSCP, lftp, curl, wget) kullanın.{" "}
            <a
              href="https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html"
              target="_blank"
              rel="noreferrer"
              className="text-cyan-300 underline hover:text-cyan-200"
            >
              NASA FTPS duyurusu ↗
            </a>
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        {/* Config form */}
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <PlugZap className="h-4 w-4 text-cyan-400" /> Bağlantı Parametreleri
          </h3>
          <div className="space-y-3 font-mono text-[11px]">
            <Field label="Sunucu (Host)">
              <input
                value={cfg.host}
                onChange={(e) => set("host", e.target.value)}
                className="input-dark w-full"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Port">
                <input
                  type="number"
                  value={cfg.port}
                  onChange={(e) => set("port", Number(e.target.value))}
                  className="input-dark w-full"
                />
              </Field>
              <Field label="Başlangıç dizini">
                <select
                  value={cfg.remoteDir}
                  onChange={(e) => set("remoteDir", e.target.value)}
                  className="input-dark w-full"
                >
                  {DIRS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Kullanıcı adı">
              <input
                value={cfg.username}
                onChange={(e) => set("username", e.target.value)}
                className="input-dark w-full"
              />
            </Field>
            <Field label="Şifre (e-posta adresiniz)">
              <input
                type="email"
                placeholder="siz@eposta.com"
                value={cfg.password}
                onChange={(e) => set("password", e.target.value)}
                className="input-dark w-full"
              />
            </Field>

            <label className="flex cursor-pointer items-center justify-between rounded border border-slate-700 bg-slate-900/60 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-300">
                <Lock className="h-3.5 w-3.5 text-emerald-400" /> Explicit FTPS (AUTH TLS)
              </span>
              <input
                type="checkbox"
                checked={cfg.explicitTls}
                onChange={(e) => set("explicitTls", e.target.checked)}
                className="accent-emerald-400"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between rounded border border-slate-700 bg-slate-900/60 px-3 py-2">
              <span className="flex items-center gap-2 text-slate-300">
                <Server className="h-3.5 w-3.5 text-cyan-400" /> Pasif mod (PASV)
              </span>
              <input
                type="checkbox"
                checked={cfg.passive}
                onChange={(e) => set("passive", e.target.checked)}
                className="accent-cyan-400"
              />
            </label>
          </div>

          <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-3 font-mono text-[10px] text-slate-500">
            <div className="flex items-center gap-1.5 text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" /> Port 21 + Explicit TLS + Pasif = çalışır
            </div>
            <div>✗ Implicit FTPS (990) desteklenmez</div>
            <div>✗ Aktif mod (PORT) desteklenmez</div>
            <div>✗ SFTP (22) FTPS ile aynı şey değildir</div>
            <div>✗ FTP/FTPS yolunda /FTP ön eki kullanmayın</div>
          </div>
        </section>

        {/* Generated config */}
        <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 p-3">
            <KeyRound className="mr-1 h-4 w-4 text-cyan-400" />
            {(["filezilla", "lftp", "curl", "wget", "siteXml"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTool(t)}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                  tool === t
                    ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-700 text-slate-400 hover:text-slate-200"
                }`}
              >
                {t === "siteXml" ? "FileZilla .xml" : t.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 border-b border-slate-800 px-3 py-2">
            <CopyButton text={cmds[tool]} />
            <DownloadTextButton
              text={cmds[tool]}
              filename={tool === "siteXml" ? "heasarc_filezilla.xml" : `heasarc_${tool}.txt`}
              label="Dosya Kaydet"
            />
            <span className="ml-auto font-mono text-[10px] text-slate-500">
              {tool === "siteXml" ? "FileZilla → Dosya → Site Yöneticisi → İçe Aktar" : "Hazır komut / ayarlar"}
            </span>
          </div>
          <pre className="max-h-[420px] overflow-auto bg-[#05080f] p-4 font-mono text-[11px] leading-relaxed text-emerald-200/90">
            {cmds[tool]}
          </pre>
        </section>
      </div>

      {/* Troubleshooting */}
      <section className="rounded-lg border border-slate-800 bg-[#0a101d]">
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          <h3 className="font-display text-sm font-semibold text-slate-200">Giriş Hataları ve Çözümleri</h3>
          <span className="ml-auto font-mono text-[10px] text-slate-500">{FTPS_TROUBLESHOOT.length} senaryo</span>
        </div>
        <div className="divide-y divide-slate-800/70">
          {FTPS_TROUBLESHOOT.map((item, i) => (
            <div key={item.code}>
              <button
                onClick={() => setOpenIssue(openIssue === i ? null : i)}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left font-mono text-[11px] text-amber-300/90 hover:bg-slate-800/30"
              >
                <span className="text-slate-600">{openIssue === i ? "▾" : "▸"}</span>
                {item.code}
              </button>
              {openIssue === i && (
                <div className="space-y-1 px-10 pb-3 font-mono text-[11px] leading-relaxed text-slate-400">
                  <div><span className="text-slate-500">Sebep:</span> {item.cause}</div>
                  <div><span className="text-emerald-400">Çözüm:</span> {item.fix}</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        <a
          href="https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-cyan-300 hover:border-cyan-500/50"
        >
          NASA Komut Satırı Rehberi <ExternalLink className="h-3 w-3" />
        </a>
        <a
          href="https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 rounded border border-slate-700 px-3 py-1.5 font-mono text-[11px] text-cyan-300 hover:border-cyan-500/50"
        >
          NASA FTP → FTPS Geçiş Duyurusu <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-wider text-slate-500">{label}</span>
      {children}
    </label>
  );
}
