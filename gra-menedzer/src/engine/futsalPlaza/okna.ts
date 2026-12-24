// H33 (sesja 3) — okna transferowe (rejestracyjne) w futsalu i w piłce plażowej; uprawnienie w Extranecie.
// Źródła: Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 9.3 — okno letnie od 1 lipca do ostatniego piątku przed rundą jesienną
// (do 16:00), okno zimowe — terminy ustala Zarząd Futsal Ekstraklasy sp. z o.o.; art. 9.6 — wnioski o uprawnienie wyłącznie przez Extranet.
// Uchwała Zarządu PZPN nr II/25 z 11.08.2025 (I i II liga futsalu) art. 10 ust. 1–3 (Extranet) i ust. 5–7: okno letnie od 1 lipca do piątku przed
// ogólnym terminem rozpoczęcia rundy jesiennej, okno zimowe od ostatniego meczu rundy jesiennej drużyny do piątku przed rundą wiosenną; zawodnicy
// łączący grę z piłką 11-osobową mogą być uprawnieni tylko w tych oknach. Uchwała Zarządu PZPN nr VII/104 z 30.07.2024, art. 4 — w sezonie
// najwyżej jeden klub drugiej dyscypliny (zmiana drużyny futsalu w trakcie sezonu niemożliwa — wypożyczeń w drugiej dyscyplinie nie ma; wypożyczenia zawodników
// z dyscypliną główną futsal — wypozyczeniaFP.ts, 2.1.22).
// Piłka plażowa 2026 (II/29 z 19.02.2026): listy zawodników najpóźniej 7 dni przed rozgrywkami (art. 5 ust. 5), w trakcie sezonu do 3 zawodników
// spoza klubu (art. 6 ust. 4) — w grze: dołączenie do drużyny plażowej najpóźniej 7 dni przed pierwszym zjazdem, później — od kolejnego zjazdu.
// MODEL GRY: okno zimowe Futsal Ekstraklasy — jak w I/II lidze (terminy Zarządu FE nieopublikowane); III liga ZPN — jak II liga (regulaminy ZPN);
// letnie turnieje — bez okien; runda jesienna = pierwsza połowa terminarza.
import type { LigaFP } from "./typy";

const piatekPrzed = (data: string) => { const [y, m, d] = data.split("-").map(Number); const x = new Date(y, m - 1, d - 1); while (x.getDay() !== 5) x.setDate(x.getDate() - 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const plus = (data: string, dni: number) => { const [y, m, d] = data.split("-").map(Number); const x = new Date(y, m - 1, d + dni); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
export interface OknoFP { nazwa: string; od: string; do: string }
/** Okna uprawnień ligi (sezon ligi L). */
export function oknaLigi(L: LigaFP): OknoFP[] {
  if (L.dysc === "plaza") return L.terminy.length ? [{ nazwa: "zgłoszenie przed sezonem (7 dni przed zjazdem)", od: `${L.sezon}-01-01`, do: plus(L.terminy[0], -7) }] : [];
  if (L.kod === "fLato") return [{ nazwa: "bez okien (turnieje)", od: `${L.sezon}-01-01`, do: `${L.sezon}-12-31` }];
  const pol = Math.ceil(L.terminy.length / 2); const start = L.terminy[0], ostJes = L.terminy[pol - 1], wiosna = L.terminy[pol];
  return [{ nazwa: "okno letnie", od: `${L.sezon}-07-01`, do: piatekPrzed(start) }, ...(wiosna ? [{ nazwa: "okno zimowe", od: ostJes, do: piatekPrzed(wiosna) }] : [])];
}
/** Od kiedy zawodnik, który składa wniosek w dniu `dzis`, jest uprawniony (Extranet): w otwartym oknie — od razu; poza oknem — od początku
 *  następnego okna (plaża: od kolejnego zjazdu po 7 dniach); brak kolejnego okna w sezonie — undefined. */
export function uprawnionyOd(L: LigaFP, dzis: string): string | undefined {
  const ok = oknaLigi(L);
  if (L.dysc === "plaza") { if (ok[0] && dzis <= ok[0].do) return dzis; const nast = L.terminy.find((t) => t >= plus(dzis, 7)); return nast; }
  if (ok.some((o) => dzis >= o.od && dzis <= o.do)) return dzis;
  return ok.find((o) => o.od > dzis)?.od;
}
export const oknoOtwarte = (L: LigaFP, dzis: string) => uprawnionyOd(L, dzis) === dzis;
