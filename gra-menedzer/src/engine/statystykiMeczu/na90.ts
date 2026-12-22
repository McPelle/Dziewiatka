// P49 — statystyki w przeliczeniu na 90 minut (profil, skauting, porównania). Liczniki z engine/statystykiLigowe (LZ).
// Gole i asysty liczą się ze wszystkich minut. xG, strzały i podania kluczowe zna tylko model meczu na żywo — dzielimy je
// przez minuty rozegrane w meczach tego modelu (LZ.minP), żeby mecze modelu szybkiego nie zaniżały wskaźnika.
// Próg: 90 minut (poniżej — brak wskaźnika, jak w serwisach statystycznych przy małej próbie).
import { LZ, type Licznik } from "../statystykiLigowe/typy";

export interface Na90 {
  minuty: number; minutyPelne: number;
  gole: number | null; asysty: number | null; kanadyjka: number | null;
  xg: number | null; strzaly: number | null; kluczowe: number | null;
  /** celność podań (%) z meczów modelu na żywo */
  celnoscPodan: number | null;
}
const zaokr = (x: number) => Math.round(x * 100) / 100;
const na = (x: number, min: number) => (min >= 90 ? zaokr((x / min) * 90) : null);

/** Wskaźniki na 90 minut z licznika zawodnika (jeden segment albo suma). */
export function na90(l: Licznik | undefined): Na90 {
  const g = (i: number) => l?.[i] ?? 0;
  const min = g(LZ.min), minP = g(LZ.minP);
  const pod = g(LZ.podania);
  return {
    minuty: min, minutyPelne: minP,
    gole: na(g(LZ.gole), min), asysty: na(g(LZ.asysty), min), kanadyjka: na(g(LZ.gole) + g(LZ.asysty), min),
    xg: na(g(LZ.xg100) / 100, minP), strzaly: na(g(LZ.strzaly), minP), kluczowe: na(g(LZ.kluczowe), minP),
    celnoscPodan: pod >= 20 ? Math.round((g(LZ.podCelne) / pod) * 100) : null,
  };
}

/** Suma liczników (np. wszystkie rozgrywki sezonu albo kariera). */
export function sumaLicznikow(ls: (Licznik | undefined)[]): Licznik {
  const out: number[] = [];
  for (const l of ls) if (l) l.forEach((v, i) => { out[i] = (out[i] ?? 0) + v; });
  return out;
}
