// Generator starzenia — wiek w dniu gry, przedziały wieku (klucz pamięci portretów), droga życia (junior → zawodnik → trener/sztab),
// wiek w dawnej epoce (portret historyczny w muzeum / legendach).
import type { RolaOsoby } from "../dna";

export type DataGry = { rok: number; miesiac?: number; dzien?: number } | Date | string;

function rozbierz(d: DataGry): { rok: number; miesiac: number; dzien: number } {
  if (d instanceof Date) return { rok: d.getFullYear(), miesiac: d.getMonth() + 1, dzien: d.getDate() };
  if (typeof d === "string") {
    const m = d.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); if (m) return { rok: +m[3], miesiac: +m[2], dzien: +m[1] };
    const i = d.match(/^(\d{4})-(\d{2})-(\d{2})/); if (i) return { rok: +i[1], miesiac: +i[2], dzien: +i[3] };
    const r = d.match(/(\d{4})/); return { rok: r ? +r[1] : 2000, miesiac: 7, dzien: 1 };
  }
  return { rok: d.rok, miesiac: d.miesiac ?? 7, dzien: d.dzien ?? 1 };
}

/** Wiek (pełne lata) w danym dniu gry z daty urodzenia „DD.MM.RRRR”, „RRRR-MM-DD” albo roku urodzenia. */
export function wiekWDniu(urodzenie: string | number | undefined, dzien: DataGry): number | undefined {
  if (urodzenie == null || urodzenie === "") return undefined;
  const u = typeof urodzenie === "number" ? { rok: urodzenie, miesiac: 7, dzien: 1 } : rozbierz(urodzenie);
  const d = rozbierz(dzien);
  return d.rok - u.rok - (d.miesiac < u.miesiac || (d.miesiac === u.miesiac && d.dzien < u.dzien) ? 1 : 0);
}

/** Przedział wieku do kluczy pamięci (portrety, tekstury): pełne lata — odświeżenie po urodzinach / nowym sezonie, nie co dzień. */
export function przedzialWieku(wiek: number | undefined): number { return wiek == null ? -1 : Math.floor(wiek + 1e-6); }

const SPORTOWE = new Set<RolaOsoby>(["zawodnik", "bramkarz", "junior", "trener", "sztab"]);

/** Rola osoby na danym etapie życia: sportowa droga junior (do 18) → zawodnik (do końca kariery) → trener/sztab; inne role bez zmian. */
export function rolaWZyciu(wiek: number, rolaDorosla: RolaOsoby, koniecKariery = 34): RolaOsoby {
  if (!SPORTOWE.has(rolaDorosla)) return rolaDorosla;
  if (wiek < 19) return "junior";
  if (wiek <= koniecKariery || rolaDorosla === "zawodnik" || rolaDorosla === "bramkarz") return rolaDorosla === "bramkarz" ? "bramkarz" : "zawodnik";
  return rolaDorosla;
}

/** Wiek osoby w dawnym roku (portret historyczny: legenda w muzeum z epoki), ograniczony do 14 lat. */
export function wiekWEpoce(wiekTeraz: number, rokTeraz: number, rokEpoki: number): number { return Math.max(14, wiekTeraz - Math.max(0, rokTeraz - rokEpoki)); }

/** Osoba (portret) w wieku z dawnej epoki — ta sama osoba (DNA), tylko młodsza. */
export function osobaWEpoce<T extends { wiek?: number; rola?: RolaOsoby }>(o: T, rokTeraz: number, rokEpoki: number, rolaWtedy?: RolaOsoby): T {
  if (o.wiek == null) return o;
  const w = wiekWEpoce(o.wiek, rokTeraz, rokEpoki);
  return { ...o, wiek: w, rola: rolaWtedy ?? (o.rola ? rolaWZyciu(w, o.rola) : o.rola) };
}
