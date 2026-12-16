// Łatka 1.10 — ludzie trybun: gniazdowy, ultras, steward, kierownik ochrony, policjant i rzecznik policji to ISTNIEJĄCE osoby
// świata (engine/ludzieSwiata — te same osoby, twarze i wiek w obu karierach); moduł nie tworzy własnych osób ani twarzy.
import { osobaSwiata } from "../ludzieSwiata/odczyt";
import type { FunkcjaSwiata, OsobaSwiata } from "../ludzieSwiata/typy";
import type { StanGry } from "../types";

export interface LudzieTrybun { gniazdowy?: OsobaSwiata; ultras?: OsobaSwiata; steward?: OsobaSwiata; kierownikOchrony?: OsobaSwiata; policjant?: OsobaSwiata; rzecznikPolicji?: OsobaSwiata }
const ROLE: FunkcjaSwiata[] = ["gniazdowy", "ultras", "steward", "kierownikOchrony", "policjant", "rzecznikPolicji"];

export function ludzieTrybun(s: StanGry, klubId: string): LudzieTrybun {
  const out: LudzieTrybun = {};
  for (const f of ROLE) { const o = osobaSwiata(s, klubId, f); if (o) (out as Record<string, OsobaSwiata>)[f] = o; }
  return out;
}
export const imieOsoby = (o?: OsobaSwiata) => (o ? `${o.imie} ${o.nazwisko}` : undefined);
