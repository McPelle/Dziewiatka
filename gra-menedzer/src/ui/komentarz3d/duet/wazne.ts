// K5: hit kolejki z tabeli silnika. Bez przepisu (to decyzja redakcyjna transmisji, nie regulamin) — dlatego kryterium jest
// proste i sprawdzalne w danych gry: obie drużyny w czołówce tabeli tej samej ligi po co najmniej 5 kolejkach.
// Komentarz mówi wtedy tylko to, co wynika z kryterium („obie drużyny w czołówce tabeli”), bez liczb spoza silnika.
export interface WierszHitu { klubId: string; m: number }

/** Liczba miejsc „czołówki” tabeli (z 16–18 drużyn ligi: czwórka; w małych ligach mniej). */
export const czolowka = (druzyn: number) => Math.max(2, Math.min(4, Math.floor(druzyn / 4)));

/** Czy mecz to hit kolejki: oba kluby w czołówce tabeli (wiersze w kolejności tabeli) i rozegrane co najmniej 5 kolejek. */
export function hitMeczu(wiersze: readonly WierszHitu[], dom: string, gosc: string): boolean {
  const n = czolowka(wiersze.length), top = wiersze.slice(0, n);
  const d = top.find((w) => w.klubId === dom), g = top.find((w) => w.klubId === gosc);
  return !!d && !!g && d.m >= 5 && g.m >= 5;
}
