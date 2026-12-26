// Statistical quality metrics for real loaded FITS image data.
export interface QualityStats {
  n: number;
  min: number;
  max: number;
  median: number;
  mad: number;
  mean: number;
  std: number;
  nanCount: number;
  infCount: number;
  saturated: number;
  bins: number[];
}

export function analyzeImage(data: Float32Array, satThreshold = 65535): QualityStats {
  let min = Infinity, max = -Infinity, sum = 0, nanCount = 0, infCount = 0, saturated = 0;
  const finite: number[] = [];
  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (Number.isNaN(v)) { nanCount++; continue; }
    if (!Number.isFinite(v)) { infCount++; continue; }
    if (v < min) min = v;
    if (v > max) max = v;
    if (v >= satThreshold) saturated++;
    sum += v;
    if (finite.length < 20000) finite.push(v);
  }
  finite.sort((a, b) => a - b);
  const median = finite.length ? finite[Math.floor(finite.length / 2)] : 0;
  const devs = finite.map((v) => Math.abs(v - median)).sort((a, b) => a - b);
  const mad = devs.length ? devs[Math.floor(devs.length / 2)] * 1.4826 : 0;
  const mean = finite.length ? sum / Math.max(1, data.length - nanCount - infCount) : 0;
  const std = finite.length ? Math.sqrt(finite.reduce((s, v) => s + (v - mean) ** 2, 0) / finite.length) : 0;
  const bins = new Array(16).fill(0);
  if (max > min) finite.forEach((v) => { bins[Math.min(15, Math.floor(((v - min) / (max - min)) * 16))]++; });
  return { n: data.length, min: Number.isFinite(min) ? min : 0, max: Number.isFinite(max) ? max : 0, median, mad, mean, std, nanCount, infCount, saturated, bins };
}
