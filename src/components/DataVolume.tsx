import { useEffect, useMemo, useRef, useState } from "react";
import { HardDrive, Zap, Gauge, Database, FolderOpen, TrendingUp, CircleDollarSign } from "lucide-react";
import { MISSIONS } from "../data/missions";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Bruls–Hisson–van Wijk squarified treemap yerleşimi */
interface Node {
  v: number;
  i: number;
}

function squarify(values: { value: number }[], rect: Rect): Rect[] {
  const out: Rect[] = new Array(values.length);
  const items: Node[] = values.map((v, i) => ({ v: v.value, i })).sort((a, b) => b.v - a.v);
  let cur: Rect = { ...rect };
  let idx = 0;

  while (idx < items.length && cur.w > 0 && cur.h > 0) {
    const remaining = items.slice(idx).reduce((a, b) => a + b.v, 0);
    const scale = (cur.w * cur.h) / (remaining || 1);
    const horiz = cur.w >= cur.h;
    const side = horiz ? cur.w : cur.h;

    const worst = (row: number[], sum: number) => {
      if (!row.length || sum <= 0) return Infinity;
      const th = (sum * scale) / side;
      if (th <= 0) return Infinity;
      let mx = 0;
      let mn = Infinity;
      for (const v of row) {
        const ratio = (v * scale) / (th * th);
        mx = Math.max(mx, ratio);
        mn = Math.min(mn, ratio);
      }
      return Math.max(mx, 1 / (mn || 1e-9));
    };

    const row: Node[] = [];
    let rowSum = 0;
    while (idx < items.length) {
      const v = items[idx].v;
      const curRatios = row.map((r) => r.v);
      if (row.length === 0 || worst([...curRatios, v], rowSum + v) <= worst(curRatios, rowSum)) {
        row.push(items[idx]);
        rowSum += v;
        idx++;
      } else break;
    }

    const th = (rowSum * scale) / side;
    let off = 0;
    for (const it of row) {
      const len = (it.v * scale) / Math.max(th, 1e-9);
      out[it.i] = horiz ? { x: cur.x + off, y: cur.y, w: len, h: th } : { x: cur.x, y: cur.y + off, w: th, h: len };
      off += len;
    }

    cur = horiz
      ? { x: cur.x, y: cur.y + th, w: cur.w, h: Math.max(0, cur.h - th) }
      : { x: cur.x + th, y: cur.y, w: Math.max(0, cur.w - th), h: cur.h };
  }
  return out;
}

const TYPE_SPLIT = [
  { label: "Bilimsel FITS olay/görüntü", pct: 0.56, color: "#22d3ee" },
  { label: "Kalibrasyon (CALDB, yanıtlar)", pct: 0.15, color: "#f59e0b" },
  { label: "Katalog tabloları (TDAT/parquet)", pct: 0.12, color: "#34d399" },
  { label: "Analiz yazılımları", pct: 0.11, color: "#e879f9" },
  { label: "Hızlı-izleme GIF/JPEG/PDF", pct: 0.06, color: "#a3e635" },
];

const LINKS = [
  { mbps: 11, name: "56k modem", color: "#94a3b8" },
  { mbps: 100, name: "ADSL 100 Mbps", color: "#60a5fa" },
  { mbps: 1000, name: "Gigabit Ethernet", color: "#34d399" },
  { mbps: 10000, name: "NASA ESnet 10 Gb/s", color: "#f59e0b" },
  { mbps: 100000, name: "ESnet 100 Gb/s (ARC)", color: "#f472b6" },
];

