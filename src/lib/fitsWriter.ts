// Minimal FITS writer: 2-D BITPIX -32 (big-endian IEEE float32) image + 80-char header cards.

export function buildFitsFile(headerText: string, image: Float32Array): ArrayBuffer {
  const lines = headerText.trimEnd().split(/\r?\n/).filter(Boolean);
  // Ensure DIMENSIONS match the exported pixel array
  const filtered = lines.filter((l) => !/^(SIMPLE|BITPIX|NAXIS|NAXIS1|NAXIS2|END)\s*=/.test(l) && !/^END\s*$/.test(l));
  const cards = [
    "SIMPLE  =                    T / conforms to FITS standard",
    "BITPIX  =                  -32 / IEEE single precision floating point",
    "NAXIS   =                    2 / number of array dimensions",
    `NAXIS1  = ${String(image.length ? Math.round(Math.sqrt(image.length)) : 1).padStart(20)} / width (pixels)`,
    `NAXIS2  = ${String(image.length ? Math.round(Math.sqrt(image.length)) : 1).padStart(20)} / height (pixels)`,
    ...filtered,
    "END",
  ].map((l) => l.slice(0, 80).padEnd(80, " "));
  const headerBytes = Math.ceil(cards.length / 36) * 2880;
  const dataBytes = Math.ceil((image.length * 4) / 2880) * 2880;
  const buf = new ArrayBuffer(headerBytes + dataBytes);
  const u8 = new Uint8Array(buf);
  const enc = new TextEncoder();
  cards.forEach((c, i) => u8.set(enc.encode(c), i * 80));
  const dv = new DataView(buf);
  for (let i = 0; i < image.length; i++) {
    dv.setFloat32(headerBytes + i * 4, Number.isFinite(image[i]) ? image[i] : 0, false);
  }
  return buf;
}

export function downloadFits(headerText: string, image: Float32Array, filename = "heasarc_processed.fits") {
  const buf = buildFitsFile(headerText, image);
  const blob = new Blob([buf], { type: "application/fits" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
