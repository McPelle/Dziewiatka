// „Studio życia klubu” — typy. Ludzie klubu (zarząd, sztab, obsługa, działacze, wolontariusze), ich relacje,
// sprawy dnia, kalendarz klubu (walne, wybory, jubileusz, remont, kontrola licencyjna…), decyzje gracza i pamięć.
// Stan w zapisie (`s.zycieKlubu`) jest OPCJONALNY i zwięzły — wszystkie teksty i osoby powstają deterministycznie z DNA.

/** Szczebel „życia” klubu (inny podział niż w silniku — tu liczy się, jak klub funkcjonuje na co dzień). */
export type SzczebelZycia = "elita" | "centralny" | "trzecia" | "regionalny" | "gminny";

export type GrupaOsob = "zarzad" | "sztab" | "obsluga" | "dzialacze" | "wolontariusze";

/** Rola osoby w klubie (kod). */
export type RolaZycia =
  | "prezes" | "wiceprezes" | "skarbnik" | "sekretarz" | "czlonekZarzadu" | "wlasciciel" | "radaNadzorcza"
  | "dyrektorSportowy" | "rzecznik" | "dyrektorAkademii" | "bezpieczenstwo" | "ksiegowa"
  | "trener" | "asystent" | "bramkarzy" | "fizjo" | "kondycja" | "analityk" | "skaut" | "lekarz" | "masazysta"
  | "kierownik" | "gospodarz" | "linie" | "stroje" | "bufet" | "spiker" | "kronikarz" | "kitman"
  | "dzialacz" | "wolontariusz" | "trenerMlodziezy";

/** Charakter osoby — osie 0..1 z DNA (spójne z osobowością w rozmowach) + opisowe cechy. */
export interface CharakterZycia {
  temperament: number; // 0 spokój … 1 wybuchowość
  ugodowosc: number;   // skłonność do kompromisu
  skrupulatnosc: number;
  ambicja: number;
  lojalnosc: number;
  humor: number;
  gadatliwosc: number;
  oszczednosc: number;
  cechy: string[];     // 2–3 krótkie etykiety („porywczy”, „skrupulatny — wszystko na piśmie”)
  konik: string;       // ulubiony temat / „konik” osoby
  slabostka: string;   // drobna słabość (spóźnia się, obraża się, „wie lepiej”)
}

export interface OsobaKlubu {
  id: string;          // trwały klucz osoby (źródło DNA)
  imie: string;
  nazwisko: string;
  plec: "M" | "K";
  wiek: number;
  rola: RolaZycia;
  grupa: GrupaOsob;
  funkcja: string;     // nazwa funkcji do wyświetlenia („skarbnik zarządu”, „gospodarz obiektu”)
  dna: number;         // DNA wyglądu (engine/dna.ts) — twarz, mimika, postura, chód
  od?: number;         // rok, od kiedy w klubie
  zawod?: string;      // zawód poza klubem (niższe ligi — wszyscy są społecznikami)
  potocznie: string;   // „pan Heniu od boiska”, „prezes Nowak”
  charakter: CharakterZycia;
  zrodlo: "rozmowy" | "kronika" | "sztab" | "zycie" | "trener" | "gracz" | "finanse";
}

export type TypRelacji = "przyjazn" | "wspolpraca" | "neutralna" | "chlod" | "konflikt";
export interface RelacjaOsob { a: string; b: string; wartosc: number; typ: TypRelacji; powod: string }

/** Jedna sprawa dnia (codzienne życie klubu). Ikona = nazwa ikony ze Studia graficznego (ui/Ikona.tsx). */
export interface SprawaDnia { kod: string; kategoria: KategoriaSprawy; ikona: string; tekst: string; osoby: string[]; waga: 1 | 2 | 3 }
export type KategoriaSprawy = "obiekt" | "sprzet" | "pieniadze" | "ludzie" | "praca" | "dojazdy" | "papiery" | "media" | "akademia" | "sponsorzy" | "licencja" | "spolecznosc" | "mecz";

/** Wydarzenie w kalendarzu klubu (walne, wybory, jubileusz, remont, kontrola licencyjna, dotacja…). */
export type KodWydarzenia =
  | "walne" | "wybory" | "jubileusz" | "remont" | "kryzys" | "kontrolaLicencyjna" | "dotacjaKonkurs" | "dotacjaWynik"
  | "dotacjaRozliczenie" | "festyn" | "czynSpoleczny" | "zakonczenieSezonu" | "zgromadzenie" | "audyt";
export interface WydarzenieKlubu { kod: KodWydarzenia; nr: number; data: string; tytul: string; opis: string; ikona: string; waga: 1 | 2 | 3 }

export interface OpcjaZycia { id: string; etykieta: string; opis?: string }
/** Decyzja dla gracza (wiadomość z wyborem). Domyślna opcja NIE zmienia wspólnego stanu gry (kasa, zarząd, morale) —
 *  tylko relacje i pamięć klubu (brak dryfu symulacji, gdy gracz nie odpowiada). */
