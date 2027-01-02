// Lekarz i fizjoterapeuta na murawie przy kontuzjowanym (ruch: silnik/przerwy.ts). Te same osoby i ubiór co na ławce klubu; postacie powstają dopiero przy pierwszym urazie.
import * as THREE from "three";
import { wypalKsztaltBlisko, wypalKsztaltLod } from "../../../../src/ui/three/lodKsztalt";
import { animuj, stworzPostac, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { gestStudia } from "../../../../src/ui/three/sedziowie3d";
import { opcjePostaciSztabu, ubiorSztabuKlubu } from "../../../../src/ui/ubiorSztabu3d";
import { osobaSztabuMeczu } from "../../../../src/engine/generatorSztabu/sztabWGrze";
import { dnaOsoby } from "../../../../src/engine/dna";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import type { Przerwy } from "../przerwy";
import { dlonie, policzPoze } from "./cialo3d";
import { obokZPoz, stoiObok } from "./warstwaPoz";
import { zyjTwarz } from "./twarze3d";
import { odRazu } from "./dobudowa";
import { stworzPostacKroki } from "./osobyKroki";
import { poKolei, zKrokami } from "./szybkieWczytanie";
import { odziezKlubu, ubierzOsobe, ubierzOsobeKroki } from "./ubiorKlubu";
import { TORBA, torbaMedyka } from "./torbaMedyka";

const R1 = new THREE.Vector3(), R2 = new THREE.Vector3();

export class PomocMedyczna {
  private p = new Map<string, Postac | null>();
  /** torba: w opuszczonej prawej ręce, a na czas opatrywania na ziemi obok */ private torby = new Map<Postac, { o: THREE.Object3D; /** 0 — w ręce, 1 — na ziemi */ u: number; dol: boolean; x: number; z: number; a: number; kol: number; faza: number }>();
  /** Cel prawej dłoni niosącej torbę: przy biodrze, ręka prawie prosta, lekki ruch w rytmie kroku. */
  private uchwyt(p: Postac, v: number, dt: number): [number, number, number] | null { const q = this.torby.get(p); if (!q || q.dol) return null; q.faza += dt * Math.min(9, 2.2 + v * 1.5); const a = p.g.rotation.y, sk = p.g.scale.y || 1, wah = Math.sin(q.faza) * Math.min(0.07, v * 0.02); return [p.g.position.x - Math.cos(a) * 0.31 * sk + Math.sin(a) * (0.03 + wah), 0.8 * sk, p.g.position.z + Math.sin(a) * 0.31 * sk + Math.cos(a) * (0.03 + wah)]; }
  /** Po policzeniu pozy: torba wisi pod dłonią albo stoi na ziemi (postawienie i podniesienie trwa ok. 0,4 s). */
  private postaw(p: Postac, dt: number, widac: boolean) {
    const q = this.torby.get(p), h = p.rig?.kosci.hand_r, m = p.rig?.korzen.getObjectByName("middle_01_r"); if (!q || !h) return; q.o.visible = widac; q.u += Math.max(-dt * 2.6, Math.min(dt * 2.6, (q.dol ? 1 : 0) - q.u)); h.getWorldPosition(R1); if (m) R1.lerp(m.getWorldPosition(R2), 0.85); const a = p.g.rotation.y, u = q.u * q.u * (3 - 2 * q.u);
    if (q.dol && q.u < 0.05 && !q.a) { q.a = a || 1e-6; q.x = R1.x - Math.cos(a) * 0.1 + Math.sin(a) * 0.1; q.z = R1.z + Math.sin(a) * 0.1 + Math.cos(a) * 0.1; } if (!q.dol && q.u === 0) q.a = 0;
    q.kol += (Math.sin(q.faza - 0.5) * 0.09 * (1 - u) - q.kol) * Math.min(1, dt * 8); q.o.position.set(R1.x + ((q.x || R1.x) - R1.x) * u, Math.max(0, (R1.y - TORBA.uchwyt - 0.012) * (1 - u)), R1.z + ((q.z || R1.z) - R1.z) * u); q.o.rotation.set(q.kol, a + ((q.a || a) - a) * u, 0, "YXZ");
  }
  constructor(private s: StanGry, private m: MeczLive, private scena: THREE.Scene, private lekka: boolean, private data: Date = new Date(2026, 8, 20)) {}
  klatka(od: { przerwy?: Przerwy; t: number }, f: number, dt: number, widac: boolean, kam: THREE.Camera, postac?: (id: string) => Postac | undefined) {
    const P = od.przerwy?.pomoc; if (!P || (!P.size && !this.p.size)) return; const na = new Set<string>(), lez = od.przerwy!.leczonyId, gl = lez ? postac?.(lez)?.rig?.kosci.head : undefined; let G: [number, number, number] | null = null; if (gl) { const e = gl.matrixWorld.elements; if (e[13] < 0.6) { G = [e[12], e[13], e[14]]; od.przerwy!.glowaLez = [e[12] * f, e[14] * f]; } }
    for (const q of P.values()) { const id = `${q.rola}|${q.sd}`; na.add(id); const p = this.osoba(q.rola, q.sd); if (!p) continue; const c = q.c, v = Math.hypot(c.v[0], c.v[1]); p.g.visible = widac; p.g.position.set(c.p[0] * f, 0, c.p[1] * f); p.g.rotation.y = Math.atan2(c.h[0] * f, c.h[1] * f); if (q.poza) gestStudia(p, q.poza, 0.3); const zTorba = q.rola === "fizjo" || ![...P.values()].some((x) => x.rola === "fizjo" && x.sd === q.sd); obokZPoz(p, !q.poza && v < 0.3 && q.faza !== 1 ? stoiObok(p, id, "sztab", q.sd, zTorba ? "r" : undefined) : null, v, dt, undefined, !q.poza && q.faza !== 1); zyjTwarz(p, { id, rola: "sztab", sd: q.sd as 0 | 1, zmecz: 0 }, od.t); const tb = this.torby.get(p); if (tb) tb.dol = q.faza === 1; const tor = zTorba && widac ? this.uchwyt(p, v, dt) : null; { const s = Math.sin(p.g.rotation.y) * 0.1, k = Math.cos(p.g.rotation.y) * 0.1; const kG = q.krew?.faza === "opatrunek" && q.faza === 1 ? postac?.(q.krew.z.id)?.rig?.kosci[q.krew.rana === "kolano" ? "calf_l" : "head"]?.matrixWorld.elements : undefined; dlonie(p, kG ? { l: [kG[12] + k * 0.9 - s * 1.1, kG[13] - 0.03 + 0.03 * Math.sin(od.t * 4), kG[14] - s * 0.9 - k * 1.1], r: [kG[12] - k * 0.9 - s * 1.1, kG[13] - 0.01 + 0.03 * Math.cos(od.t * 4), kG[14] + s * 0.9 - k * 1.1] } : q.bada && G ? { l: [G[0] + k, G[1] + 0.07, G[2] - s], r: [G[0] - k, G[1] + 0.07, G[2] + s] } : tor ? { r: tor } : null, dt); } animuj(p, v, dt); policzPoze(p, kam, id); this.postaw(p, dt, widac && zTorba); }
    for (const [id, p] of this.p) if (p && !na.has(id)) { p.g.visible = false; const tb = this.torby.get(p); if (tb) tb.o.visible = false; }
  }
  private readonly powstaje = new Set<string>();
  /** Osoba gotowa do pokazania; jeśli jej jeszcze nie ma — powstaje w krokach, poza kolejnością (null, dopóki nie jest gotowa). */
  private osoba(rola: "lekarz" | "fizjo", sd: 0 | 1): Postac | null { const id = `${rola}|${sd}`, p = this.p.get(id); if (p !== undefined) return p; if (odRazu()) { const n = this.nowa(rola, sd); this.p.set(id, n); return n; } if (!this.powstaje.has(id)) void poKolei(() => this.wKrokach(rola, sd), true); return null; }
  private async wKrokach(rola: "lekarz" | "fizjo", sd: 0 | 1): Promise<void> { const id = `${rola}|${sd}`; if (this.p.has(id) || this.powstaje.has(id)) return; this.powstaje.add(id); try { const { o, ub, kl } = this.opis(rola, sd), p = await stworzPostacKroki(o); if (ub) await ubierzOsobeKroki(p, ub, this.s, kl); this.p.set(id, this.gotowa(p)); } catch { this.p.set(id, null); } finally { this.powstaje.delete(id); } }
  /** Kroki do kolejki dobudowy: lekarz i fizjoterapeuta obu drużyn gotowi, zanim ktoś upadnie. */
  kroki(): (() => unknown)[] { return (["fizjo", "lekarz"] as const).flatMap((rola) => ([0, 1] as const).map((sd) => zKrokami(() => { const id = `${rola}|${sd}`; if (!this.p.has(id)) this.p.set(id, this.nowa(rola, sd)); }, () => this.wKrokach(rola, sd)))); }
  private opis(rola: "lekarz" | "fizjo", sd: 0 | 1) {
    const s = this.s, kId = this.m[sd ? "gosc" : "dom"].klubId, kl = s.kluby[kId], id = `${rola}-${kId}`; let ub: ReturnType<typeof ubiorSztabuKlubu> | null = null; try { ub = kl ? ubiorSztabuKlubu(s, kl, rola === "lekarz" ? "lekarz" : "fizjoterapeuta", id, { data: this.data, uefa: false } as never) : null; } catch { /* bez ubioru klubu */ }
    return { kl, ub, o: { dna: osobaSztabuMeczu(s, kId, rola)?.dna ?? dnaOsoby("sztab", id), rola: "sztab", osoba: id, koszulka: "#1f8f4a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: rola === "lekarz" ? 34 : 33, model: true, cywil: true, lekka: this.lekka, ...(ub ? opcjePostaciSztabu(ub, odziezKlubu(s, kl)) : {}) } as Parameters<typeof stworzPostac>[0] };
  }
  private nowa(rola: "lekarz" | "fizjo", sd: 0 | 1): Postac | null { try { const { o, ub, kl } = this.opis(rola, sd), p = stworzPostac(o); if (ub) ubierzOsobe(p, ub, this.s, kl); return this.gotowa(p); } catch { return null; } }
  /** Cień, torba, miejsce w scenie; niewidoczna, dopóki nikt jej nie woła. */
  private gotowa(p: Postac): Postac { p.g.traverse((x) => { x.castShadow = true; }); p.g.visible = false; wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); this.scena.add(p.g); const o = torbaMedyka(); o.visible = false; this.scena.add(o); this.torby.set(p, { o, u: 0, dol: false, x: 0, z: 0, a: 0, kol: 0, faza: 0 }); return p; }
}
