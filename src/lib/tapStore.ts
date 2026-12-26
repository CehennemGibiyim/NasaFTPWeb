// Shared TAP result matrix so other tabs can bridge live query results to FITS / batch selection.
import { useEffect, useState } from "react";

export interface TapMatrix {
  columns: string[];
  rows: string[][];
  source: "live" | "local";
  query: string;
  capturedAt: string;
}

let current: TapMatrix | null = null;
const listeners = new Set<(v: TapMatrix | null) => void>();

export function publishTapResult(m: TapMatrix | null) {
  current = m;
  listeners.forEach((fn) => fn(m));
}

export function getTapResult(): TapMatrix | null { return current; }
export function useTapResult(): TapMatrix | null {
  const [v, setV] = useState(current);
  useEffect(() => { listeners.add(setV); return () => { listeners.delete(setV); }; }, []);
  return v;
}
