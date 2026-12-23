// Generator sponsorów klubu gracza — typy stanu (s.sponsoring) i warunków umowy (Sponsor.umowa).
// Wszystkie pola opcjonalne / tworzone leniwie: stare zapisy działają bez migracji danych.
import type { Sponsor, SponsorTyp } from "../types";

/** Szczebel rozgrywek z punktu widzenia rynku sponsorskiego. */
export type SzczebelSponsorski = "ekstraklasa" | "liga1" | "liga2" | "liga3" | "liga4" | "liga5" | "okregowa" | "klasaA" | "klasaB";

/** Branża firmy (decyduje o prawie reklamy, wyłączności i konfliktach). */
export type KodBranzy =
  | "budownictwo" | "deweloper" | "energetyka" | "paliwa" | "logistyka" | "motoryzacja" | "spozywcza" | "piekarnia" | "gastronomia"
  | "handel" | "rolnictwo" | "meble" | "okna" | "it" | "telekom" | "finanse" | "ubezpieczenia" | "medycyna" | "farmacja" | "napoje"
  | "piwo" | "bukmacher" | "media" | "edukacja" | "odziezSportowa" | "turystyka" | "przemysl" | "uslugi" | "samorzad" | "przewozy"
  | "kosmetyki" | "recykling"
  // branże z ograniczeniami / zakazane (oferty pojawiają się, ale przepisy je blokują)
  | "alkoholMocny" | "tyton" | "polityka" | "bukmacherNielegalny";

/** Świadczenie barterowe (rzeczowe) zamiast części gotówki. */
export type RodzajBarteru = "paliwo" | "catering" | "bus" | "sprzet" | "woda" | "materialy" | "uslugiMedyczne" | "samochod" | "reklamaMedia" | "drukProgramu" | "herbata";

export interface Barter { rodzaj: RodzajBarteru; wartoscRoczna: number; opis: string }

export interface PremieUmowy {
  awans?: number; utrzymanie?: number; puchar?: number; europa?: number; mistrzostwo?: number;
  /** premia za średnią frekwencję w sezonie ≥ prog (widzów) */ frekwencja?: { prog: number; kwota: number };
}

export interface KlauzuleUmowy {
  /** po spadku kwota spada o ten ułamek (0,3 = −30%) */ spadekObnizka?: number;
  /** po awansie kwota rośnie o ten ułamek */ awansPodwyzka?: number;
  /** klauzula etyczna: skandal (po stronie klubu albo sponsora) = rozwiązanie bez kary */ skandal?: boolean;
  /** wyłączność branżowa: klub nie podpisze innego sponsora z tej branży */ wylacznosc?: boolean;
  /** opcja przedłużenia o sezon na tych samych warunkach (dla klubu) */ opcjaPrzedluzenia?: boolean;
}

export interface WymogiUmowy {
  bandy: boolean; program: boolean; /** posty w mediach klubu na miesiąc */ socialMies: number;
  /** eventy sponsorskie w sezonie */ eventySezon: number; /** wizyty zawodników w firmie w sezonie */ wizytySezon: number;
  /** miejsca w loży VIP na mecz */ lozaVip: number; /** logo na stroju treningowym / ściance wywiadów */ trening?: boolean;
}

export type ZrodloOferty = "agencja" | "bezposrednio" | "lokalny" | "bylyZawodnik" | "gmina" | "barter" | "konkurencja" | "jubileusz" | "przedluzenie" | "start";

