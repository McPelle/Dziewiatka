// Twarz, sylwetka i ruch sędziego z DNA (rola „sedzia” w engine/dna.ts) + mechanika specyficzna dla arbitra:
// sposób biegania (diagonalny, tyłem), odległość od akcji, gest korzyści, pokazywanie kartki, gwizdek.
// Realni sędziowie: wygląd jest wyłącznie generowany z DNA (nie odwzorowuje prawdziwej osoby).
import { haszDna, losDna, profilWygladu, type ProfilWygladu } from "../dna";
import type { OsobaObsady, StylSedziego } from "./typy";

export interface RuchSedziego {
  /** Odległość od piłki w otwartej grze (m) — „blisko akcji” vs „z dystansu”. */
  dystans: number;
  /** Udział biegu tyłem/bokiem przy przejściach (0..1). */
  biegTylem: number;
  /** Tempo sprintu (mnożnik) — wiek i przygotowanie fizyczne. */
  sprint: number;
  /** Gest korzyści: amplituda wyrzutu obu rąk (0..1) i czas trzymania (s). */
  korzysc: { amplituda: number; czas: number };
  /** Kartka: energia gestu (0 spokojnie z boku … 1 wyrzut ręki w górę), odejście od zawodnika przed pokazaniem (m). */
  kartka: { energia: number; odejscie: number };
  /** Gwizdek: długość (s) i „ostrość” (0..1) — przy faulu, przerwie, końcu meczu. */
  gwizdek: { dlugosc: number; ostrosc: number };
  /** Gestykulacja przy rozmowie z zawodnikami (0..1) i tendencja do „przywołania” kapitana. */
  rozmowa: number;
}

export interface WygladSedziego { dna: number; plec: "M" | "K"; profil: ProfilWygladu; ruch: RuchSedziego; wiek?: number }

export function ruchSedziego(dna: number, st: StylSedziego, wiek = 35): RuchSedziego {
  const r = losDna(haszDna(`ruch-sedziego:${dna}`));
  const w = (a: number, b: number) => a + (b - a) * r();
  return {
    dystans: Math.round((22 - st.pozycja * 12 + w(-2, 2)) * 10) / 10,
    biegTylem: Math.min(1, Math.max(0, 0.2 + st.pozycja * 0.4 + w(-0.1, 0.1))),
    sprint: Math.round((1 + (st.kondycja - 0.5) * 0.16 - Math.max(0, wiek - 32) * 0.008 + w(-0.03, 0.03)) * 100) / 100,
    korzysc: { amplituda: Math.min(1, 0.35 + st.przepuszczanie * 0.5 + w(0, 0.15)), czas: Math.round(w(1.2, 2.6) * 10) / 10 },
    kartka: { energia: Math.min(1, 0.2 + st.surowosc * 0.55 + w(0, 0.25) - st.komunikacja * 0.1), odejscie: Math.round(w(0.5, 3) * 10) / 10 },
    gwizdek: { dlugosc: Math.round(w(0.25, 0.7) * 100) / 100, ostrosc: Math.min(1, 0.3 + st.surowosc * 0.4 + w(0, 0.3)) },
    rozmowa: Math.min(1, st.komunikacja * 0.8 + w(0, 0.2)),
  };
}

/** Pełny wygląd i ruch sędziego z obsady (główny, asystent, techniczny). */
export function wygladSedziego(o: OsobaObsady, sezon?: number): WygladSedziego {
  const wiek = o.gen && sezon ? sezon - o.gen.rokUr : undefined;
  return { dna: o.dna, plec: o.plec, profil: profilWygladu(o.dna, "sedzia", o.plec), ruch: ruchSedziego(o.dna, o.styl, wiek), wiek };
}
