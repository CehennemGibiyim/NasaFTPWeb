// Local FITS header validation and card rendering for the header editor.

export interface HeaderCheck {
  level: "ok" | "warn" | "error";
  key?: string;
  messageKey?: "missing" | "wcs";
  detail?: string;
}

const REQUIRED = ["SIMPLE", "BITPIX", "NAXIS", "NAXIS1", "NAXIS2", "END"];

export function validateFitsHeader(
  header: Record<string, string>,
  nx: number,
  ny: number
): HeaderCheck[] {
  const out: HeaderCheck[] = [];
  for (const k of REQUIRED) {
    if (header[k] === undefined) {
      out.push({ level: "error", key: k, messageKey: "missing", detail: k });
    }
  }
  const bitpix = Number.parseInt(header.BITPIX ?? "", 10);
  if (![-64, -32, 8, 16, 32, 64].includes(bitpix)) {
    out.push({ level: "error", key: "BITPIX", messageKey: "wcs", detail: "BITPIX must be one of -64, -32, 8, 16, 32, 64" });
  }
  if (Number.parseInt(header.NAXIS ?? "", 10) !== 2) {
    out.push({ level: "error", key: "NAXIS", messageKey: "wcs", detail: "NAXIS must be 2 for a 2-D image" });
  }
  if (nx <= 0 || ny <= 0) {
    out.push({ level: "error", messageKey: "wcs", detail: "NAXIS1/NAXIS2 must be positive" });
  }

  const wcsKeys = ["CRVAL1", "CRVAL2", "CRPIX1", "CRPIX2", "CDELT1", "CDELT2", "CD1_1", "CD2_2", "CTYPE1", "CTYPE2"];
  const hasAnyWcs = wcsKeys.some((k) => header[k] !== undefined);
  if (hasAnyWcs) {
    for (const k of ["CRVAL1", "CRVAL2", "CRPIX1", "CRPIX2"]) {
      if (header[k] === undefined) out.push({ level: "warn", key: k, messageKey: "wcs", detail: `${k} missing` });
    }
    const hasCd = header.CD1_1 !== undefined && header.CD2_2 !== undefined;
    const hasCdelt = header.CDELT1 !== undefined && header.CDELT2 !== undefined;
    if (!hasCd && !hasCdelt) out.push({ level: "warn", messageKey: "wcs", detail: "CDELT1/CDELT2 or CD1_1/CD2_2 needed for WCS scale" });
    const ra = Number.parseFloat(header.CRVAL1 ?? "");
    const dec = Number.parseFloat(header.CRVAL2 ?? "");
    const crpix1 = Number.parseFloat(header.CRPIX1 ?? "");
    const crpix2 = Number.parseFloat(header.CRPIX2 ?? "");
    const cdelt1 = Number.parseFloat(header.CDELT1 ?? header.CD1_1 ?? "");
    if (Number.isFinite(ra) && (ra < 0 || ra > 360)) out.push({ level: "warn", key: "CRVAL1", messageKey: "wcs", detail: "CRVAL1 outside [0, 360] deg" });
    if (Number.isFinite(dec) && (dec < -90 || dec > 90)) out.push({ level: "warn", key: "CRVAL2", messageKey: "wcs", detail: "CRVAL2 outside [-90, 90] deg" });
    if (Number.isFinite(crpix1) && (crpix1 < 1 || crpix1 > nx + 1)) out.push({ level: "warn", key: "CRPIX1", messageKey: "wcs", detail: "CRPIX1 outside image bounds" });
    if (Number.isFinite(crpix2) && (crpix2 < 1 || crpix2 > ny + 1)) out.push({ level: "warn", key: "CRPIX2", messageKey: "wcs", detail: "CRPIX2 outside image bounds" });
    if (cdelt1 === 0) out.push({ level: "warn", messageKey: "wcs", detail: "CDELT1/CD1_1 is zero" });
    if (!header.CTYPE1 || !header.CTYPE2) out.push({ level: "warn", messageKey: "wcs", detail: "CTYPE1/CTYPE2 recommended for WCS" });
  }
  return out;
}

/** Build 80-character FITS cards from an edited header map; comments are optional. */
export function renderHeaderCards(header: Record<string, string>, comments: Record<string, string> = {}): string {
  const cards: string[] = [];
  for (const [key, value] of Object.entries(header)) {
    if (key === "END" || key === "COMMENT" || key === "HISTORY") continue;
    const clean = String(value).slice(0, 60);
    const quoted = /[\s']/.test(clean) ? `'${clean.replace(/'/g, "''")}'` : clean;
    const body = `${key.padEnd(8)}= ${quoted.padStart(20)}`;
    const comment = comments[key] ? ` / ${comments[key].slice(0, 48)}` : "";
    cards.push((body + comment).slice(0, 80).padEnd(80, " "));
  }
  cards.push("END".padEnd(80, " "));
  return cards.join("");
}
