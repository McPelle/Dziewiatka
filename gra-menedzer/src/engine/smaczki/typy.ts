// Smaczki (łatka 2.0.6) — typy. Liść: importuje tylko typy. Moduł WSPÓLNY dla kariery menedżera (kadra i akademia klubu
// gracza) i kariery zawodnika (postać gracza) — te same reguły dla każdej osoby, różni się tylko, kto podejmuje decyzję.
// Zapis: StanGry.smaczki (StanSmaczkow). Każde pole opcjonalne lub z wartością domyślną — stare zapisy działają.

/** Kody podmodułów (punkty łatki). 16–30 dopisuje kolejna część łatki — wystarczy nowy kod i moduł w rejestrze (rejestr.ts). */
export type KodSmaczku =
  | "szkola" | "dieta" | "zdrowie" | "bliscy" | "plebiscyty" | "rekordy" | "galeria" | "badania" | "prywatne"
  | "praca" | "dojazdy" | "pieniadze" | "media" | "lokalnie" | (string & {});

/** Wpis dziennika osoby (UI obu trybów; kariera zawodnika — także raport dnia). */
export interface WpisLogS { d: number; data: string; ikona: string; tekst: string; waga: 1 | 2 | 3; kod: KodSmaczku }

/** Skutki decyzji lub zdarzenia — jedna funkcja `zastosujSkutki` dla wszystkich punktów (wplyw.ts). */
export interface Skutki {
  morale?: number; forma?: number; kondycja?: number; pop?: number; kasa?: number; sen?: number; stres?: number;
  relTrener?: number; relRodzina?: number; relAgent?: number; relPraca?: number; nauka?: number;
  atr?: Partial<Record<string, number>>; podatnosc?: number;
  /** nieobecność na najbliższym meczu (decyzja osoby — np. praca, wesele) */
  nieobecny?: string;
}

export interface OpcjaDecyzji { kod: string; tekst: string; skutki: Skutki; opis?: string; koszt?: number; wymaga?: "kasa" | "urlop" | "naZadanie" | "auto" }
/** Decyzja czekająca na wybór (kariera zawodnika — gracz; kariera menedżera — AI zawodnika albo menedżer przy sprawach klubu). */
export interface DecyzjaS {
  id: string; kod: KodSmaczku; rodzaj: string; d: number; doDnia: number; tytul: string; opis: string;
  opcje: OpcjaDecyzji[]; kto: "osoba" | "klub"; wybor?: string; kiedy?: number; auto?: boolean;
}

// ——— 1. szkoła / matura ———
export type TypSzkoly = "sms" | "liceumSport" | "liceum" | "technikum" | "branzowa" | "studia" | "brak";
export interface SzkolaS {
  typ: TypSzkoly; klasa: number; klasMax: number; nazwa: string;
  srednia: number;     // 2,0–6,0
  frekwencja: number;  // 0–100 %
  nauka: number;       // 0–100 — przygotowanie (rośnie z nauką, spada z obciążeniem)
  rozszerzenie: string; // przedmiot rozszerzony na maturze
  matura?: { rok: number; wyniki: Record<string, number>; zdana: boolean; poprawka?: boolean };
  ukonczona?: boolean;
  zwolnienia: number;  // dni zwolnień na mecze/zgrupowania w roku szkolnym
}

// ——— 2. dieta i sen ———
export type PlanDiety = "swobodna" | "zbilansowana" | "sportowa" | "redukcja" | "masa";
export interface DietaS {
  plan: PlanDiety; sen: number /* godziny docelowe */; senOst: number /* średnia z 7 dni */; jakosc: number /* 0–100 nawyki */;
  suple: "brak" | "certyfikowane" | "niepewne"; dlugSnu: number; // narastający dług snu (h)
  posilekPoMeczu?: boolean;
}

// ——— 3. kontuzje i fizjoterapia ———
export type ProgramRehab = "szybki" | "standard" | "pelny";
export interface ZdrowieS {
  program?: ProgramRehab; prywatnyFizjo: boolean; nfz?: number /* dzień wizyty w poradni (kolejka NFZ) */;
  sesje: number; prewencja: number /* 0–100 nawyk ćwiczeń prewencyjnych */; urazId?: string;
  historia: { sezon: number; typ: string; dni: number; program: ProgramRehab }[];
}

// ——— 4. rodzina i agent ———
export interface BliscyS {
  rodzice: number /* wsparcie 0–100 */; presja: number /* 0–100 */; partner: number /* relacja 0–100, -1 brak */;
  agent: number /* zaufanie do agenta 0–100, -1 brak */; meczeRodzicow: number; ostKontaktAgenta?: number;
}

// ——— 5–6. plebiscyty, nagrody, rekordy ———
export interface WyroznienieS { sezon: number; nazwa: string; miejsce: number; organizator: string; kategoria: string }
export interface RekordyS {
  goleMecz: number; serieGol: number; seriaGolAkt: number; notaMax: number; meczeBezPorazki: number; seriaBezPorAkt: number;
  hatTricki: number; jubileusze: string[]; meczeKlub: Record<string, number>;
}

// ——— 8. badania i antydoping ———
export interface BadaniaS {
  kontrole: { d: number; data: string; wynik: "negatywny" | "pozytywny" | "w toku"; po: string }[];
  tue?: { lek: string; do: number }; zawieszenieDo?: number; ostrzezenia: number;
}

