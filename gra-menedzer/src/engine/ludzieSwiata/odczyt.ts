// Łatka 1.6.7 — ludzie świata: odczyt rejestru (bez importów silnika poza rejestrem wieku — używają go rozmowy, życie klubu, sceny 3D).
import { zapamietajWiek } from "../generatorStarzenia/rejestr";
import type { StanGry } from "../types";
import type { FunkcjaSwiata, OsobaSwiata, StanLudziSwiata } from "./typy";

export const slotLudzi = (zakres: string, f: FunkcjaSwiata, nr: number) => `${zakres}|${f}|${nr}`;
export const zakresKlubu = (klubId: string) => `k:${klubId}`;
export const zakresMiasta = (miasto: string) => `m:${(miasto || "?").trim()}`;
/** Funkcje miejskie (policja, fotoreporter) — reszta to funkcje klubowe. */
const MIEJSKIE = new Set<FunkcjaSwiata>(["rzecznikPolicji", "policjant", "fotoreporter"]);

/** Osoba na stanowisku w klubie (funkcja klubowa) albo w mieście klubu (policja, fotoreporter); brak — undefined. */
export function osobaSwiata(s: StanGry, klubId: string, f: FunkcjaSwiata, nr = 0): OsobaSwiata | undefined {
  const L = (s as StanGry & { ludzieSwiata?: StanLudziSwiata }).ludzieSwiata; if (!L?.sloty) return undefined;
  const zakres = MIEJSKIE.has(f) ? zakresMiasta(s.kluby[klubId]?.miasto ?? "") : zakresKlubu(klubId);
  const id = L.sloty[slotLudzi(zakres, f, nr)];
  const o = id ? L.osoby[id] : undefined;
  if (o) zapamietajWiek(o.dna, o.wiek);
  return o;
}
/** Wszystkie osoby świata (kopie tylko do odczytu nie są potrzebne — zwracane obiekty stanu). */
export function wszyscyLudzieSwiata(s: StanGry): OsobaSwiata[] {
  const L = (s as StanGry & { ludzieSwiata?: StanLudziSwiata }).ludzieSwiata;
  return L?.osoby ? Object.values(L.osoby) : [];
}
