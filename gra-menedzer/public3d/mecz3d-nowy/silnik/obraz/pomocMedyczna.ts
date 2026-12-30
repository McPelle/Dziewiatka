// Lekarz i fizjoterapeuta na murawie przy kontuzjowanym (ruch: silnik/przerwy.ts). Te same osoby i ubiór co na ławce klubu; postacie powstają dopiero przy pierwszym urazie.
import * as THREE from "three";
import { animuj, stworzPostac, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { gestStudia } from "../../../../src/ui/three/sedziowie3d";
import { dodajAkcesoriaSztabu, opcjePostaciSztabu, ubiorSztabuKlubu } from "../../../../src/ui/ubiorSztabu3d";
import { osobaSztabuMeczu } from "../../../../src/engine/generatorSztabu/sztabWGrze";
import { dnaOsoby } from "../../../../src/engine/dna";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import type { Przerwy } from "../przerwy";
import { dlonie, policzPoze } from "./cialo3d";
import { odziezKlubu, ubierzOsobe } from "./ubiorKlubu";

export class PomocMedyczna {
  private p = new Map<string, Postac | null>();
  /** torba w dłoni; na czas opatrywania stoi na murawie obok */ private torby: { p: Postac; o: THREE.Object3D; reka: THREE.Object3D; m: THREE.Matrix4; dol: boolean }[] = [];
  private torba(p: Postac, dol: boolean) { for (const q of this.torby) { if (q.p !== p || q.dol === dol) continue; q.dol = dol; if (dol) { const a = p.g.rotation.y; this.scena.attach(q.o); q.o.rotation.set(0, a, 0); q.o.position.set(p.g.position.x - Math.cos(a) * 0.5, 0, p.g.position.z + Math.sin(a) * 0.5); q.o.updateMatrixWorld(true); q.o.position.y = -new THREE.Box3().setFromObject(q.o).min.y; } else { q.reka.add(q.o); q.m.decompose(q.o.position, q.o.quaternion, q.o.scale); } } }
  constructor(private s: StanGry, private m: MeczLive, private scena: THREE.Scene, private lekka: boolean, private data: Date) {}
  klatka(od: { przerwy?: Przerwy; t: number }, f: number, dt: number, widac: boolean, kam: THREE.Camera, postac?: (id: string) => Postac | undefined) {
    const P = od.przerwy?.pomoc; if (!P || (!P.size && !this.p.size)) return; const na = new Set<string>(), lez = od.przerwy!.leczonyId, gl = lez ? postac?.(lez)?.rig?.kosci.head : undefined; let G: [number, number, number] | null = null; if (gl) { const e = gl.matrixWorld.elements; if (e[13] < 0.6) { G = [e[12], e[13], e[14]]; od.przerwy!.glowaLez = [e[12] * f, e[14] * f]; } }
    for (const q of P.values()) { const id = `${q.rola}|${q.sd}`; na.add(id); let p = this.p.get(id); if (p === undefined) this.p.set(id, (p = this.nowa(q.rola, q.sd))); if (!p) continue; const c = q.c, v = Math.hypot(c.v[0], c.v[1]); p.g.visible = widac; p.g.position.set(c.p[0] * f, 0, c.p[1] * f); p.g.rotation.y = Math.atan2(c.h[0] * f, c.h[1] * f); if (q.poza) gestStudia(p, q.poza, 0.3); { const s = Math.sin(p.g.rotation.y) * 0.1, k = Math.cos(p.g.rotation.y) * 0.1; const kG = q.krew?.faza === "opatrunek" && q.faza === 1 ? postac?.(q.krew.z.id)?.rig?.kosci[q.krew.rana === "kolano" ? "calf_l" : "head"]?.matrixWorld.elements : undefined; dlonie(p, kG ? { l: [kG[12] + k * 0.9 - s * 1.1, kG[13] - 0.03 + 0.03 * Math.sin(od.t * 4), kG[14] - s * 0.9 - k * 1.1], r: [kG[12] - k * 0.9 - s * 1.1, kG[13] - 0.01 + 0.03 * Math.cos(od.t * 4), kG[14] + s * 0.9 - k * 1.1] } : q.bada && G ? { l: [G[0] + k, G[1] + 0.07, G[2] - s], r: [G[0] - k, G[1] + 0.07, G[2] + s] } : null, dt); } animuj(p, v, dt); policzPoze(p, kam, id); this.torba(p, q.faza === 1); }
    for (const [id, p] of this.p) if (p && !na.has(id)) p.g.visible = false;
  }
  private nowa(rola: "lekarz" | "fizjo", sd: 0 | 1): Postac | null {
    try { const s = this.s, kId = this.m[sd ? "gosc" : "dom"].klubId, kl = s.kluby[kId], id = `${rola}-${kId}`; let ub: ReturnType<typeof ubiorSztabuKlubu> | null = null; try { ub = kl ? ubiorSztabuKlubu(s, kl, rola === "lekarz" ? "lekarz" : "fizjoterapeuta", id, { data: this.data, uefa: false } as never) : null; } catch { /* bez ubioru klubu */ }
      const p = stworzPostac({ dna: osobaSztabuMeczu(s, kId, rola)?.dna ?? dnaOsoby("sztab", id), rola: "sztab", osoba: id, koszulka: "#1f8f4a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: rola === "lekarz" ? 34 : 33, model: true, cywil: true, lekka: this.lekka, ...(ub ? opcjePostaciSztabu(ub, odziezKlubu(s, kl)) : {}) } as Parameters<typeof stworzPostac>[0]); if (ub) try { ubierzOsobe(p, ub, s, kl); for (const o of dodajAkcesoriaSztabu(p, ub)) this.torby.push({ p, o, reka: o.parent!, m: o.matrix.clone(), dol: false }); } catch { /* bez torby */ }
      p.g.traverse((x) => { x.castShadow = true; }); this.scena.add(p.g); return p; } catch { return null; }
  }
}
