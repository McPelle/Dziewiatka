// Punkt 41: premie wypłacone za mecz — zapis w raporcie meczu (Wynik.premie), z miejsc, w których premie naprawdę schodzą
// z kasy klubu gracza (bez drugiego liczenia): premia za gola wg szczebla (mecz.ts), premie z umowy za gole i występy
// (sezon.rozliczPremieKontraktowe), premie za punkty z zapisów umowy (kontrakty/zapisy.premiePunktoweKolejki), premia za
// zwycięstwo w klasach A–C (realia.tydzienRealiow2). Okno zbierania: kolejka ligi gracza (zagrajKolejke) i jego mecz zaległy.
// Ekran po meczu (ui/mecz/Relacja — menedżer; kariera zawodnika — tylko jego własne pozycje) czyta Wynik.premie.
import type { PremiaMeczu, StanGry, Wynik } from "../types";

let zbior: PremiaMeczu[] | null = null;

/** Zapis wypłaconej premii — tylko klub gracza i tylko w otwartym oknie zbierania (poza nim nic nie robi). */
export function notujPremie(s: StanGry, klubId: string, za: PremiaMeczu["za"], kwota: number, id?: string, ile = 1): void {
  if (!zbior || klubId !== s.mojKlub || !(kwota > 0)) return;
  const p = zbior.find((x) => x.za === za && x.id === id);
  if (p) { p.ile += ile; p.kwota += kwota; } else zbior.push(id ? { id, za, ile, kwota } : { za, ile, kwota });
}

/** Otwiera okno zbierania; zwraca funkcję, która je zamyka i oddaje zebrane premie (okna mogą się zagnieżdżać). */
export function zbierajPremieMeczu(): () => PremiaMeczu[] {
  const poprzedni = zbior; const moj: PremiaMeczu[] = []; zbior = moj;
  return () => { zbior = poprzedni; return moj; };
}

/** Wpisuje premie do raportu meczu (puste — bez pola, jak Wynik.kara). */
export function zapiszPremieMeczu(w: Wynik | undefined, premie: PremiaMeczu[]): void {
  if (w && premie.length) w.premie = premie;
}

/** Suma premii meczu (opcjonalnie tylko jednego zawodnika — kariera zawodnika). */
export const sumaPremiiMeczu = (w: Pick<Wynik, "premie">, id?: string): number =>
  (w.premie ?? []).filter((p) => id == null || p.id === id).reduce((a, p) => a + p.kwota, 0);

export const OPIS_PREMII: Record<PremiaMeczu["za"], string> = {
  golSzczebla: "za gola (stawka szczebla)", gol: "za gola (umowa)", wystep: "za występ (umowa)",
  punkty: "za punkty (zapis umowy)", zwyciestwo: "za zwycięstwo — premia drużyny",
};
