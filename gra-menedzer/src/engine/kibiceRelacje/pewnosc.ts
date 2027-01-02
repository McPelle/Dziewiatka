// OD58a: zgody, układy, kosy i flagi bez drugiego źródła nie udają pewnych. Zasady gry (wsparcie, ryzyko, frekwencja) się nie zmieniają — zmienia się tylko to, co czyta gracz.
// Relacja zawarta albo zerwana w samej grze jest pewna: wydarzyła się na oczach gracza.
import { FLAGI_PEWNE, PARY_PEWNE } from "../../data/relacjePewne";
import type { StanGry } from "../types";
import { druzynaKibicow, nazwaPierwszejDruzyny } from "./druzyna";
import { relacjaKlubow } from "./siec";

const klucz = (a: string, b: string) => (a < b ? `${a}\n${b}` : `${b}\n${a}`);
let _p: Set<string> | null = null, _f: Set<string> | null = null;
/** Para klubów potwierdzona w danych (rezerwy jak pierwsza drużyna). */
export const paraPewna = (a: string, b: string): boolean => (_p ??= new Set(PARY_PEWNE.map(([x, y]) => klucz(x, y)))).has(klucz(nazwaPierwszejDruzyny(a), nazwaPierwszejDruzyny(b)));
export const flagaPewna = (klub: string, napis: string): boolean => (_f ??= new Set(FLAGI_PEWNE.map(([x, y]) => `${x}\n${y}`))).has(`${nazwaPierwszejDruzyny(klub)}\n${napis}`);
/** Zmieniona w grze? (szukane po nazwach, ostatni wpis rozstrzyga tak samo jak w siec.ts) */
const zGry = (s: StanGry | null, a: string, b: string): boolean => !!s?.relacjeDyn?.some((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
/** Lista klubów z relacją rozdzielona na potwierdzone i resztę; kolejność bez zmian. */
export function podzielPewne(s: StanGry | null, klub: string, lista: readonly string[]): { pewne: string[]; niepewne: string[] } {
  const k = nazwaPierwszejDruzyny(klub), pewne: string[] = [], niepewne: string[] = []; for (const x of lista) (paraPewna(k, x) || zGry(s, k, x) ? pewne : niepewne).push(x); return { pewne, niepewne };
}
/** Jeden wiersz dla gracza: potwierdzone, a po nich reszta z wyraźnym dopiskiem. */
export function opisPewnosci(s: StanGry | null, klub: string, lista: readonly string[]): string {
  const { pewne, niepewne } = podzielPewne(s, klub, lista); return [pewne.join(", "), niepewne.length ? `niepotwierdzone: ${niepewne.join(", ")}` : ""].filter(Boolean).join(" · ");
}
/** Dopisek do nazwy meczu (zgoda, układ, kosa, podwyższone ryzyko). Zwykłe derby miasta czy regionu dopisku nie potrzebują — to położenie, nie relacja kibiców. */
export function dopisekPary(s: StanGry, aId: string, bId: string, nazwa: string | null): string {
  if (!nazwa || /niepotwierdz/i.test(nazwa) || !/zgod|układ|przyja|kos[ay]|podwyższonego ryzyka|sympat|triad/i.test(nazwa)) return ""; const a0 = s.kluby[aId], b0 = s.kluby[bId]; if (!a0 || !b0) return "";
  return relacjaKlubow(s, aId, bId)?.dynamiczna || paraPewna(druzynaKibicow(s, a0).nazwa, druzynaKibicow(s, b0).nazwa) ? "" : " (niepotwierdzone)";
}
