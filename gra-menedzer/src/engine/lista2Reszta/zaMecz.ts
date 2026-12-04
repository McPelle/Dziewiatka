// Lista urealnień 2, punkt 127 — umowy „za mecz” w IV lidze i niższych klasach (moduł-liść: tylko typy, bez cykli importów).
// Źródło (tylko tu): uchwała PZPN VIII/124 w sprawie statusu zawodników (zm. 47/2020) — § 7: amator dostaje wyłącznie zwrot
// faktycznie poniesionych kosztów; § 8 ust. 1 i § 10 ust. 1: każde świadczenie ponad to (także stała stawka za mecz) oznacza
// status zawodnika zawodowego i wymaga pisemnej umowy. W grze: umowa „za mecz” zamiast stałej pensji (pensja = 0, rozliczenie
// co tydzień w lista2Reszta/index.ts → rozliczZaMecz).
import type { StanGry, Zawodnik } from "../types";

/** Udział w meczach (do przeliczenia stawki za mecz na równoważnik pensji) wg roli w drużynie. */
export const UDZIAL_ROLI: Record<string, number> = { kluczowy: 0.9, rotacja: 0.6, perspektywa: 0.4, rezerwowy: 0.3 };
/** Czy w lidze klubu wolno proponować umowę „za mecz” (IV liga i niżej). */
export const umowaZaMeczDostepna = (s: StanGry) => (s.kluby[s.mojKlub]?.poziom ?? 0) >= 5;

/** Po podpisaniu umowy: zapis stawki (albo wyczyszczenie, gdy umowa zwykła). */
export function ustawUmoweZaMecz(s: StanGry, z: Zawodnik, stawka: number | undefined) {
  if (stawka && stawka > 0) {
    z.umowaZaMecz = stawka; z.zaMeczLicz = z.mecze; z.pensja = 0;
    if (z.kontraktTyp === "amator") z.kontraktTyp = "polprofesjonalny"; // wynagrodzenie (także za mecz) = status zawodnika zawodowego
  } else { z.umowaZaMecz = undefined; z.zaMeczLicz = undefined; }
}

