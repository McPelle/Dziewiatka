// USTAWIANIE PIŁKI przed rogiem, wolnym i karnym: po cięciu na ustawione drużyny wykonawca jest jeszcze schylony nad piłką, obraca ją w dłoniach, prostuje się i tyłem odchodzi na swój rozbieg.
// Na piasku najpierw stopą usypuje kopczyk i dopiero na nim kładzie piłkę (Przepisy Gry w Piłkę Plażową, art. 13). Czas mieści się w tym, który silnik i tak czekał. Ruch ciała: ruch/rekami.ts. Czasy: MODEL.
import { CZAS_REKAMI } from "../ruch/rekami";
import { Los } from "../ruch/skladacz";
import { H, type P2 } from "./model";
import { R } from "../../../../src/ui/mecz3d/rdzen/pilka";
import type { StanMeczu, Wzn, Zaw } from "./stan";

/** Zaraz po cięciu: staje przy piłce zamiast na miejscu rozbiegu. `kopczyk` — plaża. */
export function zacznijUstawiac(g: StanMeczu, w: Wzn, kopczyk: boolean): void {
  const c = w.kto.c, dx = w.x - c.p[0], dz = w.z - c.p[1], d = H(dx, dz); if (d < 0.3 || d > 5 || w.kto.br) return; const u: P2 = [dx / d, dz / d], od = 0.5; w.klad = { od: g.t, tK: CZAS_REKAMI[kopczyk ? "kopczyk" : "kladzie"][0], do: g.t + CZAS_REKAMI[kopczyk ? "kopczyk" : "kladzie"][1], jak: kopczyk ? "kopczyk" : "kladzie", nr: new Los(`${w.kto.id}|${g.nrDotk}|${Math.round(g.t * 10)}`).od(0, 1) };
  c.p = [w.x - u[0] * od, w.z - u[1] * od]; c.h = u; c.v = [0, 0]; c.cel = [c.p[0], c.p[1]]; c.celV = 0; if (kopczyk) g.trzyma = w.kto;
}
/** Co krok przed wznowieniem: true — jeszcze ustawia piłkę. Gracz może to przerwać, wybierając zagranie. */
export function ustawia(g: StanMeczu, w: Wzn, z: Zaw, przerwij: boolean): boolean {
  const k = w.klad; if (!k) return false; const t = g.t - k.od; const poloz = (): void => { if (k.jak !== "kopczyk" || g.trzyma !== z) return; g.trzyma = null; g.b.p = [w.x, R + 0.05, w.z]; g.b.v = [0, 0, 0]; }; if (t >= k.tK) poloz(); if (g.t >= k.do || (przerwij && t > k.tK + 0.1)) { w.klad = undefined; w.odKlad = k.od; poloz(); return false; } z.c.celV = 0; z.c.v = [0, 0]; return true;
}
