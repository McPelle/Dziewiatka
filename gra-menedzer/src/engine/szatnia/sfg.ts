// Szatnia (2.0.1) — rola zawodnika przy stałych fragmentach (karne, wolne, rożne): kto dziś wykonuje (s.wykonawcy — ustawia
// gracz-menedzer albo asystent AUTO / trener AI przez generatorTaktyki), miejsce zawodnika w rankingu wykonawców (te same oceny
// co asystent: generatorTaktyki/sfg.ts) i ustalenia z trenerem. Oba tryby.
import type { StanGry, Zawodnik } from "../types";
import { ocenaKarnego, ocenaRoznego, ocenaWolnego } from "../generatorTaktyki/sfg";
import { wykonawca } from "../sezon";
import { imieINazwisko } from "../odmiana";
import type { RodzajSfg } from "./typy";
import { dzienGry, kadraKlubu } from "./stan";

export const NAZWA_SFG: Record<RodzajSfg, string> = { karne: "Rzuty karne", wolne: "Rzuty wolne", rozne: "Rzuty rożne" };
export const OCENA_SFG: Record<RodzajSfg, (z: Zawodnik) => number> = { karne: ocenaKarnego, wolne: ocenaWolnego, rozne: ocenaRoznego };

/** Ranking wykonawców danego SFG w kadrze klubu (bez bramkarzy). */
export function rankingSfg(s: StanGry, klubId: string, rodzaj: RodzajSfg): Zawodnik[] {
  const f = OCENA_SFG[rodzaj];
  return kadraKlubu(s, klubId).filter((z) => z.poz !== "BR").sort((a, b) => f(b) - f(a) || a.id.localeCompare(b.id));
}

export interface RolaSfg { rodzaj: RodzajSfg; nazwa: string; wykonawca: boolean; miejsce: number; obecny: string | null; ustalone: boolean }

/** Rola zawodnika przy SFG (klub prowadzony w grze — wykonawcy z taktyki; inne kluby — ranking). */
export function rolaSfgZawodnika(s: StanGry, zid: string): RolaSfg[] {
  const z = s.zawodnicy[zid]; const klubId = z?.klubId ?? s.mojKlub;
  const ust = s.szatnia?.ustalenia[zid] ?? [];
  return (["karne", "wolne", "rozne"] as RodzajSfg[]).map((rodzaj) => {
    const r = rankingSfg(s, klubId, rodzaj);
    const obecnyId = klubId === s.mojKlub ? wykonawca(s, rodzaj) : r[0]?.id;
    const ob = obecnyId ? s.zawodnicy[obecnyId] : undefined;
    return { rodzaj, nazwa: NAZWA_SFG[rodzaj], wykonawca: obecnyId === zid, miejsce: Math.max(0, r.findIndex((x) => x.id === zid) + 1), obecny: ob ? imieINazwisko(ob) : null, ustalone: ust.some((u) => u.typ === "sfg" && u.rodzaj === rodzaj && u.doDnia > dzienGry(s)) };
  });
}
