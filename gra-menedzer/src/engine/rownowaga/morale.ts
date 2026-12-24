// Morale i forma klubów AI po meczu ligowym — ten sam model co dla klubu gracza (sezon.ts: po_meczu + tygodniowe morale).
// Wcześniej kluby AI miały morale i formę „zamrożone” (~68–70, forma tylko falowa), a jedenastka gracza rosła z każdym
// występem i zwycięstwem (+2/+1,2 na kolejkę, forma ×0,8 ± wynik): gracz bez żadnej decyzji miał ~2–3% siły więcej
// niż jego realna kadra, a seria wyników nakręcała tylko jego. Teraz w każdym klubie: grający zyskują pewność, ławka
// traci cierpliwość (mniej, gdy klub ma rezerwy), wynik działa na całą szatnię, pensja poniżej oczekiwań i „za dobry
// na tę ligę” obniżają morale, lojalni i niespokojni reagują jak u gracza; forma po meczu wraca ku zeru (×0,8) ± wynik.
import { pensjaDla } from "../swiat";
import { zakresUmiej } from "../zakresUmiej";
import { los } from "../losuj";
import type { StanGry, Zawodnik } from "../types";
import { kalendarzTygodniaAI } from "./kalendarzAI";
import { dryfKlubu } from "../szatnia/nastroj";
import { smaczkiTygodniaAI } from "./smaczkiAI";

/** Oczekiwania płacowe zawodnika na szczeblu (jak zadaniePlacowe w sezon.ts — bez importu sezonu). */
function zadanie(s: StanGry, z: Zawodnik, poziom: number): number {
  const wiekMn = z.wiek <= 23 ? 0.9 : z.wiek <= 30 ? 1.1 : 0.85;
  const formaMn = 1 + Math.max(0, z.forma) * 0.03;
  return Math.round((pensjaDla(z.umiej, poziom, s) * wiekMn * formaMn * (z.agent ? 1.12 : 1)) / 10) * 10;
}

/** Po meczu ligowym klubu AI (każda liga, także rywal gracza): forma jedenastki i morale całej kadry. */
export function poMeczuAI(s: StanGry, klubId: string, sklad: readonly string[], strzelone: number, stracone: number): void {
  const k = s.kluby[klubId];
  if (!k || klubId === s.mojKlub) return;
  const wynik = strzelone - stracone;
  const xi: ReadonlySet<string> = new Set(sklad);
  for (const id of sklad) {
    const z = s.zawodnicy[id]; if (!z) continue;
    z.forma = Math.max(-5, Math.min(5, z.forma * 0.8 + (wynik > 0 ? 0.8 : wynik < 0 ? -0.8 : 0) + los(-0.8, 0.8)));
  }
  const gorna = zakresUmiej(k.poziom)[1];
  const rezerwy = !!k.rezerwaId;
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const lojalny = z.cechy?.includes("lojalny"), niespokojny = z.cechy?.includes("niespokojny");
    let d = xi.has(id) ? 2 : rezerwy ? 0.5 : -1.6;
    d += wynik > 0 ? 1.2 : wynik < 0 ? -1.2 : 0.2;
    d += z.pensja >= zadanie(s, z, k.poziom) ? 0.4 : -1;
    d += 0.3; // kapitan scala szatnię (kluby AI zawsze mają kapitana)
    if (z.umiej > gorna + 4) d -= 0.9;
    if (d < 0) d *= lojalny ? 0.5 : niespokojny ? 1.4 : 1;
    else if (lojalny) d += 0.3;
    z.morale = Math.max(0, Math.min(100, (z.morale ?? 68) + d));
    z.forma = Math.max(-5, Math.min(5, z.forma + (z.morale > 70 ? 0.1 : z.morale < 35 ? -0.1 : 0)));
  }
  tydzienKlubuAI(s, klubId, xi, wynik);
}

// ——— N33 (łatka 1.5): tydzień klubu AI poza meczem ———
// Klub gracza ma w tygodniu źródła morale i formy, których kluby AI nie miały wcale: „najlepszy na zajęciach” każdego dnia
// treningowego (+2 morale, dzien.ts), wyróżniony tygodnia w rozliczeniu treningu (+2 morale, +0,1 formy,
// generatorTreningu/rozliczenie.ts), konferencje po meczu (+1…+4 całej kadrze, sezon.ts), oprawa derbów i wieczorne
// transmisje (+1…+2 jedenastce), życie klubu (generatorZyciaKlubu, wydarzeniaKlubu). Pomiar sezonów bez decyzji
// (scripts/asystent-auto/n33.ts, Ekstraklasa, Górnik #2 i Korona #14 kadry, 4 ziarna): morale 14 najlepszych gracza
// ~89 przy ~77 u klubów AI z tych samych miejsc tabeli, forma ~1,7 vs ~1,0 → 2,5% przewagi efektywnej siły nad
// sąsiadami w tabeli (3,7% nad całą ligą), +0,59 pkt/mecz ponad siłę kadry; Korona (14. kadra) wygrywała ligę.
// Teraz klub AI przeżywa „ten sam tydzień” w uproszczeniu: trening (wyróżnieni wg formy, morale i losu — jak
// w dzien.ts, liczba jednostek wg szczebla), wyróżniony tygodnia, szatnia po meczu (trener AI odpowiada jak przeciętny
// trener na konferencji: po zwycięstwie motywuje, po porażce bierze winę na siebie) — bez wiadomości i kosztów.
// Po: 0,6% przewagi nad sąsiadami (1,4% nad ligą), +0,36 pkt/mecz — zostaje przewaga z decyzji asystenta AUTO (role,
// formacja z modelu meczu, instrukcje, plan zmian). Decyzje gracza (rozmowy, trening na żywo, obozy, premie) nadal
// dają przewagę — wyrównany jest tylko „darmowy” tydzień.
/** Dni treningowe tygodnia z wyróżnieniem „najlepszy na zajęciach” (dzien.ts: +2 morale jednemu zawodnikowi dziennie) —
 *  jak tydzień gracza na szczeblu: zawodowcy 5 jednostek, III–IV liga 4, okręgówka i V liga 3, klasy A–C 2. */
