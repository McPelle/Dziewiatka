// Łatka 1.17 — nowe Przepisy Gry IFAB 2026/27 w silniku meczu (jedna reguła dla meczu na żywo w karierze menedżera,
// karierze zawodnika i meczach kadr). Czyste funkcje, bez losowania i bez stanu gry.
// Źródła (tylko w kodzie): IFAB Laws of the Game 2026/27 — zmiany z 28.04.2026 (theifab.com/law-changes/latest):
//  • Law 5.3: zawodnik opatrywany/oceniany na boisku albo powodujący przerwę z powodu urazu schodzi i wraca dopiero
//    1 minutę (czas biegnie) po wznowieniu gry; wyjątki: bramkarz, uraz po przewinieniu ukaranym kartką (żółtą lub czerwoną);
//  • Law 15.2 / 16.2: przy grze na czas sędzia odlicza 5 sekund (podniesiona ręka) — wrzut nie wykonany → wrzut dla rywala;
//    rzut od bramki nie wykonany → rzut rożny dla rywala; kartka dopiero przy dalszym opóźnianiu;
//  • protokół VAR: przegląd czerwonej kartki po ewidentnie błędnej drugiej żółtej oraz kartki pokazanej niewłaściwemu
//    zawodnikowi (pomyłka co do osoby);
//  • „Tylko kapitan” — od 1.07.2027 obowiązkowy protokół we wszystkich rozgrywkach (w PZPN już obowiązuje: PPG 2026/27 art. 3 pkt 3).

/** Law 5.3 — czy zawodnik po opiece na boisku musi zejść na minutę. */
export function minutaPozaBoiskiem(o: { bramkarz: boolean; faulZKartka: boolean }): boolean {
  return !o.bramkarz && !o.faulZKartka;
}
/** Minuta powrotu na boisko (1 minuta po wznowieniu gry, czas biegnie). */
export const MINUTA_POZA_BOISKIEM = 1;

export type Wznowienie = "wrzut" | "rzutOdBramki";
/** Law 15.2 / 16.2 — skutek niewykonania wznowienia w 5 sekund odliczanych przez sędziego. */
export function skutekOdliczania(w: Wznowienie): { dla: "rywal"; wznowienie: "wrzut" | "rozny"; kartka: false } {
  return { dla: "rywal", wznowienie: w === "wrzut" ? "wrzut" : "rozny", kartka: false };
}
export const SEKUNDY_ODLICZANIA = 5;

/** Protokół VAR 2026/27 — czy wolno przejrzeć zdarzenie. */
export type ZdarzenieVar = "gol" | "karny" | "czerwona" | "druga_zolta" | "pomylka_osoby" | "zolta";
export function varMozePrzejrzec(z: ZdarzenieVar): boolean {
  return z !== "zolta"; // pojedyncza żółta — nie (chyba że pokazana niewłaściwemu zawodnikowi: „pomylka_osoby”)
}

/** „Tylko kapitan rozmawia z sędzią”: w rozgrywkach PZPN/ZPN obowiązuje zawsze, w FIFA/UEFA od 1.07.2027. */
export function tylkoKapitanObowiazuje(organizator: "PZPN" | "ZPN" | "UEFA" | "FIFA" | "towarzyski", dataIso: string): boolean {
  if (organizator === "PZPN" || organizator === "ZPN") return true;
  return dataIso >= "2027-07-01";
}