export interface DecyzjaZycia {
  id: string; kod: string; tytul: string; tekst: string; ikona: string;
  opcje: OpcjaZycia[]; domyslna: string; termin: number; // licznikDni
  osoby: string[]; dane: Record<string, string | number>;
  start: number;
}
export interface WpisPamieci { d: number; sezon: number; kod: string; opcja: string; etykieta: string; tytul: string; skutek: string; osoby?: string[]; domyslna?: boolean }

export interface StanZyciaKlubu {
  wersja: 1;
  klubId: string;
  ostatniDzien: number;        // licznikDni ostatnio przetworzony (idempotencja)
  licznik: number;             // licznik decyzji (ziarno, id)
  tydzien: number;             // numer tygodnia (licznikDni / 7)
  wiadTydz: number;            // ile wiadomości wysłano w tym tygodniu (limit)
  decyzje: DecyzjaZycia[];
  pamiec: WpisPamieci[];       // decyzje gracza i ich skutki (najnowsze pierwsze)
  relacje: Record<string, number>;   // „idA|idB” → przesunięcie relacji (−100…100) wywołane wydarzeniami
  sympatia: Record<string, number>;  // id osoby → przesunięcie stosunku do trenera (gracza)
  zaliczone: Record<string, number>; // klucz wydarzenia/cooldownu → licznikDni
  nastroj: number;             // atmosfera w klubie (0–100), wolno dryfuje
  zarzad?: Record<string, string>;   // rola → id osoby po wyborach (nowi ludzie w zarządzie)
  kadencja?: number;           // numer kadencji zarządu (rośnie po wyborach)
  dziennik: { d: number; data: string; kody: string[]; t?: string }[]; // ostatnie dni (kody spraw + najważniejsza sprawa) — UI, „Tydzień w klubie”
  /** Ludzie klubu gracza z DNA (migawka do strażnika unikalności zapewnijDna — osoby z innych modułów, np. sztab, pominięte). */
  osoby?: { id: string; imie: string; nazwisko: string; rola: string; dna: number; /** sesja 7: lata nieobecności gracza w klubie (powrót) — o tyle starsza */ starszy?: number }[];
  ostatnieWiesci?: number;     // licznikDni ostatniej wiadomości „z okolicy”
  // ——— rozbudowa: zdarzenia klubowe (zdarzenia/*), łańcuchy, kronika sezonu ———
  /** Cooldowny zdarzeń: kod → licznikDni ostatniego wystąpienia (zero powtórek w krótkim czasie). */
  cdz?: Record<string, number>;
  /** Zaplanowane kolejne kroki łańcuchów zdarzeń (ślub, sesja rady, mural, mecz pożegnalny…). */
  lancuchy?: LancuchZycia[];
  /** Kronika sezonu: zdarzenia, decyzje i terminy (najnowsze pierwsze; bieżący sezon + skrót poprzedniego). */
  kronika?: WpisKroniki[];
  /** Mierniki klubu (0–100) liczone wewnątrz studia: wizerunek w mieście, relacje z samorządem, klimat z kibicami. */
  mier?: { wiz: number; gmina: number; trybuny: number };
  /** Osoby spoza klubu występujące w zdarzeniach (sołtys, radny, malarz muralu, legenda…) — DNA z trwałego id. */
  goscie?: { id: string; imie: string; nazwisko: string; rola: string; dna: number }[];
}

export interface LancuchZycia { kod: string; d: number; start: number; dane: Record<string, string | number> }
export interface WpisKroniki { d: number; data: string; sezon: number; kod: string; kat: string; ikona: string; tekst: string; waga: 1 | 2 | 3; decyzja?: boolean }

/** Kontekst dnia — liczony raz (dla dowolnego klubu, nie tylko gracza). */
export interface KontekstZycia {
  klubId: string;
  poziom: number;
  szczebel: SzczebelZycia;
  data: Date;
  nr: number;                 // numer dnia (nrDnia)
  miesiac: number;            // 1–12
  dzienTyg: number;           // 0 = poniedziałek … 6 = niedziela
  pogoda: { kod: string; nazwa: string; temp: number; opad: number };
  dniDoMeczu: number | null;  // tylko klub gracza (null = nie wiadomo / przerwa)
  uSiebie: boolean | null;
  rywal?: string;             // nazwa rywala najbliższego meczu
  odlegloscRywala?: number;   // km (wyjazd)
  okres: boolean;             // przerwa / okres przygotowawczy
  kasa: number;
  seria: number;
  miasto: string;
  woj?: string;
  samorzad: string;           // „wójt”, „burmistrz”, „prezydent miasta”
  gmina: string;              // „Gmina Kołbaskowo”, „Miasto Opole”
  wlasnosc: string;           // samorzad | stowarzyszenie | inwestor | spolka
  murawa: string;
  pojemnosc: number;
  gracz: boolean;             // klub gracza
}

/** Sesja 7 (2.1.23): tożsamości osób życia klubu prowadzonego wcześniej przez gracza (s.zycieDawne[klubId]) — po powrocie wracają
 *  te same osoby (o lata nieobecności starsze). Tylko tożsamość: bez historii, tekstów i wydarzeń (ok. kilka KB na klub). */
export interface ZycieDawne { sezon: number; osoby: { id: string; imie: string; nazwisko: string; rola: string; dna: number; starszy?: number }[]; zarzad?: Record<string, string> }
