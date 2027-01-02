// BIDONY PRZY BRAMKACH: każda drużyna ma bidon i ręcznik za swoją bramką, przy bliższym słupku. Bramkarz sięga po niego, gdy gra stoi dłużej albo jego drużyna cieszy się daleko stąd. Na plaży kto ma piasek w oczach, podbiega do najbliższego i płucze oczy
// (Beach Soccer Laws, art. 5: wolno mu użyć wody, pomaga tylko ktoś z boiska, butelki mogą stać za bramkami). Jak często: MODEL. Rysuje obraz/bidony3d.ts, ruch rąk: ruch/gesty.ts („pije”, „pluczeOczy”, „przecieraOczy”).
import { Los } from "../ruch/skladacz";
import { BZ, H, HX, type P2 } from "../gra/model";
import type { StanMeczu, Zaw } from "../gra/stan";

interface Od { g: StanMeczu; t: number; ustawGest(id: string, co: string, od: number, do_: number): void; gestTrwa(id: string): boolean; przerwy: { bidony: Set<string>; wScence: boolean } }
/** Miejsce bidonów: za bramką `k` (1 — prawa), krok obok słupka. */ export const miejsceBidonu = (k: number): P2 => [k * (HX + 0.55), k * (BZ + 0.55)];
interface Idzie { z: Zaw; k: number; co: "pije" | "oczy"; etap: 0 | 1 | 2; do: number; start: number }
export class Bidony {
  private idzie: Idzie | null = null; private nast: [number, number] = [-1, -1]; private nr = 0; /** kto ma piasek w oczach i od kiedy */ private piasek = new Map<string, number>();
  /** numery bidonów zabranych spod bramek (k = 1 i −1): rysunek ich wtedy nie pokazuje na ziemi */ readonly zabrany: [boolean, boolean] = [false, false]; /** co robi ten, kto wziął bidon spod bramki */ get jak(): [string, "trzyma" | "pije" | "oczy"] | null { const q = this.idzie; return q && this.zabrany[q.k > 0 ? 0 : 1] ? [q.z.id, q.etap === 2 ? q.co : "trzyma"] : null; }
  /** ktoś padł twarzą w piasek */ padl(od: Od, z: Zaw): void { const los = new Los(`piasek|${z.id}|${Math.round(od.t * 10)}|${this.nr++}`); if (z.poza || this.piasek.has(z.id) || !los.szansa(0.035)) return; this.piasek.set(z.id, od.t); }
  krok(od: Od, plaza: boolean): void {
    const g = od.g, t = od.t; if (plaza) for (const z of g.zaw) if (z.a && /^(upadek|parada)$/.test(z.a.r) && z.a.t > 0.4 && z.a.t < 0.4 + 1 / 55) this.padl(od, z); const q = this.idzie, stoi = g.faza === "stop" || g.faza === "gol"; if (q) { this.prowadz(od, q); return; }
    if (this.piasek.size) for (const [id, kiedy] of this.piasek) { const z = g.po.get(id); if (!z || z.poza || t - kiedy > 25) { this.piasek.delete(id); continue; } if (!z.a && g.wl !== z && !od.gestTrwa(id) && t - kiedy > 0.8 && Math.floor(t * 2) % 5 === 0) od.ustawGest(id, "przecieraOczy", t, t + 1.3); if (g.faza === "stop" && g.nast && !z.a && !od.przerwy.wScence && !g.seria) { const k = z.c.p[0] > 0 ? 1 : -1, m = miejsceBidonu(k), d = H(m[0] - z.c.p[0], m[1] - z.c.p[1]); if (d > 17 || g.nast.kto === z) { this.piasek.delete(id); continue; } g.nast.czas = Math.max(g.nast.czas, g.tFazy + d / 3.6 + 4.6); this.piasek.delete(id); this.zacznij(od, { z, k, co: "oczy", etap: 0, do: t + 14, start: t }); return; } }
    if (!stoi || od.przerwy.wScence || g.seria) return; /* bramkarz: tylko gdy ma na to czas */ const zost = g.faza === "gol" ? 10.5 - g.tFazy : (g.nast?.czas ?? 0) - g.tFazy; if (zost < 4.4) return;
    for (const D of g.dr) { const z = D.z.find((b) => b.br && !b.poza); if (!z || z.a || g.trzyma === z || g.nast?.kto === z || od.gestTrwa(z.id)) continue; if (this.nast[D.sd] < 0) this.nast[D.sd] = t + 20 + 90 * new Los(`bidon|${D.sd}|${z.id}`).n(); if (t < this.nast[D.sd]) continue; const k = -D.kier, m = miejsceBidonu(k); if (H(g.b.p[0] - m[0], g.b.p[2] - m[1]) < 22 || H(z.c.p[0] - m[0], z.c.p[1] - m[1]) / 3.3 + 3.4 > zost) continue; this.nast[D.sd] = t + new Los(`bidon|${this.nr++}|${z.id}|${Math.round(t)}`).od(70, 200); this.zacznij(od, { z, k, co: "pije", etap: 0, do: t + zost - 0.6, start: t }); return; }
  }
  private zacznij(od: Od, q: Idzie): void { this.idzie = q; const m = miejsceBidonu(q.k), obok: P2 = [m[0] - q.k * 0.42, m[1] + q.k * 0.1]; q.z.pogw = { od: od.t, do: q.do, v: q.co === "oczy" ? 3.8 : 3.5, cel: () => obok, patrz: () => m }; }
  private prowadz(od: Od, q: Idzie): void {
    const g = od.g, t = od.t, z = q.z, m = miejsceBidonu(q.k), i = q.k > 0 ? 0 : 1, koniec = t > q.do || z.poza || !!z.a || g.faza === "gra" || g.wzn?.kto === z; if (koniec) { od.przerwy.bidony.delete(z.id); this.zabrany[i] = false; if (z.pogw) z.pogw = undefined; this.idzie = null; return; } const d = H(z.c.p[0] - m[0], z.c.p[1] - m[1]);
    if (q.etap === 0 && d < 0.75) { q.etap = 1; q.start = t; od.ustawGest(z.id, "siegaPoBidon", t, t + 1.1); } else if (q.etap === 1) { if (t - q.start > 0.55 && !this.zabrany[i]) { this.zabrany[i] = true; od.przerwy.bidony.add(z.id); } if (t - q.start > 1.05) { q.etap = 2; q.start = t; od.ustawGest(z.id, q.co === "oczy" ? "pluczeOczy" : "pije", t, t + 2.3); } } else if (q.etap === 2 && t - q.start > 2.35) q.do = t - 1;
  }
}
