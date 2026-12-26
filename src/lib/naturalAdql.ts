// Rule-based TR/EN natural-language -> ADQL builder seed (transparent preview, user confirmation).
export interface NaturalAdql {
  table: string;
  ra: string;
  dec: string;
  radius: string;
  exposure: string;
  limit: string;
  matched: string[];
}

const TABLES = ["chanmaster", "rosmaster", "xmmmaster", "a1", "a1point", "first"];
export function parseNaturalAdql(text: string): NaturalAdql {
  const s = text.toLowerCase();
  const out: NaturalAdql = { table: "chanmaster", ra: "83.633", dec: "22.014", radius: "0.5", exposure: "", limit: "50", matched: [] };
  // Named targets from local catalog (Crab, Sco X-1, Cas A, Cygnus X-1)
  const targets: Record<string, [string, string]> = {
    crab: ["83.6331", "22.0145"], "crab nebula": ["83.6331", "22.0145"],
    "sco x-1": ["244.9796", "-15.6406"], "cas a": ["350.7920", "66.6657"],
    "cygnus x-1": ["299.5903", "35.2016"], "cyg x-1": ["299.5903", "35.2016"],
  };
  for (const [k, v] of Object.entries(targets)) {
    if (s.includes(k)) { out.ra = v[0]; out.dec = v[1]; out.matched.push(k); break; }
  }
  // Explicit RA/Dec degrees (e.g. "ra 83.6 dec 22.0" or "83.6, 22.0")
  const raM = s.match(/(?:ra|ra\.|sağ ascension)\s*[:=]?\s*(-?\d+(?:\.\d+)?)/);
  const decM = s.match(/(?:dec|dec\.|deklinasyon)\s*[:=]?\s*(-?\d+(?:\.\d+)?)/);
  if (raM) { out.ra = raM[1]; out.matched.push("ra"); }
  if (decM) { out.dec = decM[1]; out.matched.push("dec"); }
  // Radius: "1 derece", "30 arcmin", "0.5 deg"
  const radM = s.match(/(\d+(?:\.\d+)?)\s*(derece|degree|deg|°|arcmin|dakika|')/);
  if (radM) {
    const v = Number(radM[1]);
    out.radius = String(/arcmin|dakika|'/.test(radM[2]) ? v / 60 : v);
    out.matched.push("radius");
  }
  // Exposure: "10 ks", "10000 s", "exposure > 5000"
  const expM = s.match(/(\d+(?:\.\d+)?)\s*(ks|kilosaniye|s|sn|sec)/);
  if (expM) {
    const v = Number(expM[1]);
    out.exposure = String(/ks|kilosaniye/.test(expM[2]) ? v * 1000 : v);
    out.matched.push("exposure");
  }
  // Table
  const tb = TABLES.find((t) => s.includes(t));
  if (tb) { out.table = tb; out.matched.push(tb); }
  // TOP limit
  const limM = s.match(/(?:top|limit|en fazla|ilk)\s*(\d+)/);
  if (limM) { out.limit = limM[1]; out.matched.push("limit"); }
  return out;
}
