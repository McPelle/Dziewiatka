// Stan modułu „Akademia klubu” (engine/akademia). Zapis celowo mały: wszystko, co da się wyliczyć z DNA juniora, daty
// gry i żywego stanu (szkoła, oceny, rodzice, wiek biologiczny, testy motoryczne, ścieżka rozwoju), liczone jest przy
// wyświetleniu. W zapisie zostają tylko decyzje gracza, umowy, agenci, kronika i rozliczenia.
// Wszystkie pola opcjonalne — stare zapisy dostają stan przy pierwszym użyciu (stanAkademii), migracja w ui/zapis.ts.

/** Poziomy Programu Certyfikacji PZPN dla Szkółek Piłkarskich (od 2025: Grassroots — zielony; Elite — brązowy, srebrny, złoty). */
export type PoziomCertyfikatu = "brak" | "zielony" | "brazowy" | "srebrny" | "zloty";

/** Umowa zawodnika z akademią: szkoleniowa (z rodzicami, bez wynagrodzenia) albo pierwszy kontrakt zawodowy. */
export interface UmowaAkademii { typ: "szkoleniowa" | "zawodowa"; od: number; do: number; stypendium: number }

/** Agent / menedżer, który krąży wokół juniora (osoba generowana — DNA z trwałego klucza). */
export interface AgentJuniora {
  id: string; imie: string; nazwisko: string; dna: number;
  zid: string;          // zawodnik
  od: number;           // licznik tygodni akademii, od którego krąży
  presja: number;       // 0..100 — jak blisko jest „wyciągnięcia” chłopaka
  klub?: string;        // klub, który stoi za agentem (nazwa)
  zagr?: string;        // albo akademia za granicą („z niemieckiej Bundesligi”)
}

/** Osoba akademii przechowywana w zapisie (legendarny trener juniorów, gdy klub nie ma go w „życiu klubu”). */
export interface OsobaAkademii { id: string; imie: string; nazwisko: string; dna: number; rola: "legenda" | "koordynator"; wiek: number; od: number }

/** Polityka akademii — decyzje gracza. */
export interface PolitykaAkademii {
  skladka: number;          // miesięczna składka rodziców (zł) — 0 = szkolenie bezpłatne
  korektaRae: boolean;      // przy naborze pilnujemy późno urodzonych (efekt daty urodzenia)
  obozy: boolean;           // letni obóz i zimowe zgrupowanie roczników
  internat: boolean;        // klub opłaca internat dla dojeżdżających z daleka
  sms: boolean;             // współpraca ze szkołą mistrzostwa sportowego (klasy sportowe, plan pod treningi)
  uksPartnerzy: number;     // liczba UKS-ów / szkółek partnerskich (umowy o współpracy)
  /** 2.1.20: false — gracz prowadzi nabór sam; inaczej dyrektor akademii uzupełnia grupy U-17/U-19 do minimum (juniorzy.ts) */
  naborDyrektor?: boolean;
}

/** Rozliczenie akademii w sezonie (zł). Tylko przepływy DODATKOWE wobec planu budżetu klubu (generatorFinansow). */
export interface KsiegaAkademii {
  sezon: number;
  certyfikat: number;   // dotacja w Programie Certyfikacji (szkolenie dzieci do U-13)
  granty: number;       // granty (program ministerialny dla małych klubów, fundacje) i dotacje celowe gminy
  skladki: number;      // różnica składek względem typowej stawki (polityka gracza)
  obozy: number;        // saldo obozów i zgrupowań
  stypendia: number;    // stypendia z umów zawodowych (koszt — ujemne)
  internat: number;     // internat i dojazdy (koszt — ujemne)
  kary: number;         // kary i opłaty (koszt — ujemne)
  ekwiwalenty: number;  // ekwiwalenty i udziały z odejść wychowanków (informacyjnie — wpływają przez rynek)
}

export interface WpisKroniki { sezon: number; tyg: number; ikona: string; tekst: string }

/** Wynik kadry wojewódzkiej w Pucharze im. K. Deyny (U-14) / im. K. Górskiego (U-13). */
export interface PucharKadr { sezon: number; deyna?: string; gorski?: string; powolani: string[] }

export interface StanAkademii {
  wersja: 1;
  klubId: string;
  /** licznik tygodni (wywołań tygodniowych) — do terminów i rytmu wydarzeń */
  tyg: number;
  cert: { poziom: PoziomCertyfikatu; od: number; ocena?: number; wizyty: number; wniosek?: PoziomCertyfikatu };
  polityka: PolitykaAkademii;
  umowy: Record<string, UmowaAkademii>;
  agenci: AgentJuniora[];
  osoby: OsobaAkademii[];
  ksiega: KsiegaAkademii[];          // ostatnie sezony (max 6), bieżący na końcu
  kronika: WpisKroniki[];            // najnowsze pierwsze (max 60)
  zdjecia: number[];                 // sezony, w których zrobiono zdjęcie roczników
  zloty?: { rocznik: number; sezon: number };
  puchary: PucharKadr[];             // max 6
  licznik: number;
  /** ostatni sezon rozliczenia rocznego (sezonAkademii) */
  sezonRozl?: number;
  /** id juniorów z kontuzją wzrostową: [nazwa, tydzień końca] */
  wzrostowe?: Record<string, [string, number]>;
  /** ostatni tydzień komunikatu „szkolnego” i rodzicielskiego (bez spamu) */
  ostSzkola?: number; ostRodzice?: number; ostAgent?: number;
  /** wychowankowie, którzy odeszli (do zakładki „Wychowankowie”) — id + skąd/dokąd */
  odejscia?: { id: string; n: string; sezon: number; do: string; kwota: number; powod: string }[];
}
