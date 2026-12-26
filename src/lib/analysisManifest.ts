import { sha256Hex } from "./fitsIntegrity";

// Reproducible analysis manifest: inputs, seed, pipeline parameters and input digest.
export interface AnalysisManifest {
  version: 1;
  created: string;
  tool: string;
  seed?: number;
  params: Record<string, unknown>;
  inputDigest: string | null;
  inputSummary: string;
  outputSummary: Record<string, number | string>;
}

export async function makeManifest(
  tool: string,
  params: Record<string, unknown>,
  inputText: string,
  outputSummary: Record<string, number | string>,
  seed?: number
): Promise<AnalysisManifest> {
  const enc = new TextEncoder().encode(inputText);
  return {
    version: 1,
    created: new Date().toISOString(),
    tool,
    seed,
    params,
    inputDigest: await sha256Hex(enc),
    inputSummary: `${enc.length} B`,
    outputSummary,
  };
}

export function compareManifests(a: AnalysisManifest, b: AnalysisManifest): string[] {
  const diffs: string[] = [];
  if (a.tool !== b.tool) diffs.push(`tool: ${a.tool} ≠ ${b.tool}`);
  if (a.inputDigest !== b.inputDigest) diffs.push("inputDigest differs");
  if (a.seed !== b.seed) diffs.push(`seed: ${a.seed} ≠ ${b.seed}`);
  const keys = new Set([...Object.keys(a.params), ...Object.keys(b.params)]);
  keys.forEach((k) => {
    if (JSON.stringify(a.params[k]) !== JSON.stringify(b.params[k])) diffs.push(`params.${k} differs`);
  });
  Object.keys(a.outputSummary).forEach((k) => {
    if (a.outputSummary[k] !== b.outputSummary[k]) diffs.push(`output.${k} differs`);
  });
  return diffs;
}
