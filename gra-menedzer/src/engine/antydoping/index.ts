import type { StanGry, Zawodnik } from "../types";
// łączenie 2.1.18: nazwa ANTYDOPING zajęta przez zasady sesji 3 (hala/plaża) — tu stałe Kodeksu pod nazwą ANTYDOPING_KODEKS
import { ANTYDOPING as ANTYDOPING_KODEKS, SZANSA_KONTROLI } from "../smaczki/zasady";
// Antydoping — WSPÓLNY moduł zasad dla piłki 11-osobowej, futsalu i piłki plażowej (sesja 3, 2.1.19 — P147). Czyste funkcje, bez losu i bez haków
// w silniku meczu 11-osobowego (do importu przez inne działy — jedno źródło zasad).
// Źródła: ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie (Dz.U. 2017 poz. 1051; t.j. Dz.U. 2022 poz. 1258) — Polska Agencja Antydopingowa
// (POLADA); przepisy obowiązują polskie związki sportowe i ich zawodników — bez odrębnych zasad dla futsalu i piłki plażowej (wszystkie
// dyscypliny PZPN). Przepisy Antydopingowe POLADA 2021 (wersja 1.3, na podstawie Światowego Kodeksu Antydopingowego WADA 2021), art. 10.2.1 —
// 4 lata dyskwalifikacji (substancja niespecyficzna, chyba że zawodnik wykaże brak umyślności; substancja specyficzna — gdy POLADA wykaże
// umyślność), art. 10.2.2 — w pozostałych przypadkach 2 lata; obniżenia — art. 10.5–10.7.
export type Substancja = "niespecyficzna" | "specyficzna";
export const ANTYDOPING = { organ: "Polska Agencja Antydopingowa (POLADA)", kara: { umyslnie: 4, pozostale: 2 }, dyscypliny: ["piłka nożna", "futsal", "piłka nożna plażowa"] };
/** Okres dyskwalifikacji (lata) wg art. 10.2 Przepisów Antydopingowych POLADA 2021 (bez obniżeń z art. 10.5–10.7). */
export function okresDyskwalifikacji(substancja: Substancja, o: { zawodnikWykazalBrakUmyslnosci?: boolean; agencjaWykazalaUmyslnosc?: boolean }): number {
  if (substancja === "niespecyficzna") return o.zawodnikWykazalBrakUmyslnosci ? ANTYDOPING.kara.pozostale : ANTYDOPING.kara.umyslnie;
  return o.agencjaWykazalaUmyslnosc ? ANTYDOPING.kara.umyslnie : ANTYDOPING.kara.pozostale;
}
/** Dyskwalifikacja obejmuje wszystkie dyscypliny związku (piłka, futsal, plaża) — jeden zawodnik, jedna kara. */
export const dyskwalifikacjaObejmuje = () => ANTYDOPING.dyscypliny;

// ——— P61 (sesja 2, 2.1.20): kontrole, Lista zabroniona, TUE — piłka 11-osobowa; kary z Kodeksu WADA 2027 (smaczki/zasady) ———
// P61 (2.1.20): antydoping — jeden moduł z jasnym API (piłka 11-osobowa; sesja 3 podłączy halę i plażę: parametr `dyscyplina`).
// Źródła (README): Światowy Kodeks Antydopingowy (WADA, wydanie 2027 — od 1.01.2027) i Lista zabroniona; w Polsce kontrole
// prowadzi krajowa agencja antydopingowa (ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie); TUE — Międzynarodowy Standard
// Wyłączeń dla Celów Terapeutycznych; ochrona danych — Międzynarodowy Standard Ochrony Prywatności i Danych Osobowych (WADA).
// Liczby: kary 4 lata (umyślne) / 2 lata (nieumyślne), skrócenie przy substancji określonej i skażonym produkcie (od nagany
// do 2 lat) — Kodeks; częstość kontroli po meczu wg szczebla — MODEL gry (smaczki/zasady: SZANSA_KONTROLI); kontrola poza
// zawodami — MODEL: ta sama częstość raz w miesiącu, tylko w grupie objętej kontrolami (reprezentanci, Ekstraklasa).

export type Dyscyplina = "11" | "futsal" | "plaza";
export type RodzajKontroli = "poMeczu" | "pozaZawodami";
export type RodzajNaruszenia = "umyslne" | "nieumyslne" | "okreslona" | "skazonyProdukt";

