import { useRef, useState } from "react";
import { Download, FileJson, HardDriveDownload, Upload } from "lucide-react";
import { DEFAULT_PROFILE, type UserProfile } from "../lib/storage";
import { downloadBlob, useDerived } from "../lib/derivedStore";
import { downloadFits } from "../lib/fitsWriter";
import { useT } from "../lib/i18n";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function SessionExport({ profile, onImport, onMessage }: {
  profile: UserProfile;
  onImport: (p: UserProfile) => void;
  onMessage?: (msg: string) => void;
}) {
  const { t, lang } = useT();
  const derived = useDerived();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const hasDerived = !!(derived.processedFits || derived.lightCurve || derived.spectrum);

  const exportProfile = () => {
    const payload = {
      app: "HEASARC FTP Kontrol Paneli",
      exportedAt: new Date().toISOString(),
      profile,
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), "heasarc_profile_backup.json");
    onMessage?.("heasarc_profile_backup.json");
  };

  const importProfile = async (file?: File) => {
    if (!file) return;
    setError(null);
    try {
      const raw = JSON.parse(await file.text());
      const p: Partial<UserProfile> = raw?.profile ?? raw;
      if (!p || typeof p !== "object" || !("settings" in p) && !("favorites" in p)) throw new Error("shape");
      const clean: UserProfile = {
        ...DEFAULT_PROFILE,
        ...p,
        favorites: Array.isArray(p.favorites) ? p.favorites : [],
        selectedDownloads: Array.isArray(p.selectedDownloads) ? p.selectedDownloads : [],
        savedQueries: Array.isArray(p.savedQueries) ? p.savedQueries : [],
        tapHistory: Array.isArray(p.tapHistory) ? p.tapHistory : [],
        downloadPlans: Array.isArray(p.downloadPlans) ? p.downloadPlans : [],
        notes: p.notes && typeof p.notes === "object" ? p.notes : {},
        settings: { ...DEFAULT_PROFILE.settings, ...(p.settings ?? {}) },
      };
      if (clean.settings.language !== "tr" && clean.settings.language !== "en") clean.settings.language = "tr";
      onImport(clean);
      onMessage?.(t("session.imported"));
    } catch {
      setError(t("session.badJson"));
    }
  };

  const exportDerived = () => {
    if (!hasDerived) return;
    const manifest = {
      app: "HEASARC FTP Kontrol Paneli",
      exportedAt: new Date().toISOString(),
      reproducibility: {
        processedFits: derived.processedFits
          ? { fileName: derived.processedFits.fileName, preset: derived.processedFits.preset, pixels: derived.processedFits.data.length, params: derived.processedFits.params }
          : null,
        lightCurve: derived.lightCurve
          ? { samples: derived.lightCurve.counts.length, dt: derived.lightCurve.dt, seed: derived.lightCurve.seed, params: derived.lightCurve.params }
          : null,
        spectrum: derived.spectrum
          ? { bins: derived.spectrum.energy.length, params: derived.spectrum.params }
          : null,
      },
      profileCounts: {
        favorites: profile.favorites.length,
        notes: Object.keys(profile.notes).length,
        savedQueries: profile.savedQueries.length,
        tapHistory: profile.tapHistory.length,
        downloadPlans: profile.downloadPlans.length,
      },
    };
    downloadBlob(new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json" }), "heasarc_reproducibility_manifest.json");
    if (derived.processedFits) {
      downloadFits(derived.processedFits.headerText, derived.processedFits.data, derived.processedFits.fileName);
    }
    if (derived.lightCurve) {
      const csv = ["bin,dt_s,counts", ...derived.lightCurve.counts.map((c, i) => `${i},${derived.lightCurve!.dt},${c}`)].join("\n");
      downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "heasarc_lightcurve.csv");
    }
    if (derived.spectrum) {
      const d = derived.spectrum;
      const csv = ["energy_keV,model_counts,data_counts", ...d.energy.map((e, i) => `${e},${d.modelCounts[i]},${d.data[i]}`)].join("\n");
      downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), "heasarc_spectrum.csv");
    }
  };

  const card = "rounded-lg border border-slate-800 bg-[#0a101d] p-4";
  const btn = "inline-flex items-center gap-1.5 rounded border px-3 py-2 font-mono text-[11px]";

  return (
    <div className="space-y-4">
      <PanelTitle
        title={t("session.title")}
        sub={t("session.sub")}
        right={<DataBadge kind="real" detail="localStorage · tüm dosyalar yalnızca tarayıcıda üretilir, sunucuya gönderilmez" />}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
            <FileJson className="h-4 w-4 text-cyan-400" /> {t("session.exportProfile")}
          </h3>
          <p className="mt-1 font-mono text-[10px] text-slate-500">
            {profile.favorites.length} {t("fav.notes")} · {Object.keys(profile.notes).length} {t("common.notes")} · {profile.tapHistory.length} TAP · {profile.downloadPlans.length} {lang === "tr" ? "plan" : "plans"}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={exportProfile} className={`${btn} border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20`}>
              <Download className="h-3.5 w-3.5" /> {t("session.exportProfile")}
            </button>
            <button onClick={() => fileRef.current?.click()} className={`${btn} border-cyan-500/50 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20`}>
              <Upload className="h-3.5 w-3.5" /> {t("session.importProfile")}
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { void importProfile(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
          {error && <p className="mt-2 font-mono text-[10px] text-rose-300">{error}</p>}
        </section>

        <section className={card}>
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-100">
            <HardDriveDownload className="h-4 w-4 text-amber-400" /> {t("session.exportDerived")}
          </h3>
          <ul className="mt-2 space-y-1 font-mono text-[10px] text-slate-400">
            <li>{derived.processedFits ? "✓" : "○"} FITS ({derived.processedFits ? `${derived.processedFits.data.length} px` : "—"})</li>
            <li>{derived.lightCurve ? "✓" : "○"} {lang === "tr" ? "Işık eğrisi CSV" : "Light curve CSV"} ({derived.lightCurve ? `${derived.lightCurve.counts.length} ${lang === "tr" ? "bın" : "bins"} · seed ${derived.lightCurve.seed}` : "—"})</li>
            <li>{derived.spectrum ? "✓" : "○"} {lang === "tr" ? "Spektrum CSV" : "Spectrum CSV"} ({derived.spectrum ? `${derived.spectrum.energy.length} ${lang === "tr" ? "bın" : "bins"}` : "—"})</li>
            <li>✓ {t("session.manifest")} (JSON)</li>
          </ul>
          <button
            onClick={exportDerived}
            disabled={!hasDerived}
            className={`${btn} mt-3 border-amber-500/50 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 disabled:opacity-40`}
          >
            <Download className="h-3.5 w-3.5" /> {t("session.exportDerived")}
          </button>
          {!hasDerived && <p className="mt-2 font-mono text-[10px] text-slate-500">{t("session.noDerived")}</p>}
        </section>
      </div>

      <section className={`${card} font-mono text-[10px] leading-relaxed text-slate-500`}>
        <div className="mb-1 uppercase tracking-wider text-slate-400">{t("session.manifest")}</div>
        {t("session.seed")}, {t("session.params")} ve {t("session.pipeline")} değerleri manifest'e yazılır; bu sayede laboratuvar sonuçları aynı ayarlarla yeniden üretilebilir. / Seeds, model parameters and pipeline steps are recorded in the manifest so lab results can be reproduced with the same settings.
      </section>
    </div>
  );
}
