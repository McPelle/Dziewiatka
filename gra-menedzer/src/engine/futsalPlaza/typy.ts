// Futsal i piłka plażowa (2.0.6 B) — typy. Czynny piłkarz 11-osobowy gra „drugą dyscyplinę” w innym klubie
// (albo w sekcji futsalu własnego klubu), na zasadach łączenia dyscyplin; mecze symulowane, tabele, statystyki.
export type Dyscyplina = "futsal" | "plaza";
export type Klauzula = "dozwolone" | "zaZgoda" | "zakaz";
export type StatusZgody = "niepotrzebna" | "wniosek" | "udzielona" | "odmowa" | "cofnieta" | "wygasla";

export interface Zgoda { dysc: Dyscyplina; status: StatusZgody; d: number; klubId: string; sezon: number; doDnia?: number /* cofnięcie: utrata prawa gry po 7 dniach */; powod?: string }
export interface OfertaFP { id: string; dysc: Dyscyplina; druzyna: string; miasto: string; ligaKod: string; ligaNazwa: string; poziom: number; zwrot: number /* zł za mecz (zwrot kosztów) */; d: number; wlasnaSekcja?: boolean;
  /** 2.1.20: agent zawodnika negocjował zwrot (wspólny profilAgenta 11 × 11) i jego wynagrodzenie za sezon (zł; limity regulaminu agentów PZPN — agenciFifa) */ agent?: string; prowizja?: number;
  /** 2.1.20: przejście z obecnej drużyny tej dyscypliny (zawodnik z dyscypliną główną, bez klubu 11-osobowego) — tylko w otwartym oknie */ przejscie?: string;
  /** 2.1.22 (d): oferta wypożyczenia (uprawnienie czasowe, FE art. 9.9): na rundę albo do końca sezonu — wypozyczeniaFP.ts */ wypozyczenie?: { naRunde: boolean } }
