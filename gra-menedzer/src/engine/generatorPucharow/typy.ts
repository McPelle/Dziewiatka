// Typy generatora pucharów (wszystkie rozgrywki pucharowe w Polsce: podokręgi → PP ZPN → STS PP → Superpuchar).

/** Klasa drużyny w pucharze: szczebel centralny (E, 1L, 2L) albo klasy regulaminów PP ZPN (engine/ppZpn.ts). */
export type KlasaPuch = "E" | "1L" | "2L" | "III" | "IV" | "V" | "OKR" | "A" | "B" | "C" | "NZ";

/** Drużyna w modelu kraju — prawdziwy klub ze świata gry (id) albo z danych województw (tylko nazwa). */
export interface Druzyna {
  klucz: string;          // id klubu w stanie gry albo „n:<nazwa>”
  id?: string;            // id w s.kluby (gdy klub jest w świecie gry)
  nazwa: string;
  miasto: string;
  woj?: string;
  kod?: string;           // KodZpn województwa
  poziom: number;         // 1 = Ekstraklasa … 9 = klasa C, 10 = drużyna niezrzeszona
  klasa: KlasaPuch;
  okreg?: string;         // podokręg / strefa / delegatura (etap I PP ZPN)
  rezerwa?: boolean;      // II/III zespół klubu (dopuszczony: regulamin PP pkt 3; Widzew II, Górnik II… w I rundzie 2026/27)
  sila: number;           // stała w sezonie siła do symulacji (poziom + ziarno nazwy)
  opis?: string;          // drużyny niezrzeszone: kto to jest
}

/** Zawodnik kadry pucharowej (kadry.ts): osoba z DNA; `id` — gdy istnieje w s.zawodnicy (klub świata gry / utrwalony gość). */
export interface ZawodnikPP { imie: string; nazwisko: string; poz: "BR" | "OBR" | "POM" | "NAP"; nr: number; dna: number; q: number; id?: string; realny?: boolean }
/** Gol meczu symulowanego ze składami (model.ts zagraj): minuta, strona, strzelec (nazwisko z kadry), karny/samobój. */
export interface GolPP { min: number; strona: "dom" | "gosc"; kto: string; nr?: number; id?: string; dna?: number; karny?: boolean; samoboj?: boolean }

export interface MeczPuch {
  id: string;
  data: string;            // RRRR-MM-DD
  dom: Druzyna; gosc: Druzyna;
  gd: number; gg: number;  // po 90 min (+ dogrywka)
  dogrywka?: boolean;
  karne?: [number, number];
  walkower?: "dom" | "gosc"; // drużyna, która NIE stawiła się (wynik 0:3 / 3:0 vo)
  zwyciezca: string;        // klucz
  widzowie: number;
  transmisja?: string;      // wymyślona stacja / platforma (zasada projektu)
  neutralny?: boolean;
  obiekt?: string;
  godz?: string;            // godzina rozpoczęcia (oprawa.ts: światła / zmrok / TV)
  swiatla?: boolean;        // mecz przy sztucznym oświetleniu (regulamin PP: min. 800 lx, światła 60 min przed meczem)
  przeniesiony?: boolean;   // przeniesiony na większy obiekt z licencją (regulamin PP pkt 13.5–13.6)
  komplet?: boolean;        // nadkomplet — frekwencja ograniczona pojemnością stadionu
  gole?: GolPP[];           // strzelcy — wynik symulacji ze składami (zagraj z kadrami)
  zKariery?: boolean;       // mecz rozegrany przez silnik gry (droga gracza) — nie symulowany przez generator
  wynikTekst?: string;      // wynik zapisany przez silnik gry
}

export interface RundaPuch {
  nazwa: string;
  etap: "podokreg" | "woj" | "centralny" | "superpuchar";
  okreg?: string;
  data: string;             // główny termin rundy
  daty?: string[];          // okno (STS PP: wt–czw)
  wchodza: string[];        // klucze drużyn, które w tej rundzie dołączają
  wolnyLos: string[];       // drużyny bez meczu w tej rundzie
  mecze: MeczPuch[];
  dogrywka: boolean;        // przy remisie: dogrywka 2×15 (inaczej od razu karne)
}

export interface Rozgrywki {
  kod: string;              // „STS”, „SP”, kod ZPN, „SP-DOL”…
  nazwa: string;
  organizator: string;
  logo?: string;            // nazwa do LogoLigi / emblemat
  rundy: RundaPuch[];
  zwyciezca?: Druzyna;
  finalista?: Druzyna;
  uczestnikow: number;
  zasady: string[];         // opis reguł (z cytatem/odnośnikiem do źródła)
  zrodla: { url: string; opis: string }[];
  nagrody: { za: string; kwota?: number; rzecz?: string }[];
  /** Etap I w podokręgach: zwycięzcy podokręgów / strefy (gdy z podokręgu wychodzi 1 drużyna). */
  podokregi?: { okreg: string; zwyciezca?: string; finalista?: string; nazwa: string }[];
}

export interface SezonPucharow {
  sezon: number;
  ziarno: number;
  wojewodzkie: Rozgrywki[];   // 16 PP ZPN (sezon S → zdobywcy grają w STS PP S+1)
  sts: Rozgrywki;             // STS PP (zdobywcy PP ZPN z sezonu S-1)
  superpuchar: Rozgrywki;     // przed sezonem S+1: mistrz S vs zdobywca STS PP S (rozstrzygany po sezonie)
  superpucharyRegionalne: Rozgrywki[];
}