export const treningiAI = (poziom: number) => (poziom <= 2 ? 5 : poziom <= 4 ? 4 : poziom <= 6 ? 3 : 2);
/** Szansa konfliktu na zajęciach (generatorTreningu/zdarzenia.ts: 0,09 × gierki 1,3 przy normalnej intensywności). */
export const KONFLIKT_AI = 0.11;
/** Średni wpływ konferencji / szatni po meczu na morale całej kadry (wygrana, remis, porażka). Łatka 1.10: konferencja po meczu
 *  odbywa się w ~55% meczów (sezon.ts generujKonferencje: zawsze po derbach i wysokich wynikach, inaczej 55%) — wcześniej klub AI
 *  dostawał ją co kolejkę (1,2 / 0,6 / 0,4), choć gracz bez odpowiedzi na konferencję nie dostaje nic. */
export const SZATNIA_AI: Record<"w" | "r" | "p", number> = { w: 0.66, r: 0.33, p: 0.22 };

/** Tydzień klubu AI poza meczem (po meczu ligowym, raz na kolejkę): trening, szatnia, wyróżnienia — jak u gracza. */
export function tydzienKlubuAI(s: StanGry, klubId: string, xi: ReadonlySet<string>, wynik: number): void {
  const k = s.kluby[klubId];
  if (!k || klubId === s.mojKlub) return;
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.kontuzja === 0);
  if (kadra.length < 2) return;
  // trening: każdego dnia zajęć wyróżniony ten, kto ma formę, morale i dobry dzień (generatorTreningu/rozliczenie.ts u gracza:
  // +2 morale i +0,1 formy codziennie), a w gierkach czasem iskrzy (konflikt: −1/−2/−4 morale dwóm zawodnikom, ~10% zajęć).
  // Łatka 1.10: wcześniej klub AI dostawał „najlepszego na zajęciach” (+2) i OSOBNO wyróżnionego tygodnia (+2, +0,1 formy) —
  // u gracza to jedno i to samo zdarzenie, a konfliktów na treningu AI nie było wcale (pomiar: zrodlaMorale.ts).
  const ocena = (z: Zawodnik) => z.forma * 0.6 + ((z.morale ?? 68) - 60) * 0.05 + los(0, 3);
  for (let d = 0, n = treningiAI(k.poziom); d < n; d++) {
    let best: Zawodnik | null = null, bw = -Infinity;
    for (const z of kadra) { const w = ocena(z); if (w > bw) { bw = w; best = z; } }
    if (best) { best.morale = Math.min(100, (best.morale ?? 68) + 2); best.forma = Math.min(5, best.forma + 0.1); }
    if (kadra.length >= 6 && los(0, 1) < KONFLIKT_AI) {
      const x = los(0, 1), dm = x < 0.6 ? 1 : x < 0.9 ? 2 : 4;
      const a = kadra[Math.floor(los(0, kadra.length))], b = kadra[Math.floor(los(0, kadra.length))];
      if (a && b && a !== b) for (const z of [a, b]) z.morale = Math.max(0, (z.morale ?? 68) - dm);
    }
  }
  // szatnia po meczu (konferencja trenera AI)
  const dSz = wynik > 0 ? SZATNIA_AI.w : wynik < 0 ? SZATNIA_AI.p : SZATNIA_AI.r;
  for (const z of kadra) z.morale = Math.max(0, Math.min(100, (z.morale ?? 68) + dSz));
  smaczkiTygodniaAI(s, k); // łatka 1.19: średni skutek smaczków codzienności kadry gracza (rownowaga/smaczkiAI.ts)
  kalendarzTygodniaAI(s, k); // łatka 1.10: chemia sztabu i opłatek — jak u gracza (rownowaga/kalendarzAI.ts)
  dryfKlubu(s, klubId, [...xi], "tydzien"); // łatka 2.0.1: ten sam powrót morale ku sytuacji co w klubie gracza (szatnia/nastroj.ts)
}
