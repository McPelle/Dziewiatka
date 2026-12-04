// Murawa jako osobna gałąź klubu — typy stanu (zapis gry: s.murawa, pole opcjonalne; stare zapisy dostają stan przy
// pierwszym dniu albo przy wczytaniu — migrujMurawe w zapis.ts). Moduł czysty: importuje wyłącznie typy.

export type RodzajNawierzchni = "naturalna" | "hybrydowa" | "sztuczna";
/** systemy hybrydowe: wszywane włókna (pionowo wszyte w gotową płytę), mata hybrydowa (podkład z włóknami, trawa przerasta),
 *  włókna mieszane z piaskiem w warstwie nośnej */
export type SystemHybrydy = "wszywana" | "mata" | "wlokna";
export type Gatunek = "zycica" | "wiechlina" | "kostrzewaCzerwona" | "kostrzewaTrzcinowa" | "mietlica";
export type KluczMieszanki = "stadionowa" | "regeneracyjna" | "cienista" | "sucha" | "gminna";
export type WzorKoszeniaGry = "pasy" | "pasyWzdluz" | "szachownica" | "kratka" | "kola" | "ukos" | "romby" | "brak";
export type KluczSprzetu =
  | "bebnowaTrojka" | "bebnowaReczna" | "rotacyjna" | "traktorek" | "wertykulator" | "aerator" | "aeratorGleboki" | "opryskiwacz"
  | "rozsiewacz" | "malowarka" | "odsniezarka" | "walec" | "piaskarka" | "deszczownie";
export type RodzajZabiegu =
  | "koszenie" | "nawozenie" | "nawadnianie" | "wertykulacja" | "aeracja" | "piaskowanie" | "dosiewka" | "wymianaDarni" | "wymianaBramkowe"
  | "oprysk" | "walowanie" | "malowanieLinii" | "plandeka" | "odsniezanie" | "doswietlanie" | "regeneracja" | "polewanie" | "zwalczanieKretow" | "logo";
export type Choroba = "plesnSniegowa" | "fuzarioza" | "czerwonaNitkowatosc" | "rdza" | "plamistoscDolarowa" | "zgorzel";
export type ZrodloCiepla = "gaz" | "cieplo" | "pompa" | "prad";
export type PoziomPlanu = "brak" | "oszczedne" | "standard" | "intensywne";
export type TrybPodgrzewania = "auto" | "stale" | "wyl";
export type BoiskoTreningu = "glowne" | "rozruch" | "zakaz";
export type RodzajProjektu =
  | "podgrzewanie" | "hybryda" | "sztuczna" | "naturalna" | "drenaz" | "nawadnianie" | "lampy" | "plandeki" | "przebudowaWymiarow" | "boiskoTreningoweSztuczne";

export interface UstawieniaKoszenia {
  wzor: WzorKoszeniaGry;
  /** liczba pasów na długości boiska (szerokość pasa = długość / pasy) */ pasy: number;
  /** wysokość koszenia w mm (docelowa) */ wysokoscMm: number;
  /** logo / rozeta w kole środkowym przy wielkich meczach */ logo: boolean;
  /** koszeń w tygodniu (sezon wegetacyjny) */ naTydzien: number;
}

export interface Greenkeeper {
  id: string; dna: number; imie: string; nazwisko: string; wiek: number;
  /** umiejętności 1–20 (jak w FM) */
  um: { agronomia: number; koszenie: number; maszyny: number; organizacja: number; zima: number };
  pensja: number; // zł / miesiąc
  etat: "etat" | "pol" | "spoleczny";
  lata: number; // doświadczenie
  opis: string;
}
export interface Pomocnik { id: string; dna: number; imie: string; nazwisko: string; wiek: number; rola: string }

export interface ZaplanowanyZabieg { nr: number; rodzaj: RodzajZabiegu; zrobiony?: boolean; auto?: boolean }
export interface WpisZabiegu { nr: number; rodzaj: RodzajZabiegu; koszt: number; opis: string }
export interface ProbkaHistorii { nr: number; j: number; h: number; g: number; z: number /** zielona pokrywa (średnia mapy) */ }
export interface OcenaMurawy { nr: number; ocena: number; kto: "sedzia" | "delegat" | "uefa" | "zpn"; uwagi: string; rywal?: string }

export interface OfertaMurawy { firma: string; koszt: number; dni: number; gwarancja: number; jakosc: number }
export interface ProjektMurawy {
  id: string; rodzaj: RodzajProjektu; nazwa: string; firma: string; koszt: number; zaplacono: number;
  dniRazem: number; dniMinelo: number; jakosc: number; opcja?: string; start: number;
}
export interface PrzetargMurawy { rodzaj: RodzajProjektu; opcja?: string; nazwa: string; oferty: OfertaMurawy[]; waznyDo: number }

export interface ImprezaNaStadionie { nr: number; nazwa: string; rodzaj: "koncert" | "festyn" | "mecz" | "zuzel"; ochrona: boolean; przychod: number; rozliczona?: boolean }

