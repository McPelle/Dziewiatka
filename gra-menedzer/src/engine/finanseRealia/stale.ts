// Łatka 2.1.19 — stałe z aktów prawnych i komunikatów (KROK 0, README.md w tym katalogu). Moduł bez importów (bez cykli).

/** Stopa referencyjna NBP — 3,75% (komunikat NBP, obowiązuje od 5.03.2026; static.nbp.pl, stopy procentowe). */
export const STOPA_REF_NBP = 0.0375;
/** Odsetki ustawowe = stopa referencyjna NBP + 3,5 pkt proc. (Kodeks cywilny, art. 359 § 2). */
export const ODSETKI_USTAWOWE = STOPA_REF_NBP + 0.035;
/** Odsetki maksymalne z czynności prawnej = dwukrotność odsetek ustawowych (Kodeks cywilny, art. 359 § 2¹). */
export const ODSETKI_MAKS = 2 * ODSETKI_USTAWOWE;
/** Odsetki za zwłokę od zaległości podatkowych — 10,50% rocznie (obwieszczenie MFiG, M.P. 2026 poz. 269); tak samo
 *  od dotacji zwróconych po terminie (ustawa o finansach publicznych, art. 251 ust. 5 i art. 252 ust. 1). */
export const ODSETKI_ZALEGLOSCI = 0.105;

/** CIT: 19% podstawy; 9% dla małego podatnika (przychody do równowartości 2 mln euro) — ustawa o CIT, art. 19 ust. 1. */
export const CIT = 0.19, CIT_MALY = 0.09;
/** PIT: skala 12% / 32% (próg 120 000 zł — art. 27 ust. 1), podatek liniowy 19% (art. 30c ust. 1). */
export const PIT_SKALA_1 = 0.12, PIT_LINIOWY = 0.19;
/** Ulga sponsoringowa: odliczenie 50% kosztów uzyskania przychodów (CIT art. 18ee ust. 1, PIT art. 26ha ust. 1). */
export const ULGA_ODLICZENIE = 0.5;
/** Masowa impreza sportowa — mecz na stadionie od 1000 miejsc (ustawa o bezpieczeństwie imprez masowych; jak w grze: bezpieczenstwo.ts). */
export const PROG_IMPREZY_MASOWEJ = 1000;

/** Podręcznik licencyjny PZPN dla klubów Ekstraklasy 2026/27: 12.3.1 — kapitał własny netto dodatni albo poprawa o ≥10%
 *  od 31 grudnia roku poprzedniego; 12.3.4 — pożyczki podporządkowane (≥12 miesięcy, nieoprocentowane) liczone do kapitału. */
export const KWN_POPRAWA = 0.10;
/** Terminy zwrotu dotacji: 15 dni po upływie terminu wykorzystania krótszego niż rok budżetowy (UFP art. 251 ust. 3). */
export const DNI_ZWROTU_DOTACJI = 15;
