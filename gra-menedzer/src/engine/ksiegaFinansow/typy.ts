// Księga operacji finansowych — typy (moduł bez importów silnika: bez cykli).

/** Kategorie operacji. Ta sama kategoria zbiera wpływy i wydatki (np. „transfery”: sprzedaże i zakupy). */
export const KATEGORIE = [
  "bilety", "dzienMeczowy", "tv", "sponsorzy", "sklep", "dotacje", "wlasciciel", "nagrody", "transfery",
  "pensje", "premie", "sztab", "kosztyMeczowe", "wyjazdy", "kary", "budowy", "obiekt", "akademia", "administracja",
  "inwestycje", "finansowanie", "inne",
] as const;
export type KategoriaKsiegi = (typeof KATEGORIE)[number];

/** Nazwy kategorii w UI (po polsku, bez źródeł). */
export const NAZWA_KATEGORII: Record<KategoriaKsiegi, string> = {
  bilety: "Bilety i karnety",
  dzienMeczowy: "Loże, catering, bufet",
  tv: "Prawa TV i transmisje",
  sponsorzy: "Sponsorzy i partnerzy",
  sklep: "Sklep kibica",
  dotacje: "Dotacje i umowy z miastem",
  finansowanie: "Kredyty, pożyczki i faktoring",
  wlasciciel: "Właściciel / akcjonariusze",
  nagrody: "Nagrody i premie za wyniki",
  transfery: "Transfery",
  pensje: "Pensje zawodników",
  premie: "Premie dla zawodników",
  sztab: "Sztab i personel",
  kosztyMeczowe: "Koszty meczowe (ochrona, sędziowie, służby)",
  wyjazdy: "Wyjazdy i podróże",
  kary: "Kary i grzywny",
  budowy: "Budowy i inwestycje w obiekt",
  obiekt: "Utrzymanie obiektu i murawy",
  akademia: "Akademia i młodzież",
  administracja: "Biuro, licencja, opłaty",
  inwestycje: "Nadwyżka przekazana na inwestycje",
  inne: "Pozostałe",
};

/** Sumy jednej kategorii: [wpływy, wydatki] (obie liczby ≥ 0, zł). */
export type Sumy = Partial<Record<KategoriaKsiegi, [number, number]>>;

/** Bieżący sezon jednego klubu w księdze. */
export interface KsiegaKlubu {
  /** kasa przy ostatnim uzgodnieniu (wszystko, co zmieniło kasę od tego czasu bez zaksięgowania, trafia do kategorii uzgodnienia) */
  ost: number;
  /** suma operacji zaksięgowanych wprost od ostatniego uzgodnienia */
  zaks: number;
  /** kasa na starcie sezonu (lub w chwili objęcia klubu księgą) */
  start: number;
  sumy: Sumy;
}

/** Podsumowanie zamkniętego sezonu (historia — przycięta do sum). */
export interface SezonKsiegi {
  sezon: number;
  klubId: string;
  nazwa: string;
  liga: string;
  poziom: number;
  start: number;
  koniec: number;
  sumy: Sumy;
  /** kasa na koniec kolejnych miesięcy sezonu: [nr dnia (dni od 1970), kasa] */
  kasa: [number, number][];
  /** średnia ligi (kluby AI tej samej ligi): przychody i koszty sezonu — do porównania */
  ligaAI?: { przychody: number; koszty: number; n: number };
  /** wskaźnik kosztów kadry (UEFA) policzony z sezonu */
  wskaznikKadry?: number;
}

export interface StanKsiegi {
  w: 1;
  sezon: number;
  /** klub gracza i kluby jego ligi — bieżący sezon */
  kluby: Record<string, KsiegaKlubu>;
  /** klub gracza: saldo kategorii w kolejnych kolejkach (indeks = numer kolejki w chwili operacji; przerwa zimowa w swojej kolejce) */
  kolejki: Sumy[];
  /** klub gracza: kasa co tydzień [nr dnia, kasa] */
  kasa: [number, number][];
  historia: SezonKsiegi[];
}
