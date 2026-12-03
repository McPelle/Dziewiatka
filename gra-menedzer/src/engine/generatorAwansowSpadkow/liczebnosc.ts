// Liczebność grup wg regulaminów 2026/27 — generator awansów i spadków.
// Regulaminy PZPN i wojewódzkich ZPN ustalają liczbę drużyn w grupie na sezon (Ekstraklasa, 1., 2. Liga — 18; 3. Liga — 4×18;
// IV liga, V liga, okręgówki — wg regulaminu ZPN: „spada tyle drużyn, aby liga liczyła N”; klasy A/B/C — liczba grup i drużyn
// ustalona przez wydział gier na sezon). Gra trzyma więc liczebność KAŻDEJ grupy stałą: rozmiar grupy z danych 2026/27 (pierwszy
// sezon kariery, s.rozmiaryStart), ograniczony limitem ZPN (liczebnoscGrupZpn.ts). Luki po wycofaniach uzupełniają kolejne
// drużyny ligi niżej / nowe zgłoszenia (PZPN XII/183), nadmiar w najniższej klasie przechodzi do innej grupy podokręgu.
import { maksGrupyZpn } from "../liczebnoscGrupZpn";

/** Stała liczebność grup (true) — wcześniej klasy A/B/C losowo „pływały” o ±1–2 drużyny co sezon (klasa B ŁZPN gr. I: 10 → 14). */
export const LICZEBNOSC_STALA = true;

/** Regulaminowa liczebność grupy: rozmiar z danych 2026/27 (pierwszy sezon) z limitem ZPN, gdy regulamin go podaje. */
export function liczebnoscRegulaminowa(nazwaLigi: string, rozmiarStart: number): number {
  const mx = maksGrupyZpn(nazwaLigi);
  return mx ? Math.min(mx, rozmiarStart) || rozmiarStart : rozmiarStart;
}
