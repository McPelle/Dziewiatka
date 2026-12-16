// JEDYNA logika wyboru klucza herbu dla klubu świata gry: Herb.tsx (listy, kreatory, tabele), sceny 3D, motyw, mapa,
// mecz na żywo, HerbKlubuNazwa (klub ze świata). Bez react-native i komponentów — działa w Node
// (scripts/herby-wyszukiwanie/tester.ts sprawdza nią każdy polski klub wszystkich województw).
// Kolejność (pierwszy klucz, który ma plik w HERBY):
//   1) rezerwy („X II Miasto”, „X Miasto II”, „II/KS…”) → herb pierwszej drużyny (po nazwie, także po normalizacji),
//   2) pole `herb` klubu (dane ligi),
//   3) herb obcy z pucharów (`obcy-…`),
//   4) nazwa klubu w mapach nazw: herbyNazwy (z oryginałami i województwami z generatora) + herbyZagraniczne/HERBY_DODATKOWE
//      (kluby klas A/B regionów) — dokładnie, a potem po normalizacji (wielkość liter, diakrytyki, interpunkcja).
//      Bez zgadywania po nazwie bez skrótu formy prawnej („KS Kamień” ≠ „KP Kamień” z innego województwa — tester to łapie).
//   5) klub obcy (klub-gość pucharów) → oryginał po nazwie i kraju.
import { HERBY } from "../data/herby";
import { HERBY_OBCE } from "../data/herbyObce";
import { HERB_PO_NAZWIE } from "../data/herbyNazwy";
import { HERBY_DODATKOWE } from "../data/herbyZagraniczne";
import { kluczHerbuKlubuObcego, zlozNazwe } from "./herbZNazwy";
import type { Klub } from "../engine/types";

const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
/** Nazwa pierwszej drużyny dla zespołu rezerw („Arka II Gdynia” → „Arka Gdynia”, „Cracovia II” → „Cracovia”). */
export function nazwaPierwszejDruzyny(nazwa: string): string | null {
  if (!REZERWA.test(nazwa)) return null;
  return nazwa.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim();
}

/** Wszystkie mapy „nazwa klubu → klucz herbu” w jednym miejscu (herbyNazwy ma pierwszeństwo — jak w herbZNazwy.ts). */
let _ix: { dokl: Map<string, string>; norm: Map<string, string> } | null = null;
function indeks() {
  if (_ix) return _ix;
  const dokl = new Map<string, string>(), norm = new Map<string, string>();
  const dodaj = (n: string, k: string) => {
    if (!HERBY[k]) return;
    if (!dokl.has(n)) dokl.set(n, k);
    const z = zlozNazwe(n); if (z && !norm.has(z)) norm.set(z, k);
  };
  for (const [n, k] of Object.entries(HERB_PO_NAZWIE)) dodaj(n, k);
  for (const [n, k] of Object.entries(HERBY_DODATKOWE)) dodaj(n, k);
  return (_ix = { dokl, norm });
}

/** Klucz herbu po samej nazwie klubu: dokładnie, a potem po normalizacji (wielkość liter, diakrytyki, interpunkcja). */
function kluczHerbuPoNazwie(nazwa: string): string | undefined {
  const ix = indeks();
  return ix.dokl.get(nazwa) ?? ix.norm.get(zlozNazwe(nazwa));
}

/** Klucz herbu klubu (patrz kolejność na górze pliku). `undefined` = brak oryginału w danych → emblemat gry w barwach klubu. */
export function kluczHerbu(klub: Pick<Klub, "nazwa" | "herb">): string | undefined {
  const pierwsza = nazwaPierwszejDruzyny(klub.nazwa);
  if (pierwsza) { const p = kluczHerbuPoNazwie(pierwsza); if (p) return p; }
  if (klub.herb && HERBY[klub.herb]) return klub.herb;
  if (klub.herb?.startsWith("obcy-") && HERBY_OBCE[klub.herb]) { HERBY[klub.herb] = HERBY_OBCE[klub.herb]; return klub.herb; } // klub-gość z pucharów (oryginalny herb obcy)
  const k = kluczHerbuPoNazwie(klub.nazwa);
  if (k) return k;
  // klub obcy w świecie gry (klub-gość pucharów) bez pola `herb` (stare zapisy, kluby bez herbu w danych) → oryginał po nazwie i kraju
  const o = kluczHerbuKlubuObcego(klub);
  if (o && !HERBY[o] && HERBY_OBCE[o]) HERBY[o] = HERBY_OBCE[o];
  return o && HERBY[o] ? o : undefined;
}
