// Curated official NASA/HEASARC documentation index and illustrative mission filename patterns.
export interface DocEntry { title: [string, string]; topic: string; url: string; org: string }

export const DOC_INDEX: DocEntry[] = [
  { title: ["FTPS geçiş duyurusu (2019)", "FTPS transition notice (2019)"], topic: "access", url: "https://heasarc.gsfc.nasa.gov/docs/FTPWarning.html", org: "NASA HEASARC" },
  { title: ["Komut satırı indirme kılavuzu", "Command-line downloads cookbook"], topic: "access", url: "https://heasarc.gsfc.nasa.gov/docs/cookbook/command_line_downloads.html", org: "NASA HEASARC" },
  { title: ["HEASARC FTP dizin yansısı", "HEASARC FTP mirror"], topic: "access", url: "https://heasarc.gsfc.nasa.gov/FTP/", org: "NASA HEASARC" },
  { title: ["FITS standardı ve HEASARC", "FITS standard and HEASARC"], topic: "fits", url: "https://heasarc.gsfc.nasa.gov/docs/heasarc/fits.html", org: "NASA HEASARC" },
  { title: ["XAMIN TAP örnekleri", "XAMIN TAP examples"], topic: "tap", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/examples", org: "NASA HEASARC" },
  { title: ["TAP_SCHEMA tabloları", "TAP_SCHEMA tables"], topic: "tap", url: "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/tables", org: "NASA HEASARC" },
  { title: ["W3Browse kullanım yardımı", "W3Browse help"], topic: "catalog", url: "https://heasarc.gsfc.nasa.gov/W3Browse/w3browseNonTable/w3browse-help.html", org: "NASA HEASARC" },
  { title: ["XSPEC kullanım kılavuzu", "XSPEC user manual"], topic: "analysis", url: "https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html", org: "NASA HEASARC" },
  { title: ["NICER veri analiz rehberi", "NICER data analysis guide"], topic: "missions", url: "https://heasarc.gsfc.nasa.gov/docs/nicer/tools/nicer_data_analysis_guide.html", org: "NASA HEASARC" },
  { title: ["NuSTAR analiz rehberi", "NuSTAR analysis guide"], topic: "missions", url: "https://heasarc.gsfc.nasa.gov/docs/nustar/analysis/nustar_swguide.html", org: "NASA HEASARC" },
  { title: ["Chandra CIAO", "Chandra CIAO"], topic: "missions", url: "https://cxc.cfa.harvard.edu/ciao/", org: "CXC" },
  { title: ["XMM-Newton SAS", "XMM-Newton SAS"], topic: "missions", url: "https://www.cosmos.esa.int/web/xmm-newton/sas-wiki", org: "ESA" },
  { title: ["SkyView", "SkyView"], topic: "catalog", url: "https://skyview.gsfc.nasa.gov/", org: "NASA HEASARC" },
  { title: ["CDS SIMBAD", "CDS SIMBAD"], topic: "catalog", url: "https://simbad.u-strasbg.fr/simbad/", org: "CDS" },
  { title: ["CDS Aladin Lite", "CDS Aladin Lite"], topic: "catalog", url: "https://aladin.cds.unistra.fr/AladinLite/", org: "CDS" },
];

export const FILENAME_PATTERNS: { mission: string; patterns: { product: string; example: string; note: [string, string] }[] }[] = [
  { mission: "Chandra / ACIS", patterns: [
    { product: "evt", example: "acis_<obsid>_evt2.fits", note: ["İşlenmiş olay listesi", "Reprocessed event list"] },
    { product: "gti", example: "acis_<obsid>_gti.fits", note: ["İyi zaman aralıkları", "Good time intervals"] },
    { product: "rmf / arf", example: "<obsid>.rmf · <obsid>.arf", note: ["specextract ile üretilir", "Produced by specextract"] },
  ]},
  { mission: "XMM / EPIC", patterns: [
    { product: "evt", example: "EPICpn_<obsid>_EVT_Clean.fits", note: ["Filtrelenmiş pn olayları", "Filtered pn events"] },
    { product: "gti", example: "EPICpn_<obsid>_GTI.fits", note: ["GTI uzantısı", "GTI extension"] },
    { product: "rmf / arf", example: "pn.rmf · pn.arf", note: ["rmfgen / arfgen çıktısı", "rmfgen / arfgen output"] },
  ]},
  { mission: "NICER / XTI", patterns: [
    { product: "evt", example: "ni<obsid>_xti_evts.fits", note: ["Ham olay listesi", "Raw event list"] },
    { product: "gti", example: "ni<obsid>_xti_gti.fits", note: ["Filtre sonrası GTI", "Filtered GTI"] },
    { product: "rmf / arf", example: "ni<obsid>_xti_rmf.fits · ni<obsid>_xti_arf.fits", note: ["nicerrmf / nicerarf", "nicerrmf / nicerarf"] },
  ]},
  { mission: "NuSTAR / FPM", patterns: [
    { product: "evt", example: "<obsid>A01_cl.evt", note: ["FPMA temizlenmiş olayları", "FPMA cleaned events"] },
    { product: "gti", example: "<obsid>A01_gti.fits", note: ["nupipeline GTI", "nupipeline GTI"] },
    { product: "rmf / arf", example: "<obsid>A01_sr.rmf · <obsid>A01_sr.arf", note: ["nuproducts çıktısı", "nuproducts output"] },
  ]},
];

export const ADQL_TEMPLATES: { id: string; cat: string; label: [string, string]; query: string }[] = [
  { id: "crab-cone", cat: "cone", label: ["Crab 1° koni", "Crab 1° cone"], query: "SELECT TOP 50 name, ra, dec, exposure FROM chanmaster WHERE 1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', 83.6331, 22.0145, 1.0))" },
  { id: "deep-exp", cat: "exposure", label: ["Uzun pozlama", "Deep exposure"], query: "SELECT TOP 100 name, ra, dec, exposure, instrument FROM chanmaster WHERE exposure > 50000" },
  { id: "join", cat: "join", label: ["ROSAT + Chandra eşleşme", "ROSAT + Chandra join"], query: "SELECT TOP 50 r.name, r.ra, r.dec, r.count_rate, c.exposure FROM rosmaster AS r INNER JOIN chanmaster AS c ON 1=CONTAINS(POINT('ICRS', c.ra, c.dec), CIRCLE('ICRS', r.ra, r.dec, 0.02))" },
  { id: "radio", cat: "catalog", label: ["FIRST parlak radyo", "FIRST bright radio"], query: "SELECT TOP 50 name, ra, dec, flux_20_cm FROM first WHERE flux_20_cm > 100" },
];

/** Compact local scenario code (base64url JSON) — no server, no account. */
export function encodeScenario(obj: Record<string, unknown>): string {
  const json = JSON.stringify({ v: 1, ...obj });
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function decodeScenario(code: string): Record<string, unknown> | null {
  try {
    const b64 = code.trim().replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
    const arr = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(arr));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch { return null; }
}