export interface StanMurawy {
  wersja: 1;
  klubId: string;
  // —— konstrukcja ——
  nawierzchnia: RodzajNawierzchni;
  hybryda?: SystemHybrydy;
  /** sztuczna: certyfikat FIFA Quality / Quality Pro (ważny do nr dnia) */ certyfikat?: { klasa: "Quality" | "QualityPro"; doNr: number };
  mieszanka: KluczMieszanki;
  podloze: { piasek: number; drenaz: number; nawadnianie: "brak" | "waz" | "automatyczne" };
  podgrzewanie: { jest: boolean; zrodlo: ZrodloCiepla; tryb: TrybPodgrzewania; rozgrzewka: boolean; dniWylWOkresie: number; protokol?: number };
  lampy: number; plandeki: boolean;
  /** boisko treningowe ze sztuczną trawą (osobne od płyty głównej) */ boiskoTreningoweSztuczne: boolean;
  wymiary: { dl: number; sz: number };
  sprzet: Partial<Record<KluczSprzetu, number>>; // stan 0..1 (zużycie maszyny)
  // —— ustawienia gracza ——
  koszenie: UstawieniaKoszenia;
  plan: { nawozenie: PoziomPlanu; nawadnianie: PoziomPlanu; oprysk: boolean; trening: BoiskoTreningu; auto: boolean; polewaniePrzedMeczem: boolean; logoNaWielkieMecze: boolean };
  // —— stan biologiczny ——
  wysokosc: number;     // mm aktualnie
  gestosc: number;      // 0..1 gęstość darni (poza mapą zużycia)
  korzenie: number;     // mm
  wilgoc: number;       // 0..1 wilgotność strefy korzeni
  azot: number;         // 0..1 odżywienie
  filc: number;         // mm warstwy filcu
  zbicie: number;       // 0..1 zbicie gleby
  rownosc: number;      // 0..1 równość płyty
  kolor: number;        // 0..1 intensywność zieleni
  choroba?: { rodzaj: Choroba; nasilenie: number; od: number };
  mrozUszk: number;     // 0..1 uszkodzenia mrozowe
  snieg: number;        // cm na płycie
  lod: boolean;
  zamarznieta: boolean;
  kretowiska: number;   // liczba kopców
  chwasty: number;      // 0..1
  stres: number;        // 0..1 stres cieplny/suszy
  zalanie: number;      // 0..1
  ostatniOprysk?: number;
  plandekaNa: boolean;
  /** siatka zużycia 12×8 (wzdłuż × wszerz): pokrycie trawą 0..1 */ mapa: number[];
  /** kiełkująca dosiewka: nr dnia wysiewu (życica 7–10 dni, wiechlina 14–21) */ dosiewka?: number;
  /** nowa darń z rolek: nr dnia ułożenia (ukorzenia się 2–3 tygodnie) */ darn?: number;
  // —— ludzie ——
  greenkeeper?: Greenkeeper;
  ludzie: Pomocnik[];
  // —— pieniądze ——
  budzet: { sezon: number; limit: number; wydano: number; pozycje: Record<string, number>; podgrzewanie: number; kary: number };
  // —— dzieje ——
  polozona: number; // nr dnia położenia obecnej nawierzchni
  ostatniaWymiana?: number;
  historia: ProbkaHistorii[]; // co 3 dni (ok. 2 sezony)
  zabiegi: WpisZabiegu[];     // ostatnie ~120
  kalendarz: ZaplanowanyZabieg[];
  oceny: OcenaMurawy[];       // ostatnie ~60
  imprezy: ImprezaNaStadionie[];
  projekty: ProjektMurawy[];
  przetarg?: PrzetargMurawy;
  sezonStat: { sezon: number; mecze: number; odwolane: number; kary: number; sumaOcen: number; ileOcen: number; minOcena: number; dniPodgrzewania: number; mmOpadu: number };
  nagrody: { sezon: number; miejsce: number; nazwa: string }[];
  pamiec: { ostatniNr: number; meczeLigi: number; meczeIn: number; skarga?: number; listopad?: number; uefaInsp?: number; protokolMies?: number; kmSync?: string };
  /** ostatni dzień meczowy u siebie: nr — do „koszenia dzień przed meczem” i polewania */ nastepnyMecz?: { nr: number; wielki: boolean; uefa: boolean; rywal?: string };
}

/** Pogoda dnia potrzebna modelowi (wycinek DzienPogody z generatora pogody). */
export interface PogodaMurawy { nr: number; mies: number; tSr: number; tMax: number; tMin: number; opad: number; swiezySnieg: number; pokrywa: number; zachm: number; gleba: number; mrozGleby: number; rodzaj: string; wiatr: number }

/** Kontekst klubu dla modelu (bez StanGry — tester i gra używają tego samego modelu). */
export interface KontekstMurawy {
  poziom: number; pojemnosc: number; zadaszenie: number; /** udział cienia od trybun 0..1 */ cien: number;
  /** dziś mecz na płycie: 0 = nie, 1 = mecz ligowy, >1 = mocniej (puchar, dogrywka) */ mecz: number;
  /** jednostki treningowe na płycie głównej dziś (0..2) */ trening: number;
  impreza?: ImprezaNaStadionie;
  ziarno: number;
}

/** Zdarzenie dnia z modelu (do wiadomości / dziennika). */
export interface ZdarzenieMurawy { kod: string; tekst: string; koszt?: number; waga?: number }
