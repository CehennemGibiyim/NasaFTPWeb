// Direct NASA FTP CTA — must stay ftp:// (never rewritten to HTTPS or given /FTP/).
export const NASA_FTP_CTA = "ftp://heasarc.gsfc.nasa.gov/";

// FTPS connection builder + troubleshooting (NASA HEASARC explicit passive FTPS, port 21).

export interface FtpsConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  passive: boolean;
  explicitTls: boolean;
  remoteDir: string;
}

export const DEFAULT_FTPS: FtpsConfig = {
  host: "heasarc.gsfc.nasa.gov",
  port: 21,
  username: "anonymous",
  password: "",
  passive: true,
  explicitTls: true,
  remoteDir: "/fermi/data/",
};

const cleanDir = (d: string) => "/" + d.replace(/^\/+/, "").replace(/\/+$/, "");

export function ftpsCommands(cfg: FtpsConfig, lang: "tr" | "en" = "tr") {
  const L = (p: [string, string]) => p[lang === "tr" ? 0 : 1];
  const dir = cleanDir(cfg.remoteDir || "/");
  const host = cfg.host.trim() || "heasarc.gsfc.nasa.gov";
  const pwd = cfg.password || "siz@eposta.com";
  const lftpPassive = cfg.passive ? "true" : "false";
  const curlSsl = cfg.explicitTls ? "--ftp-ssl --ftp-pasv" : "";
  return {
    curl: `${L(["# Explicit FTPS · Port", "# Explicit FTPS · Port"])} ${cfg.port} · ${L(["Pasif", "Passive"])}\ncurl ${curlSsl} -u ${cfg.username}:${pwd} \\\n  ftp://${host}${dir}`,
    wget: `# wget ${L(["ftps:// şemasıyla explicit TLS kullanır", "uses explicit TLS with the ftps:// scheme"])}\nwget -r -np -nH --cut-dirs=1 \\\n  ftps://${host}${dir}`,
    lftp: `lftp -u ${cfg.username},${pwd} -p ${cfg.port} ${host}\n> set ftp:ssl-force ${cfg.explicitTls ? "true" : "false"}\n> set ftp:ssl-protect-data ${cfg.explicitTls ? "true" : "false"}\n> set ftp:passive-mode ${lftpPassive}\n> cd ${dir}\n> ls\n> get README`,
    filezilla: `${L(["Sunucu", "Server"])} : ${host}\nPort   : ${cfg.port}\nProtokol: FTP over explicit TLS (AUTH TLS)\n${L(["Şifreleme", "Encryption"])}: ${cfg.explicitTls ? "FTP over explicit TLS (AUTH TLS)" : L(["Yalnızca düz FTP (NASA tarafından kapatıldı!)", "Plain FTP only (disabled by NASA!)"])}\n${L(["Mod", "Mode"])}    : ${cfg.passive ? L(["Pasif", "Passive"]) : L(["Aktif (NASA desteklemez)", "Active (not supported by NASA)"])}\n${L(["Kullanıcı", "User"])}: ${cfg.username}\n${L(["Şifre", "Password"])}  : ${pwd}\n${L(["Uzak dizin", "Remote directory"])}: ${dir}`,
    siteXml: `<?xml version="1.0" encoding="UTF-8"?>\n<FileZilla3 version="3.66.5" platform="windows">\n  <Servers>\n    <Server>\n      <Host>${host}</Host>\n      <Port>${cfg.port}</Port>\n      <Protocol>${cfg.explicitTls ? 4 : 0}</Protocol>\n      <Type>0</Type>\n      <User>${cfg.username}</User>\n      <Pass encoding="base64">${typeof btoa === "function" ? btoa(pwd) : pwd}</Pass>\n      <Logontype>${cfg.username === "anonymous" ? 0 : 1}</Logontype>\n      <ServerType>0</ServerType>\n      <PasvMode>${cfg.passive ? "MODE_PASSIVE" : "MODE_ACTIVE"}</PasvMode>\n      <RemoteDir>${dir}</RemoteDir>\n    </Server>\n  </Servers>\n</FileZilla3>`,
  };
}

export const FTPS_TROUBLESHOOT = [
  {
    code: "530 Login incorrect / 530 Please login with USER and PASS",
    cause: ["Kullanıcı adı veya şifre hatası; ya da istemci AUTH TLS göndermeden LOGIN deniyor.", "Wrong username or password; or the client attempts LOGIN before sending AUTH TLS."],
    fix: ["Kullanıcı: anonymous, şifre: geçerli e-posta adresiniz. İstemcide 'FTP over explicit TLS (AUTH TLS)' seçili olmalı.", "User: anonymous, password: a valid email address. Select 'FTP over explicit TLS (AUTH TLS)' in the client."],
  },
  {
    code: "534 / 535 AUTH TLS required / Policy requires TLS",
    cause: ["Düz FTP (şifresiz) bağlantı denendi. NASA 20 Eylül 2019'dan beri şifresiz FTP'yi kapatmıştır.", "Plain (unencrypted) FTP was attempted. NASA disabled unencrypted FTP on 20 September 2019."],
    fix: ["Port 21'i ve 'Explicit FTPS / Auth TLS' seçeneğini açın. İmplisit FTPS (port 990) ve SFTP (port 22) HEASARC'ta desteklenmez.", "Enable port 21 with 'Explicit FTPS / Auth TLS'. Implicit FTPS (port 990) and SFTP (port 22) are not supported at HEASARC."],
  },
  {
    code: ["425 Can't open data connection / 227 yanıtı sonrası takılma", "425 Can't open data connection / hangs after the 227 reply"],
    cause: ["Aktif mod veya güvenlik duvarı/NAT pasif veri portlarını engelliyor.", "Active mode, or a firewall/NAT blocking passive data ports."],
    fix: ["Pasif mod (PASV) seçin. curl için --ftp-pasv, lftp için 'set ftp:passive-mode true' ekleyin.", "Select passive mode (PASV). Add --ftp-pasv for curl or 'set ftp:passive-mode true' for lftp."],
  },
  {
    code: "550 Failed to change directory / No such file or directory",
    cause: ["HTTPS yolundaki /FTP ön eki FTP/FTPS yoluna eklendi.", "The /FTP prefix from the HTTPS path was added to the FTP/FTPS path."],
    fix: ["FTPS kökünde /FTP yoktur: 'cd fermi/data' kullanın, 'cd /FTP/fermi/data' kullanmayın.", "There is no /FTP at the FTPS root: use 'cd fermi/data', not 'cd /FTP/fermi/data'."],
  },
  {
    code: ["Tarayıcıda ftp:// bağlantısı hiçbir şey yapmıyor", "Clicking an ftp:// link in the browser does nothing"],
    cause: ["Chrome 88/95, Firefox 90 ve Edge FTP/FTPS protokollerini kaldırdı.", "Chrome 88/95, Firefox 90 and Edge removed FTP/FTPS protocol support."],
    fix: ["FileZilla, WinSCP, lftp, curl veya wget kullanın; tarayıcı için HTTPS yansısını (https://heasarc.gsfc.nasa.gov/FTP/) açın.", "Use FileZilla, WinSCP, lftp, curl or wget; for browsers open the HTTPS mirror (https://heasarc.gsfc.nasa.gov/FTP/)."],
  },
];

export function troubleText(p: string | string[], lang: "tr" | "en"): string {
  return Array.isArray(p) ? p[lang === "tr" ? 0 : 1] : p;
}
