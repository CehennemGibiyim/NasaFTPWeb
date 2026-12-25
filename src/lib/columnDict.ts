// Sample subset of real HEASARC TAP_SCHEMA columns (verified from /xamin/vo/tap/tables and examples).
// Full schema: https://heasarc.gsfc.nasa.gov/xamin/vo/tap/tables

export interface ColumnDoc {
  name: string;
  unit: string;
  ucd: string;
  desc: [string, string];
  tables: string[];
}

export const COLUMN_DICT: ColumnDoc[] = [
  { name: "name", unit: "—", ucd: "meta.id;meta.main", desc: ["Kaynak / gözlem adı", "Source or observation designation"], tables: ["chanmaster", "rosmaster", "xmmmaster", "a1", "first"] },
  { name: "ra", unit: "deg", ucd: "pos.eq.ra;meta.main", desc: ["R.A. (J2000, derece)", "Right Ascension (J2000, degrees)"], tables: ["chanmaster", "rosmaster", "xmmmaster", "a1", "first"] },
  { name: "dec", unit: "deg", ucd: "pos.eq.dec;meta.main", desc: ["Dec (J2000, derece)", "Declination (J2000, degrees)"], tables: ["chanmaster", "rosmaster", "xmmmaster", "a1", "first"] },
  { name: "exposure", unit: "s", ucd: "time.duration;obs.exposure", desc: ["Etkin pozlama süresi", "Effective on-source exposure"], tables: ["chanmaster", "rosmaster", "a1point"] },
  { name: "obsid", unit: "—", ucd: "meta.id;obs", desc: ["Gözlem kimliği", "Observation identifier"], tables: ["chanmaster", "xmmmaster"] },
  { name: "obs_id", unit: "—", ucd: "meta.id;obs", desc: ["Gözlem kimliği (alternatif ad)", "Observation identifier (alternate name)"], tables: ["a1point"] },
  { name: "instrument", unit: "—", ucd: "meta.id;instr", desc: ["Alet / dedektör adı", "Instrument / detector name"], tables: ["chanmaster", "rosmaster"] },
  { name: "time", unit: "MJD", ucd: "time.start;obs", desc: ["Gözlem başlangıç zamanı", "Observation start time"], tables: ["a1point", "chanmaster"] },
  { name: "end_time", unit: "MJD", ucd: "time.end;obs", desc: ["Gözlem bitiş zamanı", "Observation stop time"], tables: ["a1point"] },
  { name: "count_rate", unit: "ct/cm²/s", ucd: "phot.count;em.X-ray", desc: ["X-ışını sayaç hızı", "X-ray count rate"], tables: ["rosmaster", "a1"] },
  { name: "count_rate_error", unit: "ct/cm²/s", ucd: "stat.error;phot.count;em.X-ray", desc: ["Sayaç hızı hatası", "Count rate uncertainty"], tables: ["rosmaster", "a1"] },
  { name: "flux_20_cm", unit: "mJy", ucd: "phot.flux.density;em.radio.750-1500MHz", desc: ["1,4 GHz tepe akı yoğunluğu", "1.4 GHz peak flux density"], tables: ["first"] },
  { name: "lii", unit: "deg", ucd: "pos.galactic.lon", desc: ["Galaktik boylam", "Galactic longitude"], tables: ["rosmaster", "a1", "first"] },
  { name: "bii", unit: "deg", ucd: "pos.galactic.lat", desc: ["Galaktik enlem", "Galactic latitude"], tables: ["rosmaster", "a1", "first"] },
  { name: "mean_epoch", unit: "MJD", ucd: "time.epoch;stat.mean;obs", desc: ["Ortalama gözlem çağı", "Mean observation epoch"], tables: ["first"] },
  { name: "table_name", unit: "—", ucd: "meta.id;meta.table", desc: ["TAP_SCHEMA tablo adı", "TAP_SCHEMA table name"], tables: ["TAP_SCHEMA.tables"] },
];
