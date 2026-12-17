// P10: parametry okna listy wirtualnej (czyste — test: scripts/paczka-p10/tester.ts). Okno 7 = ekran + 3 ekrany zapasu w każdą
// stronę; start 14 wierszy ≈ pierwszy ekran telefonu z zapasem; partia 12 co 40 ms (bez długich zadań przy szybkim przewijaniu).
export const PARAMETRY_LISTY = { start: 14, partia: 12, okno: 7, odstepPartii: 40 } as const;

/** Ile wierszy listy jest zamontowanych przy oknie `okno` ekranów i `naEkran` wierszach na ekran (górne oszacowanie). */
export const zamontowaneWiersze = (dlugosc: number, naEkran: number, okno: number = PARAMETRY_LISTY.okno): number => Math.min(dlugosc, Math.max(PARAMETRY_LISTY.start, Math.ceil(naEkran * okno)));
