// P47 (2.1.22, sesja 2): protokół meczu w układzie protokołu PZPN Extranet — składy obu drużyn z numerami, minuty gry
// (wejście / zejście), bramki, kartki, zmiany, sędziowie, widzowie i stadion. Dane wyłącznie z silnika: Wynik.sklady (XI
// i ławka zapisane przy meczu gracza — sezon.ts), Wynik.zdarzenia (gole, kartki, zmiany), Wynik.sedzia (obsada), Wynik.widzowie.
// Czego silnik nie zapisuje, tego protokół nie pokazuje (brak delegata meczowego w danych gry, brak wyniku do przerwy — minuty
// doliczone 1. połowy nie są odróżnialne od 2. połowy w zapisie zdarzeń). Źródła układu: README modułu (KROK 0).
import type { StanGry, Wynik, Zdarzenie } from "./types";

export interface WierszProtokolu { id: string; nr: number | null; nazwa: string; od: number | null; do: number | null; gole: number[]; /** z tego z rzutu karnego */ karne: number[]; samoboje: number[]; zolte: number[]; czerwone: number[] }
export interface DruzynaProtokolu { klubId: string; nazwa: string; xi: WierszProtokolu[]; rezerwowi: WierszProtokolu[]; zmiany: { min: number; wchodzi: string; schodzi: string }[] }
export interface ProtokolMeczu { wynik: string; stadion?: string; widzowie?: number; druzyny: [DruzynaProtokolu, DruzynaProtokolu]; sedzia?: Wynik["sedzia"]; pelny: boolean }

const KONIEC = 90;
/** Protokół meczu gracza; null, gdy mecz nie ma zapisanych zdarzeń (mecz tła — tam jest tylko krótki zapis). */
export function protokolMeczu(s: StanGry, w: Wynik): ProtokolMeczu | null {
  if (!w.zdarzenia) return null;
  const zd = w.zdarzenia;
  const druzyna = (klubId: string, sk?: { xi: string[]; lawka?: string[] }): DruzynaProtokolu => {
    const moje = zd.filter((e) => e.klubId === klubId);
    const zmiany = moje.filter((e) => e.typ === "zmiana" && e.za).map((e) => ({ min: e.min, wchodzi: e.zawodnikId, schodzi: e.za! }));
    const weszli = zmiany.map((z) => z.wchodzi);
    // XI: z protokołu składów; bez niego (stare zapisy) — oceny drużyny gracza minus ci, którzy weszli
    const xi = sk?.xi ?? (klubId === s.mojKlub ? (w.oceny ?? []).map((o) => o.id).filter((id) => !weszli.includes(id)) : []);
    const lawka = [...new Set([...(sk?.lawka ?? []), ...weszli])].filter((id) => !xi.includes(id));
    const wiersz = (id: string): WierszProtokolu => {
      const z = s.zawodnicy[id], e = moje.filter((x) => x.zawodnikId === id);
      const wej = zmiany.find((x) => x.wchodzi === id), zej = zmiany.find((x) => x.schodzi === id), czerw = e.find((x) => x.typ === "czerwona");
      const gral = xi.includes(id) || !!wej;
      return { id, nr: z?.numer || null, nazwa: z ? `${z.imie} ${z.nazwisko}`.trim() : "—",
        od: gral ? (wej?.min ?? 0) : null, do: gral ? (zej?.min ?? czerw?.min ?? KONIEC) : null,
        gole: e.filter((x) => x.typ === "gol").map((x) => x.min), karne: e.filter((x) => x.typ === "karny" && /wykorzystany/.test(x.opis)).map((x) => x.min),
        samoboje: zd.filter((x) => x.typ === "samoboj" && x.zawodnikId === id).map((x) => x.min),
        zolte: e.filter((x) => x.typ === "zolta").map((x) => x.min), czerwone: e.filter((x) => x.typ === "czerwona").map((x) => x.min) };
    };
    const nr = (a: WierszProtokolu, b: WierszProtokolu) => (a.nr ?? 99) - (b.nr ?? 99);
    return { klubId, nazwa: s.kluby[klubId]?.nazwa ?? klubId, xi: xi.map(wiersz).sort(nr), rezerwowi: lawka.map(wiersz).sort(nr), zmiany };
  };
  const d = druzyna(w.dom, w.sklady?.dom), g = druzyna(w.gosc, w.sklady?.gosc);
  const k = s.kluby[w.dom] as unknown as { stadion?: string | { nazwa?: string } } | undefined;
  const stadion = typeof k?.stadion === "string" ? k.stadion : k?.stadion?.nazwa;
  return { wynik: `${w.gd}:${w.gg}`, ...(stadion ? { stadion } : {}), ...(w.widzowie != null ? { widzowie: w.widzowie } : {}), druzyny: [d, g], sedzia: w.sedzia, pelny: !!w.sklady };
}

/** Typ zdarzenia „gol” w zapisie silnika (do testów zgodności z wynikiem). */
export const golNaKonto = (e: Zdarzenie, klubId: string, rywal: string) => (e.typ === "gol" && e.klubId === klubId) || (e.typ === "samoboj" && e.klubId === rywal);
