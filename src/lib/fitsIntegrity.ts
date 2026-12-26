import { buildFitsFile } from "./fitsWriter";

export interface IntegrityCheck {
  key: string; // i18n key under fitscheck.*
  pass: boolean;
  detail: string;
}

export interface IntegrityReport {
  sizeBytes: number;
  blocks: number;
  sha256: string | null;
  checks: IntegrityCheck[];
  historyCount: number;
  cards: number;
}

const VALID_BITPIX = [-64, -32, 8, 16, 32, 64];

export async function sha256Hex(bytes: Uint8Array): Promise<string | null> {
  try {
    if (typeof crypto === "undefined" || !crypto.subtle) return null;
    const d = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
    return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
}

/** Validate FITS structure directly from raw file bytes (FITS standard: 80-char cards, 2880-byte blocks). */
export async function checkFitsBytes(buf: ArrayBuffer): Promise<IntegrityReport> {
  const bytes = new Uint8Array(buf);
  const size = bytes.byteLength;
  const headerLen = Math.min(size, Math.ceil(size / 2880) * 2880);
  const decoder = new TextDecoder("latin1");
  const text = decoder.decode(bytes.subarray(0, headerLen));
  const cards: string[] = [];
  for (let i = 0; i < text.length; i += 80) {
    const card = text.slice(i, i + 80);
    if (!card.trim()) continue;
    cards.push(card);
    if (/^END\s{2,}/.test(card) || card.trim() === "END") break;
  }
  const kv: Record<string, string> = {};
  let historyCount = 0;
  let all80 = true;
  for (const c of cards) {
    if (c.length !== 80) all80 = false;
    if (/^HISTORY\s/.test(c)) { historyCount++; continue; }
    if (c.startsWith("COMMENT") || c.startsWith("END")) continue;
    const key = c.slice(0, 8).trim();
    let val = c[8] === "=" ? c.slice(10).split("/")[0].trim() : "";
    val = val.replace(/^'|'$/g, "").trim();
    if (key) kv[key] = val;
  }
  // Walk primary HDU + any FITS extensions (XTENSION) to compute expected byte length.
  let pos = 0;
  let extCount = 0;
  let bintableOk = true;
  let expectedSize = 0;
  while (pos < size) {
    const slice = decoder.decode(bytes.subarray(pos, Math.min(size, pos + 2880 * 100)));
    const hdrCards: string[] = [];
    for (let i = 0; i < slice.length; i += 80) {
      const c = slice.slice(i, i + 80);
      if (!c.trim()) continue;
      hdrCards.push(c);
      if (c.trim() === "END") break;
    }
    const endBlock = Math.ceil((hdrCards.length * 80) / 2880) * 2880;
    const kv2: Record<string, string> = {};
    for (const c of hdrCards) {
      if (/^HISTORY\s/.test(c) || c.startsWith("COMMENT") || c.startsWith("END")) continue;
      const k = c.slice(0, 8).trim();
      let v = c[8] === "=" ? c.slice(10).split("/")[0].trim() : "";
      v = v.replace(/^'|'$/g, "").trim();
      if (k) kv2[k] = v;
    }
    const bp = Number.parseInt(kv2.BITPIX ?? "", 10);
    const na = Number.parseInt(kv2.NAXIS ?? "", 10);
    let np = na === 0 ? 0 : 1, dims = na >= 0 && na <= 9;
    for (let i = 1; i <= Math.min(na, 9); i++) {
      const n = Number.parseInt(kv2[`NAXIS${i}`] ?? "", 10);
      if (!Number.isFinite(n) || n < 0) dims = false; else np *= n;
    }
    const pc = kv2.PCOUNT ? Number.parseInt(kv2.PCOUNT, 10) : 0;
    const gc = kv2.GCOUNT ? Number.parseInt(kv2.GCOUNT, 10) : 1;
    const dBytes = VALID_BITPIX.includes(bp) && dims
      ? Math.ceil((Math.abs(bp) / 8) * np / 2880) * 2880 + pc * gc
      : 0;
    if (pos === 0) expectedSize += endBlock + dBytes;
    else {
      extCount++;
      if (kv2.XTENSION === "BINTABLE" && !(kv2.TFIELDS && kv2.NAXIS1 && kv2.NAXIS2)) bintableOk = false;
      expectedSize += endBlock + dBytes;
    }
    pos += endBlock + dBytes;
  }
  const sha = await sha256Hex(bytes);
  const bitpix = Number.parseInt(kv.BITPIX ?? "", 10);
  const naxis = Number.parseInt(kv.NAXIS ?? "", 10);
  const dimsOk = naxis >= 0 && naxis <= 9 && Array.from({ length: naxis }, (_, i) => Number.parseInt(kv[`NAXIS${i + 1}`] ?? "", 10)).every((n) => Number.isFinite(n) && n >= 0);

  const checks: IntegrityCheck[] = [
    { key: "fitscheck.card80", pass: all80 && cards.length > 0, detail: `${cards.length} cards` },
    { key: "fitscheck.block2880", pass: size % 2880 === 0, detail: `${size} bytes` },
    { key: "fitscheck.simple", pass: /^T/i.test(kv.SIMPLE ?? ""), detail: kv.SIMPLE ?? "missing" },
    { key: "fitscheck.bitpix", pass: VALID_BITPIX.includes(bitpix), detail: `BITPIX ${kv.BITPIX ?? "?"}` },
    { key: "fitscheck.naxis", pass: dimsOk, detail: `NAXIS ${kv.NAXIS ?? "?"}${naxis >= 1 ? ` · ${kv.NAXIS1 ?? "?"}${naxis >= 2 ? `×${kv.NAXIS2 ?? "?"}` : ""}` : ""}` },
    { key: "fitscheck.endCard", pass: cards.some((c) => c.trim() === "END"), detail: "END" },
    { key: "fitscheck.dataSize", pass: expectedSize > 0 && size >= expectedSize, detail: `${extCount} ext · ${size} B total` },
    { key: "fitscheck.history", pass: historyCount > 0, detail: `${historyCount} HISTORY${extCount ? ` · ${extCount} XTENSION${bintableOk ? "" : "!"}` : ""}` },
  ];

  return { sizeBytes: size, blocks: Math.ceil(size / 2880), sha256: sha, checks, historyCount, cards: cards.length };
}

/** Validate a processed FITS produced by our writer from header text + float image. */
export async function checkDerivedFits(headerText: string, image: Float32Array): Promise<IntegrityReport> {
  return checkFitsBytes(buildFitsFile(headerText, image));
}
