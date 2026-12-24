// Sesja 2 (zapis = gra bez przerwy): podpis klubów świata do kluczy pamięci indeksów budowanych z klubów (miejscowości
// talentów i biografii, kluby karier, kluby po nazwie). Dawniej kluczem była sama liczba klubów — awans/spadek, wycofanie
// klubu albo zmiana nazwy nie przebudowywały indeksu, więc gra bez przerwy liczyła ze starego indeksu, a po wczytaniu (nowa
// pamięć) z bieżącego stanu. Podpis obejmuje każde pole, które indeksy czytają, więc indeks jest czystą funkcją stanu.
import type { Klub } from "./types";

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
