// Wspólne typy programu aktualizacji świata.

export type NazwaZrodla = "90minut" | "transfermarkt" | "wikipedia" | "wikidata" | "regiowyniki" | "laczynaspilka" | "reczne" | "gra" | "osm";

/** Rodzaj ruchu kadrowego (słownik zgodny z uchwałą PZPN o statusie zawodników i RSTP FIFA). */
export type RodzajRuchu =
  | "transfer"            // transfer definitywny (z odstępnym lub bez)
  | "wypozyczenie"        // wypożyczenie (czasowa zmiana przynależności; FIFA RSTP art. 10)
  | "powrot"              // powrót z wypożyczenia / koniec wypożyczenia
  | "wolny"               // zawodnik bez klubu podpisuje kontrakt (możliwe poza oknem — RSTP art. 6.1)
  | "rozwiazanie"         // rozwiązanie umowy → zawodnik bez klubu
  | "bez_klubu"           // odejście bez znanego celu („?” / „bez klubu”)
  | "koniec_kariery"
  | "rezerwy"             // przesunięcie między pierwszą a drugą drużyną tego samego klubu
  | "junior"              // awans z drużyny juniorów / akademii
  | "nieznany";

export interface FaktTransferu {
  typ: "przyjscie" | "odejscie";
  klub: string;            // nazwa klubu W GRZE
  osoba: string;           // „Imię Nazwisko” jak w źródle
  inny: string;            // drugi klub (surowo ze źródła) albo „?”, „bez klubu”, „junior”, „koniec kariery”
  innyWGrze?: string;      // drugi klub, gdy jest w grze (E–II liga)
  rodzaj: RodzajRuchu;
  pewny: boolean;          // 90minut: zielony/czerwony = pewny, czarny = „przymiarka”; Transfermarkt = pewny
  okno: "lato" | "zima";
  zrodlo: NazwaZrodla;
  url: string;
  poz?: string;            // B/O/P/N albo pozS gry
  dane?: { wiek?: number; kraj?: string; wartosc?: number; pozS?: string; kwota?: string; dataKoncaWyp?: string; idZrodla?: string; krajKlubu?: string };
}

export interface FaktTrenera { klub: string; trener: string; od?: string; kraj?: string; zrodlo: NazwaZrodla; url: string; rola?: "trener" | "asystent" | "trener bramkarzy" | "trener przygotowania" | "analityk" | "kierownik" | "lekarz" | "fizjoterapeuta" | "prezes" }

export interface ZawodnikKadry { pelne: string; numer?: number; pozS?: string; ur?: string; kraje?: string[]; wzrost?: number; noga?: string; kontraktDo?: string; wartosc?: number; idZrodla?: string }
export interface FaktKadry { klub: string; zawodnicy: ZawodnikKadry[]; zrodlo: NazwaZrodla; url: string }

export interface StanZrodla { nazwa: string; host: string; stan: "dziala" | "czesciowo" | "blokada" | "zakaz-robots" | "wycofano-429" | "pominiete" | "brak-danych"; uwagi: string }

export interface Migawka {
  data: string;            // RRRR-MM-DD
  czas: string;            // ISO
  sezon: string;           // „2026/27”
  kluby: string[];         // kluby objęte migawką (E, I i II liga w grze)
  zrodla: StanZrodla[];
  transfery: FaktTransferu[];
  trenerzy: FaktTrenera[];
  kadry: FaktKadry[];
}

export type Pewnosc = "potwierdzona" | "jedno-zrodlo" | "sprzeczna" | "przymiarka";

export interface Zmiana {
  id: string;
  rodzaj: "dodaj-zawodnika" | "usun-zawodnika" | "przenies-zawodnika" | "numer" | "trener" | "sztab" | "bez-klubu"
        | "liga-sklad" | "nazwa-ligi" | "przepis" | "klub-nowy" | "klub-wycofany" | "grupa" | "puchary-europejskie" | "uwaga";
  opis: string;            // zdanie do przeglądu, np. „Przyszedł Jan Kowalski do Lech Poznań (z Celtic Glasgow), wypożyczenie”
  pewnosc: Pewnosc;
  zrodla: { zrodlo: NazwaZrodla; url: string; pewny?: boolean }[];
  data?: string;           // kiedy zmiana pojawiła się pierwszy raz w migawkach
  klub?: string;
  osoba?: string;
  przepisy?: string[];     // ostrzeżenia przepisów (okno, limit wypożyczeń FIFA, lista A…)
  stosowana?: boolean;     // czy domyślnie wchodzi przy --zastosuj (tylko potwierdzone i bez blokady przepisów)
  dane?: Record<string, unknown>;
}
