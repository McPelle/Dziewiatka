// Wikipedia / Wikidane — TYLKO gdy nie odpowiadają 429. Pierwsze 429 = wycofanie do końca przebiegu (rdzen/siec.ts),
// brak danych zgłaszany w raporcie; niczego nie obchodzimy. Ścieżki zgodne z robots.txt: /wiki/<tytuł>?action=raw
// (wikitekst) i /wiki/Special:EntityData/<Q>.json — bez /w/api.php (zakazane w robots.txt dla ogólnych klientów).
import { pobierz } from "../rdzen/siec";
import type { FaktTrenera } from "../rdzen/typy";

export async function wikitekst(tytul: string, jezyk = "pl"): Promise<{ tekst?: string; blokada?: string; url: string }> {
  const url = `https://${jezyk}.wikipedia.org/wiki/${encodeURIComponent(tytul.replace(/ /g, "_"))}?action=raw`;
  const r = await pobierz(url, { ttlGodz: 72 });
  if (!r.ok) return { blokada: r.blokada ?? `HTTP ${r.status}`, url };
  return { tekst: r.tekst, url };
}

const czysc = (s: string) => s.replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1").replace(/\{\{[^{}]*\}\}/g, "").replace(/'''?/g, "").replace(/<[^>]+>/g, "").trim();

/** Sztab szkoleniowy z artykułu klubu (sekcja „Sztab szkoleniowy”/„Sztab trenerski”): wiersze tabeli „funkcja | osoba”. */
export async function sztabWiki(tytul: string, klubGry: string): Promise<{ sztab: FaktTrenera[]; blokada?: string }> {
  const w = await wikitekst(tytul);
  if (!w.tekst) return { sztab: [], blokada: w.blokada };
  const i = w.tekst.search(/==+\s*Sztab (szkoleniowy|trenerski)\s*==+/i);
  if (i < 0) return { sztab: [] };
  const sekcja = w.tekst.slice(i, w.tekst.indexOf("\n==", i + 10) > 0 ? w.tekst.indexOf("\n==", i + 10) : undefined);
  const ROLE: [RegExp, FaktTrenera["rola"]][] = [[/asystent|drugi trener/i, "asystent"], [/bramkarzy/i, "trener bramkarzy"], [/przygotowania|motoryczn/i, "trener przygotowania"], [/analityk|analiz/i, "analityk"], [/kierownik/i, "kierownik"], [/lekarz/i, "lekarz"], [/fizjoterap/i, "fizjoterapeuta"], [/^\s*(pierwszy )?trener\b/i, "trener"]];
  const sztab: FaktTrenera[] = [];
  for (const wiersz of sekcja.split(/\n\|-/)) {
    const komorki = wiersz.split(/\n\||\|\|/).map(czysc).filter(Boolean);
    if (komorki.length < 2) continue;
    const rola = ROLE.find(([re]) => re.test(komorki[0]))?.[1];
    if (rola && /\p{Lu}\p{Ll}+ \p{Lu}/u.test(komorki[1])) sztab.push({ klub: klubGry, trener: komorki[1], rola, zrodlo: "wikipedia", url: w.url });
  }
  return { sztab };
}

/** Lista uczestników europejskich pucharów sezonu (en.wikipedia, „{{fbaicon|POL}} [[Klub]]”) — tylko polskie kluby. */
export async function polskieKlubyUefa(sezonEn: string): Promise<{ kluby: { klub: string; puchar: string }[]; blokada?: string; zrodla: string[] }> {
  const out: { klub: string; puchar: string }[] = [], zrodla: string[] = [];
  for (const [p, t] of [["LM", "UEFA Champions League"], ["LE", "UEFA Europa League"], ["LK", "UEFA Conference League"]]) {
    const w = await wikitekst(`${sezonEn} ${t}`, "en");
    if (!w.tekst) return { kluby: out, blokada: w.blokada, zrodla };
    zrodla.push(w.url);
    for (const m of w.tekst.matchAll(/fbaicon\|POL\}\}\s*\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)) if (!out.some((o) => o.klub === (m[2] ?? m[1]) && o.puchar === p)) out.push({ klub: m[2] ?? m[1], puchar: p });
  }
  return { kluby: out, zrodla };
}
