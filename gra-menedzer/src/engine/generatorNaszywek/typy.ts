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
/** Rodzaj meczu reprezentacji: każdy ma własną odznakę na rękawie (towarzyskie — bez odznaki rozgrywek). */
export type ReprRodzaj =
  | "towarzyski" | "ligaNarodow" | "ligaNarodowFinaly"
  | "eliminacjeME" | "turniejME" | "eliminacjeMS" | "turniejMS"
  | "turniej"                                                     // dawny ogólny „turniej” (zapisy) = turniej finałowy ME
  | "eliminacjeU21" | "turniejU21" | "eliminacjeU19" | "turniejU19" | "eliminacjeU17" | "turniejU17" | "msU20" | "msU17"
  | "kontynentalny" | "eliminacjeKontynentalne" | "olimpijski";
/** Wzory własnych odznak rozgrywek (src/ui/odznakaRekawa.ts → uriOdznakiRozgrywek) — oryginalne, bez logotypów organizatorów. */
export type WzorOdznaki =
  | "pp" | "ppZpn" | "superpuchar" | "lm" | "le" | "lk" | "klubowyMS"
  | "ln" | "lnFinaly" | "elEuro" | "euro" | "elMs" | "ms"
  | "elU21" | "u21" | "elU19" | "u19" | "elU17" | "u17" | "msU20" | "msU17"
  | "kontynentalny" | "elKontynentalny" | "olimpijski" | "mistrzSwiata" | "gwiazdki"
  | "uefaFundacja"      // kampania UEFA w pucharach klubowych: UEFA Foundation for Children (pod odznaką rozgrywek)
  | "zwyciezcaEuro"     // odznaka zwycięzcy EURO (UEFA Equipment Regulations 2026 art. 39.01)
  | "ligaZagraniczna";  // znak ligi krajowej klubu zagranicznego (podpis = kod federacji; obraz: ui/naszywkiZagraniczne.ts, tylko oryginał)
export type FazaUefa = "eliminacje" | "playoff" | "ligowa" | "pucharowa" | "final"
  /** paczka P3: Superpuchar UEFA (obrońca LM – obrońca LE); `uefa` = tytuł, którego klub broni */ | "superpuchar";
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
  /** reprezentacja: rodzaj meczu (generatorNaszywek/reprezentacje.ts) */ repr?: ReprRodzaj;
  /** reprezentacja: kod FIFA kraju drużyny (POL, BRA…) — gwiazdki mistrza świata, odznaki obrońcy tytułu */ kraj?: string;
  /** reprezentacja: kategoria wiekowa (A, U21…) */ kat?: string;
  /** reprezentacja: rok turnieju (EURO 2028, MŚ 2030) — napis na odznace */ rok?: number;
  /** rozgrywki kontynentalne spoza UEFA/FIFA: skrót (np. „Copa América”) i konfederacja — generowana odznaka */ skrot?: string; konf?: string;
  organizator: Organizator;
  sezon: number;
  /** klub zagraniczny (kod federacji UEFA, np. ENG): rozgrywki jego kraju — naszywki generatorNaszywek/zagraniczne.ts */ krajKlubu?: string;
}

/** Zasób graficzny gry (UI → src/ui/naszywkiObraz.ts). Loga UEFA/Ekstraklasy/Betclic — wg zasad gry (README, „Logo chronione”). */
export type KluczZasobu = "ekstraklasaZnak" | "ekstraklasaRekaw" | "ekstraklasaRekaw100" | "l1" | "l2" | "l3" | "pucharpolski" | "superpuchar" | "lm" | "le" | "lk";

export type Emblemat =
  | { typ: "liga"; nazwaLigi: string; poziom: number; zpn?: boolean; /** województwo klubu (znak ZPN dla PP ZPN — liga centralna nie wskazuje związku) */ woj?: string; /** skrót związku (zapasowa odznaka PP ZPN) */ podpis?: string } // emblemat ligi/podokręgu (dobór jak LogoLigi); zpn — znak związku województwa
  | { typ: "zasob"; klucz: KluczZasobu }
  | { typ: "sponsor"; nazwa: string }                            // wymyślona marka (logoSponsora) — np. sponsor tytularny epoki
  | { typ: "tekst"; tekst: string; tlo: string; kolor: string } // naszywka tekstowa (np. RESPECT, rocznica, 11 listopada)
  /** własna odznaka rozgrywek (oryginalny wzór gry): rok turnieju, liczba (gwiazdki / triumfy), wariant obrońcy / honorowy,
   *  podpis (skrót ZPN, skrót rozgrywek kontynentalnych), konf (kolory konfederacji) */
  | { typ: "odznaka"; wzor: WzorOdznaki; rok?: number; liczba?: number; wariant?: "obronca" | "honor"; podpis?: string; konf?: string;
      /** reprezentacje: klucz katalogu, gospodarze i kategoria edycji (engine/naszywkiReprezentacji) */ klucz?: string; gosp?: string[]; kat?: string;
      /** paczka P3: niebieski element „debiut” w odznace LM (pierwszy występ zawodnika w LM, od fazy ligowej 2026/27) */ debiut?: boolean };

/** Miejsce na koszulce (perspektywa zawodnika: prawy rękaw = prawa ręka zawodnika). */
export type MiejsceNaszywki =
  | "rekawPrawy" | "rekawPrawyPod"   // naszywka rozgrywek / pod nią druga (sponsor rozgrywek, kampania UEFA)
  | "rekawLewy"                       // drugi rękaw (reprezentacje: kampania UEFA; STS PP od 2025/26 tylko na prawym + śliniak)
  | "piersSrodek"                    // PK101: środek piersi w linii herbu i producenta (partner główny Ekstraklasy — LOTTO)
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
      /** mecz towarzyski bez nazwy rozgrywek (szybki mecz): strój bez naszywek ligi */ towarzyski?: boolean;
      /** reprezentacja: kod FIFA, kategoria, rok turnieju, skrót i konfederacja rozgrywek kontynentalnych */
      kraj?: string; kat?: string; rok?: number; skrot?: string; konf?: string;
    };
