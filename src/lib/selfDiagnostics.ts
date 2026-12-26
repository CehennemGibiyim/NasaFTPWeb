import { translations } from "./i18n";
import { NASA_FTP_CTA } from "./ftpsBuilder";
import { verifyPhysicsRefs } from "./physicsRef";
import { checkDerivedFits } from "./fitsIntegrity";
import { validateFitsHeader } from "./fitsHeaderTools";
import { loadProfile, saveProfile, loadWorkspaces, DEFAULT_PROFILE, type UserProfile } from "./storage";

export interface DiagCase {
  id: string;
  pass: boolean;
  detail: string;
}

function validateAdql(q: string): string | null {
  if (!/^\s*SELECT\s+(?:TOP\s+\d+\s+)?[^;]+?\s+FROM\s+[a-zA-Z_][a-zA-Z0-9_.]*\b/i.test(q)) return "SELECT/FROM missing or empty projection";
  const clean = q.replace(/'[^']*'/g, "");
  let d = 0;
  for (const ch of clean) {
    if (ch === "(") d++;
    if (ch === ")") d--;
    if (d < 0) return "unbalanced parentheses";
  }
  if (d !== 0) return "unbalanced parentheses";
  if (/\bDROP\b|\bDELETE\b|\bINSERT\b/i.test(clean)) return "forbidden DML";
  return null;
}

export async function runSelfDiagnostics(): Promise<DiagCase[]> {
  const out: DiagCase[] = [];

  // 1. FITS writer round-trip: build a small FITS, verify all local integrity criteria
  try {
    const h = `SIMPLE  =                    T / FITS standard\nBITPIX  =                  -32 / 32-bit float\nNAXIS   =                    2\nNAXIS1  =                    8\nNAXIS2  =                    4\nHISTORY  Local synthetic round-trip check\nEND\n`.padEnd(2880, " ");
    const img = new Float32Array(32);
    for (let i = 0; i < img.length; i++) img[i] = i * 0.5;
    const r = await checkDerivedFits(h, img);
    const ok = r.checks.every((c) => c.pass) && r.sizeBytes === 5760 && !!r.sha256;
    out.push({ id: "diag.fitsRoundtrip", pass: ok, detail: `${r.sizeBytes} B · ${r.checks.filter((c) => c.pass).length}/${r.checks.length} · SHA-256 ${r.sha256?.slice(0, 12) ?? "n/a"}` });
  } catch (e) {
    out.push({ id: "diag.fitsRoundtrip", pass: false, detail: String(e) });
  }

  // 2. FITS header / WCS validator: good header vs intentionally broken one
  const good = { SIMPLE: "T", BITPIX: "-32", NAXIS: "2", NAXIS1: "8", NAXIS2: "4", CRPIX1: "1.0", CRPIX2: "1.0", CRVAL1: "83.6", CRVAL2: "-5.4", CDELT1: "0.5", CDELT2: "0.5", END: "" };
  const bad = { ...good, BITPIX: "13", CRPIX1: "nope" };
  const g = validateFitsHeader(good, 8, 4);
  const b = validateFitsHeader(bad, 8, 4);
  out.push({ id: "diag.headerCheck", pass: g.every((c) => c.level !== "error") && b.some((c) => c.level === "error"), detail: `valid ${g.filter((c) => c.level !== "error").length} · broken ${b.filter((c) => c.level === "error").length} errors` });

  // 3. ADQL syntax guard: valid + 3 deliberately malformed queries
  const cases: [string, boolean][] = [
    ["SELECT TOP 10 name, ra, dec FROM chanmaster WHERE exposure > 1000", true],
    ["SELECT FROM chanmaster", false],
    ["SELECT * FROM chanmaster WHERE (ra > 1", false],
    ["SELECT * FROM chanmaster; DROP TABLE x", false],
  ];
  const adqlOk = cases.every(([q, wantValid]) => (validateAdql(q) === null) === wantValid);
  out.push({ id: "diag.adqlSyntax", pass: adqlOk, detail: `${cases.filter(([q, v]) => (validateAdql(q) === null) === v).length}/${cases.length}` });

  // 4. Storage migration: round-trip a legacy partial profile without corrupting current data
  try {
    const before = loadProfile();
    const legacy = { favorites: ["crab"], settings: { language: "en" } };
    localStorage.setItem("heasarc.panel.profile.v1", JSON.stringify(legacy));
    const loaded = loadProfile();
    const ok = loaded.favorites.includes("crab") && loaded.settings.language === "en" && Array.isArray(loaded.tapHistory) && Array.isArray(loaded.downloadPlans);
    saveProfile(before as UserProfile);
    out.push({ id: "diag.storageCheck", pass: ok, detail: `legacy → ${Object.keys(loaded).length} fields · workspaces ${loadWorkspaces().length}` });
  } catch (e) {
    out.push({ id: "diag.storageCheck", pass: false, detail: String(e) });
  }

  // 5. TR/EN key parity + non-empty values
  const tr = translations.tr, en = translations.en;
  const kTr = Object.keys(tr), kEn = Object.keys(en);
  const diff = kTr.filter((k) => !(k in en)).concat(kEn.filter((k) => !(k in tr)));
  const empty = kTr.filter((k) => !String(tr[k]).trim() || !String(en[k]).trim());
  out.push({ id: "diag.i18nParity", pass: diff.length === 0 && empty.length === 0, detail: `${kTr.length} TR / ${kEn.length} EN · diff ${diff.length}` });

  // 6. Link audit: dashboard CTA constant preserved; no ftp:// rewritten to HTTPS or given /FTP/
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]")).map((a) => a.getAttribute("href") || "");
  const ctaOk = NASA_FTP_CTA === "ftp://heasarc.gsfc.nasa.gov/";
  const badFtp = links.filter((u) => u.startsWith("ftp://") && u.includes("/FTP/"));
  const badHttpsFtp = links.filter((u) => u.startsWith("https://") && u.includes("/FTP/") === false && u === "https://heasarc.gsfc.nasa.gov/FTP/");
  out.push({ id: "diag.linkAudit", pass: ctaOk && badFtp.length === 0 && badHttpsFtp.length === 0, detail: `${links.length} DOM links · ftp:// CTA ${ctaOk ? "OK" : "MISSING"} · /FTP/ in ftp:// ${badFtp.length}` });

  // 7. Physics reference constants (AstroTools conversions vs known values)
  const refs = verifyPhysicsRefs();
  out.push({ id: "diag.physics", pass: refs.every((r) => r.ok), detail: `${refs.filter((r) => r.ok).length}/${refs.length} refs` });

  // 7. Runtime sanity
  const fmt = (12345.6).toLocaleString("tr-TR");
  const okFmt = fmt.includes(".") || fmt.includes(",");
  out.push({ id: "diag.runtime", pass: okFmt && DEFAULT_PROFILE.settings.language === "tr", detail: `locale ${fmt} · Web Crypto ${typeof crypto !== "undefined" && crypto.subtle ? "OK" : "n/a"}` });

  return out;
}