export interface UdzialFP {
  dysc: Dyscyplina; druzyna: string; ligaKey: string; ligaNazwa: string; sezon: number; od: number; do?: number;
  mecze: number; gole: number; asysty: number; zolte: number; czerwone: number; minuty: number; oceny: number; opuszczone: number; zwrot: number; zarobek: number; mvp: number; pauza?: number; miejsce?: number;
  uprawnionyOd?: string;
  ostatni?: { kol: number; a: number; b: number; gole: number };
  seria?: { data: string; n: number };
  /** 2.1.22 (d): gra na wypożyczeniu (uprawnienie czasowe) — drużyna macierzysta, jej liga i zwrot; powrót po dacie `do` (ISO) */
  wypozyczenie?: { z: string; ligaKey: string; ligaNazwa: string; zwrot: number; do: string };
  /** 2.1.22 (d): plaża — zawodnik dopisany w trakcie sezonu (po terminie list; II/29 art. 6 ust. 4: najwyżej 3 spoza klubu) */
  dopisany?: boolean;
  /** P130 (sesja 3): gole osoby z rzutów z 10 m (futsal; przydział z goli drużyny MeczFP.z10mG — los „gole10mFP”). Pole opcjonalne. */
  z10m?: number;
  /** P132 (sesja 3): plaża — zgłoszenie do drużyny z ubezpieczeniem NNW (PZPN II/29 art. 6 ust. 6, art. 14 ust. 3). Brak (stary zapis) = ubezpieczony. */
  nnw?: boolean;
  /** P134 (sesja 3): decyzja licencyjna drużyny wpisana do dziennika osoby (raz na udział). Pole opcjonalne. */
  licencjaWpis?: true;
  przewrotki?: number;                   // 2.1.19 (P142): gole z przewrotki i nożyc (plaża) // 2.1.19 (P138): kolejne mecze turnieju plażowego dzień po dniu // 2.1.19 (H46): ostatni mecz osoby (relacja tekstowa)                  // 2.1.19 (H33): uprawnienie w Extranecie od otwarcia okna (dołączenie poza oknem)
}
export interface PowolanieFP { d: number; data: string; kadra: string; dysc: Dyscyplina; rywal: string; wynik?: string; gole: number; zagral: boolean; turniej?: string /* 2.1.19: mecz turnieju reprezentacji (swiat.ts) */; /** 2.1.20: okno FIFA zgrupowania (zwolnienie z klubu od–do, ISO) */ od?: string; do?: string }
export interface OsobaFP {
  zid: string;
  klauzula?: Klauzula;                    // zapis w umowie z klubem macierzystym (zawodnicy z kontraktem)
  zgody: Partial<Record<Dyscyplina, Zgoda>>;
  oferty: OfertaFP[];
  udzial: Partial<Record<Dyscyplina, UdzialFP>>;
  historia: UdzialFP[];
  kluby: Record<string, string[]>;        // sezon → drużyny drugiej dyscypliny (limit: jeden klub drugiej dyscypliny w sezonie)
  licz: Record<Dyscyplina, number>;       // mecze łącznie (nawyki)
  nawyki: string[];
  boost: Record<string, number>;          // suma przyrostów umiejętności z hali/plaży (sezon)
  boostSezon: number;
  kadry: PowolanieFP[];
  rating: Record<Dyscyplina, number>;     // ocena „halowa/plażowa” (0–100) — podstawa powołań
  turnieje: { d: number; nazwa: string; miejsce: number; dysc: Dyscyplina }[];
  zrobione?: string[];
  nagrody?: { d: number; nazwa: string; dysc: Dyscyplina; sezon: string; liga: string; wart?: string }[]; // 2.1.15: nagrody indywidualne po sezonie
  nastepny?: Partial<Record<Dyscyplina, import("./finaly").NastepnyFP>>; // 2.1.18: ta sama drużyna w następnym sezonie (po awansie / spadku / w tej samej lidze)
  /** P126 (sesja 3): 15-latek w seniorach — pisemna zgoda rodziców i opinia lekarza medycyny sportowej (FE art. 9.14–9.15); `false` — odmowa
   *  w sezonie `sezon`. Pole opcjonalne: brak = bez zgód (jak przed zmianą). */
  junior?: { rodzice?: boolean; lekarz?: boolean; sezon: number };
  aneks?: number;                         // 2.1.9: sezon ostatniej prośby o aneks (hala i plaża) — raz na sezon                    // terminy już obsłużone (oferty, okna kadr) — dni gry potrafią przeskakiwać
}
export interface MeczFP { a: number; b: number; ga: number; gb: number; data: string; d?: number; strzelcy?: string[];
  /** 2.1.26 (P122, P140, sesja 3): skład z dnia meczu [gospodarz, gość] → [piątka, ławka] (id zawodników z protokolMeczuFP przy rozegraniu;
   *  tylko mecze z osobą gry; brak w starszych zapisach — protokół pokazuje obecną kadrę jako „skład orientacyjny”) */
  sklady?: [[string[], string[]], [string[], string[]]];
  /** 2.1.26 (P122, P140): gole osób gry w meczu (id → liczba; z graOsoby — silnik nie przydziela goli pozostałym zawodnikom) */
  goleOsob?: Record<string, number>; czerw?: [number, number]; /** 2.1.20: żółte kartki drużyn (futsal) */ zolte?: [number, number]; z10m?: [number, number]; /** 2.1.24: gole z rzutów z 10 m po faulach drużyny i (indeks jak z10m; brak w starszych zapisach) */ z10mG?: [number, number];
  /** 2.1.26 (H25): przekroczenia 4 sekund przy wznowieniu — drużyna i, która przekroczyła (futsal; FIFA Futsal Laws 2025/26, Przepis 13–17:
   *  rzut wolny pośredni dla rywala); z tych samych losowań co wynik; brak w starszych zapisach i przy [0, 0] */ c4?: [number, number];
  /** 2.1.19: faule drużyn w połowach [a: [I, II], b: [I, II]] (futsal; z tych samych losowań co wynik) */ fa?: [[number, number], [number, number]];
  /** plaża (P136): rozstrzygnięcie remisu — „dogr” (dogrywka 3 min) albo „karne” (wynik ga:gb to remis po dogrywce, `karne` — seria) */
  roz?: "dogr" | "karne"; karne?: [number, number];
  /** plaża: remis rozstrzygnięty w dogrywce/karnych (spiker 2.1.18; przy łączeniu — wynika z `roz`) */ dk?: true;
  /** 2.1.25 (P123 futsal, P143 plaża, P127 protest): walkower — drużyna winna (0 = gospodarz, 1 = gość, 2 = obie — walkower obustronny),
   *  powód (PowodWalkowera / PowodWalkoweraPlazy), kara zł (niestawienie), `boisko` — mecz rozegrany na boisku, gdy walkower orzeczono
   *  po proteście (relacja i scena 3D pokazują mecz z boiska). Pole opcjonalne — stare zapisy bez zmian. */
  wo?: { winna: 0 | 1 | 2; powod: string; kara?: number; protest?: { godzin: number; kaucjaZwrot: boolean; odwolanie: boolean }; boisko?: Omit<MeczFP, "wo"> } }
