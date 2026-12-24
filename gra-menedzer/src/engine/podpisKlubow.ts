// Sesja 2 (zapis = gra bez przerwy): podpis klubów świata do kluczy pamięci indeksów budowanych z klubów (miejscowości
// talentów i biografii, kluby karier, kluby po nazwie). Dawniej kluczem była sama liczba klubów — awans/spadek, wycofanie
// klubu albo zmiana nazwy nie przebudowywały indeksu, więc gra bez przerwy liczyła ze starego indeksu, a po wczytaniu (nowa
// pamięć) z bieżącego stanu. Podpis obejmuje każde pole, które indeksy czytają, więc indeks jest czystą funkcją stanu.
import type { Klub, Wynik } from "./types";

/** Podpis (FNV-1a) klubów w kolejności słownika: id, nazwa, miasto, województwo, szczebel, poza ligą, rezerwy, własny. */
export function podpisKlubow(kluby: Record<string, Klub | undefined> | undefined): string {
  let h = 2166136261 >>> 0, n = 0;
  const dodaj = (t: string) => { for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 124; h = Math.imul(h, 16777619); };
  for (const k of Object.values(kluby ?? {})) {
    if (!k) continue; n++;
    dodaj(k.id ?? ""); dodaj(k.nazwa ?? ""); dodaj(k.miasto ?? ""); dodaj(k.woj ?? "");
    dodaj(`${k.poziom}${k.pozaLiga ? "p" : ""}${k.rezerwaDla ? "r" + k.rezerwaDla : ""}${k.wlasny ? "w" : ""}`);
  }
  return `${n}:${h >>> 0}`;
}

/** Podpis wyników ligi do kluczy pamięci tabel: liczba meczów nie wystarcza — werdykty (walkower, anulowanie wyników
 *  drużyny wycofanej, protest) zmieniają wynik już zapisany, a gra bez przerwy liczyłaby dalej ze starej tabeli. */
export function podpisWynikow(wyniki: readonly (readonly Wynik[] | undefined | null)[]): string {
  let h = 2166136261 >>> 0, n = 0;
  for (const kol of wyniki) for (const w of kol ?? []) {
    if (!w) continue; n++;
    const x = (w.gd & 255) | ((w.gg & 255) << 8) | (w.anulowany ? 1 << 16 : 0) | (w.walkower ? 1 << 17 : 0) | (((w.zdarzenia?.length ?? 0) & 255) << 18);
    h ^= x; h = Math.imul(h, 16777619);
  }
  return `${n}:${h >>> 0}`;
}
