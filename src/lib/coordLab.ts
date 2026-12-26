// Map projections + Galactic <-> ICRS round-trip verification (astronomy reference formulas).
export type Projection = "hammer" | "mollweide" | "rect";

const D = Math.PI / 180;
export function project(lamDeg: number, betaDeg: number, p: Projection): [number, number] | null {
  const lam = (lamDeg > 180 ? lamDeg - 360 : lamDeg) * D;
  const beta = betaDeg * D;
  if (p === "rect") return [lam / Math.PI, beta / (Math.PI / 2)];
  if (p === "hammer") {
    const denom = Math.sqrt(1 + Math.cos(beta) * Math.cos(lam / 2));
    if (denom < 1e-9) return null;
    return [(2 * Math.sqrt(2) * Math.cos(beta) * Math.sin(lam / 2)) / (2 * denom), (Math.sqrt(2) * Math.sin(beta)) / denom];
  }
  // Mollweide via Newton iteration
  let theta = beta;
  for (let i = 0; i < 30; i++) {
    const f = 2 * theta + Math.sin(2 * theta) - Math.PI * Math.sin(beta);
    const fp = 2 + 2 * Math.cos(2 * theta);
    if (Math.abs(fp) < 1e-9) break;
    theta -= f / fp;
  }
  return [(2 * Math.sqrt(2) / Math.PI) * Math.cos(theta) * lam, Math.sqrt(2) * Math.sin(theta)];
}

// Galactic -> ICRS (J2000) exact rotation matrix (IAU 1958)
const G2I = [
  [-0.0548755604162154, -0.8734370902348850, -0.4838350155487132],
  [0.4941094278755837, -0.4448296299600112, 0.7469822444972189],
  [-0.8676661490190047, -0.1980763734312015, 0.4559837761750669],
];

export function galToIcrs(lDeg: number, bDeg: number): { ra: number; dec: number } {
  const l = lDeg * D, b = bDeg * D;
  const x = Math.cos(b) * Math.cos(l), y = Math.cos(b) * Math.sin(l), z = Math.sin(b);
  const xi = G2I[0][0] * x + G2I[0][1] * y + G2I[0][2] * z;
  const yi = G2I[1][0] * x + G2I[1][1] * y + G2I[1][2] * z;
  const zi = G2I[2][0] * x + G2I[2][1] * y + G2I[2][2] * z;
  let ra = Math.atan2(yi, xi) / D;
  if (ra < 0) ra += 360;
  return { ra, dec: Math.asin(Math.max(-1, Math.min(1, zi))) / D };
}

export function icrsToGal(raDeg: number, decDeg: number): { l: number; b: number } {
  const ra = raDeg * D, dec = decDeg * D;
  const x = Math.cos(dec) * Math.cos(ra), y = Math.cos(dec) * Math.sin(ra), z = Math.sin(dec);
  const xg = G2I[0][0] * x + G2I[1][0] * y + G2I[2][0] * z;
  const yg = G2I[0][1] * x + G2I[1][1] * y + G2I[2][1] * z;
  const zg = G2I[0][2] * x + G2I[1][2] * y + G2I[2][2] * z;
  let l = Math.atan2(yg, xg) / D;
  if (l < 0) l += 360;
  return { l, b: Math.asin(Math.max(-1, Math.min(1, zg))) / D };
}

export function coordRoundTripError(lDeg: number, bDeg: number): { dL: number; dB: number } {
  const { ra, dec } = galToIcrs(lDeg, bDeg);
  const back = icrsToGal(ra, dec);
  return { dL: Math.abs(back.l - lDeg), dB: Math.abs(back.b - bDeg) };
}