function fmtDuration(sec: number): string {
  if (sec < 3600) return `${(sec / 60).toFixed(0)} dakika`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1)} saat`;
  const d = sec / 86400;
  if (d < 90) return `${d.toFixed(1)} gün`;
  if (d < 730) return `${(d / 30.44).toFixed(1)} ay`;
  return `${(d / 365.25).toFixed(1)} yıl`;
}

export default function DataVolume({ onOpenDir }: { onOpenDir: (dir: string) => void }) {
  const sorted = useMemo(() => [...MISSIONS].sort((a, b) => b.dataVolumeTB - a.dataVolumeTB), []);
  const total = sorted.reduce((a, b) => a + b.dataVolumeTB, 0);
  const TW = 900;
  const TH = 380;
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const rects = useMemo(
    () => squarify(sorted.map((m) => ({ value: m.dataVolumeTB })), { x: 0, y: 0, w: TW, h: TH }),
    [sorted]
  );

  /* --- bant genişliği simülatörü --- */
  const [mbps, setMbps] = useState(1000);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(true);
  const totalBytes = total * 1e12;
  const eta = totalBytes / ((mbps * 1e6) / 8); // gerçek saniye cinsinden
  const fullSeconds = Math.min(90, Math.max(4, 12 * Math.sqrt(1000 / mbps)));
  const accel = eta / fullSeconds;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setProgress((p) => Math.min(1, p + 0.06 / fullSeconds)), 60);
    return () => clearInterval(id);
  }, [mbps, running, fullSeconds]);

  /* --- büyüme eğrisi --- */
  const growthRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = growthRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.clientWidth * dpr;
    const H = c.clientHeight * dpr;
    c.width = W;
    c.height = H;
    ctx.clearRect(0, 0, W, H);

    const y0 = 1990;
    const y1 = 2027;
    const years = y1 - y0;

    const cum = (year: number) =>
      MISSIONS.reduce((acc, m) => {
        const from = Math.max(m.launch, y0);
        const to = Math.min(m.end ?? 2027, year);
        if (to <= from) return acc;
        const frac = Math.min(1, (to - from) / Math.max(1, (m.end ?? 2027) - m.launch));
        return acc + m.dataVolumeTB * frac;
      }, 0);

    const peak = cum(y1);

    // ızgara
    ctx.strokeStyle = "rgba(100,116,139,0.15)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (H / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      ctx.font = `${9 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillStyle = "rgba(148,163,184,0.7)";
      ctx.fillText(`${((peak * (4 - i)) / 4).toFixed(0)} TB`, 3 * dpr, y + 10 * dpr);
    }

    // alan + eğri
    ctx.beginPath();
    for (let y = y0; y <= y1; y++) {
      const x = ((y - y0) / years) * W;
      const v = (cum(y) / peak) * (H - 8 * dpr);
      if (y === y0) ctx.moveTo(x, H - v);
      else ctx.lineTo(x, H - v);
    }
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "rgba(34,211,238,0.28)");
    g.addColorStop(1, "rgba(34,211,238,0)");
    ctx.fillStyle = g;
    ctx.fill();

    // fırlatma işaretleri
    MISSIONS.forEach((m) => {
      if (m.launch < y0) return;
      const x = ((m.launch - y0) / years) * W;
      ctx.strokeStyle = m.color + "aa";
      ctx.lineWidth = 1 * dpr;
      ctx.setLineDash([2 * dpr, 3 * dpr]);
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x, H - (cum(m.launch) / peak) * (H - 8 * dpr));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(x, H - (cum(m.launch) / peak) * (H - 8 * dpr), 2.4 * dpr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(148,163,184,0.85)";
      ctx.font = `${8 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillText(m.dir, x + 3 * dpr, H - 6 * dpr);
    });
  }, []);

  /* --- disk karoları --- */
  const tiles = useMemo(() => {
    const out: { color: string; dir: string; tb: number }[] = [];
    const perTile = 0.25; // 250 GB
    sorted.forEach((m) => {
      const n = Math.max(1, Math.round(m.dataVolumeTB / perTile));
      for (let i = 0; i < n; i++) out.push({ color: m.color, dir: m.dir, tb: m.dataVolumeTB });
    });
    return out;
  }, [sorted]);

  const equivalents = [
    { icon: HardDrive, label: "250 GB sürücü", value: Math.round((total * 1000) / 250).toLocaleString("tr-TR") },
    { icon: Database, label: "1 TB SSD", value: Math.round(total * 1000 / 1000).toLocaleString("tr-TR") },
    { icon: CircleDollarSign, label: "DVD (4,7 GB)", value: Math.round((total * 1000) / 4.7).toLocaleString("tr-TR") },
    { icon: Zap, label: "Blu-ray (25 GB)", value: Math.round((total * 1000) / 25).toLocaleString("tr-TR") },
  ];

  const hov = hoverIdx !== null ? sorted[hoverIdx] : null;

  return (
    <div className="space-y-4">
      {/* özet şerit */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-orange-500/30 bg-[#0a101d] p-4">
          <div className="flex items-center justify-between">
            <HardDrive className="h-5 w-5 text-orange-400" />
            <span className="font-mono text-[10px] text-slate-500">detaylı 16 görev</span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-slate-100">
            {total.toFixed(1)} <span className="text-lg text-orange-400">TB</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">panelde tek tek listelenen hacim</div>
        </div>
        <div className="rounded-lg border border-cyan-500/30 bg-[#0a101d] p-4">
          <div className="flex items-center justify-between">
            <Database className="h-5 w-5 text-cyan-400" />
            <span className="font-mono text-[10px] text-slate-500">toplam arşiv</span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-slate-100">
            62 <span className="text-lg text-cyan-400">TB+</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">900+ katalog · 100 görev · FITS + TDAT</div>
        </div>
        <div className="rounded-lg border border-emerald-500/30 bg-[#0a101d] p-4">
          <div className="flex items-center justify-between">
            <Gauge className="h-5 w-5 text-emerald-400" />
            <span className="font-mono text-[10px] text-slate-500">1 Gb/s ile</span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-slate-100">{fmtDuration(totalBytes / (1e9 / 8))}</div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">kesintisiz indirme süresi</div>
        </div>
        <div className="rounded-lg border border-pink-500/30 bg-[#0a101d] p-4">
          <div className="flex items-center justify-between">
            <TrendingUp className="h-5 w-5 text-pink-400" />
            <span className="font-mono text-[10px] text-slate-500">üretim hızı</span>
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-slate-100">
            ~{((total / 34) * 1).toFixed(1)} <span className="text-lg text-pink-400">TB/yıl</span>
          </div>
          <div className="mt-1 font-mono text-[11px] text-slate-400">1990'dan bugüne ortalama</div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        {/* treemap */}
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <FolderOpen className="h-4 w-4 text-orange-400" /> ARŞİV HACMİ HARİTASI (treemap)
            </h3>
            <span className="font-mono text-[10px] text-slate-500">
              {hov ? `${hov.name} · ${hov.dataVolumeTB} TB · ${(hov.dataVolumeTB / total) * 100}%` : "alana tıklayın → FTP dizini"}
            </span>
          </div>
          <svg viewBox={`0 0 ${TW} ${TH}`} className="w-full" style={{ maxHeight: 400 }}>
            {rects.map((r, i) => {
              const m = sorted[i];
              if (!r || !m) return null;
              const active = hoverIdx === i;
              return (
                <g key={m.id} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} onClick={() => onOpenDir(m.dir)} className="cursor-pointer">
                  <rect
                    x={r.x + 1}
                    y={r.y + 1}
                    width={Math.max(0, r.w - 2)}
                    height={Math.max(0, r.h - 2)}
                    fill={m.color}
                    fillOpacity={active ? 0.55 : 0.18}
                    stroke={m.color}
                    strokeOpacity={active ? 1 : 0.5}
                    strokeWidth={active ? 2 : 1}
                    rx={3}
                  />
                  {r.w > 78 && r.h > 34 && (
                    <>
                      <text x={r.x + 8} y={r.y + 20} fill="#e2e8f0" fontSize={13} fontFamily="Space Grotesk, sans-serif" fontWeight={700}>
                        {m.dir}
                      </text>
                      <text x={r.x + 8} y={r.y + 36} fill={m.color} fontSize={11} fontFamily="JetBrains Mono, monospace">
                        {m.dataVolumeTB} TB
                      </text>
                    </>
                  )}
                  {r.w > 120 && r.h > 60 && (
                    <text x={r.x + 8} y={r.y + 52} fill="rgba(148,163,184,0.9)" fontSize={9} fontFamily="JetBrains Mono, monospace">
                      {(m.dataVolumeTB * 4000).toLocaleString("tr-TR")} FITS dosya
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-slate-500">
            Alan = görevin listedeki veri hacmi. Kararlı bir squarified treemap ile yerleştirildi; dosya sayıları tipik
            bir gözlem başına ~4000 FITS varsayımıyla tahmin edilmiştir.
          </p>
        </div>

        {/* veri türü dağılımı */}
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-3 font-display text-sm font-semibold text-slate-200">VERİ TÜRLERİ (tahmini)</h3>
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 42 42" className="h-28 w-28 shrink-0 -rotate-90">
                {(() => {
                  let acc = 0;
                  return TYPE_SPLIT.map((s) => {
                    const dash = s.pct * 100;
                    const el = (
                      <circle
                        key={s.label}
                        cx={21}
                        cy={21}
                        r={15.9}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={6}
                        strokeDasharray={`${dash} ${100 - dash}`}
                        strokeDashoffset={-acc}
                        className="transition-all duration-700"
                      />
                    );
                    acc += dash;
                    return el;
                  });
                })()}
                <circle cx={21} cy={21} r={11} fill="#0a101d" />
              </svg>
              <ul className="flex-1 space-y-1.5">
                {TYPE_SPLIT.map((s) => (
                  <li key={s.label} className="flex items-center gap-2 font-mono text-[10px] text-slate-300">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                    <span className="truncate">{s.label}</span>
                    <span className="ml-auto text-slate-500">{Math.round(s.pct * total * 10) / 10} TB</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 font-display text-sm font-semibold text-slate-200">EŞDEĞERLER</h3>
            <div className="grid grid-cols-2 gap-2">
              {equivalents.map((e) => {
                const Icon = e.icon;
                return (
                  <div key={e.label} className="rounded border border-slate-800 bg-slate-900/50 p-2.5">
                    <Icon className="h-4 w-4 text-slate-500" />
                    <div className="mt-1 font-display text-lg font-bold text-slate-100">{e.value}</div>
                    <div className="font-mono text-[9px] text-slate-500">{e.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* bant genişliği simülatörü */}
      <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
            <Gauge className="h-4 w-4 text-emerald-400" /> İNDİRME SİMÜLATÖRÜ — {total.toFixed(1)} TB
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {LINKS.map((l) => (
              <button
                key={l.mbps}
                onClick={() => {
                  setMbps(l.mbps);
                  setProgress(0);
                }}
                className={`rounded border px-2.5 py-1 font-mono text-[10px] transition-colors ${
                  mbps === l.mbps ? "border-emerald-500/60 bg-emerald-500/10 text-emerald-200" : "border-slate-700 text-slate-400 hover:text-slate-200"
                }`}
              >
                {l.name}
              </button>
            ))}
          </div>
          <button
            onClick={() => setRunning((r) => !r)}
            className="ml-auto rounded border border-slate-700 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
          >
            {running ? "durdur" : "devam"}
          </button>
          <button
            onClick={() => {
              setProgress(0);
              setRunning(true);
            }}
            className="rounded border border-slate-700 px-2.5 py-1 font-mono text-[10px] text-slate-300 hover:bg-slate-800"
          >
            sıfırla
          </button>
        </div>

        <div className="relative h-9 overflow-hidden rounded border border-slate-700 bg-[#05080f]">
          <div
            className="absolute inset-y-0 left-0 transition-[width] duration-200"
            style={{
              width: `${progress * 100}%`,
              background: "linear-gradient(90deg, rgba(34,211,238,0.35), rgba(52,211,153,0.45))",
            }}
          />
          <div className="absolute inset-0 flex items-center justify-between px-3 font-mono text-[11px]">
            <span className="text-slate-200">
              {(progress * total).toFixed(2)} / {total.toFixed(1)} TB · %{(progress * 100).toFixed(1)}
            </span>
            <span className="text-slate-300">
              {mbps >= 1000 ? `${mbps / 1000} Gb/s` : `${mbps} Mb/s`} · kalan {(total * (1 - progress)).toFixed(1)} TB ·{" "}
              <span className="text-cyan-300">ETA {fmtDuration(eta * (1 - progress))}</span> ·{" "}
              <span className="text-slate-500">sim ×{accel >= 1000 ? `${(accel / 1000).toFixed(1)}k` : accel.toFixed(0)}</span>
            </span>
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {LINKS.map((l) => (
            <div key={l.mbps} className={`rounded border p-2.5 font-mono text-[10px] ${mbps === l.mbps ? "border-emerald-500/50 bg-emerald-500/5" : "border-slate-800 bg-slate-900/40"}`}>
              <div className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: l.color }} />
                {l.name}
              </div>
              <div className="mt-1 text-slate-500">{fmtDuration(totalBytes / ((l.mbps * 1e6) / 8))}</div>
              <div className="text-slate-600">{((l.mbps * 1e6) / 8 / 1e9).toFixed(2)} GB/s</div>
            </div>
          ))}
        </div>
      </div>

      {/* disk ızgarası + büyüme */}
      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-200">HER KARO = 250 GB</h3>
            <span className="font-mono text-[10px] text-slate-500">{tiles.length} karo · {total.toFixed(1)} TB</span>
          </div>
          <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(15px, 1fr))" }}>
            {tiles.map((t, i) => (
              <span
                key={i}
                title={`${t.dir} · ${t.tb} TB (toplam)`}
                className="h-4 w-4 rounded-[2px] transition-all duration-500 hover:scale-150"
                style={{ backgroundColor: t.color, opacity: 0.75, transitionDelay: `${Math.min(900, i * 4)}ms` }}
              />
            ))}
          </div>
          <p className="mt-3 font-mono text-[10px] text-slate-500">
            Bir görevin tüm verisi ≈ 2500 blu-ray; Fermi tek başına {Math.round((MISSIONS[0].dataVolumeTB * 1000) / 4.7).toLocaleString("tr-TR")} DVD eder.
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-200">ARŞİV BÜYÜMESİ (kümülatif)</h3>
            <span className="font-mono text-[10px] text-slate-500">1990 → 2027</span>
          </div>
          <canvas ref={growthRef} className="h-52 w-full" />
          <p className="mt-2 font-mono text-[10px] leading-relaxed text-slate-500">
            Dikey çizgiler görev fırlatmalarını işaret eder; her görevin hacmi gözlem ömrü boyunca doğrusal olarak birikir
            (basitleştirilmiş model).
          </p>
        </div>
      </div>

      {/* görev tablosu */}
      <div className="rounded-lg border border-slate-800 bg-[#0a101d]">
        <div className="border-b border-slate-800 px-4 py-2.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
          Görev bazında hacim dökümü
        </div>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-[11px]">
            <thead>
              <tr className="border-b border-slate-800 text-slate-500">
                {["Dizin", "Hacim", "Pay", "Tahmini dosya", "Gözlem", "Ort. gözlem başına", ""].map((h) => (
                  <th key={h} className="px-3 py-2 text-left font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((m) => {
                const pct = (m.dataVolumeTB / total) * 100;
                const files = Math.round(m.dataVolumeTB * 4000);
                const per = m.observations > 0 ? (m.dataVolumeTB * 1024) / m.observations : 0;
                return (
                  <tr key={m.id} className="border-b border-slate-800/50 text-slate-300 hover:bg-slate-800/40">
                    <td className="px-3 py-1.5">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.color }} />
                        <button onClick={() => onOpenDir(m.dir)} className="text-amber-300 hover:underline">/{m.dir}</button>
                      </span>
                    </td>
                    <td className="px-3 py-1.5">{m.dataVolumeTB} TB</td>
                    <td className="px-3 py-1.5">
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 w-24 rounded bg-slate-800">
                          <span className="block h-full rounded" style={{ width: `${pct}%`, backgroundColor: m.color }} />
                        </span>
                        <span className="text-slate-500">{pct.toFixed(1)}%</span>
                      </span>
                    </td>
                    <td className="px-3 py-1.5">{files.toLocaleString("tr-TR")}</td>
                    <td className="px-3 py-1.5">{m.observations > 0 ? m.observations.toLocaleString("tr-TR") : "—"}</td>
                    <td className="px-3 py-1.5">{per > 0 ? `${per.toFixed(1)} GB` : "—"}</td>
                    <td className="px-3 py-1.5">
                      <a href={`https://heasarc.gsfc.nasa.gov/FTP/${m.dir}/`} target="_blank" rel="noreferrer" className="text-cyan-400 hover:text-cyan-300">↗</a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
