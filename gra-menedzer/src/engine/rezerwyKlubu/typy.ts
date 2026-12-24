// Stan modułu rezerw klubu (pole StanGry.rezerwyKlubu — opcjonalne; stare zapisy tworzą je leniwie).

/** Wpis meczu rezerw w dzienniku (ostatnie mecze zespołów niższych klubu gracza). */
export interface MeczRezerw {
  sezon: number; kolejka: number; zespol: string; rywal: string; dom: boolean; my: number; oni: number;
  /** zawodnicy kadry wyższego zespołu, którzy zagrali (id) */
  zGory: string[];
}

export interface StanRezerwKlubu {
  /** półrocze liczenia minut (np. „2026J” = 1.07–31.12.2026, „2026W” = od 1.01.2027) */
  pol: string;
  /** minuty w meczach drużyny WYŻSZEJ w bieżącym półroczu (tylko zawodnicy klubów wielozespołowych, starsi niż wiek bez limitu) */
  min: Record<string, number>;
  /** mecze oficjalne zawodnika w drużynie wyższej w sezonie (liga + puchar), do limitu 2/3 (DZPN: tylko liga — osobno) */
  mWyz?: Record<string, number>;
  mWyzLiga?: Record<string, number>;
  /** sezon, którego dotyczą liczniki meczów */
  sezonLicz?: number;
  /** 2.1.23: występy bieżącej kolejki (zasada 48 h) — w zapisie, tylko jedna kolejka */
  kol?: { t: string; z: Record<string, { klubId: string; min: number; br: boolean }[]> };
  /** plan gracza na najbliższą kolejkę: kto z kadry pierwszego zespołu gra w rezerwach */
  plan?: { sezon: number; kolejka: number; doRezerw: string[] };
  /** kto decyduje o zejściach do rezerw: asystent (zasady klubu) albo gracz */
  tryb?: "asystent" | "reczny";
  /** dziennik meczów rezerw klubu gracza (ostatnie 40) */
  mecze?: MeczRezerw[];
  /** przesunięcia gracza między zespołami (historia, ostatnie 30) */
  ruchy?: { sezon: number; kolejka: number; zId: string; z: string; do: string; stale: boolean }[];
  /** sezon ostatniej korekty siły kadr rezerw świata (silaRezerw.ts) */
  silaSezon?: number;
  /** trener rezerw: budżet sekcji przydzielony przez klub macierzysty w sezonie */
  sekcja?: { sezon: number; przydzial: number; klubMatki: string; ogloszony?: boolean };
  /** sezon, w którym prezes klubu-matki zaproponował trenerowi rezerw pierwszy zespół (decyzja w UI) */
  ofertaPierwszej?: number;
}
