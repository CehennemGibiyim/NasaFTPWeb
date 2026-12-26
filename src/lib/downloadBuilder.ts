// Build ready-to-run download scripts from selected virtual FTP paths.

export function toFtpPath(path: string): string {
  return "/" + path.replace(/^\/+/, "").replace(/^\/?FTP\//, "");
}

export function buildDownloadScript(paths: string[], tool: "wget" | "curl" | "lftp", lang: "tr" | "en" = "tr"): string {
  const en = lang === "en";
  const clean = [...new Set(paths.map(toFtpPath))].filter(Boolean);
  if (!clean.length) return en ? "// No file or directory selected yet." : "// Henüz dosya veya dizin seçilmedi.";
  const host = "heasarc.gsfc.nasa.gov";
  const lines: string[] = [
    en ? `# NASA HEASARC · ${tool.toUpperCase()} download script` : `# NASA HEASARC · ${tool.toUpperCase()} indirme betiği`,
    en ? `# Explicit FTPS · Port 21 · Passive mode · anonymous / email` : `# Explicit FTPS · Port 21 · Pasif mod · anonymous / e-posta`,
    en ? `# Edit: HEASARC_PASS="you@example.com"` : `# Düzenle: HEASARC_PASS="siz@eposta.com"`,
    `HEASARC_PASS="${en ? "you@example.com" : "siz@eposta.com"}"`,
    "",
  ];

  if (tool === "wget") {
    lines.push("mkdir -p heasarc-downloads && cd heasarc-downloads");
    clean.forEach((p) => {
      lines.push(`wget -c --passive-ftp -np -nH --cut-dirs=1 -r -l2 \\`);
      lines.push(`  "ftps://${host}${p}"`);
    });
    lines.push("", en ? "# Note: wget uses explicit TLS with ftps:// (active mode is not supported)." : "# Not: wget ftps:// ile explicit TLS kullanır (aktif mod desteklenmez).");
  } else if (tool === "curl") {
    clean.forEach((p) => {
      lines.push(`curl --ftp-ssl --ftp-pasv --retry 3 -C - \\`);
      lines.push(`  -u "anonymous:$HEASARC_PASS" -O "ftp://${host}${p}"`);
    });
    lines.push("", en ? "# Note: curl uses ftp:// + --ftp-ssl; the ftps:// scheme does not work." : "# Not: curl ftp:// + --ftp-ssl kullanır; ftps:// şemasıyla çalışmaz.");
  } else {
    lines.push(`lftp -u "anonymous,$HEASARC_PASS" -p 21 ${host} <<'EOF'`);
    lines.push("set ftp:ssl-force true");
    lines.push("set ftp:ssl-protect-data true");
    lines.push("set ftp:passive-mode true");
    clean.forEach((p) => {
      const isDir = !/\.[a-z0-9]+$/i.test(p);
      lines.push(isDir ? `mirror ${p}` : `get ${p}`);
    });
    lines.push("bye");
    lines.push("EOF");
  }
  return lines.join("\n");
}

export function downloadScriptFile(text: string, filename = "heasarc_download.sh") {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
