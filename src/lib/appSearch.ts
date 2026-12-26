// Full-app local search across tab labels, dictionary keys and curated docs.
import { translations } from "./i18n";
import { DOC_INDEX } from "./docsIndex";
import { GLOSSARY } from "./glossary";

export interface SearchHit {
  kind: "tab" | "key" | "doc" | "term";
  title: string;
  detail: string;
  target?: string;
  url?: string;
}

export function searchApp(q: string, tabs: { id: string }[], lang: "tr" | "en"): SearchHit[] {
  const s = q.trim().toLowerCase();
  if (s.length < 2) return [];
  const hits: SearchHit[] = [];
  for (const t of tabs) {
    const label = translations[lang][`tab.${t.id}`] ?? t.id;
    const sub = translations[lang][`prov.${t.id}`] ?? "";
    if (label.toLowerCase().includes(s) || t.id.includes(s) || sub.toLowerCase().includes(s)) {
      hits.push({ kind: "tab", title: label, detail: t.id, target: t.id });
    }
  }
  for (const [k, v] of Object.entries(translations[lang])) {
    if (hits.length >= 60) break;
    if (v.toLowerCase().includes(s) && k.toLowerCase().includes(s) === false && !k.startsWith("tab.")) {
      hits.push({ kind: "key", title: v.slice(0, 90), detail: k });
    }
  }
  for (const d of DOC_INDEX) {
    if ((d.title[0] + d.title[1] + d.topic + d.org).toLowerCase().includes(s)) {
      hits.push({ kind: "doc", title: d.title[lang === "tr" ? 0 : 1], detail: d.org, url: d.url });
    }
  }
  for (const g of GLOSSARY) {
    if ((g.term[0] + g.term[1] + g.def[0] + g.def[1]).toLowerCase().includes(s)) {
      hits.push({ kind: "term", title: g.term[lang === "tr" ? 0 : 1], detail: g.unit ?? "" });
    }
  }
  return hits.slice(0, 60);
}
