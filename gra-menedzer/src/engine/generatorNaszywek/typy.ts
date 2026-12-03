// Typy generatora naszywek rozgrywek (src/engine/generatorNaszywek) — czysty TypeScript, bez React Native i three.js.
// Silnik opisuje naszywkę (co, gdzie, jak duża, skąd wiadomo); obraz dobiera UI (src/ui/naszywkiObraz.ts).

/** Rodzaj rozgrywek konkretnego meczu. */
export type RodzajRozgrywek =
  | "liga" | "baraz"                       // mistrzostwa ligi i baraże (stroje wg regulaminu ligi)
  | "pucharPolski" | "pucharZPN"           // STS Puchar Polski (szczebel centralny) / PP ZPN (wojewódzki, podokręgowy)
  | "superpuchar" | "superpucharZPN"      // Superpuchar Polski / regionalne superpuchary ZPN
  | "uefa"                                 // LM / LE / LK — od eliminacji
  | "reprezentacja"                        // mecze reprezentacji (UEFA/FIFA)
  | "sparing";                             // mecze towarzyskie

export type PucharUefa = "LM" | "LE" | "LK";
export type FazaUefa = "eliminacje" | "playoff" | "ligowa" | "pucharowa" | "final";
export type Organizator = "UEFA" | "FIFA" | "PZPN" | "Ekstraklasa S.A." | "ZPN" | "klub";
/** Pewność zasady: V — zweryfikowane w tekście dokumentu; V2 — źródło wtórne / praktyka udokumentowana; NV — niezweryfikowane
 *  (brak publicznego dokumentu); gra — konwencja gry (świadoma decyzja projektowa, opisana w README). */
export type Pewnosc = "V" | "V2" | "NV" | "gra";

export interface Rozgrywki {
  rodzaj: RodzajRozgrywek;
  /** nazwa do wyświetlenia (oficjalna, z sezonu) */ nazwa: string;
  /** szczebel ligi klubu w tym meczu (1 = Ekstraklasa … 9 = klasa C) */ poziom: number;
  /** wewnętrzna nazwa ligi (dane gry) — do emblematu ZPN/podokręgu */ nazwaLigi?: string;
  uefa?: PucharUefa; fazaUefa?: FazaUefa;
  /** STS PP / PP ZPN: od ćwierćfinału (PZPN przejmuje powierzchnie reklamowe stadionu) */ cwiercfinalPlus?: boolean;
  /** reprezentacja: rodzaj meczu */ repr?: "eliminacjeME" | "ligaNarodow" | "eliminacjeMS" | "turniej" | "towarzyski";
  organizator: Organizator;
  sezon: number;
}

/** Zasób graficzny gry (UI → src/ui/naszywkiObraz.ts). Loga UEFA/Ekstraklasy/Betclic — wg zasad gry (README, „Logo chronione”). */
export type KluczZasobu = "ekstraklasaZnak" | "l1" | "l2" | "l3" | "pucharpolski" | "superpuchar" | "lm" | "le" | "lk";

export type Emblemat =
  | { typ: "liga"; nazwaLigi: string; poziom: number; zpn?: boolean } // emblemat ligi/podokręgu (dobór jak LogoLigi); zpn — znak związku województwa
  | { typ: "zasob"; klucz: KluczZasobu }
  | { typ: "sponsor"; nazwa: string }                            // wymyślona marka (logoSponsora) — np. sponsor tytularny epoki
  | { typ: "tekst"; tekst: string; tlo: string; kolor: string }; // naszywka tekstowa (np. RESPECT, rocznica, 11 listopada)

/** Miejsce na koszulce (perspektywa zawodnika: prawy rękaw = prawa ręka zawodnika). */
export type MiejsceNaszywki =
  | "rekawPrawy" | "rekawPrawyPod"   // naszywka rozgrywek / pod nią druga (sponsor rozgrywek, kampania UEFA)
  | "rekawLewy"                       // drugi rękaw (PP: logo pucharu na obu rękawach; reprezentacje: kampania)
  | "sliniak"                        // przód pod kołnierzykiem, centralnie (sponsor tytularny Betclic 1./2./3. Ligi)
  | "plecyNadNazwiskiem"             // 1. Liga: sponsor rozgrywek nad nazwiskiem
  | "piersNadHerbem";                // oznaczenia mistrza (gwiazdki, tarcza) — FIFA Club World Cup na piersi

export interface StylNaszywki { tlo?: string; obwodka: string; promien: number; zlota?: boolean }

export interface Naszywka {
  id: string;
  nazwa: string;
  emblemat: Emblemat;
  miejsce: MiejsceNaszywki;
  /** maksymalna powierzchnia wg regulaminu (cm²) */ maxCm2?: number;
  styl: StylNaszywki;
  pewnosc: Pewnosc;
  zrodla: string[];
  uwaga?: string;
}

export type WersjaStroju = "ligowa" | "pucharowa" | "uefa" | "reprezentacja" | "sparingowa";

export interface NaszywkiMeczu {
  rozgrywki: Rozgrywki;
  wersja: WersjaStroju;
  naszywki: Naszywka[];
  /** udokumentowany brak naszywki (gdy lista pusta albo gdy w realu się jej nie nosi) */ brak?: string;
  /** stały klucz zestawu (wykrywanie zmiany przy awansie/spadku/zmianie sponsora) */ klucz: string;
}

/** Opis meczu przyjmowany przez generatory (MeczLive, para z terminarza albo opis jawny). */
export type MeczOpis =
  | string
  | null
  | undefined
  | {
      poziom?: number;
      puchar?: { nazwa?: string } | null;
      nazwa?: string;
      rodzaj?: RodzajRozgrywek;
      uefa?: PucharUefa;
      fazaUefa?: FazaUefa;
      repr?: Rozgrywki["repr"];
      cwiercfinalPlus?: boolean;
    };
