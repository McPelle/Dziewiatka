// Przepisy meczowe UEFA w pucharach europejskich (Regulamin LM/LE/LK 2026/27; LE i LK mają te same artykuły meczowe).
// ŹRÓDŁA: REG_LM — art. 33 (kategorie stadionów), 45 (sektor gości ≥5%, bilet ≤ 50 €), 55 (23 zawodników w protokole),
// 56.02 (5 zmian w 3 przerwach, 6. w dogrywce), 63 (żółte kartki: progi i zerowanie), 21 (dogrywka/karne, bez goli na wyjeździe),
// 22 (finał na neutralnym stadionie), 4.01c (licencja UEFA), 6.01b (licencja trenera UEFA Pro); VAR — zrodla VAR;
// DYSCYPLINA — Regulamin Dyscyplinarny UEFA 2026, Aneks A (taryfikator kar za pirotechnikę i inne wykroczenia kibiców).
import type { Etap, Rozg } from "./typy";

export const ZASADY_MECZU = {
  wProtokole: 23,           // art. 55: maks. 23 zawodników (11 + 12 rezerwowych)
  rezerwowi: 12,
  zmiany: 5, przerwyNaZmiany: 3, // art. 56.02
  zmianaDogrywki: 1,        // szósta zmiana tylko w dogrywce (dodatkowa przerwa przed dogrywką i w jej przerwie)
  dogrywka: 30, karne: true, goleNaWyjezdzie: false, // art. 21 — reguła goli wyjazdowych zniesiona od 2021/22
  sektorGosci: 0.05,        // art. 45: ≥5% pojemności dla kibiców gości
  maksBiletGosci: 50,       // € — art. 45
} as const;

/** VAR: LM — wszystkie rundy (od I rundy eliminacji), LE — od I rundy eliminacji, LK — od rundy play-off (źródło: VAR). */
export function varWMeczu(r: Rozg, e: Etap): boolean {
  if (r !== "LK") return true;
  return !["Q1", "Q2M", "Q2L", "Q3M", "Q3L"].includes(e);
}

/** Minimalna kategoria stadionu UEFA (art. 33): I i II runda el. — kat. 2, III runda — kat. 3, od play-off — kat. 4. */
export function wymaganaKategoria(e: Etap): 2 | 3 | 4 {
  return e === "Q1" || e === "Q2M" || e === "Q2L" ? 2 : e === "Q3M" || e === "Q3L" ? 3 : 4;
}
/** Kategoria stadionu z pojemności (minimum miejsc siedzących wg kategorii: 4 — 8000, 3 — 4500, 2 — 1500, 1 — 200). */
export function kategoriaStadionu(pojemnosc: number, oswietlenie = true): 0 | 1 | 2 | 3 | 4 {
  if (!oswietlenie) return pojemnosc >= 200 ? 1 : 0;
  return pojemnosc >= 8000 ? 4 : pojemnosc >= 4500 ? 3 : pojemnosc >= 1500 ? 2 : pojemnosc >= 200 ? 1 : 0;
}
export const MIN_MIEJSC: Record<1 | 2 | 3 | 4, number> = { 1: 200, 2: 1500, 3: 4500, 4: 8000 };

/** Żółte kartki (art. 63). `przed` — mecze przed fazą ligową (eliminacje); zwraca, czy ta kartka oznacza pauzę. */
export function pauzaZaZolta(liczba: number, fazaLigowaLubDalej: boolean): boolean {
  if (!fazaLigowaLubDalej) return liczba >= 3 && liczba % 2 === 1; // eliminacje: 3., 5., 7.…
  return liczba >= 4 && liczba % 2 === 0;                           // od fazy ligowej: 4., 6., 8.…
}
/** Zerowanie żółtych kartek: po rundzie play-off eliminacji (przed fazą ligową) i po ćwierćfinałach (art. 63.03). */
export const ZEROWANIE_PO: Etap[] = ["POM", "POL", "QF"];

/** Kary UEFA za pirotechnikę i zachowanie kibiców (Aneks A Regulaminu Dyscyplinarnego 2026) — w €. */
export const KARY_KIBICOW = {
  odpalenie: 500,           // za każdą odpaloną racę/świecę dymną (2. przewinienie +50%)
  rzutLM: 3000, rzutLE: 1500, rzutLK: 1000, // za każdy rzucony przedmiot pirotechniczny
  wtargniecie: 15000,
  zablokowaneSchody: 2000,
} as const;
export function karaPirotechnika(r: Rozg, odpalone: number, rzucone: number, recydywa: boolean): number {
  const rzut = r === "LM" ? KARY_KIBICOW.rzutLM : r === "LE" ? KARY_KIBICOW.rzutLE : KARY_KIBICOW.rzutLK;
  return Math.round((odpalone * KARY_KIBICOW.odpalenie + rzucone * rzut) * (recydywa ? 1.5 : 1));
}

/** Liczba zmian i ławka w meczu UEFA (do zasadyZmian w meczNaZywo). */
export function zasadyZmianUefa(): { limit: number; okna: number; lawka: number } { return { limit: ZASADY_MECZU.zmiany, okna: ZASADY_MECZU.przerwyNaZmiany, lawka: ZASADY_MECZU.rezerwowi }; }

/** Tekst przepisów do UI / zapowiedzi meczu. */
export function opisPrzepisow(r: Rozg, e: Etap, dwumecz: boolean): string[] {
  const out = [
    `Protokół: maks. ${ZASADY_MECZU.wProtokole} zawodników (11 + ${ZASADY_MECZU.rezerwowi} rezerwowych), ${ZASADY_MECZU.zmiany} zmian w ${ZASADY_MECZU.przerwyNaZmiany} przerwach (+1 w dogrywce).`,
    dwumecz ? "Dwumecz: o awansie decyduje suma bramek; przy remisie dogrywka 2×15 min, potem rzuty karne (bez goli na wyjeździe)." : e === "F" ? "Finał: jeden mecz na neutralnym stadionie; przy remisie dogrywka i rzuty karne." : "Faza ligowa: 3 pkt za zwycięstwo, 1 za remis.",
    `VAR: ${varWMeczu(r, e) ? "tak" : "nie (LK — od rundy play-off)"} · stadion min. kategorii ${wymaganaKategoria(e)} UEFA · sektor gości ≥ 5% pojemności.`,
    e === "LP" || ["KPO", "R16", "QF", "SF", "F"].includes(e) ? "Żółte kartki: pauza po 4., 6., 8.… kartce; zerowanie po ćwierćfinałach." : "Żółte kartki: pauza po 3., 5.… kartce; zerowanie przed fazą ligową.",
  ];
  return out;
}
