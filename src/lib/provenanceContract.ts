import { translations } from "./i18n";

// Per-tab transparency contract: real network endpoints, local computation, estimates.
export interface Contract {
  real: string[];
  local: string[];
  estimated: string[];
}

export const CONTRACTS: Record<string, Contract> = {
  dashboard: { real: ["ftp://heasarc.gsfc.nasa.gov/ (direct CTA)", "https://heasarc.gsfc.nasa.gov/FTP/"], local: ["local mission/catalog summaries"], estimated: ["archive volume approximations"] },
  sky: { real: ["W3Browse 30′ cone links", "1RXS / 4U / Fermi-LAT catalog names"], local: ["71-source J2000 catalog, Hammer projection"], estimated: ["flux-scaled bubble radii"] },
  image: { real: ["user-uploaded FITS bytes"], local: ["FITS parse, stretch, header editor, FITS writer"], estimated: ["synthetic demo scenes"] },
  lab: { real: ["optional uploaded PHA / RMF / light curve"], local: ["Monte Carlo timing & spectra, approximate RMF"], estimated: ["physical model approximations"] },
  explorer: { real: ["documented HEASARC FTP tree pages"], local: ["virtual directory tree"], estimated: ["per-mission volume"] },
  terminal: { real: ["documented FTPS command syntax"], local: ["command emulator — no live server connection"], estimated: [] },
  health: { real: ["8 browser HTTP/CORS probes to NASA/VO"], local: ["latency & status measurement"], estimated: [] },
  adql: { real: ["https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples"], local: ["ADQL query string assembly"], estimated: [] },
  tap: { real: ["https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync"], local: ["VOTable parsing, local 71-source fallback"], estimated: [] },
  obsid: { real: ["NASA command-line cookbook directory examples", "W3Browse verification links"], local: ["wget/curl template generation"], estimated: ["ObsID-suffixed sample paths (temsilî)"] },
  fitscheck: { real: ["SHA-256 via Web Crypto on local bytes"], local: ["80-char cards, 2880B blocks, HDU walk"], estimated: [] },
  columns: { real: ["https://heasarc.gsfc.nasa.gov/xamin/vo/tap/tables"], local: ["example column subset & search"], estimated: [] },
  batch: { real: ["W3Browse cone URLs", "TAP /sync (when run)"], local: ["combined ADQL union, CSV export"], estimated: ["0.5° default cone radius"] },
  xspec: { real: ["XSPEC manual model/parameter names"], local: ["formula display, Spectrum Lab handoff"], estimated: ["approximate analytic form"] },
  dynspec: { real: [], local: ["radix-2 FFT, Hann window, rms–flux"], estimated: ["QPO/model simulation, approx. Poisson σ"] },
  diagnostics: { real: ["Web Crypto SHA-256", "DOM link audit"], local: ["FITS round-trip, ADQL guard, storage migration, i18n parity"], estimated: [] },
};

export const CHANGELOG: { version: string; date: string; tr: string; en: string }[] = [
  { version: "1.0", date: "2026-12-10", tr: "İlk 10 sekme, sanal FTP gezgini, komut emülatörü ve PWA.", en: "First 10 tabs, virtual FTP explorer, command emulator and PWA." },
  { version: "2.0", date: "2026-12-15", tr: "11 yeni araç, gerçek FITS_writer, TAP köprüsü, bağlantı/servis denetimi (22 sekme).", en: "11 new tools, real FITS writer, TAP bridge, link/service audits (22 tabs)." },
  { version: "3.0", date: "2026-12-22", tr: "Servis sağlığı, ADQL oluşturucu, FITS başlık düzenleyici, alıştırmalar, erişilebilirlik (27 sekme).", en: "Service health, ADQL builder, FITS header editor, exercises, accessibility (27 tabs)." },
  { version: "4.0", date: "2026-12-24", tr: "ObsID rehberi, FITS bütünlük, kolon sözlüğü, toplu seçim, XSPEC, dinamik spektrum, çalışma alanları, öz-doğrulama (35 sekme).", en: "ObsID guide, FITS integrity, column dictionary, batch selection, XSPEC, dynamic spectrogram, workspaces, self-diagnostics (35 tabs)." },
];

export function provenanceAudit(): { tab: string; kind: string; detail: string; url: string }[] {
  const rows: { tab: string; kind: string; detail: string; url: string }[] = [];
  // Import INFO from ProvenanceBar lazily via a static table mirror to avoid circular JSX pulls
  const info: Record<string, { kind: string; key: string; url: string }> = {
    dashboard: { kind: "real", key: "prov.dashboard", url: "https://heasarc.gsfc.nasa.gov/FTP/" },
    sky: { kind: "real", key: "prov.sky", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
    image: { kind: "model", key: "prov.image", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
    lab: { kind: "sim", key: "prov.lab", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/" },
    health: { kind: "real", key: "prov.health", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
    adql: { kind: "real", key: "prov.adql", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples" },
    obsid: { kind: "model", key: "prov.obsid", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html" },
    fitscheck: { kind: "real", key: "prov.fitscheck", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
    columns: { kind: "real", key: "prov.columns", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/tables" },
    batch: { kind: "real", key: "prov.batch", url: "https://heasarc.gsfc.nasa.gov/docs/archive/vo/" },
    xspec: { kind: "model", key: "prov.xspec", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html" },
    dynspec: { kind: "sim", key: "prov.dynspec", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/" },
    diagnostics: { kind: "real", key: "prov.diagnostics", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html" },
  };
  for (const [tab, i] of Object.entries(info)) {
    rows.push({ tab, kind: i.kind, detail: translations.tr[i.key] ?? i.key, url: i.url });
  }
  return rows;
}
