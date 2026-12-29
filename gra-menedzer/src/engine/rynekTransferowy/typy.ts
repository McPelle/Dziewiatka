// Typy modułu „rynek transferowy gracza” (s.rynekTr) — zwięźle, krótkie klucze: zapis gry ma być mały.

/** Warunki wypożyczenia ustalane przez gracza (w obie strony). */
export interface WarunkiWypozyczenia {
  proc: number;                 // % pensji płacony przez klub wypożyczający (0–100)
  oplata: number;               // opłata za wypożyczenie (zł) dla klubu macierzystego
  wykup?: number;               // kwota wykupu (opcja albo obowiązek)
  obowiazek?: boolean;          // obowiązek wykupu (zamiast opcji)
  warunek?: "utrzymanie" | "awans" | "mecze"; // warunek, od którego zależy obowiązek wykupu (brak = bezwarunkowy)
  gra?: { proc: number; kara: number }; // klauzula gry: min. % meczów ligowych, kara dla wypożyczającego, gdy nie spełni
}

export type TypPropozycji = "sprzedaz" | "wypOut" | "wypIn" | "wymiana" | "pierwokup";

/** Propozycja gracza (albo powiadomienie o prawie pierwokupu) czekająca na odpowiedź klubu AI. */
export interface Propozycja {
  id: string;
  typ: TypPropozycji;
  z: string;                    // zawodnik
  k: string;                    // klub partner (klubId)
  kw: number;                   // kwota (sprzedaż / dopłata gracza w wymianie: >0 płacisz Ty, <0 płaci partner / cena w pierwokupie)
  ods?: number;                 // % od następnego transferu dla Ciebie
  odkup?: number;               // klauzula odkupu (kwota)
  pierwokup?: boolean;          // prawo pierwokupu dla Ciebie
  raty?: number;                // raty (sezony)
  w?: WarunkiWypozyczenia;      // wypożyczenia
  z2?: string;                  // wymiana: zawodnik partnera
  lic?: string;                 // pierwokup: id licytacji
  dz: number;                   // dzień złożenia
  odp: number;                  // dzień odpowiedzi / wygaśnięcia
  st: "czeka" | "kontra" | "odrzucona" | "wykonana" | "wygasla";
  kontra?: number;              // kontroferta klubu (kwota sprzedaży / dopłata w wymianie)
  kontraW?: WarunkiWypozyczenia; // kontroferta klubu w wypożyczeniu (jego warunki)
  tekst?: string;               // ostatnia odpowiedź (do UI)
}

/** Prawo z umowy transferowej: pierwokup (wyrównanie najlepszej oferty) albo klauzula odkupu (stała kwota). */
export interface Prawo { z: string; dla: string; u: string; typ: "pierwokup" | "odkup"; kw?: number; doS: number }

/** Klauzula gry przy wypożyczeniu: wypożyczający płaci karę, gdy zawodnik zagra mniej niż proc% meczów ligowych. */
export interface KlauzulaGry { z: string; wl: string; pl: string; proc: number; kara: number; s: number; war?: WarunkiWypozyczenia["warunek"] }

/** Należność z rat (sprzedaż gracza na raty — kupujący płaci co sezon). */
export interface Naleznosc { od: string; dla: string; kw: number; ile: number; z?: string }

/** Wpis kroniki okna (media): nagłówki, „deadline day”, podsumowania. */
export interface WpisKroniki { d: number; s: number; t: string; zr: string; w: number }

export interface StanRynkuTr {
  w: number;                    // wersja
  n: number;                    // licznik (ziarno)
  prop: Propozycja[];
  prawa: Prawo[];
  gra: KlauzulaGry[];
  nal: Naleznosc[];
  kron: WpisKroniki[];
  okno?: { klucz: string; otw: boolean; dd?: boolean }; // ostatni stan okna (ogłoszenia otwarcia / zamknięcia / ostatniego dnia)
  /** P68: wpływy klubu gracza z praw do sprzedanych zawodników (sell-on, wkład solidarnościowy) — ekran „Ile mamy na sprzedanych”. */
  wpl?: WplywZPrawa[];
}

/** P68: jeden wpływ z praw do sprzedanego zawodnika (kwota zaksięgowana w księdze, kategoria „transfery”). */
export interface WplywZPrawa { s: number; n: string; typ: "odsprzedaz" | "solidarnosc"; kw: number; proc: number; gdzie?: string }
