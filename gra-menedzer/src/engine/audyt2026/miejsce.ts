// Audyt 2026 — nazwa miejscowości po przyimku: „w Krasiejowie”, „z Opola”, „do Nysy” zamiast „w Krasiejów”, „z Opole”.
// Odmiana tylko pewna (słownik + wzorce z generatorKibicow/tekst i generatorRozmow/odmiana); wzorce z ruchomym „e”/wymianą
// samogłoski (Ozimek → Ozimku, Myślibórz → Myśliborzu, Kozieł) odrzucamy — wtedy „w miejscowości Ozimek” (zawsze poprawne).
import { dopMiasta } from "../generatorKibicow/tekst";
import { wMiescie } from "../generatorRozmow/odmiana";
import { zZe } from "../odmiana";

const NIEPEWNE = /([^aeiouyąęó]ek|ór[zż]|ół|ój|ąb|ęb|ieł|ień)$/;

/** Miejscownik z przyimkiem: „w Krakowie”, „we Wrocławiu”, „w miejscowości Ozimek”. */
export function wMiejscowosci(m: string): string {
  const w = NIEPEWNE.test(m) ? null : wMiescie(m);
  return w ?? `w miejscowości ${m}`;
}
/** Dopełniacz z przyimkiem „z/ze”: „z Opola”, „ze Szczecina”, „z miejscowości Brzeg”. */
export function zMiejscowosci(m: string): string {
  const d = NIEPEWNE.test(m) ? null : dopMiasta(m);
  return d ? zZe(d) : `z miejscowości ${m}`;
}
/** Dopełniacz z przyimkiem „do”: „do Nysy”, „do miejscowości Brzeg”. */
export function doMiejscowosci(m: string): string {
  const d = NIEPEWNE.test(m) ? null : dopMiasta(m);
  return d ? `do ${d}` : `do miejscowości ${m}`;
}
/** Sam dopełniacz albo null (do konstrukcji „mieszkańcy Opola”). */
export function dopMiejscowosci(m: string): string | null {
  return NIEPEWNE.test(m) ? null : dopMiasta(m);
}
