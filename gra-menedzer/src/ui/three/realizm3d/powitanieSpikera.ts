// Powitanie spikera zawodów przy wyjściu drużyn — wspólne dla starej sceny (three/Mecz3D, blok „spiker zawodów”) i przedmeczu
// nowej sceny (mecz3d/przedmecz), przeniesione z Mecz3D bez zmiany zachowania (2.1.25). Kwestie z silnika (engine/spiker:
// kwestiePrzedmeczoweZycie — powitanie, składy, sędziowie, odzew trybun), głos i napisy przez ui/spiker (powiedzSpiker,
// NapisySpikera). Bez losowania w UI.
import { kwestiePrzedmeczoweZycie, spikerMeczu } from "../../../engine/spiker";
import { powiedzSpiker } from "../../spiker";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry } from "../../../engine/types";

/** Spiker meczu (osoba z rejestru spikerów; brak — mecz bez spikera). */
export const spikerSceny = (s: StanGry, m: MeczLive) => { try { return spikerMeczu(s, m); } catch { return undefined; } };

/** Powitanie: `odzew` — trybuny odpowiadają (są widzowie); `wolno` — spiker tylko przy normalnym tempie i widocznej scenie.
 *  Zwraca, czy spiker zaczął mówić. */
export function powitanieSpikera(s: StanGry, m: MeczLive, o: { odzew: boolean; wolno: () => boolean; timery: ReturnType<typeof setTimeout>[]; os?: ReturnType<typeof spikerMeczu> }): boolean {
  const os = o.os ?? spikerSceny(s, m);
  const kw = kwestiePrzedmeczoweZycie(s, m, { odzew: o.odzew });
  if (!os || !kw.length || !o.wolno()) return false;
  powiedzSpiker(os, kw, { wolno: o.wolno, timery: o.timery });
  return true;
}