export interface WarunkiUmowy {
  id: string;
  branza: KodBranzy;
  /** pełna nazwa firmy (z formą prawną) — na nośnikach krótka marka z Sponsor.nazwa */ firma?: string;
  wielkosc: "mikro" | "mala" | "srednia" | "duza";
  /** kwota stała w chwili podpisu (Sponsor.wartosc może się zmienić klauzulą) */ kwotaStala: number;
  premie: PremieUmowy;
  klauzule: KlauzuleUmowy;
  barter?: Barter;
  /** umowa sprzętowa (sponsor techniczny): sprzęt o wartości rocznej + gotówka w Sponsor.wartosc */ sprzet?: { wartoscRoczna: number; komplety: number };
  wymogi: WymogiUmowy;
  /** umowa przez agencję marketingową — prowizja z kwoty (płaci klub) */ agencja?: { nazwa: string; prowizja: number };
  /** bukmacher: numer zezwolenia Ministra Finansów (wymyślony format) */ licencjaMF?: string;
  zrodlo: ZrodloOferty;
  podpisano: { sezon: number; dzien: number };
  /** 0–100 */ satysfakcja: number;
  /** prezes / właściciel firmy (osoba z DNA w stanSponsoringu.osoby) */ prezesId?: string;
  /** zmiana sponsora na stroju w trakcie sezonu: zgłoszenie wzoru stroju do organizatora */ zgloszenie?: { stan: "oczekuje" | "zatwierdzone"; doDnia: number };
  /** pierwszy sezon współpracy (dla jubileuszy i lojalności) */ odSezonu: number;
  /** sponsor nie przedłuży (np. po odmowie wpływu na skład) */ nieprzedluzy?: boolean;
  /** sponsor ograniczył świadczenia (niska satysfakcja) */ wstrzymanyBarter?: boolean;
  /** 2.1.19 P81: ulga sponsoringowa sponsora (podstawa z ustawy, forma podatku, roczna oszczędność podatku) */ ulga?: { pkt: 1 | 3 | null; podatek: string; oszczednosc: number };
}

/** Oferta (z negocjacjami) — Sponsor gotowy do podpisu + stan rozmów. */
export interface OfertaSponsora {
  id: string;
  sponsor: Sponsor & { umowa: WarunkiUmowy };
  /** opis pochodzenia oferty („przez agencję…”, „były zawodnik klubu…”) */ opis: string;
  /** do którego dnia (licznik dni gry) oferta jest ważna */ wazna: number;
  runda: number; cierpliwosc: number;
  /** ukryta granica: ile maksymalnie sponsor dołoży (mnożnik kwoty wyjściowej) */ granica: number;
  kwotaWyjsciowa: number;
  status: "otwarta" | "kontra" | "wycofana" | "podpisana" | "odrzucona";
  ostatniaOdpowiedz?: string;
  /** oferta zablokowana prawem (pokazujemy, ale nie da się podpisać) */ blokada?: string;
  /** oferta konkurencyjna wobec obecnej umowy w slocie */ konkurencja?: boolean;
}

export interface OsobaSponsora { id: string; imie: string; nazwisko: string; dna: number; rola: string; firma: string; bylyZawodnik?: boolean; wiek: number }

export interface OpcjaSprawy { id: string; etykieta: string; opis?: string }
export interface SprawaSponsora {
  id: string; kod: string; tytul: string; tekst: string; sponsor?: string; typ?: SponsorTyp;
  opcje: OpcjaSprawy[]; domyslna: string; termin: number; dzien: number; sezon: number;
  dane?: Record<string, string | number | boolean>;
  rozstrzygnieta?: { opcja: string; tekst: string };
}

export interface RaportMiesiaca {
  klucz: string; // rrrr-mm
  sezon: number;
  pozycje: { nazwa: string; typ: SponsorTyp; ekwiwalent: number; kwota: number; widzowieStadion: number; widzowieTv: number; zasiegSocial: number; satysfakcja: number }[];
}

export interface WpisHistorii { nazwa: string; typ: SponsorTyp; branza?: KodBranzy; od: number; do: number; wartosc: number; powod: string; satysfakcja?: number }

export interface StanSponsoringu {
  wersja: 1;
  dzien: number;
  oferty: OfertaSponsora[];
  sprawy: SprawaSponsora[];
  historia: WpisHistorii[];
  raporty: RaportMiesiaca[];
  osoby: OsobaSponsora[];
  realizacja: Record<string, { sezon: number; posty: number; eventy: number; wizyty: number; mecze: number; loza: number }>;
  /** poziom obsługi partnerów (dział marketingu / wolontariusze) */ obsluga: "minimalna" | "standard" | "premium";
  ostatniMecz?: string;
  frekwencja: { sezon: number; suma: number; mecze: number; tv: number };
  flagi: Record<string, number>;
  wierzytelnosci: { nazwa: string; kwota: number; sezon: number; odzysk?: number }[];
  dziennik: { dzien: number; sezon: number; tekst: string }[];
  /** ostatnie poszukiwanie partnera dla slotu (licznik dni) */ szukano: Record<string, number>;
  licznik: number;
  /** ile wiadomości już przejrzano pod kątem skandali */ wiadomosciWidziane?: string;
}
