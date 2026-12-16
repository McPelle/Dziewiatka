// Układ dolnego paska nawigacji (wspólny dla kariery menedżera i zawodnika — ds/pasekDolny.tsx). Czysta logika (bez
// react-native) do testów: czy każdy podpis mieści się W CAŁOŚCI w swoim polu na danej szerokości ekranu (bez „…”).
/** Szerokość znaku względem rozmiaru czcionki (em) — wąskie, szerokie i zwykłe litery czcionki interfejsu (pogrubionej). */
const WASKIE = /[iljtfrI.,:;'!|ł]/, SZEROKIE = /[mwMWĄŚŻŹŃĆ]/;
export const szerokoscTekstu = (t: string, px: number) => [...t].reduce((a, c) => a + px * (WASKIE.test(c) ? 0.32 : SZEROKIE.test(c) ? 0.86 : /[A-ZĘÓŁ]/.test(c) ? 0.68 : 0.56), 0);
/** Wymiary paska (te same liczby co w komponencie). */
export const PASEK_DOLNY = { paddingPaska: 4, paddingPola: 8, czcionkaTelefon: 10, czcionkaTablet: 13 } as const;
/** Szerokość, jaką ma podpis jednej pozycji (px): ekran podzielony równo na pozycje minus odstępy pola. */
export const miejsceNaPodpis = (szerEkranu: number, ile: number) => (szerEkranu - 2 * PASEK_DOLNY.paddingPaska) / Math.max(1, ile) - 2 * PASEK_DOLNY.paddingPola;
/** Podpisy, które NIE zmieszczą się w całości (pusta lista = wszystko czytelne). */
export function podpisyZaSzerokie(podpisy: string[], szerEkranu: number, tablet = false): string[] {
  const px = tablet ? PASEK_DOLNY.czcionkaTablet : PASEK_DOLNY.czcionkaTelefon;
  const miejsce = miejsceNaPodpis(szerEkranu, podpisy.length);
  return podpisy.filter((p) => szerokoscTekstu(p, px) > miejsce);
}
