// P112 (2.1.18): uprawnienia trenera — praca wyżej bez wymaganej licencji jest zablokowana, wyjątki ograniczone w czasie.
// Moduł bez importów (stałe i czyste funkcje) — używają go licencje.ts (kariera menedżera), karuzelaTrenerska (oferty dla
// trenera bez pracy, trenerzy tymczasowi AI) i koniecKariery/przejscie (były zawodnik obejmuje klub).
// Źródło (tylko w kodzie): PZPN, „System licencyjny dla klubów I ligi — sezon 2025/2026 i następne” (Podręcznik licencyjny):
//  • P.08 (kryterium A): trener pierwszego zespołu musi posiadać Licencję trenera UEFA PRO;
//  • P.09 (A): pierwszy asystent trenera pierwszego zespołu — ważna licencja co najmniej UEFA A;
//  • P.21 (B) „Obowiązek zastępstwa podczas sezonu licencyjnego”: gdy osoba pełniąca funkcję przestanie ją pełnić, klub w ciągu
//    maks. 10 dni powierza funkcję osobie z wymaganymi uprawnieniami (trener i asystent — zgłoszenie min. 24 h przed meczem);
//    przy chorobie/wypadku przejściowe powierzenie funkcji nowej osobie do 60 dni, ale w przypadku trenera pierwszego zespołu
//    nie dłużej niż 30 dni — i trenera pierwszego zespołu może zastępować jedynie pierwszy asystent.
// Ten sam podręcznik dla Ekstraklasy, II i III ligi nie został przeczytany — tam zostają dotychczasowe zasady gry (model:
// zgoda warunkowa, kary co 4 kolejki). Uchwały PZPN o licencjach trenerskich z wyjątkiem „trener w trakcie kursu” nie
// znaleziono — prowadzenie warunkowe w trakcie kursu na niższych szczeblach to MODEL GRY (licencje.ts), nie przepis.

export const ZRODLO_UPRAWNIEN = "PZPN — Podręcznik licencyjny dla klubów I ligi 2025/26 i następne: P.08, P.09, P.21";
/** P.21 ust. 1 — termin na powierzenie funkcji osobie z uprawnieniami (dni). */
export const TERMIN_ZASTEPSTWA_DNI = 10;
/** P.21 ust. 2 — przejściowe powierzenie funkcji trenera pierwszego zespołu (choroba, wypadek): najwyżej 30 dni. */
export const TYMCZASOWY_TRENER_DNI = 30;
/** P.21 ust. 2 — pozostałe funkcje personelu: najwyżej 60 dni. */
export const TYMCZASOWY_PERSONEL_DNI = 60;
/** P.09 — pierwszy asystent trenera pierwszego zespołu w I lidze: co najmniej UEFA A. */
export const ASYSTENT_I_LIGA = "A" as const;
/** Szczebel, dla którego zasady P.21 są sprawdzone w źródle (I liga = poziom 2). */
export const SZCZEBEL_P21 = 2;
/** Kolejki ≈ dni (mecz co tydzień) — do przeliczenia terminu na kolejki w karuzeli trenerów AI. */
export const kolejkiZDni = (dni: number) => Math.max(1, Math.round(dni / 7));

const RANGA: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
/** Czy licencja `ma` wystarcza na wymóg `wym`. */
export const wystarcza = (ma: string | undefined, wym: string) => (RANGA[ma ?? "C"] ?? 0) >= (RANGA[wym] ?? 0);

/** Stan terminu P.21 dla trenera bez wymaganej licencji w I lidze: dni od utraty zgodności, czy termin minął. */
export function terminP21(odDnia: number, dzis: number): { minelo: number; zostalo: number; poTerminie: boolean } {
  const minelo = Math.max(0, dzis - odDnia);
  return { minelo, zostalo: Math.max(0, TERMIN_ZASTEPSTWA_DNI - minelo), poTerminie: minelo >= TERMIN_ZASTEPSTWA_DNI };
}
