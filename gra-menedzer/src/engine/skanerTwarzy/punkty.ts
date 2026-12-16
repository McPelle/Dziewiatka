// Skaner twarzy — indeksy punktów gęstej siatki twarzy (478 punktów: 468 siatki + 10 tęczówek, układ MediaPipe Face Mesh).
// „L”/„P” — lewa/prawa strona OSOBY (lewe oko osoby jest na zdjęciu po prawej). Czysty TS — wspólne dla gry i bazy osób.

export const LICZBA_PUNKTOW = 478;

export const OWAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
export const OKO_P = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
export const OKO_L = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
/** brwi: górna krawędź (od zewnątrz do środka) i dolna krawędź */
export const BREW_P_GORA = [70, 63, 105, 66, 107], BREW_P_DOL = [46, 53, 52, 65, 55];
export const BREW_L_GORA = [300, 293, 334, 296, 336], BREW_L_DOL = [276, 283, 282, 295, 285];
export const USTA_ZEWN = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
export const USTA_WEWN = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
export const NOS = [168, 6, 197, 195, 5, 4, 1, 19, 94, 2, 98, 327, 64, 294, 48, 278, 129, 358, 49, 279, 102, 331, 240, 460, 75, 305, 166, 392];
/** tęczówki: środek + 4 punkty brzegu */
export const TECZOWKA_P = [468, 469, 470, 471, 472], TECZOWKA_L = [473, 474, 475, 476, 477];

/** Punkty charakterystyczne (nazwane) — do pomiarów jakości zdjęcia i próbkowania kolorów. */
export const P = {
  czolo: 10, broda: 152, nosCzubek: 1, nosGrzbiet: 6, nosNasada: 168, podNosem: 2,
  kacikUstP: 61, kacikUstL: 291, wargaGora: 0, wargaDol: 17, wargaGoraWewn: 13, wargaDolWewn: 14,
  okoPZewn: 33, okoPWewn: 133, okoLZewn: 263, okoLWewn: 362, powiekaPGora: 159, powiekaPDol: 145, powiekaLGora: 386, powiekaLDol: 374,
  policzekP: 234, policzekL: 454, zuchwaP: 172, zuchwaL: 397, skronP: 127, skronL: 356,
  teczP: 468, teczL: 473,
} as const;

/** Waga punktu w dopasowaniu kształtu: kontury i charakterystyczne punkty liczą się bardziej niż wnętrze siatki
 *  (wnętrze policzków/czoła sieć „zgaduje” z kontekstu — mniej informacji o kształcie). */
export function wagaPunktu(i: number): number {
  if (i >= 468) return 0.6; // tęczówki: położenie oka (rozstaw), ale zależą od kierunku patrzenia
  if (ZNACZACE.has(i)) return 1;
  if (KONTUR.has(i)) return 0.7; // owal: zależy od widoku (sylwetka), słabiej
  return 0.35;
}
const ZNACZACE = new Set<number>([...OKO_P, ...OKO_L, ...BREW_P_GORA, ...BREW_P_DOL, ...BREW_L_GORA, ...BREW_L_DOL, ...USTA_ZEWN, ...USTA_WEWN, ...NOS]);
const KONTUR = new Set<number>(OWAL);
export const jestKonturem = (i: number) => KONTUR.has(i);
