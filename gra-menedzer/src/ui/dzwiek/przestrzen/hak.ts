// Hak, którym leniwie ładowany silnik przestrzenny wpina się w dzwiekMeczu (tylko typy — zero kodu w paczce startowej).
import type { ParametryZdarzenia, TypZdarzenia } from "../generator";
import type { ProfilStadionu } from "../profil";
import type { Warstwa, Wektor } from "./typy";

/** Skąd słychać zdarzenie: punkt (piłka, sędzia, ławka, bramka) albo obszar trybun. */
export type PozycjaZdarzenia = { punkt: Wektor; warstwa: Warstwa } | { obszar: "dom" | "gosci" | "mlyn" | "wszyscy"; warstwa: Warstwa };

export interface HakPrzestrzeni {
  /** Uzupełnienie parametrów (styl gwizdka sędziego, DNA głosu trenera…) — przed syntezą. */
  parametry?(typ: TypZdarzenia, par: ParametryZdarzenia): ParametryZdarzenia;
  /** Wołane w chwili zdarzenia (przed syntezą). null = droga domyślna (stereo z generatora). */
  pozycja(typ: TypZdarzenia, par: ParametryZdarzenia): PozycjaZdarzenia | null;
  /** Wejście jednorazowego dźwięku (wołane przy odtworzeniu); `zwolnij` po zakończeniu. */
  wejscie(poz: PozycjaZdarzenia): { wezel: AudioNode; zwolnij: () => void } | null;
  /** Wejście pętli: gwar trybun → sektory, pogoda i otoczenie → swoje warstwy. */
  wejsciePetli(rodzaj: "gwar" | "pogoda" | "otoczenie"): AudioNode | null;
  /** Profil do odpowiedzi impulsowej z poprawką pogody. */
  profilIR?(p: ProfilStadionu, zap: number): ProfilStadionu;
  /** Pozycja piłki (x wzdłuż boiska −1…1 jak panorama, z w poprzek −1…1). */
  pilka(x: number, z?: number): void;
  /** Minuta meczu (harmonogram otoczenia: dzwon o pełnej godzinie, kosiarka). */
  minuta_?(min: number): void;
  tik?(t: number): void;
  stop(): void;
}
