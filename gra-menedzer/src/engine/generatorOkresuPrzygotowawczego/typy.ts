// Typy generatora okresu przygotowawczego (stan w s.okres.gen — opcjonalny, tworzony leniwie: stare zapisy działają).
import type { Obciazenie, Rodzaj } from "./szczeble";

export type RodzajTerminu = "urlop" | "start" | "okno" | "uefa" | "superpuchar" | "pp" | "ppzpn" | "koniecRundy" | "fifa" | "badania" | "media" | "prezentacja";
export interface Termin { data: string; typ: RodzajTerminu; tekst: string; blokuje: boolean }

export interface OfertaObozu {
  id: string; miejsceId: string; nazwa: string; miasto: string; kraj: string; zagr: boolean;
  dni: number; koszt: number; kosztKlubu: number; /** w klubach amatorskich część kosztów pokrywają sami zawodnicy */ doplataZawodnikow: number;
  opis: string; baza: string; transport: string;
  efekty: { kondycja: number; zgranie: number; morale: number; rozwoj: number };
  sparingiNaMiejscu: number; pogoda: string; hala: boolean; wysokosc?: number;
  /** dzień okresu (od 0), w którym zaczyna się obóz — proponowany */ od: number;
}

export type TypSparingu = "klub" | "zagraniczny" | "orlik" | "test" | "rezerwy" | "juniorzy";
export interface PropozycjaSparingu {
  id: string; rywal: string; rywalId?: string; typ: TypSparingu; kraj?: string; poziom: number;
  dzien: number; format: string; uSiebie: boolean; miejsce: string; od: "rywal" | "klub"; opis: string; dwaSklady?: boolean;
}

export interface WynikTestow {
  yoyo: number;     // m (Yo-Yo IR1)
  beep: string;     // poziom.odcinek
  vo2: number;      // ml/kg/min (szac.)
  tluszcz: number;  // % tkanki tłuszczowej
  sprint30: number; // s
  cmj: number;      // cm (skok z zamachem)
  ocena: "bardzo dobra" | "dobra" | "przeciętna" | "słaba";
  orzeczenie: "zdolny" | "zdolny warunkowo" | "do konsultacji";
}

export type RodzajWpisu = "kalendarz" | "badania" | "trening" | "oboz" | "sparing" | "kadra" | "media" | "pogoda" | "uraz" | "finanse" | "ai" | "decyzja";
export interface WpisDziennika { dzien: number; data: string; ikona: string; tekst: string; rodzaj: RodzajWpisu }

export interface StanOkresuGen {
  wersja: 1;
  rodzaj: Rodzaj;
  obciazenie: Obciazenie;
  oferty: OfertaObozu[];
  oboz?: OfertaObozu;
  skladObozu?: string[];
  dziennik: WpisDziennika[];
  terminy: Termin[];
  testy?: Record<string, WynikTestow>;
  dzienMedialny?: number;
  prezentacja?: number;
  propozycje: PropozycjaSparingu[];
  /** kadrowicze i inni z dłuższym urlopem: id → dzień okresu (od 0), w którym dołączają */
  opoznieni: Record<string, number>;
  /** zawodnicy na dodatkowych badaniach kardiologicznych (nieprawidłowe EKG) */
  ekg?: string[];
  juniorzy: string[];
  powroty: string[];
  /** licznik przeciążenia drużyny (ostra:przewlekła) — rośnie przy ciężkich dniach, spada w dni wolne */
  zmeczenie: number;
  /** sesja 5 (L1): licznik pracy okresu — udział w obciążeniu i praca na obozie (przygotowanie.ts) */
  przyg?: import("./przygotowanie").LicznikPrzygotowania;
  ostatniDzien?: number;
  /** P103: lokalny turniej halowy w przerwie zimowej (niższe ligi) */
  halowy?: import("./turniejHalowy").TurniejHalowy;
  podsumowanie?: { kondycja: number; zgranie: number; forma: number; urazy: number; sparingi: string; koszt: number };
}

export interface SparingAI { data: string; dom: string; gosc: string; zagr?: string; wynik: [number, number]; format: string; miejsce: string; dwaSklady?: boolean }
export interface PlanAI { klubId: string; rodzaj: Rodzaj; oboz?: { miejsceId: string; miasto: string; kraj: string; od: string; dni: number }; sparingi: SparingAI[]; urlop: number; przygotowania: number; start: string; koniec: string }

export interface ArchiwumOkresu {
  sezon: number; rodzaj: Rodzaj; klub: string; oboz?: string; obciazenie: Obciazenie;
  sparingi: { data: string; rywal: string; wynik?: string; odwolany?: string; format?: string }[];
  kondycja: number; zgranie: number; urazy: number; koszt: number;
}
