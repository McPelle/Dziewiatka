// Równowaga ekonomii gracz–AI (audyt 9.12, pkt 1): ten sam model pieniędzy dla klubu gracza i klubów AI.
//
// Klub AI rozlicza się z PLANU budżetu (budzet.ts), klub gracza — z systemów gry (umowy sponsorskie, sklep kibica,
// sztab, murawa, ochrona meczów…). Wcześniej oba światy się rozjeżdżały: gracz dostawał umowy sponsorskie w skali
// rynkowej NA DODATEK do 70% puli sponsorów z planu, a nie płacił kosztów, których gra nie symuluje (biuro, licencja,
// akademia, część obiektu, wyjazdy, personel pomocniczy) — przy samym „Dalej” zarabiał kilka razy więcej niż AI.
// Teraz:
//  • sponsorzy: plan AI liczy pulę sponsorów tą samą skalą, co umowy gracza (`sponsorzyRynkowi`); gracz dostaje z planu
//    tylko lokalnych partnerów, których system umów nie obejmuje (`partnerzyPozaUmowami`);
//  • koszty stałe: gracz płaci z planu NARZUT — część kosztu kategorii, której systemy gry nie liczą (współczynniki
//    pokrycia skalibrowane testerem scripts/ekonomia-rownowaga przy „Dalej”); oszczędności na sztabie, murawie czy ochronie
//    nadal są oszczędnościami gracza (narzut jest stały);
//  • ochrona i obsługa meczu: plan AI dolicza koszt służb wg frekwencji (gracz płaci go w module bezpieczeństwa).
import type { Klub } from "../types";
import type { KodKosztu } from "./typy";
import { SPONSOR_SEZON, zPoziomu } from "./stawki";

/** Minimalna wartość umowy sponsorskiej szczebla (zł/sezon) — wspólna z sezon.ts (wartoscSponsora). */
export const SPONSOR_MIN = [150_000, 60_000, 25_000, 10_000, 4_000, 2_000, 1_200, 800, 600, 500, 400, 300];
/** Suma udziałów kluczowych slotów (główny 1 + techniczny 0,4 + stadion 0,3 + producent 0,5 — sezon.ts SPONSOR_UDZIAL). */
const U_KLUCZOWE = [1, 0.4, 0.3, 0.5];
/** Średni udział dodatkowego slotu (rękaw, plecy, bandy, partnerzy… — średnia z SPONSOR_UDZIAL bez kluczowych). */
const U_DODATKOWY = 0.086;

/** Oczekiwana roczna wartość umów sponsorskich klubu (ta sama skala, co umowy gracza: sponsorzyStartowi + wartoscSponsora). */
export function sponsorzyRynkowi(k: Klub): number {
  const p = Math.max(1, k.poziom);
  const baza = zPoziomu(SPONSOR_SEZON, p) * (0.18 + (k.renoma ?? 0.3) * 0.22);
  const min = zPoziomu(SPONSOR_MIN, p);
  const slot = (u: number) => Math.max(baza * u, min * (0.35 + u));
  const ileDod = p <= 3 ? 6 : p <= 6 ? 4 : 2;
  return U_KLUCZOWE.reduce((a, u) => a + slot(u), 0) * (p <= 5 ? 0.97 : 0.9) + ileDod * slot(U_DODATKOWY); // patroni niżej płacą ~85%
}

/** Jaką część planowanego kosztu kategorii pokrywają u gracza systemy gry (przy ustawieniach domyślnych, „Dalej”).
 *  Reszta (1 − pokrycie) to narzut płacony przez gracza co kolejkę. Indeks: szczebel (1 = Ekstraklasa … 9+ = klasa C). */
const POKRYCIE: Record<Exclude<KodKosztu, "pensje">, number[]> = {
  sztab:         [0.45, 0.5, 0.6, 0.95, 0.7, 0.45, 0.9, 0.9, 0.9], // łatka 1.6: III liga — sztab w grze przy „Dalej” to ~90–95% planu (tester: gracz 284 tys. vs plan AI 231 tys.)  // łatka 1.3: IV/V liga — przy „Dalej” sztab w grze to ~40–60% planu (asystent, kierownik i fizjo z planu)  // trenerzy i sztab w grze; reszta: medycy, analitycy, kierownicy, magazynierzy
  obiekt:        [0.3, 0.3, 0.45, 1, 0.9, 1, 1, 1, 1],   // łatka 1.6: III liga — murawa w grze (~160–185 tys. zł przy „Dalej”) już przekracza cały plan obiektu (~110–150 tys.), narzut był podwójnym kosztem
                 // murawa w grze (niżej to prawie cały koszt boiska); wyżej reszta: dzierżawa, media, sprzątanie
  sedziowie:     [1, 1, 1, 1, 0.6, 0.5, 0.5, 0.5, 0.5],             // ochrona i delegaci w grze (centralne); niżej ekwiwalent sędziów płaci gospodarz
  wyjazdy:       [0.05, 0.1, 0.4, 0.5, 0.6, 0.6, 0.6, 1, 1],        // w grze tylko przejazd; reszta: hotele, obozy, posiłki, charter; łatka 1.4: klasa A/B — plan to same dojazdy (busy, paliwo), które gra liczy w całości
  licencja:      [0, 0, 0.1, 0.2, 0.3, 0.3, 0.3, 0.3, 0.3],          // badania i część opłat w grze (Extranet)
  mlodziez:      [0, 0, 0.1, 0.2, 0.3, 0.3, 0.3, 0.3, 0.3],          // akademia w grze nie płaci trenerów grup, obozów, sprzętu
  administracja: [0, 0, 0, 0, 0, 0, 0, 0, 0],                         // biuro, księgowość, marketing — brak systemu w grze
};
/** Część planu kategorii, którą u gracza pokrywają systemy gry (zł/sezon) — oczekiwany koszt systemu przy „Dalej”. */
// 2.1.21: `skala` — mnożnik skali GT kosztów planu (stawki.skalaGT "koszty"). Systemy gry (sztab, murawa, ochrona, przejazdy)
// kosztują tyle samo co przed skalą, więc pokrywają mniejszą część większego planu: pokrycie / skala; cała różnica planu to
// narzut gracza — ta sama luka, co u klubu AI (bez zysku gracza na skali planu).
export function pokrycieSystemu(kod: Exclude<KodKosztu, "pensje">, kwotaPlanu: number, poziom: number, skala = 1): number {
  const t = POKRYCIE[kod];
  return kwotaPlanu * t[Math.max(0, Math.min(t.length - 1, poziom - 1))] / Math.max(1, skala);
}
/** Narzut kosztu kategorii dla klubu gracza (zł/sezon) — część planu, której gra nie liczy osobnymi systemami. */
export function narzutGracza(kod: KodKosztu, kwotaPlanu: number, poziom: number, skala = 1): number {
  if (kod === "pensje") return 0;
  const t = POKRYCIE[kod];
  const pokrycie = t[Math.max(0, Math.min(t.length - 1, poziom - 1))] / Math.max(1, skala);
  return Math.max(0, kwotaPlanu * (1 - pokrycie));
}

