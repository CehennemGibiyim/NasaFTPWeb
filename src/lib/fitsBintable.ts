// Build a standards-compliant FITS BINTABLE (2880-byte blocks, 80-char cards) from a string matrix.
import { checkFitsBytes, type IntegrityReport } from "./fitsIntegrity";

function card(key: string, value: string | number | boolean, comment = ""): string {
  const k = key.padEnd(8, " ").slice(0, 8);
  if (key === "END" || key === "HISTORY" || key === "COMMENT") {
    return (key === "END" ? "END" : `${key} ${String(value)}`).padEnd(80, " ").slice(0, 80);
  }
  let v: string;
  if (typeof value === "string") v = `'${value.replace(/'/g, "''").slice(0, 66)}'`;
  else if (typeof value === "boolean") v = value ? "T" : "F";
  else v = String(value);
  let s = `${k}= ${v.padStart(20)}`;
  if (comment) s += ` / ${comment}`;
  return s.padEnd(80, " ").slice(0, 80);
}

function blockPad(bytes: Uint8Array): Uint8Array {
  const pad = (2880 - (bytes.length % 2880)) % 2880;
  if (!pad) return bytes;
  const out = new Uint8Array(bytes.length + pad);
  out.set(bytes);
  out.fill(0x20, bytes.length); // ASCII blank padding
  return out;
}

export function buildBintableFits(columns: string[], rows: string[][], extname = "HEASARC_TAP"): Uint8Array {
  const cleanCols = columns.map((c, i) => (/^[A-Za-z0-9_-]{1,8}$/.test(c) ? c.toUpperCase() : `COL${i + 1}`));
  const nCols = Math.max(1, cleanCols.length);
  const widths = cleanCols.map((_, i) =>
    Math.max(8, Math.min(64, Math.max(8, ...rows.slice(0, 500).map((r) => (r[i] ?? "").length))))
  );
  const rowBytes = widths.reduce((a, b) => a + b, 0);
  let off = 0;
  const offsets: number[] = [];
  for (const w of widths) { offsets.push(off); off += w; }

  const primaryCards: string[] = [
    card("SIMPLE", true, "FITS standard"),
    card("BITPIX", 8, "character data"),
    card("NAXIS", 0),
    card("EXTEND", true, "extensions allowed"),
    card("HISTORY", "Generated locally by HEASARC Control Panel TAP->FITS bridge"),
    card("END", ""),
  ];
  const cards: string[] = [
    // BINTABLE extension header
    card("XTENSION", "BINTABLE", "binary table extension"),
    card("BITPIX", 8, "character data"),
    card("NAXIS", 2, "2-dimensional binary table"),
    card("NAXIS1", rowBytes, "width of table in bytes"),
    card("NAXIS2", rows.length, "number of rows"),
    card("PCOUNT", 0, "size of special data area"),
    card("GCOUNT", 1, "one data group"),
    card("TFIELDS", nCols, "number of fields in each row"),
    card("EXTNAME", extname.slice(0, 32), "extension name"),
    card("HISTORY", "TAP VOTable rows converted locally; values are ASCII strings"),
  ];
  cleanCols.forEach((c, i) => {
    cards.push(card(`TTYPE${i + 1}`, c));
    cards.push(card(`TFORM${i + 1}`, `${widths[i]}A`, "ASCII string field"));
  });
  cards.push(card("END", ""));

  // Each FITS header fills its own 2880-byte block(s) before the next HDU begins.
  const primary = blockPad(new TextEncoder().encode(primaryCards.join("")));
  const extHeader = blockPad(new TextEncoder().encode(cards.join("")));
  const header = new Uint8Array(primary.length + extHeader.length);
  header.set(primary, 0);
  header.set(extHeader, primary.length);

  const data = new Uint8Array(rows.length * rowBytes);
  data.fill(0x20);
  const enc = new TextEncoder();
  rows.forEach((row, r) => {
    widths.forEach((w, c) => {
      const s = (row[c] ?? "").replace(/[\r\n]/g, " ").slice(0, w);
      const sub = enc.encode(s);
      data.set(sub.subarray(0, w), r * rowBytes + offsets[c]);
    });
  });
  const dataPadded = blockPad(data);

  const out = new Uint8Array(header.length + dataPadded.length);
  out.set(header, 0);
  out.set(dataPadded, header.length);
  return out;
}

export async function buildAndCheckBintable(columns: string[], rows: string[][]): Promise<{ bytes: Uint8Array; report: IntegrityReport }> {
  const bytes = buildBintableFits(columns, rows);
  const report = await checkFitsBytes(bytes.buffer as ArrayBuffer);
  return { bytes, report };
}
