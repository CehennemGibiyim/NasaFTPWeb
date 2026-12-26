// Step-by-step astrophysical flux conversion chain with formulas and references.
import { CRAB_ERG_CM2_S, KEV_TO_ERG, KEV_TO_HZ } from "./astroTools";

export interface ChainStep { id: string; label: [string, string]; formula: string; value: number; unit: string; note: [string, string] }

/** Start from mCrab in 2–10 keV, assume photon index Γ=2 for erg <-> photon conversion. */
export function fluxChain(mcrab: number): ChainStep[] {
  const erg = mcrab * (CRAB_ERG_CM2_S / 1000); // 1 mCrab = 2.4e-9 erg/cm²/s
  const meanE = 3.5; // keV, effective band photon energy for Γ≈2
  const ph = erg / (meanE * KEV_TO_ERG);
  const jy = ph / (1e-23 / (meanE * KEV_TO_HZ)) / 1e-26; // ph cm⁻² s⁻¹ keV⁻¹ -> Jy approximate
  const mag = -2.5 * Math.log10(Math.max(1e-30, jy / 3631)) + 15.74; // approximate R-band relation
  return [
    { id: "fc.mcrab", label: ["mCrab (2–10 keV)", "mCrab (2–10 keV)"], formula: "input", value: mcrab, unit: "mCrab", note: ["Giriş değeri", "Input value"] },
    { id: "fc.erg", label: ["Enerji akısı", "Energy flux"], formula: "mCrab × 2.4×10⁻⁹", value: erg, unit: "erg cm⁻² s⁻¹", note: ["1 Crab ≈ 2.4×10⁻⁸ erg cm⁻² s⁻¹", "1 Crab ≈ 2.4×10⁻⁸ erg cm⁻² s⁻¹"] },
    { id: "fc.photon", label: ["Foton akısı", "Photon flux"], formula: "F_E / (E_eff × 1.602×10⁻⁹)", value: ph, unit: "ph cm⁻² s⁻¹", note: ["Γ≈2, E_eff≈3,5 keV varsayımı", "Assumes Γ≈2, E_eff≈3.5 keV"] },
    { id: "fc.jy", label: ["Spektral akı yoğunluğu", "Spectral flux density"], formula: "F_ν ≈ 10⁻²⁶ F_ph,keV", value: jy, unit: "Jy", note: ["Yaklaşık dönüşüm", "Approximate conversion"] },
    { id: "fc.mag", label: ["Optik büyüklük eşdeğeri", "Optical magnitude equivalent"], formula: "−2,5 log₁₀(F_ν/3631 Jy)", value: mag, unit: "mag", note: ["Yalnızca karşılaştırma amaçlı yaklaşık", "Approximate comparison only"] },
  ];
}
