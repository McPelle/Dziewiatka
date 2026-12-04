// Poprawki gracza — dzienny krok (wołany z dzien.ts → dalejDzien, obok negocjacji i rynku): zerwane przedłużenia,
// odpowiedzi na zaproszenia na sparingi, odpowiedzi klubów na prośby o testy, koniec testów zawodników z klubów,
// umowy sieci skautów. Każdy krok odporny na błąd (stan gry nie może się wywrócić przez poprawki).
import type { StanGry } from "../types";
import { dzienPrzedluzen } from "./przedluzenie";
import { dzienSieci } from "./siecSkautow";
import { dzienSparingow } from "./sparingi";
import { dzienProsbTesty, koniecTestowZKlubu } from "./testy";

export function dzienPoprawek(s: StanGry): void {
  if (!s.kluby?.[s.mojKlub]) return;
  for (const krok of [dzienPrzedluzen, dzienSparingow, dzienProsbTesty, koniecTestowZKlubu, dzienSieci]) {
    try { krok(s); } catch (e) { if (typeof console !== "undefined") console.warn("poprawkiGracza:", krok.name, e); }
  }
}
