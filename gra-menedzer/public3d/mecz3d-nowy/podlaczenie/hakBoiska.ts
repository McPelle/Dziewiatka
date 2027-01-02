// Hak „boisko”: gdy mecz rozgrywa nowy silnik, akcję minuty (gole, strzały, faule, kartki, rożne, spalone, posiadanie) daje boisko,
// a silnik minutowy (engine/meczNaZywo) robi całą resztę: zegar, doliczony czas, trenerzy, zmiany, kibice, urazy, komentarz.
// Wpięcie: łatki w laty.mjs (do przeniesienia do src — DO_PODPIECIA.md).
import type { MeczLive, PunktAkcji, ScenGol, ZespolLive } from "../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../src/engine/types";

/** Funkcje silnika minutowego, którymi boisko zapisuje zdarzenia (te same, których używa jego własna akcja minuty). */
export interface ApiMinuty {
  zapiszGol(s: StanGry, m: MeczLive, z: ZespolLive, strona: "dom" | "gosc", sid: string, asysta: string | undefined, typ: ScenGol["typ"], min: number, minTxt: string, tekst: string, akcja?: string): void;
  dajKartke(s: StanGry, m: MeczLive, z: ZespolLive, id: string, min: number, minTxt: string, typ: "zolta" | "czerwona", powod: string): void;
  /** Przepis 5.3: faulowany opatrywany na boisku schodzi na minutę (`z` — drużyna, która faulowała). */ opieka?(s: StanGry, m: MeczLive, z: ZespolLive, min: number, minTxt: string, id: string, /** uraz po starciu, nie po faulu */ bezFaulu?: boolean): void;
  ocena(m: MeczLive, id: string | undefined, d: number, powod: string): void;
}
export interface Boisko {
  /** minuta zegara na boisku dobiegła końca (albo jest coś pilnego) — wcześniej krokMinuty nic nie robi */ readonly gotowa: boolean;
  /** minuta jeszcze trwa, a boisko chce zapisać zdarzenie od razu (gol, czerwona kartka) */ pilne(): boolean;
  /** zdarzenia od ostatniego wywołania → zapis do `m`; zwraca tor piłki (sekwencję) i czy padł gol */
  akcja(s: StanGry, m: MeczLive, api: ApiMinuty, min: number, minTxt: string): { sek: PunktAkcji[]; gol: boolean };
  /** udział gospodarzy w posiadaniu od ostatniego pytania (0..1) */ posiadanie(): number;
  /** wynik ostatniego strzału serii rzutów karnych */ karny(): { gol: boolean; obrona: boolean } | null;
  /** numer zapisu (część klucza minuty — scena widzi także zapis pilny) */ readonly nr: number;
  /** chwila ostatniej klatki boiska [ms] */ readonly zywy: number;
}
const boiska = new WeakMap<object, Boisko>();
/** Po tylu ms bez klatki boisko uznajemy za odłączone (widok 2D, scena zamknięta) — minuty liczy sam silnik minutowy. */
const ODLACZONE_MS = 4000;
export const podlaczBoisko = (m: MeczLive, b: Boisko | null) => { if (b) boiska.set(m, b); else boiska.delete(m); };
export const boisko = (m: MeczLive): Boisko | undefined => { const b = boiska.get(m); return b && Date.now() - b.zywy < ODLACZONE_MS ? b : undefined; };
/** Numer zapisu bez warunku „żywe” (klucz minuty). */
export const nrBoiska = (m: MeczLive): number => boiska.get(m)?.nr ?? 0;
