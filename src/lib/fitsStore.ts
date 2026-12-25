// Shared in-memory bridge: an uploaded .fits in FitsViewer becomes available
// to ImageProcessor, TimingLab and SpectrumLab without any server.

import { useEffect, useState } from "react";
import type { FitsTableData } from "./fitsTable";

export interface BridgedFits {
  fileName: string;
  sizeBytes: number;
  rawBytes?: ArrayBuffer;
  header: Record<string, string>;
  nx: number;
  ny: number;
  bitpix: number;
  data: Float32Array;
  table?: FitsTableData;
  loadedAt: number;
}

let current: BridgedFits | null = null;
const listeners = new Set<(f: BridgedFits | null) => void>();

export function publishFits(f: BridgedFits | null) {
  current = f;
  listeners.forEach((fn) => fn(f));
}

export function getBridgedFits(): BridgedFits | null {
  return current;
}

export function useBridgedFits(): BridgedFits | null {
  const [value, setValue] = useState<BridgedFits | null>(current);
  useEffect(() => {
    listeners.add(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}

/** Derive a 1-D light curve (sum per row) from a bridged 2-D FITS image. */
export function imageLightCurve(data: Float32Array, nx: number, ny: number): number[] {
  const out: number[] = [];
  const step = Math.max(1, Math.floor(ny / 128));
  for (let y = 0; y < ny; y += step) {
    let sum = 0;
    for (let x = 0; x < nx; x++) {
      const v = data[y * nx + x];
      if (Number.isFinite(v)) sum += v;
    }
    out.push(sum / nx);
  }
  return out;
}

/** Derive a pseudo energy spectrum from radial/intensity percentiles of an image. */
export function imagePseudoSpectrum(data: Float32Array, nbins = 96): number[] {
  const vals: number[] = [];
  const step = Math.max(1, Math.floor(data.length / 40000));
  for (let i = 0; i < data.length; i += step) {
    const v = data[i];
    if (Number.isFinite(v)) vals.push(v);
  }
  vals.sort((a, b) => a - b);
  const out: number[] = [];
  for (let b = 0; b < nbins; b++) {
    const lo = Math.floor((b / nbins) * vals.length);
    const hi = Math.floor(((b + 1) / nbins) * vals.length);
    let sum = 0;
    for (let i = lo; i < hi; i++) sum += vals[i];
    out.push(sum / Math.max(1, hi - lo));
  }
  return out.reverse();
}
