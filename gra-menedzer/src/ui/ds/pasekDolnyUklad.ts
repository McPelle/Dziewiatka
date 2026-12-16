// Układ dolnego paska nawigacji (wspólny dla kariery menedżera i zawodnika — ds/pasekDolny.tsx). Czysta logika (bez
// react-native) do testów: czy każdy podpis mieści się W CAŁOŚCI w swoim polu na danej szerokości ekranu (bez „…”).
/** Szerokość znaku względem rozmiaru czcionki (em) — wąskie, szerokie i zwykłe litery czcionki interfejsu (pogrubionej). */
const WASKIE = /[iljtfrI.,:;'!|ł]/, SZEROKIE = /[mwMWĄŚŻŹŃĆ]/;
export const szerokoscTekstu = (t: string, px: number) => [...t].reduce((a, c) => a + px * (WASKIE.test(c) ? 0.32 : SZEROKIE.test(c) ? 0.86 : /[A-ZĘÓŁ]/.test(c) ? 0.68 : 0.56), 0);
/** Wymiary paska (te same liczby co w komponencie). paddingPola i czcionka to wartości NAJWIĘKSZE — na wąskim telefonie
 *  (360 px i mniej) `ukladPaska` zmniejsza najpierw odstęp pola, potem czcionkę (do czcionkaMin), żeby podpis mieścił się
 *  w całości bez „…” i bez łamania. */
export const PASEK_DOLNY = { paddingPaska: 4, paddingPola: 8, paddingPolaMin: 2, czcionkaTelefon: 10, czcionkaMin: 8.5, czcionkaTablet: 13, zapas: 2 } as const;
/** Szerokość, jaką ma podpis jednej pozycji (px): ekran podzielony równo na pozycje minus odstępy pola. */
export const miejsceNaPodpis = (szerEkranu: number, ile: number, paddingPola: number = PASEK_DOLNY.paddingPola) => (szerEkranu - 2 * PASEK_DOLNY.paddingPaska) / Math.max(1, ile) - 2 * paddingPola;
export interface UkladPaska { czcionka: number; paddingPola: number; miejsce: number }
/** Dopasowanie paska do szerokości ekranu: największa czcionka i odstęp, przy których KAŻDY podpis mieści się w całości.
 *  Ten sam wynik w web, Android i iOS (liczone z szerokości okna, nie z pomiaru tekstu po narysowaniu). */
export function ukladPaska(podpisy: string[], szerEkranu: number, tablet = false): UkladPaska {
  const najdl = (px: number) => Math.max(0, ...podpisy.map((p) => szerokoscTekstu(p, px))) + PASEK_DOLNY.zapas; // zapas na zaokrąglenia i różnice czcionek systemowych
  const czc0 = tablet ? PASEK_DOLNY.czcionkaTablet : PASEK_DOLNY.czcionkaTelefon;
  for (let pad = PASEK_DOLNY.paddingPola; pad >= PASEK_DOLNY.paddingPolaMin; pad -= 2) { const m = miejsceNaPodpis(szerEkranu, podpisy.length, pad); if (najdl(czc0) <= m) return { czcionka: czc0, paddingPola: pad, miejsce: m }; }
  const pad = PASEK_DOLNY.paddingPolaMin, m = miejsceNaPodpis(szerEkranu, podpisy.length, pad);
  const czMin = tablet ? PASEK_DOLNY.czcionkaTelefon : PASEK_DOLNY.czcionkaMin;
  for (let c = czc0 - 0.5; c >= czMin; c -= 0.5) if (najdl(c) <= m) return { czcionka: c, paddingPola: pad, miejsce: m };
  return { czcionka: czMin, paddingPola: pad, miejsce: m };
}
/** Podpisy, które NIE zmieszczą się w całości (pusta lista = wszystko czytelne) przy układzie z `ukladPaska`. */
export function podpisyZaSzerokie(podpisy: string[], szerEkranu: number, tablet = false): string[] {
  const { czcionka, miejsce } = ukladPaska(podpisy, szerEkranu, tablet);
  return podpisy.filter((p) => szerokoscTekstu(p, czcionka) > miejsce);
}
/** Podpisy za szerokie w STAŁYM układzie (bez dopasowania) — do porównania „przed/po” w testerach. */
export function podpisyZaSzerokieBezDopasowania(podpisy: string[], szerEkranu: number, tablet = false): string[] {
  const px = tablet ? PASEK_DOLNY.czcionkaTablet : PASEK_DOLNY.czcionkaTelefon;
  return podpisy.filter((p) => szerokoscTekstu(p, px) > miejsceNaPodpis(szerEkranu, podpisy.length));
}
