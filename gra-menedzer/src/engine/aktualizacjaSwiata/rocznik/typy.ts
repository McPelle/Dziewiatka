// Typy rocznej aktualizacji świata (sesja 7, P119 + #78).

/** Oficjalne źródło zmiany (organ, dokument, adres, data publikacji). */
export interface ZrodloAktualizacji { id: string; organ: string; tytul: string; url: string; data: string }

interface Baza { zrodlo: string; /** zmiana obowiązuje od sezonu (rok początku), np. 2027 = 2027/28 */ odSezonu?: number }
export type ZmianaSwiata =
  | (Baza & { typ: "transfer"; zawodnik: string; z: string; do: string; data: string;
      /** sesja 7 (paczka 2): rodzaj ruchu — wypożyczenie (powrót do `z` po sezonie), powrót z wypożyczenia; brak = transfer definitywny */ rodzaj?: "transfer" | "wypozyczenie" | "powrot" })
  /** sesja 7: odejście poza świat gry (zagranica spoza gry, bez klubu, koniec kariery) — zawodnik trafia do wolnych */
  | (Baza & { typ: "odejscie"; zawodnik: string; z: string; dokad: string; data: string })
  /** sesja 7: nowy pierwszy trener klubu (komunikat klubu) */
  | (Baza & { typ: "trener"; klub: string; imie: string; nazwisko: string; kraj?: string; data: string })
  | (Baza & { typ: "nazwaLigi"; stara: string; nowa: string })
  | (Baza & { typ: "nazwaKlubu"; stara: string; nowa: string })
  | (Baza & { typ: "przepis"; klucz: string; opis: string });

/** Paczka zmian świata (numer rośnie; stare zapisy dostają zaległe paczki). */
export interface PaczkaSwiata {
  numer: number;
  /** stan prawdziwego świata na dzień */ dataStanu: string;
  /** sezon, którego dotyczy (rok początku) */ sezon: number;
  opis: string;
  zrodla: ZrodloAktualizacji[];
  zmiany: ZmianaSwiata[];
  /** czego nie zmieniono, bo nie ma jeszcze oficjalnego źródła (raport) */ luki: string[];
}

export interface RaportAktualizacji { paczki: number[]; zastosowane: string[]; pominiete: { zmiana: string; powod: string }[]; luki: string[];
  /** zmiany czekające na swój sezon albo datę (transfer z prawdziwą datą potwierdzenia) — wejdą, gdy gra do nich dojdzie */ odlozone: string[] }
/** Stan w zapisie gry (StanGry.aktualizacjaSwiata). */
export interface StanAktualizacji { paczka: number;
  /** zmiany odłożone do sezonu (`odSezonu`) albo dnia (`data` transferu) — sprawdzane przy wczytaniu, co tydzień i na przełomie sezonu */
  oczekujace?: { paczka: number; zmiana: ZmianaSwiata }[]; raporty: { paczki: number[]; zastosowane: number; pominiete: number; sezon: number }[] }
