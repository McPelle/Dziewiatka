// Premie UEFA (cykl 2024–27; kwoty sezonu 2026/27 z okólnika UEFA nr 48/2026 — zrodla OKOLNIK_PREMIE). W kolejnych sezonach
// gra przyjmuje te same kwoty (UEFA nie opublikowała jeszcze cyklu 2027–30). Wartości w euro; przelicznik na zł: KURS_EUR.
import type { Etap, Rozg } from "./typy";

export const KURS_EUR = 4.25; // zł za 1 € (zrodla KURS_EUR — model; ten sam kurs co engine/europa.ts)
const MLN = 1_000_000, TYS = 1000;

export const PREMIE = {
  start: { LM: 18.62 * MLN, LE: 4.31 * MLN, LK: 3.17 * MLN },
  wygrana: { LM: 2.1 * MLN, LE: 450 * TYS, LK: 400 * TYS },
  remis: { LM: 700 * TYS, LE: 150 * TYS, LK: 133 * TYS },
  udzialMiejsca: { LM: 275 * TYS, LE: 75 * TYS, LK: 28 * TYS }, // × (37 − miejsce w fazie ligowej)
  top8: { LM: 2 * MLN, LE: 600 * TYS, LK: 400 * TYS },
  m9_16: { LM: 1 * MLN, LE: 300 * TYS, LK: 200 * TYS },
  KPO: { LM: 1 * MLN, LE: 300 * TYS, LK: 200 * TYS },
  R16: { LM: 11 * MLN, LE: 1.75 * MLN, LK: 800 * TYS },
  QF: { LM: 12.5 * MLN, LE: 2.5 * MLN, LK: 1.3 * MLN },
  SF: { LM: 15 * MLN, LE: 4.2 * MLN, LK: 2.5 * MLN },
  F: { LM: 18.5 * MLN, LE: 7 * MLN, LK: 4 * MLN },
  zwyciezca: { LM: 6.5 * MLN, LE: 6 * MLN, LK: 3 * MLN },
  // filar wartości (value pillar): udział europejski + pozaeuropejski × (37 − pozycja wg współczynnika wśród 36 drużyn)
  filarEuro: { LM: 935 * TYS, LE: 217 * TYS, LK: 63 * TYS },
  filarPoza: { LM: 346 * TYS, LE: 80 * TYS, LK: 23 * TYS },
  // eliminacje
  rundaElim: 175 * TYS,               // za każdą rozegraną rundę eliminacji LM/LE (I–III)
  przegranyPOLM: 4.29 * MLN,          // przegrany play-off LM (zostaje mu też premia za fazę ligową LE)
  odpadLK: { Q1: 150 * TYS, Q2: 350 * TYS, Q3: 550 * TYS, PO: 750 * TYS } as Record<string, number>, // odpadnięcie w eliminacjach LK
  mistrzBezFazy: 260 * TYS,           // mistrz kraju, który nie dotarł do fazy ligowej (solidarność dla mistrzów)
} as const;

/** Etap eliminacji jako „Q1/Q2/Q3/PO”. */
export const rundaElim = (e: Etap): string => (e === "Q1" ? "Q1" : e.startsWith("Q2") ? "Q2" : e.startsWith("Q3") ? "Q3" : "PO");

export const PREMIA_ETAPU: Partial<Record<Etap, Record<Rozg, number>>> = { KPO: PREMIE.KPO, R16: PREMIE.R16, QF: PREMIE.QF, SF: PREMIE.SF, F: PREMIE.F };

/** Premia za miejsce w fazie ligowej (udział w rankingu + bonus za top 8 / 9–16). */
export function premiaMiejsca(r: Rozg, miejsce: number): number {
  return PREMIE.udzialMiejsca[r] * (37 - miejsce) + (miejsce <= 8 ? PREMIE.top8[r] : miejsce <= 16 ? PREMIE.m9_16[r] : 0);
}
/** Filar wartości — pozycja klubu wg współczynnika wśród uczestników fazy ligowej (1–36). */
export function premiaFilaru(r: Rozg, pozycjaWsp: number): number {
  return (PREMIE.filarEuro[r] + PREMIE.filarPoza[r]) * Math.max(0, 37 - pozycjaWsp);
}
export const zl = (eur: number) => Math.round(eur * KURS_EUR);
export function fmtEur(eur: number): string {
  if (eur >= MLN) return `${(eur / MLN).toFixed(2).replace(".", ",").replace(/,?0+$/, "")} mln €`;
  return `${Math.round(eur / TYS)} tys. €`;
}