// ——— 9. życie prywatne ———
export interface PrywatneS {
  mieszkanie: "rodzice" | "wynajem" | "kredyt" | "internat" | "wlasne"; auto: "brak" | "uzywane" | "nowe";
  hobby: string; noc: number /* skłonność do nocnych wyjść 0–100 */; przyjaciele: number /* 0–100 */;
}

// ——— 11. praca / studia ———
export interface PracaS {
  zawod: string; etat: "pelny" | "pol" | "zmiany" | "dorywcza" | "brak"; fizyczna: boolean; pensja: number /* brutto/mies. */;
  stazLat: number; urlop: number /* dni pozostałe w roku */; naZadanie: number /* z 4 w roku */; relacja: number /* z szefem 0–100 */;
  studia?: { kierunek: string; tryb: "stacjonarne" | "niestacjonarne"; rok: number; lat: number; od?: number /* rok kalendarzowy rozpoczęcia */ };
  rok: number /* rok kalendarzowy limitów */;
}

// ——— 12. dojazdy ———
export type SrodekDojazdu = "auto" | "pociag" | "bus" | "rower" | "podwozka" | "pieszo";
export interface DojazdS { km: number; srodek: SrodekDojazdu; minuty: number; spoznienia: number; kosztMies: number; zwrot: number /* zł/km od klubu (0 = brak) */ }

// ——— 13. pieniądze ———
export type FormaUmowy = "amatorska" | "zlecenie" | "kontrakt" | "oPrace" | "zaMecz";
export interface PortfelS {
  saldo: number; forma: FormaUmowy; stypendium: number /* zł/mies. z gminy */; premiaWygrana: number;
  mies: { m: string; przychody: Record<string, number>; wydatki: Record<string, number> }[];
}

// ——— 14. lokalne media ———
export interface MediaLokS { artykuly: { d: number; data: string; tytul: string; ocena?: number; medium: string }[]; jedenastki: number; glosyKibicow: number; zawodnikMeczu: number }

// ——— 15. życie lokalne ———
export interface LokalnieS { udzial: { d: number; rodzaj: string; nazwa: string }[]; kampy: number; turnieje: number }

/** Stan jednej osoby (zawodnik kadry menedżera albo postać gracza). */
export interface OsobaS {
  zid: string; klub: string; sezon: number;
  log: WpisLogS[]; nowe: number;
  decyzje: DecyzjaS[]; historiaDecyzji: { d: number; tytul: string; wybor: string; auto: boolean }[];
  szkola?: SzkolaS; dieta: DietaS; zdrowie: ZdrowieS; bliscy: BliscyS; badania: BadaniaS; prywatne: PrywatneS;
  praca?: PracaS; dojazd: DojazdS; portfel: PortfelS; media: MediaLokS; lokalnie: LokalnieS; rekordy: RekordyS;
  wyroznienia: WyroznienieS[];
  mig: { mk: number; gk: number; uraz?: string };
  stres: number; // 0–100 — suma napięć (matura, sesja, długi, korki, konflikt w pracy)
  ost: Record<string, number>; // dzień ostatniego zdarzenia danego rodzaju (bez powtórek)
  /** rozszerzenia punktów 16–30 (rejestr.ts) — każdy moduł trzyma tu swój stan pod własnym kodem */
  ext?: Record<string, unknown>;
}

// ——— klub: Galeria Sław, rekordy, media, kalendarz lokalny ———
export interface CzlonekGalerii {
  id: string; imie: string; nazwisko: string; zid?: string; dna?: number; poz?: string; lata: string; mecze: number; gole: number;
  kategoria: "legenda" | "wychowanek" | "snajper" | "kapitan" | "zasluzony" | "trener";
  opis: string; sezon: number /* sezon wprowadzenia */; generowany?: boolean;
}
export interface RekordKlubu { kod: string; opis: string; wartosc: number; kto: string; zid?: string; sezon: number }
export interface MediaKlubu { gazeta: string; fanpage: string; radio: string; portal: string }
export interface WydarzenieLokalne { id: string; rodzaj: "dniMiasta" | "festyn" | "dozynki" | "turniejOrlikow" | "kamp" | "mikolajki" | "piknik"; nazwa: string; iso: string; dni: number; platne?: number }
export interface KlubS {
  galeria: CzlonekGalerii[]; rekordy: RekordKlubu[]; media?: MediaKlubu; kalendarz?: { sezon: number; lista: WydarzenieLokalne[] };
  seed?: boolean; rekInit?: boolean; snapMies?: { m: string; dane: Record<string, [number, number, number]> };
  pilkarzMiesiaca: { m: string; zid: string; kto: string; glosy: number }[];
}

export interface WynikPlebiscytu {
  rok: number; nazwa: string; organizator: string; obszar: string; klubId: string;
  kategorie: { kategoria: string; lista: { zid: string; kto: string; klub: string; glosy: number }[] }[];
}

export interface StanSmaczkow { v: 1; osoby: Record<string, OsobaS>; kluby: Record<string, KlubS>; plebiscyty: WynikPlebiscytu[]; n: number; sezon?: number; ostDzien?: number; /** łatka 1.19: średni skutek smaczków na zawodnika kadry klubu gracza w sezonie (rownowaga/smaczkiAI.ts) */ rown?: { sezon: number; morale: number; forma: number } }
