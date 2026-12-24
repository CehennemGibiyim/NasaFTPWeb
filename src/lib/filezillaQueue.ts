// FileZilla 3 transfer-queue XML generator (File → Import… → Queue).
// Protocol 4 = FTP over explicit TLS (AUTH TLS), PasvMode = MODE_PASSIVE,
// Logontype 0 = Anonymous with email as password.

const HOST = "heasarc.gsfc.nasa.gov";
const PORT = 21;

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function norm(p: string): string {
  return "/" + p.replace(/^\/+/, "").replace(/^\/?FTP\//, "").replace(/\/+$/, "");
}

export function buildFilezillaQueue(
  paths: string[],
  email: string,
  sizes: Record<string, number> = {}
): string {
  const clean = [...new Set(paths.map(norm))].filter((p) => p && p !== "/");
  const b64pass = typeof btoa === "function" ? btoa(email || "anonymous@heasarc.gsfc.nasa.gov") : "";
  const parts = clean.map((p) => p.split("/").filter(Boolean));
  // Ortak üst dizini bul; FileZilla kuyruğu RemoteDir + göreli RemoteFile bekler
  let common: string[] = parts[0]?.slice(0, -1) ?? [];
  for (const segs of parts.slice(1)) {
    let i = 0;
    while (i < common.length && segs[i] === common[i]) i++;
    common = common.slice(0, i);
  }
  const remoteDir = "/" + common.join("/") + (common.length ? "/" : "");
  const remoteFiles = parts.map((segs) => segs.slice(common.length).join("/"));
  const files = clean.map((p, i) => [
    "      <File>",
    `        <LocalFile>${esc(remoteFiles[i])}</LocalFile>`,
    `        <RemoteFile>${esc(remoteFiles[i])}</RemoteFile>`,
    "        <RemotePath>1 0</RemotePath>",
    "        <Download>1</Download>",
    `        <Size>${sizes[p] ?? 0}</Size>`,
    "        <DataType>0</DataType>",
    "      </File>",
  ].join("\n"));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<FileZilla3 version="3.66.5" platform="windows">',
    "  <Queue>",
    "    <Server>",
    `      <Host>${HOST}</Host>`,
    `      <Port>${PORT}</Port>`,
    "      <Protocol>4</Protocol>", // FTP over explicit TLS (AUTH TLS)
    "      <Type>0</Type>",
    "      <User>anonymous</User>",
    `      <Pass encoding="base64">${b64pass}</Pass>`,
    "      <Logontype>0</Logontype>",
    "      <TimezoneOffset>0</TimezoneOffset>",
    "      <PasvMode>MODE_PASSIVE</PasvMode>",
    "      <MaximumMultipleConnections>0</MaximumMultipleConnections>",
    "      <EncodingType>Auto</EncodingType>",
    "      <BypassProxy>0</BypassProxy>",
    "      <Name>HEASARC FTPS (Explicit TLS)</Name>",
    `      <RemoteDir>${esc(remoteDir)}</RemoteDir>`,
    ...files,
    "    </Server>",
    "  </Queue>",
    "</FileZilla3>",
  ].join("\n");
}

export function buildTransferList(paths: string[]): string {
  const clean = [...new Set(paths.map(norm))].filter((p) => p && p !== "/");
  return [
    "# NASA HEASARC · FTPS aktarım listesi",
    "# FileZilla / WinSCP / lftp için yol listesi (Port 21 · Explicit TLS · Pasif)",
    "# Kullanıcı: anonymous · Şifre: e-posta adresiniz",
    "",
    ...clean.map((p) => `ftps://${HOST}${p}`),
  ].join("\n");
}
