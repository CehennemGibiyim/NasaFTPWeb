// Astronomical conversion utilities (pure client-side, J2000).

export const DEG = Math.PI / 180;
export const RAD = 180 / Math.PI;

export function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

export function wrap360(v: number) {
  return ((v % 360) + 360) % 360;
}

/** J2000 RA/Dec (deg) -> Galactic l,b (deg), Hipparcos rotation matrix. */
export function eqToGal(raDeg: number, decDeg: number): { l: number; b: number } {
  const ra = raDeg * DEG;
  const dec = decDeg * DEG;
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.cos(dec) * Math.sin(ra);
  const z = Math.sin(dec);
  const xg = -0.0548755604 * x - 0.8734370902 * y - 0.4838350155 * z;
  const yg = 0.4941094279 * x - 0.44482963 * y + 0.7469822445 * z;
  const zg = -0.867666149 * x - 0.1980763734 * y + 0.4559837762 * z;
  return { l: wrap360(Math.atan2(yg, xg) * RAD), b: Math.asin(clamp(zg, -1, 1)) * RAD };
}

/** Galactic l,b (deg) -> J2000 RA/Dec (deg), inverse of the rotation matrix. */
export function galToEq(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const l = lDeg * DEG;
  const b = bDeg * DEG;
  const xg = Math.cos(b) * Math.cos(l);
  const yg = Math.cos(b) * Math.sin(l);
  const zg = Math.sin(b);
  const x = -0.0548755604 * xg + 0.4941094279 * yg - 0.867666149 * zg;
  const y = -0.8734370902 * xg - 0.44482963 * yg - 0.1980763734 * zg;
  const z = -0.4838350155 * xg + 0.7469822445 * yg + 0.4559837762 * zg;
  return { ra: wrap360(Math.atan2(y, x) * RAD), dec: Math.asin(clamp(z, -1, 1)) * RAD };
}

export function angSep(ra1: number, dec1: number, ra2: number, dec2: number): number {
  const d1 = dec1 * DEG;
  const d2 = dec2 * DEG;
  const c = Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos((ra2 - ra1) * DEG);
  return Math.acos(clamp(c, -1, 1)) * RAD;
}

export function formatRA(deg: number): string {
  const h = wrap360(deg) / 15;
  const hh = Math.floor(h);
  const mmF = (h - hh) * 60;
  const mm = Math.floor(mmF);
  return `${String(hh).padStart(2, "0")}h ${String(mm).padStart(2, "0")}m ${((mmF - mm) * 60).toFixed(1).padStart(4, "0")}s`;
}

export function formatDec(deg: number): string {
  const s = deg < 0 ? "−" : "+";
  const a = Math.abs(deg);
  const d = Math.floor(a);
  const mf = (a - d) * 60;
  const m = Math.floor(mf);
  return `${s}${String(d).padStart(2, "0")}° ${String(m).padStart(2, "0")}′ ${((mf - m) * 60).toFixed(0).padStart(2, "0")}″`;
}

export function parseRA(input: string): number | null {
  const s = input.trim().replace(/[hms°′″]/gi, " ").replace(/\s+/g, " ").trim();
  if (/^\d+(\.\d+)?$/.test(s)) {
    const v = parseFloat(s);
    return v <= 360 ? v : null;
  }
  const p = s.split(/[\s:]+/).map(Number);
  if (p.length < 2 || p.some(Number.isNaN)) return null;
  return (p[0] + p[1] / 60 + (p[2] ?? 0) / 3600) * 15;
}

export function parseDec(input: string): number | null {
  const s = input.trim().replace(/[°′″]/g, " ").replace(/\s+/g, " ").trim();
  const sign = s.startsWith("-") || s.startsWith("−") ? -1 : 1;
  const p = s.replace(/^[+−-]/, "").split(/[\s:]+/).map(Number);
  if (p.length < 2 || p.some(Number.isNaN)) return null;
  const v = sign * (p[0] + p[1] / 60 + (p[2] ?? 0) / 3600);
  return v >= -90 && v <= 90 ? v : null;
}

/** Luminosity distance [Mpc] for flat ΛCDM (Ωm=0.3, ΩΛ=0.7) via Simpson integration. */
export function luminosityDistance(z: number, h0 = 70): number {
  if (z <= 0) return 0;
  const c = 299792.458; // km/s
  const om = 0.3;
  const ol = 0.7;
  const n = 256;
  const h = z / n;
  const f = (x: number) => 1 / Math.sqrt(om * (1 + x) ** 3 + ol);
  let sum = f(0) + f(z);
  for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(i * h);
  return ((1 + z) * c * (h / 3) * sum) / h0;
}

/** MJD <-> UTC Date (MJD = JD - 2400000.5). */
export function dateToMjd(date: Date): number {
  return date.getTime() / 86400000 + 40587;
}

export function mjdToDate(mjd: number): Date {
  return new Date((mjd - 40587) * 86400000);
}

export const CRAB_ERG_CM2_S = 2.4e-8; // 2–10 keV Crab nebula flux [erg cm⁻² s⁻¹]
export const KEV_TO_ERG = 1.602176634e-9;
export const KEV_TO_ANGSTROM = 12.3984193;
export const KEV_TO_HZ = 2.417989242e17;

/** 1 mCrab -> erg cm⁻² s⁻¹ (2–10 keV band). */
export function mcrabToErg(mcrab: number): number {
  return mcrab * 1e-3 * CRAB_ERG_CM2_S;
}

export function ergToMcrab(erg: number): number {
  return erg / (1e-3 * CRAB_ERG_CM2_S);
}

/** Approximate monochromatic flux density at E keV in Jansky from photon flux [ph cm⁻² s⁻¹]. */
export function photonToJy(phFlux: number, energyKeV: number): number {
  return (phFlux * energyKeV * KEV_TO_ERG) / 1e-23;
}

export function jyToPhoton(jy: number, energyKeV: number): number {
  return (jy * 1e-23) / (energyKeV * KEV_TO_ERG);
}
