// Local reader for real FITS BINTABLE columns (PHA/GTI/TIME), HDU split/merge and header card linting.

export interface FitsColumn {
  name: string;
  form: string;
  values: (number | string)[];
}
export interface FitsTableParse {
  extname: string;
  naxis2: number;
  columns: FitsColumn[];
}

function parseCards(text: string): { cards: string[]; kv: Record<string, string> } {
  const cards: string[] = [];
  for (let i = 0; i + 80 <= text.length; i += 80) {
    const c = text.slice(i, i + 80);
    if (!c.trim()) continue;
    cards.push(c);
    if (c.trim() === "END") break;
  }
  const kv: Record<string, string> = {};
  for (const c of cards) {
    if (/^HISTORY\s|^COMMENT|^END/.test(c)) continue;
    const k = c.slice(0, 8).trim();
    let v = c[8] === "=" ? c.slice(10).split("/")[0].trim() : "";
    v = v.replace(/^'|'$/g, "").trim();
    if (k) kv[k] = v;
  }
  return { cards, kv };
}

function hduSize(kv: Record<string, string>, headerCards: number): { headerBytes: number; dataBytes: number } {
  const headerBytes = Math.ceil((headerCards * 80) / 2880) * 2880;
  const bp = Number.parseInt(kv.BITPIX ?? "8", 10);
  const na = Number.parseInt(kv.NAXIS ?? "0", 10);
  let np = na === 0 ? 0 : 1;
  for (let i = 1; i <= Math.min(na, 9); i++) np *= Number.parseInt(kv[`NAXIS${i}`] ?? "0", 10);
  const pc = kv.PCOUNT ? Number.parseInt(kv.PCOUNT, 10) : 0;
  const gc = kv.GCOUNT ? Number.parseInt(kv.GCOUNT, 10) : 1;
  const dataBytes = Math.ceil((Math.abs(bp) / 8) * np / 2880) * 2880 + pc * gc;
  return { headerBytes, dataBytes };
}

export interface HduInfo {
  index: number;
  kind: string;
  extname: string;
  headerStart: number;
  headerEnd: number;
  dataEnd: number;
  cards: number;
}

export function listHdus(buf: ArrayBuffer): HduInfo[] {
  const bytes = new Uint8Array(buf);
  const dec = new TextDecoder("latin1");
  const out: HduInfo[] = [];
  let pos = 0, idx = 0;
  while (pos + 2880 <= bytes.length && idx < 32) {
    const { cards, kv } = parseCards(dec.decode(bytes.subarray(pos, Math.min(bytes.length, pos + 2880 * 64))));
    const { headerBytes, dataBytes } = hduSize(kv, cards.length);
    out.push({ index: idx, kind: kv.XTENSION ?? "PRIMARY", extname: kv.EXTNAME ?? "—", headerStart: pos, headerEnd: pos + headerBytes, dataEnd: pos + headerBytes + dataBytes, cards: cards.length });
    pos += headerBytes + dataBytes;
    idx++;
  }
  return out;
}

export function parseHeaderPairs(buf: ArrayBuffer): Record<string, string> {
  return parseCards(new TextDecoder("latin1").decode(new Uint8Array(buf).subarray(0, Math.min(2880, buf.byteLength)))).kv;
}

export function splitHdu(buf: ArrayBuffer, index: number): Uint8Array | null {
  const hdus = listHdus(buf);
  const h = hdus[index];
  if (!h) return null;
  const src = new Uint8Array(buf);
  const out = new Uint8Array(h.dataEnd - h.headerStart);
  out.set(src.subarray(h.headerStart, h.dataEnd));
  return out;
}

export function concatFits(buffers: ArrayBuffer[]): Uint8Array {
  let total = 0;
  const parts = buffers.map((b) => { total += b.byteLength; return new Uint8Array(b); });
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.byteLength; }
  return out;
}

const TDIM: Record<string, number> = { L: 1, B: 1, I: 2, J: 4, K: 8, E: 4, D: 8, A: 1 };
function readScalar(view: DataView, off: number, code: string, width: number): number | string {
  if (code === "A") return new TextDecoder("latin1").decode(new Uint8Array(view.buffer as ArrayBuffer, view.byteOffset + off, width)).trim();
  if (code === "L") { const b = view.getUint8(off); return b === 84 || b === 116 ? 1 : 0; }
  if (code === "B") return view.getUint8(off);
  if (code === "I") return view.getInt16(off, false);
  if (code === "J") return view.getInt32(off, false);
  if (code === "K") return Number(view.getBigInt64(off, false));
  if (code === "E") return view.getFloat32(off, false);
  if (code === "D") return view.getFloat64(off, false);
  return "";
}

