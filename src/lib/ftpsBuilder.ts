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

export function ftpsCommands(cfg: FtpsConfig) {
  const dir = cleanDir(cfg.remoteDir || "/");
  const host = cfg.host.trim() || "heasarc.gsfc.nasa.gov";
  const pwd = cfg.password || "siz@eposta.com";
  const lftpPassive = cfg.passive ? "true" : "false";
  const curlSsl = cfg.explicitTls ? "--ftp-ssl --ftp-pasv" : "";
  return {
    curl: `# Explicit FTPS · Port ${cfg.port} · ${cfg.passive ? "Pasif" : "Aktif"} mod\ncurl ${curlSsl} -u ${cfg.username}:${pwd} \\\n  ftp://${host}${dir}`,
    wget: `# wget ftps:// şemasıyla explicit TLS kullanır\nwget -r -np -nH --cut-dirs=1 \\\n  ftps://${host}${dir}`,
    lftp: `lftp -u ${cfg.username},${pwd} -p ${cfg.port} ${host}\n> set ftp:ssl-force ${cfg.explicitTls ? "true" : "false"}\n> set ftp:ssl-protect-data ${cfg.explicitTls ? "true" : "false"}\n> set ftp:passive-mode ${lftpPassive}\n> cd ${dir}\n> ls\n> get README`,
    filezilla: `Sunucu : ${host}\nPort   : ${cfg.port}\nProtokol: FTP over explicit TLS (AUTH TLS)\nŞifreleme: ${cfg.explicitTls ? "FTP over explicit TLS (AUTH TLS)" : "Yalnızca düz FTP (NASA tarafından kapatıldı!)"}\nMod    : ${cfg.passive ? "Pasif" : "Aktif (NASA desteklemez)"}\nKullanıcı: ${cfg.username}\nŞifre  : ${pwd}\nUzak dizin: ${dir}`,
    siteXml: `<?xml version="1.0" encoding="UTF-8"?>\n<FileZilla3 version="3.66.5" platform="windows">\n  <Servers>\n    <Server>\n      <Host>${host}</Host>\n      <Port>${cfg.port}</Port>\n      <Protocol>${cfg.explicitTls ? 4 : 0}</Protocol>\n      <Type>0</Type>\n      <User>${cfg.username}</User>\n      <Pass encoding="base64">${typeof btoa === "function" ? btoa(pwd) : pwd}</Pass>\n      <Logontype>${cfg.username === "anonymous" ? 0 : 1}</Logontype>\n      <ServerType>0</ServerType>\n      <PasvMode>${cfg.passive ? "MODE_PASSIVE" : "MODE_ACTIVE"}</PasvMode>\n      <RemoteDir>${dir}</RemoteDir>\n    </Server>\n  </Servers>\n</FileZilla3>`,
  };
}

export const FTPS_TROUBLESHOOT = [
  {
    code: "530 Login incorrect / 530 Please login with USER and PASS",
    cause: "Kullanıcı adı veya şifre hatası; ya da istemci AUTH TLS göndermeden LOGIN deniyor.",
    fix: "Kullanıcı: anonymous, şifre: geçerli e-posta adresiniz. İstemcide 'FTP over explicit TLS (AUTH TLS)' seçili olmalı.",
  },
  {
    code: "534 / 535 AUTH TLS required / Policy requires TLS",
    cause: "Düz FTP (şifresiz) bağlantı denendi. NASA 20 Eylül 2019'dan beri şifresiz FTP'yi kapatmıştır.",
    fix: "Port 21'i ve 'Explicit FTPS / Auth TLS' seçeneğini açın. İmplisit FTPS (port 990) ve SFTP (port 22) HEASARC'ta desteklenmez.",
  },
  {
    code: "425 Can't open data connection / 227 yanıtı sonrası takılma",
    cause: "Aktif mod veya güvenlik duvarı/NAT pasif veri portlarını engelliyor.",
    fix: "Pasif mod (PASV) seçin. curl için --ftp-pasv, lftp için 'set ftp:passive-mode true' ekleyin.",
  },
  {
    code: "550 Failed to change directory / No such file or directory",
    cause: "HTTPS yolundaki /FTP ön eki FTP/FTPS yoluna eklendi.",
    fix: "FTPS kökünde /FTP yoktur: 'cd fermi/data' kullanın, 'cd /FTP/fermi/data' kullanmayın.",
  },
  {
    code: "Tarayıcıda ftp:// bağlantısı hiçbir şey yapmıyor",
    cause: "Chrome 88/95, Firefox 90 ve Edge FTP/FTPS protokollerini kaldırdı.",
    fix: "FileZilla, WinSCP, lftp, curl veya wget kullanın; tarayıcı için HTTPS yansısını (https://heasarc.gsfc.nasa.gov/FTP/) açın.",
  },
];
