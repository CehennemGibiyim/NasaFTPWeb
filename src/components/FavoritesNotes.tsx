import { useRef, useState } from "react";
import { Bookmark, Download, FileJson, Star, Trash2, Upload } from "lucide-react";
import { CAT_MAP, SKY_SOURCES } from "../data/skyCatalog";
import { exportProfile, importProfile, type UserProfile } from "../lib/storage";
import { DataBadge, PanelTitle } from "./ui/Bits";

export default function FavoritesNotes({
  profile,
  onToggleFavorite,
  onSetNote,
  onImport,
  onDeleteQuery,
  onShowOnMap,
}: {
  profile: UserProfile;
  onToggleFavorite: (id: string) => void;
  onSetNote: (id: string, text: string) => void;
  onImport: (p: UserProfile) => void;
  onDeleteQuery: (id: string) => void;
  onShowOnMap: (id: string, name: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string | null>(profile.favorites[0] ?? SKY_SOURCES[0].id);
  const fileRef = useRef<HTMLInputElement>(null);

  const list = SKY_SOURCES.filter((s) =>
    !filter.trim() || s.name.toLowerCase().includes(filter.toLowerCase()) || s.id.includes(filter.toLowerCase())
  );
  const noteSource = SKY_SOURCES.find((s) => s.id === selected) ?? SKY_SOURCES[0];
  const noted = Object.entries(profile.notes).filter(([, v]) => v.trim());

  return (
    <div className="space-y-4">
      <PanelTitle
        title="Favoriler, Notlar ve Profil"
        sub="Yıldızladığınız kaynaklar, kişisel gözlem notlarınız, kaydettiğiniz ADQL sorguları ve arayüz ayarlarınız yalnızca tarayıcınızın localStorage'ında saklanır."
        right={<DataBadge kind="model" detail="Yerel tarayıcı deposu · sunucuya hiçbir veri gönderilmez" />}
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-[#0a101d] p-3">
        <button
          onClick={() => exportProfile(profile)}
          className="inline-flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 font-mono text-[10.5px] text-cyan-300"
        >
          <Download className="h-3.5 w-3.5" /> JSON Dışa Aktar
        </button>
        <button
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 font-mono text-[10.5px] text-slate-300 hover:border-cyan-500/50"
        >
          <Upload className="h-3.5 w-3.5" /> JSON İçe Aktar
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              onImport(await importProfile(f));
            } catch {
              alert("Geçersiz profil JSON dosyası.");
            }
          }}
        />
        <span className="ml-auto flex items-center gap-3 font-mono text-[10px] text-slate-500">
          <span className="flex items-center gap-1"><Star className="h-3 w-3 text-amber-400" /> {profile.favorites.length} favori</span>
          <span className="flex items-center gap-1"><Bookmark className="h-3 w-3 text-cyan-400" /> {noted.length} not</span>
          <span className="flex items-center gap-1"><FileJson className="h-3 w-3 text-emerald-400" /> {profile.savedQueries.length} kayıtlı sorgu</span>
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <section className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <Star className="h-4 w-4 text-amber-400" /> Kaynak Kataloğu
            </h3>
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Kaynak ara…"
              className="input-dark !w-52 font-mono"
            />
          </div>
          <div className="mt-3 max-h-[420px] space-y-1 overflow-y-auto">
            {list.map((s) => {
              const fav = profile.favorites.includes(s.id);
              const hasNote = !!profile.notes[s.id]?.trim();
              return (
                <div
                  key={s.id}
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 font-mono text-[10.5px] ${
                    selected === s.id ? "border-cyan-500/50 bg-cyan-500/[0.07]" : "border-slate-800 bg-slate-900/40"
                  }`}
                >
                  <button onClick={() => onToggleFavorite(s.id)} title={fav ? "Favoriden çıkar" : "Favoriye ekle"}>
                    <Star className={`h-3.5 w-3.5 ${fav ? "fill-amber-400 text-amber-400" : "text-slate-600 hover:text-amber-300"}`} />
                  </button>
                  <button onClick={() => setSelected(s.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: CAT_MAP[s.cat].color }} />
                    <span className="truncate text-slate-200">{s.name}</span>
                    <span className="hidden text-slate-600 sm:inline">{s.cat.toUpperCase()}</span>
                    {hasNote && <span className="text-[9px] text-cyan-400">📝</span>}
                  </button>
                  <button onClick={() => onShowOnMap(s.id, s.name)} className="text-[9px] text-cyan-400 hover:underline">harita</button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="font-display text-sm font-semibold text-slate-200">Not: {noteSource.name}</h3>
            <p className="mt-1 font-mono text-[10px] text-slate-500">
              RA {noteSource.ra.toFixed(4)}° · Dec {noteSource.dec.toFixed(4)}° · {noteSource.instr}
            </p>
            <textarea
              value={profile.notes[noteSource.id] ?? ""}
              onChange={(e) => onSetNote(noteSource.id, e.target.value)}
              rows={7}
              placeholder="Bu kaynakla ilgili gözlem fikrinizi, indirilen FITS yollarını veya notlarınızı yazın…"
              className="input-dark mt-2 w-full resize-y text-[12px]"
            />
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0a101d] p-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-sm font-semibold text-slate-200">
              <Bookmark className="h-4 w-4 text-cyan-400" /> Kayıtlı ADQL Sorguları
            </h3>
            {profile.savedQueries.length ? (
              <div className="space-y-1.5">
                {profile.savedQueries.map((q) => (
                  <div key={q.id} className="flex items-center gap-2 rounded border border-slate-800 p-2 font-mono text-[10px]">
                    <span className="min-w-0 flex-1 truncate text-amber-300" title={q.query}>{q.label}</span>
                    <button onClick={() => onDeleteQuery(q.id)} title="Sorguyu sil">
                      <Trash2 className="h-3 w-3 shrink-0 text-slate-600 hover:text-rose-400" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="font-mono text-[10.5px] text-slate-500">Henüz sorgu kaydedilmedi. Canlı TAP sekmesinden ADQL sorgunuzu kaydedebilirsiniz.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