/** Kategorie Listy zabronionej (nazwy grup — bez dawek). `wZawodach` — zabronione tylko w zawodach. */
export const KATEGORIE_LISTY: { kod: string; nazwa: string; wZawodach: boolean; okreslona: boolean }[] = [
  { kod: "S1", nazwa: "środki anaboliczne", wZawodach: false, okreslona: false },
  { kod: "S2", nazwa: "hormony peptydowe i czynniki wzrostu", wZawodach: false, okreslona: false },
  { kod: "S3", nazwa: "beta-2-agoniści (część dozwolona wziewnie w dawkach terapeutycznych)", wZawodach: false, okreslona: true },
  { kod: "S4", nazwa: "modulatory hormonów i metabolizmu", wZawodach: false, okreslona: false },
  { kod: "S5", nazwa: "diuretyki i środki maskujące", wZawodach: false, okreslona: true },
  { kod: "S6", nazwa: "stymulanty (np. pseudoefedryna z leków na przeziębienie — powyżej progu)", wZawodach: true, okreslona: true },
  { kod: "S7", nazwa: "narkotyki", wZawodach: true, okreslona: true },
  { kod: "S8", nazwa: "kannabinoidy", wZawodach: true, okreslona: true },
  { kod: "S9", nazwa: "glukokortykoidy", wZawodach: true, okreslona: true },
];

/** Kara wg Kodeksu (dni zawieszenia: min–maks). */
export function sankcja(n: RodzajNaruszenia): { min: number; max: number; opis: string } {
  const rok = 365;
  if (n === "umyslne") return { min: ANTYDOPING_KODEKS.lataUmyslne * rok, max: ANTYDOPING_KODEKS.lataUmyslne * rok, opis: `${ANTYDOPING_KODEKS.lataUmyslne} lata — stosowanie umyślne` };
  if (n === "nieumyslne") return { min: ANTYDOPING_KODEKS.lataNieumyslne * rok, max: ANTYDOPING_KODEKS.lataNieumyslne * rok, opis: `${ANTYDOPING_KODEKS.lataNieumyslne} lata — bez dowodu umyślności` };
  return { min: 0, max: ANTYDOPING_KODEKS.lataNieumyslne * rok, opis: n === "skazonyProdukt" ? "skażony suplement — od nagany do 2 lat, zależnie od winy" : "substancja określona — od nagany do 2 lat, zależnie od winy" };
}

/** Szansa kontroli: po meczu (na zawodnika kadry meczowej), poza zawodami (raz w miesiącu, tylko grupa objęta kontrolami). */
export function szansaKontroli(poziom: number, rodzaj: RodzajKontroli, o: { reprezentant?: boolean; dyscyplina?: Dyscyplina } = {}): number {
  const baza = SZANSA_KONTROLI[Math.min(9, Math.max(0, poziom))] ?? 0;
  if (rodzaj === "poMeczu") return baza * (o.reprezentant ? 2 : 1);
  return o.reprezentant || poziom === 1 ? baza : 0;
}

export interface Proba { kategorie: string[]; tue: string[]; rodzaj: RodzajKontroli }
/** Wynik próbki: naruszenie, gdy jest kategoria zabroniona w tym kontekście i brak ważnego TUE na tę kategorię. */
export function wynikProby(p: Proba): { pozytywny: boolean; kategoria?: string; okreslona?: boolean } {
  for (const k of p.kategorie) {
    const d = KATEGORIE_LISTY.find((x) => x.kod === k); if (!d) continue;
    if (d.wZawodach && p.rodzaj === "pozaZawodami") continue; // zabronione tylko w zawodach
    if (p.tue.includes(k)) continue; // wyłączenie terapeutyczne
    return { pozytywny: true, kategoria: k, okreslona: d.okreslona };
  }
  return { pozytywny: false };
}

/** Ochrona danych: kto widzi wynik kontroli. Sam zawodnik i jego klub — zawsze; inni — dopiero po prawomocnym orzeczeniu. */
export function widocznyWynik(s: StanGry, z: Zawodnik, prawomocny: boolean): boolean {
  if (prawomocny) return true;
  if (s.karieraZawodnika) return s.karieraZawodnika.zawodnikId === z.id;
  return z.klubId === s.mojKlub;
}
