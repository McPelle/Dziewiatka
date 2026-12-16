// Szatnia (2.0.1) — cieszynki: katalog radości po golu (te same typy, które gra Mecz3D przez ui/three/realizm3d/cieszynki.ts:
// 0 radość w miejscu, 1 narożnik, 2 do ławki, 3 ślizg na kolanach, 4 herb, 5 ręce do trybun), firmowa cieszynka z DNA postaci
// (profilWygladu.zwyczaje.cieszynka) i cieszynki do odblokowania za dorobek (gole, staż, opaska). Wybraną zapisuje
// Zawodnik.cieszynka — mecz 3D czyta ją jako „firmową” (planCieszynki i tak dopasowuje radość do sytuacji meczu). Oba tryby.
import type { StanGry, Zawodnik } from "../types";
import { profilWygladu } from "../dna";
import { stazWKlubie, rolaKapitana } from "../kapitanowie";

export interface Cieszynka { id: number; nazwa: string; opis: string; warunek: string; odblokowana: boolean; firmowa: boolean; wybrana: boolean }

const KATALOG: { id: number; nazwa: string; opis: string; warunek: string; ok: (s: StanGry, z: Zawodnik) => boolean }[] = [
  { id: 0, nazwa: "Radość w miejscu", opis: "zaciśnięte pięści, okrzyk i koledzy w objęciach", warunek: "od początku", ok: () => true },
  { id: 1, nazwa: "Sprint do narożnika", opis: "bieg pod chorągiewkę i skok do kibiców", warunek: "od początku", ok: () => true },
  { id: 2, nazwa: "Do ławki rezerwowych", opis: "radość z rezerwowymi i sztabem — gol dla całej drużyny", warunek: "3 gole w karierze", ok: (_s, z) => (z.goleKariera ?? 0) >= 3 },
  { id: 3, nazwa: "Ślizg na kolanach", opis: "rozpęd i ślizg po murawie z rękami w górze", warunek: "10 goli w karierze", ok: (_s, z) => (z.goleKariera ?? 0) >= 10 },
  { id: 4, nazwa: "Pocałunek herbu", opis: "dłoń na herbie i pocałunek — dla kibiców klubu", warunek: "2 pełne sezony w klubie albo wychowanek", ok: (s, z) => stazWKlubie(s, z) >= 2 || (!!z.klubId && z.wychowanek === s.kluby[z.klubId]?.nazwa) },
  { id: 5, nazwa: "Ręce do trybun", opis: "rozłożone ramiona przed własną trybuną", warunek: "opaska kapitana albo 25 goli w karierze", ok: (s, z) => (z.goleKariera ?? 0) >= 25 || (!!z.klubId && rolaKapitana(s, z.klubId, z.id) === 0) },
];
export const NAZWA_CIESZYNKI = KATALOG.map((c) => c.nazwa);

/** Firmowa cieszynka z DNA postaci (ta sama, którą Mecz3D bierze ze stylu postaci). */
export const firmowaCieszynka = (z: Zawodnik): number => (profilWygladu((z.dna ?? 0) >>> 0, "zawodnik").zwyczaje.cieszynka % 6);

/** Cieszynka do meczu 3D: wybrana (jeśli wciąż odblokowana), inaczej firmowa z DNA. */
export function cieszynkaMeczu(s: StanGry, z: Zawodnik | undefined, domyslna?: number): number | undefined {
  if (!z) return domyslna;
  if (z.cieszynka != null && cieszynkiZawodnika(s, z.id).some((c) => c.id === z.cieszynka && c.odblokowana)) return z.cieszynka;
  return domyslna ?? firmowaCieszynka(z);
}

/** Katalog cieszynek zawodnika: odblokowane, firmowa, wybrana (selektor). */
export function cieszynkiZawodnika(s: StanGry, zid: string): Cieszynka[] {
  const z = s.zawodnicy[zid]; const firm = firmowaCieszynka(z);
  const wyb = z.cieszynka ?? firm;
  return KATALOG.map((c) => ({ id: c.id, nazwa: c.nazwa, opis: c.opis, warunek: c.id === firm ? "firmowa — od zawsze" : c.warunek, odblokowana: c.id === firm || c.ok(s, z), firmowa: c.id === firm, wybrana: c.id === wyb }));
}

/** Akcja: wybór cieszynki (tylko odblokowanej). Zwraca błąd albo null. */
export function wybierzCieszynke(s: StanGry, zid: string, id: number): string | null {
  const c = cieszynkiZawodnika(s, zid).find((x) => x.id === id);
  if (!c) return "Nie ma takiej cieszynki.";
  if (!c.odblokowana) return `Cieszynka „${c.nazwa}” jest jeszcze zablokowana (${c.warunek}).`;
  s.zawodnicy[zid].cieszynka = id;
  return null;
}
