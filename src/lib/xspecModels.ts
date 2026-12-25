// Parameter names and units follow the official XSPEC manual:
// https://heasarc.gsfc.nasa.gov/docs/xanadu/xspec/manual/manual.html
// The panel's computations are approximate analytic teaching models.

export interface ModelParam {
  name: string;
  unit: string;
  range: string;
  desc: [string, string];
}
export interface ModelDoc {
  id: string;
  name: string;
  type: "abs" | "add" | "line";
  formula: string;
  summary: [string, string];
  params: ModelParam[];
}

export const XSPEC_MODELS: ModelDoc[] = [
  {
    id: "phabs", name: "phabs", type: "abs",
    formula: "exp(−N_H · σ_PE(E))",
    summary: ["Foto-elektrik soğurma; düşük enerjilerde akıyı bastırır.", "Photoelectric absorption; suppresses flux at low energies."],
    params: [
      { name: "nH", unit: "10²² cm⁻²", range: "0.01 – 100", desc: ["Hidrojen kolon yoğunluğu", "Hydrogen column density"] },
    ],
  },
  {
    id: "powerlaw", name: "powerlaw", type: "add",
    formula: "K · E^(−Γ)",
    summary: ["Akresyon koronası ve non-termal elektronlar; düz güç yasası.", "Accretion coronae and non-thermal electrons; straight power law."],
    params: [
      { name: "PhoIndex", unit: "—", range: "1.0 – 3.0", desc: ["Foton eğimi Γ", "Photon index Γ"] },
      { name: "norm", unit: "ph cm⁻² s⁻¹ keV⁻¹ @1 keV", range: "10⁻⁵ – 1", desc: ["1 keV'de normalizasyon K", "Normalization at 1 keV"] },
    ],
  },
  {
    id: "gauss", name: "gauss", type: "line",
    formula: "(EW · F_cont(E_line)/(σ√(2π))) · exp(−(E−E_line)²/2σ²)",
    summary: ["6,4 keV Fe Kα gibi Gauss emisyon/soğurma çizgisi.", "Gaussian emission/absorption line such as 6.4 keV Fe Kα."],
    params: [
      { name: "LineE", unit: "keV", range: "0.5 – 20", desc: ["Çizgi merkez enerjisi", "Line centroid energy"] },
      { name: "Sigma", unit: "keV", range: "0.01 – 1", desc: ["Çizgi genişliği", "Line width"] },
      { name: "norm", unit: "ph cm⁻² s⁻¹", range: "≥ 0", desc: ["Çizgi akısı (integre)", "Integrated line flux"] },
    ],
  },
  {
    id: "apec", name: "apec", type: "add",
    formula: "EM · ε(T, Z, E) (termal plazma kodu)",
    summary: ["Sıcak kümü içi gaz / SNR plazması; kırık ve emisyon çizgileri.", "Hot ICM / SNR plasma; continuum plus emission lines."],
    params: [
      { name: "kT", unit: "keV", range: "0.1 – 20", desc: ["Plazma sıcaklığı", "Plasma temperature"] },
      { name: "Abundanc", unit: "solar", range: "0.1 – 5", desc: ["Metal bolluğu", "Metal abundance"] },
      { name: "norm", unit: "10⁻¹⁴ EM / 4πd²", range: "≥ 0", desc: ["Emisyon ölçüsü", "Emission measure"] },
    ],
  },
  {
    id: "bbodyrad", name: "bbodyrad", type: "add",
    formula: "K · R² · B_E(T) (siyah cisim)",
    summary: ["Nötron yıldızı yüzeyi / termal birikim alanı; R km cinsinden.", "Neutron-star surface / thermal accretion area; R in km."],
    params: [
      { name: "kT", unit: "keV", range: "0.1 – 3", desc: ["Sıcaklık", "Temperature"] },
      { name: "norm", unit: "(R_km/d_10kpc)²", range: "≥ 0", desc: ["Yarıçap² / uzaklık²", "Radius² / distance²"] },
    ],
  },
  {
    id: "diskbb", name: "diskbb", type: "add",
    formula: "K · ∫ B_E(T(r)) 2πr dr (Çoklu sıcak disk)",
    summary: ["LMXB / kara delik ince akresyon diski; T ∝ r⁻³ᐟ⁴.", "LMXB / black-hole thin accretion disk; T ∝ r⁻³ᐟ⁴."],
    params: [
      { name: "Tin", unit: "keV", range: "0.1 – 3", desc: ["Disk iç sıcaklığı", "Inner disk temperature"] },
      { name: "norm", unit: "(R_in/km / f_G)² · cosθ / d²", range: "≥ 0", desc: ["İç yarıçap / eğim / uzaklık", "Inner radius / inclination / distance"] },
    ],
  },
];
