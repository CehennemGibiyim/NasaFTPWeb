// In-memory registry of derived products from the labs, used by the Session Export tab.

import { useEffect, useState } from "react";

export interface DerivedProducts {
  processedFits?: {
    fileName: string;
    preset: string;
    headerText: string;
    data: Float32Array;
    params: Record<string, unknown>;
  };
  lightCurve?: {
    counts: number[];
    dt: number;
    seed: number;
    params: Record<string, unknown>;
  };
  spectrum?: {
    energy: number[];
    modelCounts: number[];
    data: number[];
    params: Record<string, unknown>;
  };
}

let current: DerivedProducts = {};
const listeners = new Set<(d: DerivedProducts) => void>();

export function publishDerived(patch: Partial<DerivedProducts>) {
  current = { ...current, ...patch };
  listeners.forEach((fn) => fn(current));
}

export function getDerived(): DerivedProducts {
  return current;
}

export function useDerived(): DerivedProducts {
  const [v, setV] = useState(current);
  useEffect(() => {
    listeners.add(setV);
    return () => { listeners.delete(setV); };
  }, []);
  return v;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