export interface LigaFP {
  key: string; kod: string; dysc: Dyscyplina; nazwa: string; poziom: number; sezon: number;
  druzyny: { nazwa: string; miasto: string; sila: number }[];
  terminy: string[];                      // ISO data kolejki / zjazdu
  terminarz: [number, number][][];
  wyniki: (MeczFP[] | null)[];
  final?: { opis: string; miejsca: string[] };
  rozliczona?: boolean;                   // 2.1.18: strefy tabeli rozliczone (awanse, spadki, baraże, play-off, MP)
  /** 2.1.26 (H29): punkty ujemne z decyzji licencyjnej na ten sezon (nazwa drużyny → pkt; licencja.ts, PZPN V/85 — sankcja 1–5 pkt).
   *  Pole opcjonalne: brak — liczone przy pierwszym użyciu ligi (ligi już rozliczone zostają bez zmian). */
  ujemne?: Record<string, number>;
  /** 2.1.26 (H32): saldo sezonu sekcji futsalu klubu 11-osobowego zaksięgowane w kasie klubu (finaly.ksiegujSekcje). Pole opcjonalne. */
  budzetKlubu?: { klubId: string; druzyna: string; saldo: number }[];
  /** P139 (sesja 3): plaża — kolejki przełożone przez burzę (indeks kolejki → pierwotna data i przerwa w minutach); L.terminy[k] ma już nową datę.
   *  Pole opcjonalne. */
  przelozone?: Record<number, { z: string; przerwa: number }>;
}
/** Klub piramidy: nazwa, miejscowość, województwo, szczebel (kod rozgrywek), grupa, siła, o = drużyna śledzonej osoby spoza listy. */
export interface KlubPiramidyFP { n: string; m: string; w: string; k: string; g?: string; s: number; o?: 1 }
export interface StanFP { /** 2.1.23 (c): historia mistrzów i strzelców — rozstrzygnięte edycje ostatnich sezonów (statystykiFP.ts) */ kronika?: import("./statystykiFP").WpisKronikiFP[]; /** 2.1.18: CLJ U-19 i MMP w futsalu (mlodziez.ts) */ mlodziez?: import("./mlodziez").StanMlodziezy; /** 2.1.18: play-off, Superpuchar, MP plażowe, baraże (finaly.ts) */ finaly?: Record<string, import("./finaly").FinalFP>; /** 2.1.17: Puchar Polski w futsalu i w piłce plażowej (puchar.ts), klucz pp|dyscyplina|sezon */ puchary?: Record<string, import("./puchar").PucharPP>; /** 2.2.0 (FP1): kluby piramidy hali i plaży w bieżącym sezonie (piramidaKlubow.ts); brak — liczone od 2026 */ piramida?: Partial<Record<Dyscyplina, { rok: number; k: KlubPiramidyFP[] }>>; v: 1; /** 2.1.23 (miasta ZPN): pierwszy sezon III ligi futsalu (fZPN) z miastami drużyn z ich województwa (liga.ts, progMiastZPN); brak — ustalany przy pierwszym użyciu */ miastaZPNOd?: number; ostatniDzien?: string; osoby: Record<string, OsobaFP>; ligi: Record<string, LigaFP>; wnioski: { zid: string; dysc: Dyscyplina; d: number }[]; /** 2.1.9: prośby o aneks (zakaz → za zgodą) do decyzji menedżera */ aneksy?: { zid: string; d: number }[] }
