import { useState } from "react";
import { Accessibility, Download, Eye, Languages, Moon, Palette, Smartphone, Sparkles } from "lucide-react";
import type { UserProfile } from "../lib/storage";
import { useT } from "../lib/i18n";
import { CacheControls } from "./NetworkStatus";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function SettingsPwa({
  profile,
  onUpdate,
  onInstall,
  canInstall,
}: {
  profile: UserProfile;
  onUpdate: (patch: Partial<UserProfile["settings"]>) => void;
  onInstall: () => void;
  canInstall: boolean;
}) {
  const s = profile.settings;
  const [notify, setNotify] = useState("");

  const { t } = useT();

  return (
    <div className="space-y-4">
      <PanelTitle title={t("settings.title")} sub={t("settings.sub")} right={<DataBadge kind="model" detail="Tarayıcı localStorage + Service Worker önbelleği" />} />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Accessibility className="h-4 w-4 text-cyan-400" /> Erişilebilirlik
          </h3>
          <Toggle
            icon={Eye}
            label={t("settings.motion")}
            desc={t("settings.motionDesc")}
            checked={s.reducedMotion}
            onChange={(v) => onUpdate({ reducedMotion: v })}
          />
          <Toggle
            icon={Palette}
            label={t("settings.cb")}
            desc={t("settings.cbDesc")}
            checked={s.colorBlindPalette}
            onChange={(v) => onUpdate({ colorBlindPalette: v })}
          />
          <Toggle
            icon={Moon}
            label={t("settings.contrast")}
            desc={t("settings.contrastDesc")}
            checked={s.highContrast}
            onChange={(v) => onUpdate({ highContrast: v })}
          />

          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">
              <Languages className="h-3.5 w-3.5 text-cyan-400" /> {t("settings.language")}
            </div>
            <div className="flex gap-2">
              {(["tr", "en"] as const).map((l) => (
                <button
                  key={l}
                  onClick={() => onUpdate({ language: l })}
                  className={`flex-1 rounded border px-3 py-1.5 font-mono text-[11px] uppercase ${
                    s.language === l ? "border-cyan-500/50 bg-cyan-500/15 text-cyan-200" : "border-slate-700 text-slate-400"
                  }`}
                >
                  {l === "tr" ? "Türkçe (TR)" : "English (EN)"}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded border border-slate-800 bg-[#05080f] p-3">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-cyan-300">{t("a11y.title")}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{t("a11y.sub")}</p>
          </div>

          <div className="border-t border-slate-800 pt-3">
            <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500">{t("settings.accent")}</div>
            <div className="flex gap-2">
              {(["cyan", "amber", "emerald", "pink"] as const).map((a) => {
                const col = { cyan: "#22d3ee", amber: "#f59e0b", emerald: "#34d399", pink: "#f472b6" }[a];
                return (
                  <button
                    key={a}
                    onClick={() => onUpdate({ accent: a })}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded border px-2 py-1.5 font-mono text-[10px] ${
                      s.accent === a ? "border-slate-300 bg-slate-800 text-slate-100" : "border-slate-700 text-slate-400"
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col }} /> {a}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Smartphone className="h-4 w-4 text-emerald-400" /> Progressive Web App
          </h3>
          <p className="text-[12px] leading-relaxed text-slate-400">
            <code className="font-mono text-cyan-300">manifest.webmanifest</code> ve{" "}
            <code className="font-mono text-cyan-300">sw.js</code> ile bu panel ana ekrana uygulama olarak eklenebilir.
            İlk ziyaretten sonra kabuk, yerel katalog ve FITS/SkyMap çizicileri çevrimdışı çalışır; canlı TAP ve HiPS için internet gerekir.
          </p>
          {canInstall ? (
            <button
              onClick={onInstall}
              className="inline-flex items-center gap-2 rounded border border-emerald-500/50 bg-emerald-500/15 px-3 py-2 font-mono text-[11px] text-emerald-300 hover:bg-emerald-500/25"
            >
              <Download className="h-4 w-4" /> {t("settings.install")}
            </button>
          ) : (
            <div className="rounded border border-slate-800 bg-[#05080f] p-3 font-mono text-[10px] text-slate-500">
              Tarayıcı menüsünden <span className="text-slate-300">“Ana Ekrana Ekle” / “Install App”</span> seçeneğini kullanabilirsiniz.
              (PWA kurulumu HTTPS gerektirir; GitHub Pages HTTPS ile sunulur.)
            </div>
          )}
          {notify && <p className="font-mono text-[10px] text-emerald-300">{notify}</p>}
          <CacheControls onMessage={setNotify} />
          <button
            onClick={async () => {
              if (!("serviceWorker" in navigator)) { setNotify("Bu tarayıcı Service Worker desteklemiyor."); return; }
              const reg = await navigator.serviceWorker.register("./sw.js");
              await reg.update();
              setNotify("Service Worker güncellendi · çevrimdışı önbellek hazır.");
            }}
            className="inline-flex items-center gap-2 rounded border border-slate-700 px-3 py-1.5 font-mono text-[10px] text-slate-300 hover:border-cyan-500/50"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" /> {t("settings.refreshSw")}
          </button>
        </section>
      </div>
    </div>
  );
}

function Toggle({
  icon: Icon,
  label,
  desc,
  checked,
  onChange,
}: {
  icon: typeof Eye;
  label: string;
  desc: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded border border-slate-800 bg-[#05080f] p-3">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <div>
          <div className="font-mono text-[11px] text-slate-200">{label}</div>
          <div className="mt-0.5 text-[10px] text-slate-500">{desc}</div>
        </div>
      </div>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-cyan-400" />
    </label>
  );
}
