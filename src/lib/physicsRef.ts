// Known physical reference values used to verify local AstroTools conversions.
export interface RefCase {
  id: string;
  label: [string, string];
  actual: number | string;
  expected: number | string;
  tol: number;
  unit: string;
}

export function kevToAngstrom(e: number): number { return 12.398419843320026 / e; }
export function angstromToKev(a: number): number { return 12.398419843320026 / a; }
export function mcrabToErg(mcrab: number): number { return mcrab * 2.4e-9; } // 1 mCrab ≈ 2.4e-9 erg/cm²/s (2–10 keV)
export function ergToMcrab(f: number): number { return f / 2.4e-9; }
export function mjdToUnix(mjd: number): number { return (mjd - 40587) * 86400000; }
export function unixToMjd(ms: number): number { return ms / 86400000 + 40587; }

export const PHYSICS_REFS: RefCase[] = [
  { id: "ref.kevA", label: ["1 keV → Å (hc/E)", "1 keV → Å (hc/E)"], actual: kevToAngstrom(1), expected: 12.398419843320026, tol: 1e-6, unit: "Å" },
  { id: "ref.Akev", label: ["12.398 Å → keV", "12.398 Å → keV"], actual: angstromToKev(12.398419843320026), expected: 1, tol: 1e-6, unit: "keV" },
  { id: "ref.mcrab", label: ["1 mCrab → erg cm⁻² s⁻¹", "1 mCrab → erg cm⁻² s⁻¹"], actual: mcrabToErg(1), expected: 2.4e-9, tol: 1e-15, unit: "erg cm⁻² s⁻¹" },
  { id: "ref.mjd", label: ["MJD 51544 → 2000-01-01 UTC", "MJD 51544 → 2000-01-01 UTC"], actual: new Date(mjdToUnix(51544)).toISOString().slice(0, 10), expected: "2000-01-01", tol: 0, unit: "UTC" },
  { id: "ref.mjdRound", label: ["MJD ↔ Unix gidiş-dönüş", "MJD ↔ Unix round-trip"], actual: unixToMjd(mjdToUnix(60000.25)), expected: 60000.25, tol: 1e-9, unit: "MJD" },
];

export function verifyPhysicsRefs(): { id: string; ok: boolean; detail: string }[] {
  return PHYSICS_REFS.map((r) => {
    const ok = typeof r.expected === "number"
      ? Math.abs(Number(r.actual) - r.expected) <= r.tol
      : r.actual === r.expected;
    return { id: r.id, ok, detail: `${r.actual} ${r.unit}` };
  });
}
