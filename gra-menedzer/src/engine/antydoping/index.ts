// P61 (2.1.20): antydoping — jeden moduł z jasnym API (piłka 11-osobowa; sesja 3 podłączy halę i plażę: parametr `dyscyplina`).
// Źródła (README): Światowy Kodeks Antydopingowy (WADA, wydanie 2027 — od 1.01.2027) i Lista zabroniona; w Polsce kontrole
// prowadzi krajowa agencja antydopingowa (ustawa z 21.04.2017 o zwalczaniu dopingu w sporcie); TUE — Międzynarodowy Standard
// Wyłączeń dla Celów Terapeutycznych; ochrona danych — Międzynarodowy Standard Ochrony Prywatności i Danych Osobowych (WADA).
// Liczby: kary 4 lata (umyślne) / 2 lata (nieumyślne), skrócenie przy substancji określonej i skażonym produkcie (od nagany
// do 2 lat) — Kodeks; częstość kontroli po meczu wg szczebla — MODEL gry (smaczki/zasady: SZANSA_KONTROLI); kontrola poza
// zawodami — MODEL: ta sama częstość raz w miesiącu, tylko w grupie objętej kontrolami (reprezentanci, Ekstraklasa).
import type { StanGry, Zawodnik } from "../types";
import { ANTYDOPING, SZANSA_KONTROLI } from "../smaczki/zasady";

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
  if (n === "umyslne") return { min: ANTYDOPING.lataUmyslne * rok, max: ANTYDOPING.lataUmyslne * rok, opis: `${ANTYDOPING.lataUmyslne} lata — stosowanie umyślne` };
  if (n === "nieumyslne") return { min: ANTYDOPING.lataNieumyslne * rok, max: ANTYDOPING.lataNieumyslne * rok, opis: `${ANTYDOPING.lataNieumyslne} lata — bez dowodu umyślności` };
  return { min: 0, max: ANTYDOPING.lataNieumyslne * rok, opis: n === "skazonyProdukt" ? "skażony suplement — od nagany do 2 lat, zależnie od winy" : "substancja określona — od nagany do 2 lat, zależnie od winy" };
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
