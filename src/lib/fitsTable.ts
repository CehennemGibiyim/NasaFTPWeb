// Minimal FITS binary table (BINTABLE) reader for PHA / ARF / RMF / light-curve extensions.
// Big-endian per FITS standard; handles TSCALn/TZEROn, repeat counts and character fields.

export interface FitsTableColumn {
  name: string;
  form: string;
  unit: string;
  values: number[];
}

export interface FitsTableData {
  extension: string;
  xtension: string;
  rows: number;
  header: Record<string, string>;
  columns: FitsTableColumn[];
}

interface Card {
  key: string;
  value: string;
}

function readHeaderCards(bytes: Uint8Array, dec: TextDecoder, offset: number): { cards: Card[]; end: number } {
  const cards: Card[] = [];
  let pos = offset;
  let ended = false;
  while (!ended && pos + 2880 <= bytes.length) {
    for (let i = 0; i < 36; i++) {
      const cs = pos + i * 80;
      const card = dec.decode(bytes.subarray(cs, cs + 80));
      const key = card.slice(0, 8).trim();
      if (key === "END") { ended = true; break; }
      if (!key || key === "COMMENT" || key === "HISTORY") continue;
      let value = "";
      const valStart = card[8] === "=" ? 10 : 8;
      if (card[valStart] === "'") {
        let q = card.indexOf("'", valStart + 1);
        while (q > 0 && card[q + 1] === "'") q = card.indexOf("'", q + 2);
        value = card.slice(valStart + 1, q < 0 ? undefined : q).trim();
      } else {
        const slash = card.indexOf("/", valStart);
        value = (slash >= 0 ? card.slice(valStart, slash) : card.slice(valStart)).trim();
      }
      cards.push({ key, value });
    }
    pos += 2880;
  }
  return { cards, end: pos };
}

const TYPE_WIDTH: Record<string, number> = { B: 1, I: 2, J: 4, K: 8, E: 4, D: 8, A: 1 };

export function parseFitsTable(buf: ArrayBuffer): FitsTableData | null {
  const bytes = new Uint8Array(buf);
  const dv = new DataView(buf);
  const dec = new TextDecoder("utf-8");
  let offset = 0;

  while (offset + 2880 <= bytes.length) {
    const { cards, end } = readHeaderCards(bytes, dec, offset);
    const hdr: Record<string, string> = {};
    cards.forEach((c) => { hdr[c.key] = c.value; });
    const xtension = (hdr.XTENSION ?? "IMAGE").trim();
    const naxis1 = parseInt(hdr.NAXIS1 ?? "0", 10);
    const rows = parseInt(hdr.NAXIS2 ?? "0", 10);
    const fields = parseInt(hdr.TFIELDS ?? "0", 10);
    offset = end;

    if ((xtension === "BINTABLE" || xtension === "TABLE") && fields > 0 && rows > 0) {
      const cols: { name: string; form: string; unit: string; offset: number; width: number; repeat: number; code: string; scale: number; zero: number }[] = [];
      let colOff = 0;
      for (let f = 1; f <= fields; f++) {
        const name = (hdr[`TTYPE${f}`] ?? `COL${f}`).trim();
        const form = (hdr[`TFORM${f}`] ?? "1E").trim();
        const unit = (hdr[`TUNIT${f}`] ?? "").trim();
        const m = form.match(/^(\d*)([A-Z])$/);
        const repeat = m && m[1] ? parseInt(m[1], 10) : 1;
        const code = m ? m[2] : "E";
        const base = TYPE_WIDTH[code] ?? 1;
        const width = base * repeat;
        cols.push({
          name, form, unit, offset: colOff, width, repeat, code,
          scale: parseFloat(hdr[`TSCAL${f}`] ?? "1") || 1,
          zero: parseFloat(hdr[`TZERO${f}`] ?? "0") || 0,
        });
        colOff += width;
      }
      if (colOff > naxis1 || offset + rows * naxis1 > bytes.length) {
        throw new Error("FITS ikili tablo verisi eksik veya TFORM/NAXIS1 uyuşmuyor.");
      }
      const out: FitsTableColumn[] = cols.map((c) => ({ name: c.name, form: c.form, unit: c.unit, values: [] }));
      const maxRows = Math.min(rows, 2_000_000);
      for (let r = 0; r < maxRows; r++) {
        const rowStart = offset + r * naxis1;
        cols.forEach((c, ci) => {
          const p = rowStart + c.offset;
          if (c.code === "A") return; // karakter alanını sayısal grafikte atla
          let raw = 0;
          switch (c.code) {
            case "B": raw = bytes[p]; break;
            case "I": raw = dv.getInt16(p); break;
            case "J": raw = dv.getInt32(p); break;
            case "K": raw = Number(dv.getBigInt64(p)); break;
            case "E": raw = dv.getFloat32(p); break;
            case "D": raw = dv.getFloat64(p); break;
          }
          const v = raw * c.scale + c.zero;
          out[ci].values.push(Number.isFinite(v) ? v : NaN);
        });
      }
      return {
        extension: (hdr.EXTNAME ?? "").trim(),
        xtension,
        rows: maxRows,
        header: hdr,
        columns: out.filter((c) => c.values.length > 0),
      };
    }
    const dataBytes = Math.ceil(naxis1 * Math.max(1, parseInt(hdr.NAXIS2 ?? "1", 10)) / 2880) * 2880;
    offset += Math.max(2880, dataBytes);
  }
  return null;
}

/** Pick plausible PHA spectrum columns from a binary table. */
export function pickSpectrumColumns(table: FitsTableData) {
  const find = (re: RegExp) => table.columns.find((c) => re.test(c.name));
  return {
    counts: find(/^(PHA|COUNTS|SPECTRUM|RATE|DATA)$/i) ?? find(/PHA|COUNTS|RATE/i),
    energy: find(/^(ENERGY|E_MIN|EBOUNDS|E)$/i) ?? find(/ENERGY|E_MIN/i),
    emax: find(/^E_MAX$/i),
    area: find(/AREA|EFFAREA/i),
  };
}

/** Detect RMF / EBOUNDS response-table structure. */
export function detectResponse(table: FitsTableData) {
  const upper = `${table.extension} ${table.header.EXTNAME ?? ""} ${table.header.RMFVERSN ?? ""}`.toUpperCase();
  const hasMatrix = table.columns.some((c) => /MATRIX|RMF|F_MATRIX/i.test(c.name));
  const emin = table.columns.find((c) => /^E_MIN$/i.test(c.name));
  const emax = table.columns.find((c) => /^E_MAX$/i.test(c.name));
  const energy = table.columns.find((c) => /^ENERGY$/i.test(c.name));
  const area = table.columns.find((c) => /AREA|EFFAREA/i.test(c.name));
  return {
    isRmf: /RMF|EBOUNDS|RESP/i.test(upper) || hasMatrix || (Boolean(emin) && Boolean(emax)),
    hasMatrix,
    emin,
    emax,
    energy,
    area,
  };
}
