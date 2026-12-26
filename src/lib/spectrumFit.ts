// Approximate XSPEC-like spectral model fitting with chi-square minimization (Nelder-Mead-like coordinate search).
// Uses physical model shapes; when real PHA+RMF data are not loaded, results are labelled SIMULATION.

export interface FitModel { id: string; name: string; params: string[]; start: number[]; lo: number[]; hi: number[] }
export const FIT_MODELS: FitModel[] = [
  { id: "powerlaw", name: "phabs(powerlaw)", params: ["N_H", "Γ", "norm"], start: [0.3, 1.9, 2.0], lo: [0.001, 1.0, 0.01], hi: [10, 3.5, 100] },
  { id: "bbodyrad", name: "phabs(bbodyrad)", params: ["N_H", "kT", "norm"], start: [0.3, 1.2, 5.0], lo: [0.001, 0.1, 0.01], hi: [10, 5, 500] },
  { id: "diskbb", name: "phabs(diskbb)", params: ["N_H", "Tin", "norm"], start: [0.3, 1.0, 10.0], lo: [0.001, 0.1, 0.01], hi: [10, 5, 1000] },
];

function modelFlux(m: FitModel, p: number[], E: number[]): number[] {
  const [nh, a, norm] = p;
  return E.map((e) => {
    const abs = Math.exp(-nh * Math.pow(Math.max(e, 0.1) / 1.0, -3)); // approximate photoelectric absorption
    let shape: number;
    if (m.id === "powerlaw") shape = Math.pow(e, -a);
    else if (m.id === "bbodyrad") shape = Math.pow(e, 3) / (Math.exp(Math.min(60, e / a)) - 1 || 1e-9);
    else shape = Math.pow(e, -1 / 3) / (Math.exp(Math.min(60, e / a)) - 1 || 1e-9);
    return Math.max(0, norm * shape * abs);
  });
}

export interface FitResult {
  model: string;
  params: number[];
  chi2: number;
  dof: number;
  reducedChi2: number;
  converged: boolean;
}

export function fitSpectrum(E: number[], counts: number[], errors: number[], model: FitModel): FitResult {
  const p = [...model.start];
  const chi2 = (v: number[]) => E.reduce((s, e, i) => {
    const pred = modelFlux(model, v, [e])[0];
    const sig = Math.max(1e-6, errors[i] || Math.sqrt(Math.max(1, counts[i])));
    return s + Math.pow((counts[i] - pred) / sig, 2);
  }, 0);
  let best = chi2(p);
  let step = model.hi.map((h, i) => (h - model.lo[i]) / 8);
  for (let iter = 0; iter < 160; iter++) {
    let improved = false;
    for (let j = 0; j < p.length; j++) {
      for (const dir of [1, -1]) {
        const cand = [...p];
        cand[j] = Math.min(model.hi[j], Math.max(model.lo[j], p[j] + dir * step[j]));
        const c = chi2(cand);
        if (c < best - 1e-9) { p[j] = cand[j]; best = c; improved = true; }
      }
    }
    if (!improved) step = step.map((s) => s * 0.6);
    if (step.every((s) => s < 1e-4)) break;
  }
  const dof = Math.max(1, E.length - p.length);
  return { model: model.name, params: p, chi2: best, dof, reducedChi2: best / dof, converged: step.every((s) => s < 0.5) };
}