/** Ochrona, służby medyczne i porządkowe na mecz u siebie (zł na widza) — jak bezpieczenstwo.ts przy ustawieniach domyślnych
 *  (służby: ok. 10 osób na 300 widzów przy imprezie masowej, stawki firm ochrony, zabezpieczenie medyczne). */
// Łatka 1.3: od IV ligi w dół mecz zwykle nie jest imprezą masową (ustawa o bezpieczeństwie imprez masowych: próg 1000 miejsc
// na stadionie) — porządek trzymają wolontariusze i kierownik ds. bezpieczeństwa z klubu, a gracz przy ustawieniach domyślnych
// płaci w module bezpieczeństwa ok. 0,5–1 zł na widza. Wcześniej plan AI liczył 5–9 zł/widz (jak firma ochroniarska).
const OCHRONA_WIDZ = [10.5, 10.5, 10, 10, 2, 1.2, 1, 0.8, 0.8];
export function ochronaAI(widzowieMeczu: number, meczeDomowe: number, poziom: number): number {
  return widzowieMeczu * meczeDomowe * zPoziomu(OCHRONA_WIDZ, poziom);
}

/** Koniec sezonu dla klubów AI — te same pieniądze za wynik, co u gracza (sezon.ts, nowySezonWlasciwy):
 *  nagroda za miejsce w lidze (poza Ekstraklasą — tam premia za miejsce jest w podziale praw TV) i premia właściciela
 *  za wynik ponad oczekiwania (u gracza: cel zarządu; u AI oczekiwanie = miejsce wg renomy w lidze).
 *  `tabele[i]` — końcowa kolejność ligi i (id klubów), `nagroda[i]` — pula szczebla. Wołane przed awansami/spadkami. */
export function nagrodyKoncaSezonuAI(s: import("../types").StanGry, tabele: string[][], nagroda: readonly number[],
  ksieguj: (s: import("../types").StanGry, id: string, kw: number, kat: "nagrody" | "wlasciciel") => void): void {
  tabele.forEach((t, i) => {
    const n = t.length; if (!n) return;
    const pula = nagroda[Math.min(nagroda.length - 1, i)] ?? 0; if (!pula) return;
    const wgRenomy = [...t].sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0));
    t.forEach((id, idx) => {
      const k = s.kluby[id];
      if (!k || id === s.mojKlub || k.pozaLiga || k.pozaPiramida || k.wycofany || k.rezerwaDla) return;
      const miejsce = idx + 1;
      if (i > 0) { const kw = Math.round((pula * (n - miejsce + 1)) / n / 100) * 100; k.kasa += kw; ksieguj(s, id, kw, "nagrody"); }
      const oczek = wgRenomy.indexOf(id) + 1;
      const stan = miejsce <= Math.max(1, oczek - 3) ? 0.6 : miejsce <= oczek ? 0.35 : 0;
      const premia = Math.round((pula * stan * 0.5) / 100) * 100; // właściciel AI płaci połowę stawki zarządu gracza (brak umów celu)
      if (premia > 0) { k.kasa += premia; ksieguj(s, id, premia, "wlasciciel"); }
    });
  });
}

/** Dotacja/premia samorządu po awansie — zależnie od właściciela (ustawa o sporcie: dotacja tylko dla klubu „non-profit”;
 *  spółka miejska — dopłata gminy-właściciela; spółka z udziałem gminy — połowa; prywatny klub — nic, najwyżej gratulacje). */
export function premiaSamorzaduZaAwans(wl: import("../types").WlasnoscKlubu, pulaNowegoSzczebla: number, nowyPoziom: number): number {
  const f = wl === "samorzad" ? 1 : wl === "stowarzyszenie" ? 0.8 : wl === "spolka" ? 0.5 : 0;
  return Math.round((pulaNowegoSzczebla * (nowyPoziom >= 6 ? 0.5 : nowyPoziom >= 4 ? 0.35 : 0.2) * f) / 1000) * 1000;
}
