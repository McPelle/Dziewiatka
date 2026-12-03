// Rejestr zewnętrznych źródeł powołań (inne federacje) — bez zależności, żeby studio.ts i powolaniaApi.ts nie tworzyły cyklu.
import type { StanGry } from "../types";

export interface PowolanieInfo {
  zawodnikId: string;
  kraj: string; // federacja powołująca (np. "Polska", "Czechy")
  kat: string; // "A", "U21" … (inne federacje — ich oznaczenie)
  zgrupowanieId: string;
  od: string; do: string; // RRRR-MM-DD (zgrupowanie)
  obowiazkowe: boolean; // okno FIFA / turniej finałowy → klub musi zwolnić (zał. 1 RSTP)
  rezerwowy?: boolean; // lista rezerwowa (nie jedzie na zgrupowanie)
  zwolniony?: boolean; // klub nie zwolnił (poza oknem) — zostaje w klubie
  zrodlo: string; // "PZPN" lub nazwa zarejestrowanego modułu
}
export type ZrodloPowolan = (s: StanGry, dataIso: string) => PowolanieInfo[];
export const ZRODLA_POWOLAN = new Map<string, ZrodloPowolan>();

/** Powołania zagraniczne (z zarejestrowanych modułów) w danym dniu; błąd modułu nie psuje dnia gry. */
export function powolaniaZagraniczne(s: StanGry, dataIso: string): PowolanieInfo[] {
  const out: PowolanieInfo[] = [];
  for (const [nazwa, fn] of ZRODLA_POWOLAN) { try { for (const p of fn(s, dataIso)) if (p.kraj !== "Polska") out.push({ ...p, zrodlo: p.zrodlo || nazwa }); } catch { /* pomijamy */ } }
  return out;
}