/** Parse first BINTABLE extension into typed columns (handles PHA COUNTS/CHANNEL, GTI START/STOP, TIME). */
export function parseFitsBintableColumns(buf: ArrayBuffer): FitsTableParse | null {
  const hdus = listHdus(buf);
  const bytes = new Uint8Array(buf);
  const dec = new TextDecoder("latin1");
  for (const h of hdus) {
    if (h.kind !== "BINTABLE") continue;
    const { kv } = parseCards(dec.decode(bytes.subarray(h.headerStart, h.headerEnd)));
    const nCols = Number.parseInt(kv.TFIELDS ?? "0", 10);
    const rows = Number.parseInt(kv.NAXIS2 ?? "0", 10);
    const rowBytes = Number.parseInt(kv.NAXIS1 ?? "0", 10);
    if (!nCols || !rows || !rowBytes) return null;
    const specs: { name: string; code: string; repeat: number; width: number; off: number }[] = [];
    let off = 0;
    for (let c = 1; c <= nCols; c++) {
      const form = kv[`TFORM${c}`] ?? "1A";
      const m = form.match(/^(\d+)([A-Z])$/);
      const repeat = m ? Number(m[1]) : 1;
      const code = m ? m[2] : "A";
      const width = repeat * (TDIM[code] ?? 1);
      specs.push({ name: kv[`TTYPE${c}`] ?? `COL${c}`, code, repeat, width, off });
      off += width;
    }
    const view = new DataView(buf, h.headerEnd, rows * rowBytes);
    const columns: FitsColumn[] = specs.map((sp) => {
      const values: (number | string)[] = [];
      for (let r = 0; r < rows; r++) {
        const base = r * rowBytes + sp.off;
        if (sp.repeat === 1) values.push(readScalar(view, base, sp.code, sp.width));
        else values.push(Array.from({ length: sp.repeat }, (_, k) => readScalar(view, base + k * (TDIM[sp.code] ?? 1), sp.code, TDIM[sp.code] ?? 1)).join(","));
      }
      return { name: sp.name, form: kv[`TFORM${specs.indexOf(sp) + 1}`] ?? "", values };
    });
    return { extname: kv.EXTNAME ?? "BINTABLE", naxis2: rows, columns };
  }
  return null;
}

export interface HeaderIssue { line: number; level: "error" | "warn"; message: [string, string]; card: string }
export function lintFitsHeaderText(text: string): { issues: HeaderIssue[]; fixed: string } {
  const lines = text.trimEnd().split(/\r?\n/);
  const issues: HeaderIssue[] = [];
  const seen = new Set<string>();
  const fixedLines: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].replace(/\r/g, "");
    if (line.trim() === "END" || /^END\s+/.test(line)) {
      fixedLines.push("END".padEnd(80, " "));
      continue;
    }
    if (/^HISTORY\s|^COMMENT\s/.test(line)) {
      if (line.length !== 80) { issues.push({ line: i + 1, level: "warn", message: ["80 karakter değil", "Not 80 characters"], card: line.slice(0, 40) }); line = line.slice(0, 80).padEnd(80, " "); }
      fixedLines.push(line);
      continue;
    }
    if (line.length > 80) {
      issues.push({ line: i + 1, level: "error", message: ["80 karakter aşımı", "Exceeds 80 characters"], card: line.slice(0, 48) });
      line = line.slice(0, 80);
    }
    if (!/^[A-Z0-9_]{1,8}\s*=/.test(line)) {
      issues.push({ line: i + 1, level: "error", message: ["Geçersiz kart sözdizimi", "Invalid card syntax"], card: line.slice(0, 48) });
      const m = line.match(/^([A-Z0-9_-]{1,8})\s*(.*)$/);
      if (!m) { fixedLines.push(line.padEnd(80, " ")); continue; }
      const key = m[1].slice(0, 8).padEnd(8, " ");
      const val = m[2].trim() || "'?'";
      line = `${key}= ${val.padStart(20)}`;
    }
    const key = line.slice(0, 8).trim();
    if (key === "SIMPLE" || key === "EXTEND") {
      const val = line.slice(10).split("/")[0].trim();
      if (val !== "T" && val !== "F") {
        issues.push({ line: i + 1, level: "error", message: ["Mantık değeri T/F olmalı", "Boolean must be T or F"], card: line.slice(0, 48) });
        line = `${key.padEnd(8, " ")}= ${"T".padStart(20)} / auto-corrected`;
      }
    }
    if (seen.has(key)) issues.push({ line: i + 1, level: "warn", message: ["Yinelenen anahtar", "Duplicate keyword"], card: line.slice(0, 48) });
    seen.add(key);
    fixedLines.push(line.slice(0, 80).padEnd(80, " "));
  }
  return { issues, fixed: fixedLines.join("\n") };
}
