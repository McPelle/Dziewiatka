// Taktyka zespołu (sesja 6) — typy wspólne. Stan w zapisie jest opcjonalny (stare zapisy działają bez migracji).

/** Plan stałych fragmentów (P32) — edytor SFG gracza, asystent AUTO i trener AI zapisują go w tej samej postaci. */
export interface PlanSfg {
  rozne: {
    /** obrona rożnych: strefa / krycie indywidualne / mieszane */
    obrona: "strefowe" | "indywidualne" | "mieszane";
    /** blok (zasłona) przy własnym rożnym: zawodnik ustawia się na drodze rywala kryjącego najgroźniejszego (bez kontaktu) */
    blok: boolean;
    /** rozegranie krótko (dwójkowa przy chorągiewce) zamiast wrzutki */
    krotko: boolean;
    /** wrzutka: na bliższy słupek / na dalszy / mieszana */
    strefa: "bliski" | "daleki" | "mieszane";
    /** kto idzie w pole karne na główki (id) */
    naGlowki: string[];
  };
  wolne: {
    /** ilu zawodników w murze przy wolnym rywala (0 = bez muru) */
    mur: number;
    /** zasłona przy własnym wolnym (zawodnicy zasłaniają bramkarzowi piłkę) */
    zaslona: boolean;
    /** wolne bezpośrednie: strzał / dośrodkowanie / mieszane */
    styl: "mieszane" | "strzal" | "dosrodkowanie";
  };
  /** kolejka wykonawców rzutów karnych (także seria po dogrywce) */
  karne: string[];
  auty: {
    /** wykonawca wrzutów z autu (id) */
    wykonawca?: string;
    /** długie wrzuty w pole karne */
    dlugie: boolean;
  };
}

/** Stan taktyki zespołu w `s.taktyka.zespol` (klub gracza). AI liczy ten sam plan w locie (planZespolu). */
export interface TaktykaZespoluStan {
  /** krycie indywidualne konkretnego rywala: id naszego zawodnika → id rywala */
  kryj?: Record<string, string>;
  sfg?: PlanSfg;
}

/** Zgranie instrukcji (P38): klucz zestawu instrukcji i poziom 0–10 (mecze + treningi zgrania). */
export interface ZgranieInstrukcji { klucz: string; poziom: number }

/** Pełny plan drużyny na mecz — ten sam dla klubu gracza i klubu AI. */
export interface PlanZespolu {
  klubId: string;
  instr: Record<string, string[]>; // nowe instrukcje indywidualne (sesja 6): id → kody
  kryj: Record<string, string>;
  sfg: PlanSfg;
  jakosc: number;   // jakość wykonania 0,3–1 (licencja/sztab, inteligencja, zgranie formacji)
  zgranie: number;  // zgranie instrukcji 0–1
}

/** Efekt planu w meczu (mnożniki, ≈1 dla przeciętnego planu). */
export interface EfektZespolu {
  atak: number;      // własne oczekiwane gole
  przeciek: number;  // oczekiwane gole rywala
  kartki: number;    // kartki drużyny
  zmeczenie: number; // spadek kondycji
  rozny: number;     // udział goli z rożnych (wraz z długimi autami)
  wolny: number;     // udział goli z wolnych
  waga: Record<string, number>; // waga strzelecka zawodników (krycie indywidualne → cel rywala)
  opis: string[];
}

/** Stan meczu na żywo (m.tz): reakcje trenerów na zmianę ustawienia (P37) i po straconym golu (P42). */
export interface StanLiveZespolu {
  formacje: { dom: string; gosc: string };
  reakcje: { sd: "dom" | "gosc"; min: number; na: string; formacja: string }[];
  poStracie: { dom?: { do: number; r: number }; gosc?: { do: number; r: number } };
}
