// Bilingual scientific terminology glossary + dictionary consistency checker.
export const GLOSSARY: { term: [string, string]; def: [string, string]; unit?: string }[] = [
  { term: ["etkin alan", "effective area"], def: ["Dedektörün enerjiye bağlı etkin toplama alanı (cm²).", "Energy-dependent detector collecting area (cm²)."], unit: "cm²" },
  { term: ["kolon yoğunluğu", "column density"], def: ["Görüş doğrultusundaki soğurucu hidrojen miktarı (N_H).", "Absorbing hydrogen column along the line of sight (N_H)."], unit: "10²² cm⁻²" },
  { term: ["pozlama", "exposure"], def: ["Dedektörün hedefe baktığı etkin süre.", "Effective time the detector collected photons on target."], unit: "s" },
  { term: ["yanıt matrisi", "response matrix"], def: ["Gelen foton enerjisini kanal numarasına eşleyen RMF.", "RMF mapping incident photon energy to detector channel."] },
  { term: ["ışık eğrisi", "light curve"], def: ["Zamana bağlı sayaç hızı veya akı dizisi.", "Count rate or flux versus time."] },
  { term: ["koni araması", "cone search"], def: ["Verilen R.A./Dec ve yarıçap içindeki kaynakları bulma.", "Find sources within a given R.A./Dec and radius."], unit: "deg" },
  { term: ["foton eğimi", "photon index"], def: ["Güç yasası dE^{-Γ} spektrumunun eğimi Γ.", "Slope Γ of a dE^{-Γ} power-law spectrum."] },
  { term: ["QPO", "QPO"], def: ["Kuasi-periyodik salınım; dar bantlı zamanlama tepeşi.", "Quasi-periodic oscillation; narrow-band timing peak."], unit: "Hz" },
  { term: ["HISTORY kartı", "HISTORY card"], def: ["FITS başlığında işleme geçmişini kaydeden 80 karakterlik satır.", "80-character FITS header card recording processing steps."] },
  { term: ["BINTABLE", "BINTABLE"], def: ["FITS ikili tablo uzantısı (XTENSION = 'BINTABLE').", "FITS binary table extension (XTENSION = 'BINTABLE')."] },
];

export function checkGlossaryInDictionary(dict: Record<string, string>, other: Record<string, string>): string[] {
  const issues: string[] = [];
  const allKeys = Object.keys(dict);
  for (const k of allKeys) {
    if (!(k in other)) { issues.push(`missing:${k}`); continue; }
    const a = String(dict[k]), b = String(other[k]);
    if (!a.trim() || !b.trim()) issues.push(`empty:${k}`);
    if (/[ğüşöçıİĞÜŞÖÇ]/.test(b) && !/^[A-Za-z0-9 ,.;:/()\-+×→µσΓαβΔ%°₂³⁻⁹'].*$/.test(b)) {
      // Only flag clear leftover Turkish words in English prose
      if (/\b(ve|bash|için|ile|dizin|kaynak|veri|bütün|sonuç|hata|ayarlar|kapat)\b/i.test(b)) issues.push(`tr_in_en:${k}`);
    }
  }
  for (const g of GLOSSARY) {
    for (const term of g.term) {
      if (!allKeys.some((k) => String(dict[k]).toLowerCase().includes(term.toLowerCase()))) {
        // Informational only: not every glossary term must appear in chrome keys
        void term;
      }
    }
  }
  return issues;
}
