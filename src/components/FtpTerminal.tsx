import { useEffect, useRef, useState } from "react";
import { TerminalSquare, RotateCcw } from "lucide-react";
import { findNode, formatSize } from "../data/ftpTree";
import { useT } from "../lib/i18n";

interface Line {
  id: number;
  text: string;
  kind: "in" | "out" | "err" | "sys";
}

const BANNER = (lang: "tr" | "en"): string[] => [
  "220 heasarc.gsfc.nasa.gov FTPS server (Explicit TLS · Port 21 · Pasif) ready.",
  lang === "en" ? "220- HEASARC — NASA Goddard Space Flight Center" : "220- HEASARC — NASA Goddard Uzay Uçuş Merkezi",
  lang === "en" ? "220- High Energy Astrophysics Science Archive Center" : "220- Yüksek Enerji Astrofizik Bilim Arşivi Merkezi",
  lang === "en" ? "220- NOTE: NASA disabled plain FTP in 2019; real connections require FTPS (AUTH TLS)." : "220- NOT: NASA duz FTP'yi 2019'da kapatti; gerçek baglanti FTPS (AUTH TLS) gerektirir.",
  lang === "en" ? "220- Anonymous login: user 'anonymous', password: your email address" : "220- Anonymous giris: kullanici \'anonymous\', sifre: e-posta adresiniz",
  "220",
];

const HELP = (lang: "tr" | "en"): string[] => [
  lang === "en" ? "Commands:" : "Komutlar:",
  lang === "en" ? "  open <host>      Connect to server" : "  open <host>      Sunucuya bağlan",
  lang === "en" ? "  user <name>      Username (anonymous)" : "  user <name>      Kullanıcı adı (anonymous)",
  lang === "en" ? "  pass <password>  Password (your email address)" : "  pass <şifre>     Şifre (e-posta adresiniz)",
  lang === "en" ? "  auth tls         FTPS / Explicit TLS info" : "  auth tls         FTPS / Explicit TLS bilgisi",
  lang === "en" ? "  ls / dir         List directory" : "  ls / dir         Dizin listele",
  lang === "en" ? "  cd <dir>         Change directory (.. to go up)" : "  cd <dizin>       Dizin değiştir (.. ile yukarı)",
  lang === "en" ? "  pwd              Current directory" : "  pwd              Mevcut dizin",
  lang === "en" ? "  get <file>       Download file (simulation)" : "  get <dosya>      Dosya indir (simülasyon)",
  lang === "en" ? "  size <file>      Show file size" : "  size <dosya>     Dosya boyutunu göster",
  lang === "en" ? "  mtime <file>     Last modified time" : "  mtime <dosya>    Son değişiklik tarihi",
  lang === "en" ? "  type binary|ascii  Transfer mode" : "  type binary|ascii  Aktarım modu",
  lang === "en" ? "  passive          Toggle passive mode" : "  passive          Pasif mod aç/kapat",
  lang === "en" ? "  status           Connection status" : "  status           Bağlantı durumu",
  lang === "en" ? "  version          Server version" : "  version          Sunucu sürümü",
  lang === "en" ? "  mkdir <dir>      Create directory (simulation)" : "  mkdir <dizin>    Dizin oluştur (simülasyon)",
  lang === "en" ? "  delete <file>    Delete file (simulation)" : "  delete <dosya>   Dosya sil (simülasyon)",
  lang === "en" ? "  rename a b       Rename (simulation)" : "  rename a b       Yeniden adlandır (simülasyon)",
  lang === "en" ? "  quote <command>  Send raw command" : "  quote <komut>    Ham komut gönder",
  lang === "en" ? "  clear            Clear screen" : "  clear            Ekranı temizle",
  lang === "en" ? "  close / quit     Close connection" : "  close / quit     Bağlantıyı kapat",
];

