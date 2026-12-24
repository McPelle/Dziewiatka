// Realizm rynku transferowego klubów AI: kto realnie zmienia szczebel w dół, a kto idzie tylko na wypożyczenie.
// Zasady (polska piłka): młody i zawodnik w najlepszym wieku nie schodzi definitywnie o kilka lig — idzie na wypożyczenie
// „na ogranie” (do I, II, czasem III ligi). W dół definitywnie przechodzą weterani (30+), zawodnicy bez miejsca
// w składzie (o jedną ligę) i — rzadko — gwiazdy ściągane przez bogaty klub z ambitnym sponsorem.
import { nowyZawodnik, uzupelnijNumery, zakresUmiej } from "./swiat";
import { szansa } from "./losuj";
import type { Klub, StanGry, Zawodnik } from "./types";
import { bramkarzeKlubu, MIN_BRAMKARZY_AI } from "./kadryLimity/bramkarze"; // B5

/** Klub „z bogatym sponsorem” — stać go na zawodników z wyższych lig (mały odsetek klubów). */
export function bogatyKlub(s: StanGry, k: Klub): boolean {
  const lvl = Object.values(s.kluby).filter((x) => x.poziom === k.poziom && !x.rezerwaDla);
  if (lvl.length < 6) return false;
  const kasy = lvl.map((x) => x.kasa).sort((a, b) => a - b);
  return k.kasa >= kasy[Math.floor(kasy.length * 0.93)] && k.kasa > 0 && k.renoma >= 0.45;
}

/** Miejsce zawodnika w hierarchii kadry (1 = najlepszy). */
export function miejsceWKadrze(s: StanGry, z: Zawodnik): number {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k) return 99;
  return k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).sort((a, b) => b.umiej - a.umiej).findIndex((x) => x.id === z.id) + 1;
}
const wSkladzie = (s: StanGry, z: Zawodnik) => miejsceWKadrze(s, z) <= ({ BR: 1, OBR: 4, POM: 4, NAP: 2 } as Record<string, number>)[z.poz];

export type Decyzja = "kupno" | "wypozyczenie" | null;

/** Łowca N24: prawdziwe osoby grają tylko w Ekstraklasie, 1. i 2. Lidze (zasada gry: od III ligi w dół wszyscy generowani).
 *  Realny zawodnik nie przechodzi do klubu III ligi i niżej (wyjątek: rezerwy klubu centralnego) — po karierze na szczeblu
 *  centralnym wraca do kraju, zostaje wolny albo kończy karierę. */
export const realnyPozaCentralnym = (z: Zawodnik, kupiec: Klub) => !!z.realny && kupiec.poziom >= 4 && !kupiec.rezerwaDla;

/** Czy transfer z `sprzedajacy` do `kupiec` jest realny — i w jakiej formie. */
export function realnyTransfer(s: StanGry, z: Zawodnik, sprzedajacy: Klub, kupiec: Klub): Decyzja {
  if (realnyPozaCentralnym(z, kupiec)) return null;
  const spadek = kupiec.poziom - sprzedajacy.poziom; // >0 = zawodnik schodzi niżej
  const [, hiK] = zakresUmiej(kupiec.poziom);
  if (spadek <= 0) return "kupno"; // ten sam szczebel albo awans sportowy — normalny ruch
  const zaDobry = z.umiej > hiK + 4;
  // młodzi (do 23 lat): tylko wypożyczenie na ogranie, i tylko gdy nie grają u siebie; najwyżej 2–3 szczeble niżej
  if (z.wiek <= 23) return !wSkladzie(s, z) && spadek <= (sprzedajacy.poziom <= 2 ? 2 : 1) ? "wypozyczenie" : null;
  // weterani (31+): schodzą niżej — także definitywnie, nawet o kilka lig (koniec kariery bliżej domu)
  if (z.wiek >= 31) return spadek <= 3 || !zaDobry ? "kupno" : szansa(0.3) ? "kupno" : null;
  // najlepszy wiek (24–30): o jedną ligę tylko rezerwowy; dalej — wyłącznie bogaty klub z niższej ligi (rzadko)
  if (spadek === 1 && !wSkladzie(s, z)) return "kupno";
  if (bogatyKlub(s, kupiec) && spadek <= 2 && szansa(0.25)) return "kupno";
  return null;
}

/** Wolny zawodnik — czy podpisze z klubem tego szczebla (nikt w sile wieku nie idzie 4 ligi niżej, jeśli ma inne opcje). */
export function wolnyPodpisze(s: StanGry, z: Zawodnik, kupiec: Klub): boolean {
  if (realnyPozaCentralnym(z, kupiec)) return false; // łowca N24
  const [, hi] = zakresUmiej(kupiec.poziom);
  if (z.umiej <= hi + 6) return true;
  // Audyt 2026 r5: w piłce amatorskiej (IV liga i niżej) zawodnik ze szczebla centralnego to weteran z okolicy (33+)
  // albo transfer „bogatego” klubu; obcokrajowiec po kontrakcie zawodowym wraca do siebie, a nie do klasy B.
  if (kupiec.poziom >= 5) {
    const obcy = !!z.kraj && z.kraj !== "Polska";
    if (obcy) return kupiec.poziom <= 5 && bogatyKlub(s, kupiec);
    return z.wiek >= 33 || (kupiec.poziom <= 6 && bogatyKlub(s, kupiec));
  }
  return z.wiek >= 31 || bogatyKlub(s, kupiec);
}

/** Łowca N24 (zmiana sezonu): klub AI spadł do IV ligi lub niżej — zawodowcy z prawdziwymi danymi nie zostają w piłce
 *  amatorskiej (kontrakty zawodowe wygasają przy spadku, zawodnicy szukają klubu na szczeblu centralnym). Ubytek poniżej 18
 *  zawodników klub uzupełnia zawodnikiem z okolicy (generowanym); klub gracza i rezerwy klubów centralnych bez zmian. Zwraca liczbę zwolnionych. */
export function realniOdchodzaPoSpadku(s: StanGry, zapisz?: (z: Zawodnik, klub: string) => void): number {
  let ile = 0;
  for (const k of Object.values(s.kluby)) {
    if (k.id === s.mojKlub || k.rezerwaDla || k.poziom < 5) continue;
    let zmiana = false;
    for (const id of [...k.zawodnicy]) {
      const z = s.zawodnicy[id]; if (!z?.realny || z.macierzysty) continue; // wypożyczeni i tak wracają do klubu macierzystego
      k.zawodnicy = k.zawodnicy.filter((x) => x !== id);
      z.klubId = null; z.kontraktDo = s.sezon;
      if (!s.wolni.includes(id)) s.wolni.push(id);
      zapisz?.(z, k.nazwa); ile++; zmiana = true;
      if (k.zawodnicy.length < 18 || (z.poz === "BR" && bramkarzeKlubu(s, k) < MIN_BRAMKARZY_AI)) { // za mało ludzi (B5: albo bramkarzy) — klub bierze zawodnika z okolicy (osoba generowana, z DNA z id) na tę samą pozycję
        const x = nowyZawodnik(s, k.poziom, z.poz); x.klubId = k.id; x.kontraktTyp = "amator"; x.pensja = 0; x.kontraktDo = s.sezon + 1;
        k.zawodnicy.push(x.id);
      }
    }
    if (zmiana) uzupelnijNumery(s, k);
  }
  return ile;
}
