// Silnik grywalny mecz.js (kopnięcie naprawdę kopie piłkę) na fizyce rdzenia — typy pól, z których korzysta adapter odgrywaczGry.ts.
import "./fizykaGlobalna";
import "../mecz.js";
import type { Cialo, Strona } from "../../../src/ui/mecz3d/rdzen/ciala";
import type { StanPilki } from "../../../src/ui/mecz3d/rdzen/pilka";

/** Zawodnik silnika mecz.js. */
export interface Gracz {
  t: Strona; i: number; slot: [number, number]; ro: number; poz: string; gk: boolean; c: Cialo; at: Record<string, number>;
  zid?: string; nazw: string; nr: number; wz: number; out: boolean; kart: number; stun: number;
  act: { k: string; t: number; tempo: number; kon: number; dl: number; fn: (() => void) | null; lock?: boolean } | null;
  dive: { t: number; s: number; v: number; y: number } | null; sl: { t: number } | null;
  s: { pod: number; podC: number; str: number; odb: number; as: number; ob: number; fau: number; cel: number };
}
export interface DruzynaMeczu {
  t: Strona; dir: number; gole: number; P: Gracz[]; zm?: number;
  st: { strz: number; cel: number; pos: number; rozne: number; faule: number; zk: number; cz: number; spal: number; pod: number; podC: number; odb: number; xg: number };
}
export interface ZdarzenieMeczu { r: string; p?: Gracz | null; o?: Gracz | null; t?: Strona; v?: number; typ?: string; rodz?: string; kartka?: number; karny?: boolean; sam?: boolean; as?: Gracz | null; chw?: boolean; strz?: boolean; gl?: boolean; dg?: number; zm?: boolean; k?: string; ok?: boolean; bl?: boolean }
export interface PolecenieGracza { b: "strzal" | "podanie" | "prost" | "zwod" | "wslizg" | "zmiana"; g?: "dol" | "gora" | "prawo" | "lewo"; moc: number }
export interface WejscieGracza { x: number; z: number; sprint: boolean; odbior: boolean; zd: PolecenieGracza[] }
export interface MeczJs {
  D: [DruzynaMeczu, DruzynaMeczu]; wsz: Gracz[]; b: StanPilki; T: number; zegar: number; pol: 1 | 2; dol: number; dolSet?: boolean; czasPol: number;
  stan: "wzn" | "gra" | "martwa" | "gol" | "przerwa" | "koniec"; stT: number; ev: ZdarzenieMeczu[]; czl: number; trud: number; tylko?: Gracz; ctrl: Gracz | null;
  owner: Gracz | null; trzyma: Gracz | null; recv: Gracz | null; last: Gracz | null; strzalW: Gracz | null; pos: number; kick0: number; vStrz?: number; spal: [number, number];
  wzn?: { typ: string; t: Strona; kto: Gracz; cz: number; x: number; z: number; dg?: number }; nast?: { typ: string; t: Strona; x: number; z: number; czas: number }; seria?: { w: [boolean[], boolean[]]; t: Strona; zw: number };
  krok(dt: number, we: WejscieGracza): void; srodek(t: number): void; zmien(): void; poGolu(): void; seriaStart(t: number): void; naz(p: Gracz): string; ocena(p: Gracz): number; /** los silnika (ten sam strumień co na boisku) */ rnd2(): number; przerwa(typ: string, t: number, x: number, z: number, czas: number): void;
}
export interface OpcjeMeczuJs {
  ziarno: number; dom: DaneDruzyny; gosc: DaneDruzyny; gracz: number; poziom: number; minuty: number; pogoda?: string; szczebel?: number; puchar?: boolean; klipy?: Record<string, { d: number; k: number }>;
}
/** `form` — klucz ustawienia w FORM; `sklad[i]` — zawodnik slotu i: [nazwisko, linia, numer, wzrost, atrybuty, id]. */
export interface DaneDruzyny { ovr: number; form: string; sklad: [string, number, number, number, Record<string, number>, string][]; zew: true }

const g = globalThis as unknown as { Mecz: { new (o: OpcjeMeczuJs): MeczJs; prototype: object }; MeczF: { FORM: Record<string, [number, number, number, string][]> } };
(g.Mecz.prototype as unknown as { rnd2: () => number }).rnd2 = function (this: { rnd: () => number }) { return this.rnd(); };
export const Mecz = g.Mecz;
export const FORM = g.MeczF.FORM;