export default function FtpTerminal() {
  const { t, lang } = useT();
  const B = (enText: string, trText: string) => (lang === "en" ? enText : trText);
  const [lines, setLines] = useState<Line[]>([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [path, setPath] = useState<string[]>([]);
  const [user, setUser] = useState("anonymous");
  const [mode, setMode] = useState<"binary" | "ascii">("binary");
  const [passive, setPassive] = useState(true);
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const idRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const push = (text: string, kind: Line["kind"] = "out") => {
    setLines((prev) => [...prev.slice(-300), { id: idRef.current++, text, kind }]);
  };

  useEffect(() => {
    BANNER(lang).forEach((b) => push(b, "sys"));
    push(B("Type 'open heasarc.gsfc.nasa.gov' to connect or 'help' for commands.", "Bağlanmak için 'open heasarc.gsfc.nasa.gov' yazın veya 'help' ile komutları görün."), "out");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el && typeof el.scrollTo === "function") {
      el.scrollTo({ top: el.scrollHeight });
    }
  }, [lines]);

  const prompt = `ftp> `;

  const exec = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    push(`ftp> ${trimmed}`, "in");
    setHistory((h) => [trimmed, ...h].slice(0, 50));
    setHistIdx(-1);

    const [cmdRaw, ...args] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = args.join(" ");

    switch (cmd) {
      case "help":
      case "?":
        HELP(lang).forEach((h) => push(h));
        break;

      case "open": {
        const host = arg || "heasarc.gsfc.nasa.gov";
        if (host !== "heasarc.gsfc.nasa.gov") {
          push(`421 Service not available — bilinmeyen host: ${host}`, "err");
          break;
        }
        push(`Connecting to ${host} (heasarc.gsfc.nasa.gov)...`, "sys");
        BANNER(lang).forEach((b) => push(b, "sys"));
        push("331 Please specify the username.", "sys");
        push(B("230 Login successful. Welcome, anonymous!", "230 Login successful. Hoş geldiniz, anonymous!"), "sys");
        setConnected(true);
        setPath([]);
        break;
      }

      case "user": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        setUser(arg || "anonymous");
        push(`331 Password required for ${arg || "anonymous"} (e-posta adresiniz).`);
        push(`234 AUTH TLS OK — Explicit FTPS / Pasif mod gereklidir.`);
        break;
      }

      case "pass": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        push(`230 Login successful — ${user} (FTPS · Port 21 · Pasif).`);
        break;
      }

      case "auth": {
        push(
          arg.toLowerCase() === "tls"
            ? B("234 AUTH TLS successful. Use Port 21 + Explicit FTPS + Passive mode for real connections.", "234 AUTH TLS successful. Gerçek bağlantıda Port 21 + Explicit FTPS + Pasif mod kullanın.")
            : "502 Desteklenen mod: 'auth tls' (Implicit FTPS ve aktif mod desteklenmez).",
          arg.toLowerCase() === "tls" ? "sys" : "err"
        );
        break;
      }

      case "ls":
      case "dir": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        const target = arg ? [...path, ...arg.split("/").filter(Boolean)] : path;
        const t = findNode(target);
        if (!t || t.type !== "dir") return push(B(`550 ${arg}: Directory not found.`, `550 ${arg}: Dizin bulunamadı.`), "err");
        const saved = path;
        setPath(target);
        // liste doğrudan yaz
        const kids = t.children ?? [];
        push(B(`227 Entering Passive Mode (${kids.length} items)`, `227 Entering Passive Mode (${kids.length} öğe)`), "sys");
        for (const k of kids) {
          if (cmd === "dir" || arg === "-l") {
            const perm = k.type === "dir" ? "drwxr-xr-x" : "-rw-r--r--";
            push(`${perm} 1 ${user} ${user} ${String(k.size ?? 0).padStart(10)} ${k.modified} ${k.name}${k.type === "dir" ? "/" : ""}`);
          } else {
            push(k.name + (k.type === "dir" ? "/" : ""));
          }
        }
        push("226 Directory send OK.", "sys");
        setPath(saved);
        break;
      }

      case "cd": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        if (!arg) {
          setPath([]);
          push("250 CWD /FTP");
          break;
        }
        if (arg === "..") {
          setPath((p) => p.slice(0, -1));
          push(`250 CWD /FTP/${path.slice(0, -1).join("/")}`);
          break;
        }
        if (arg === "/") {
          setPath([]);
          push("250 CWD /FTP");
          break;
        }
        const segs = arg.split("/").filter(Boolean);
        const target = [...path, ...segs];
        const t = findNode(target);
        if (!t) return push(B(`550 ${arg}: Directory not found.`, `550 ${arg}: Dizin bulunamadı.`), "err");
        if (t.type !== "dir") return push(B(`550 ${arg}: Not a directory.`, `550 ${arg}: Dizin değil.`), "err");
        setPath(target);
        push(`250 CWD /FTP/${target.join("/")}`);
        break;
      }

      case "pwd": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        push(`257 "/FTP/${path.join("/")}" is the current directory.`);
        break;
      }

      case "get": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        const name = arg.split("/").pop() ?? "";
        const target = findNode([...path, name]);
        if (!target) return push(B(`550 ${name}: File not found.`, `550 ${name}: Dosya bulunamadı.`), "err");
        if (target.type === "dir") return push(`550 ${name}: Dizin indirilemez.`, "err");
        push(`227 Entering Passive Mode.`, "sys");
        push(`150 Opening ${mode === "binary" ? "BINARY" : "ASCII"} mode data connection for ${name} (${formatSize(target.size)}).`, "sys");
        push(B(`226 Transfer complete. ${target.size?.toLocaleString("tr-TR")} bytes received (simulation).`, `226 Transfer complete. ${target.size?.toLocaleString("tr-TR")} bayt alındı (simülasyon).`), "sys");
        break;
      }

      case "size": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        const t = findNode([...path, arg]);
        if (!t || t.type !== "file") return push(B(`550 ${arg}: File not found.`, `550 ${arg}: Dosya bulunamadı.`), "err");
        push(`213 ${t.size}`);
        break;
      }

      case "mtime": {
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        const t = findNode([...path, arg]);
        if (!t) return push(B(`550 ${arg}: Not found.`, `550 ${arg}: Bulunamadı.`), "err");
        push(`213 ${t.modified.replace(/[- :]/g, "")}00`);
        break;
      }

      case "type": {
        if (arg === "binary" || arg === "ascii") {
          setMode(arg);
          push(`200 Type set to ${arg.toUpperCase()}.`);
        } else {
          push("501 Syntax error: type binary | ascii", "err");
        }
        break;
      }

      case "passive": {
        setPassive((p) => !p);
        push(B(`229 Entering Passive Mode (${passive ? "disabled" : "enabled"}).`, `229 Entering Passive Mode (${passive ? "kapatıldı" : "açıldı"}).`));
        break;
      }

      case "status": {
        push(connected ? B("211- Server status:", "211- Sunucu durumu:") : B("Not connected.", "Bağlı değil."));
        if (connected) {
          push(`211- ${B("Connection", "Bağlantı")}: ${user}@heasarc.gsfc.nasa.gov:21 (FTPS / Explicit TLS)`);
          push(B(`211- Transfer mode: ${mode.toUpperCase()} · Passive: ${passive ? "ON" : "OFF"}`, `211- Aktarım modu: ${mode.toUpperCase()} · Pasif: ${passive ? "AÇIK" : "KAPALI"}`));
          push(`211- Mevcut dizin: /FTP/${path.join("/")}`);
          push(`211 End.`);
        }
        break;
      }

      case "version":
        push("211- vsFTPd 3.0.5");
        push("211- HEASARC FTP sunucusu · NASA GSFC");
        push("211 End.");
        break;

      case "mkdir":
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        push(B(`257 "${arg}" created (simulation — archive is read-only).`, `257 "${arg}" oluşturuldu (simülasyon — sunucu salt okunur).`), "sys");
        break;

      case "delete":
      case "rm":
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        push(B(`550 ${arg}: Permission denied — archive is read-only.`, `550 ${arg}: Erişim reddedildi — arşiv salt okunur.`), "err");
        break;

      case "rename":
        if (!connected) return push(B("Connect first with 'open'.", "Önce 'open' ile bağlanın."), "err");
        push(B(`550 Permission denied — archive is read-only.`, `550 Erişim reddedildi — arşiv salt okunur.`), "err");
        break;

      case "quote": {
        push(B(`200 ${arg} command processed (simulation).`, `200 ${arg} komutu işlendi (simülasyon).`));
        break;
      }

      case "clear":
        setLines([]);
        break;

      case "close":
      case "quit":
      case "bye": {
        if (connected) {
          push("221 Goodbye.", "sys");
          setConnected(false);
          setPath([]);
        } else {
          push(B("You are not connected.", "Bağlı değilsiniz."));
        }
        break;
      }

      case "whoami":
        push(connected ? `${user}@heasarc.gsfc.nasa.gov` : B("anonymous (not connected)", "anonymous (bağlı değil)"));
        break;

      case "echo":
        push(arg);
        break;

      default:
        push(`500 Unknown command: ${cmdRaw}. 'help' yazın.`, "err");
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      exec(input);
      setInput("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length > 0) {
        const idx = Math.min(histIdx + 1, history.length - 1);
        setHistIdx(idx);
        setInput(history[idx]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const idx = histIdx - 1;
      setHistIdx(idx);
      setInput(idx >= 0 ? history[idx] : "");
    }
  };

  const reset = () => {
    setLines([]);
    setConnected(false);
    setPath([]);
    setInput("");
    BANNER(lang).forEach((b) => push(b, "sys"));
    push(B("Type 'open heasarc.gsfc.nasa.gov' to connect or 'help' for commands.", "Bağlanmak için 'open heasarc.gsfc.nasa.gov' yazın veya 'help' ile komutları görün."));
  };

  const kindClass = (k: Line["kind"]) =>
    k === "in" ? "text-slate-100" : k === "err" ? "text-red-400" : k === "sys" ? "text-amber-300/90" : "text-emerald-300/90";

  return (
    <div className="rounded-lg border border-slate-800 bg-[#05080f]">
      <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-2.5">
        <TerminalSquare className="h-4 w-4 text-emerald-400" />
        <span className="font-mono text-xs font-semibold text-slate-200">{t("term.title")}</span>
        <span className="font-mono text-[10px] text-slate-500">heasarc.gsfc.nasa.gov:21</span>
        <span className={`ml-auto flex items-center gap-1.5 font-mono text-[10px] ${connected ? "text-emerald-300" : "text-slate-500"}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-slate-600"}`} />
          {connected ? t("term.connected") : t("term.disconnected")}
        </span>
        <button
          onClick={reset}
          className="flex items-center gap-1 rounded border border-slate-700 px-2 py-1 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
        >
          <RotateCcw className="h-3 w-3" /> {t("common.reset")}
        </button>
      </div>

      <div
        ref={scrollRef}
        onClick={() => inputRef.current?.focus()}
        className="h-[420px] cursor-text overflow-y-auto px-4 py-3 font-mono text-[12px] leading-relaxed"
      >
        {lines.map((l) => (
          <div key={l.id} className={`whitespace-pre-wrap break-all ${kindClass(l.kind)}`}>
            {l.text}
          </div>
        ))}
        <div className="flex items-center">
          <span className="shrink-0 text-cyan-400">{prompt}</span>
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            className="w-full bg-transparent text-slate-100 caret-emerald-400 focus:outline-none"
            placeholder={connected ? t("term.placeholder") : "open heasarc.gsfc.nasa.gov"}
            autoFocus
            spellCheck={false}
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-slate-800 px-4 py-2.5">
        {["open heasarc.gsfc.nasa.gov", "auth tls", "user anonymous", "pass siz@eposta.com", "ls", "cd fermi", "ls", "cd data", "pwd", "get README", "cd ..", "cd xte/data/archive", "ls", "status", "quit"].map((c, i) => (
          <button
            key={`${i}-${c}`}
            onClick={() => exec(c)}
            className="rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-400 transition-colors hover:border-emerald-500/50 hover:text-emerald-300"
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}
