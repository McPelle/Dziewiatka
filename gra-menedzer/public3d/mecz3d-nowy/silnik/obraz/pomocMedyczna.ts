// Lekarz i fizjoterapeuta na murawie przy kontuzjowanym (ruch: silnik/przerwy.ts). Te same osoby i ubiór co na ławce klubu; postacie powstają dopiero przy pierwszym urazie.
import * as THREE from "three";
import { wypalKsztaltBlisko, wypalKsztaltLod } from "../../../../src/ui/three/lodKsztalt";
import { animuj, stworzPostac, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { opcjePostaciSztabu, ubiorSztabuKlubu } from "../../../../src/ui/ubiorSztabu3d";
import { osobaSztabuMeczu } from "../../../../src/engine/generatorSztabu/sztabWGrze";
import { dnaOsoby } from "../../../../src/engine/dna";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import type { Pomocnik, Przerwy } from "../przerwy";
import type { Boli } from "../ruch/upadki";
import type { ZlecRuchu } from "../ruch/zlecenie";
import { dlonie, policzPoze } from "./cialo3d";
import { obokZPoz, ruchZPoz, stoiObok } from "./warstwaPoz";
import { zyjTwarz } from "./twarze3d";
import { odRazu } from "./dobudowa";
import { stworzPostacKroki } from "./osobyKroki";
import { poKolei, zKrokami } from "./szybkieWczytanie";
import { odziezKlubu, ubierzOsobe, ubierzOsobeKroki } from "./ubiorKlubu";
import { TORBA, torbaMedyka } from "./torbaMedyka";

const R1 = new THREE.Vector3(), R2 = new THREE.Vector3(), R3 = new THREE.Vector3(); type V3 = [number, number, number];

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
  private zlecone = new Map<string, { zl: ZlecRuchu; od: number }>();
  /** Gdzie teraz jest bolące miejsce i twarz rannego (układ obrazu): dłonie medyka leżą na nim z góry. Lekarz trzyma go za bark, a przy urazie głowy za skronie. */
  private rana(p: Postac | undefined, rola: "lekarz" | "fizjo", medyk?: Postac, miejsce?: "kolano" | "glowa"): Record<"rana" | "ranaDruga" | "twarz", V3> | null {
    const K = p?.rig?.kosci as Record<string, THREE.Object3D | undefined> | undefined; if (!p || !K?.head) return null; const b = (p.g.userData.boli as Boli | undefined) ?? { co: miejsce === "glowa" ? "twarz" : "kolano", strona: "l" }, w = (n: string): V3 | null => { const e = K[n]?.matrixWorld.elements; return e ? [e[12], e[13], e[14]] : null; }, G = w("head")!, sr = (x: V3, y: V3, u: number, g: number): V3 => [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u + g, x[2] + (y[2] - x[2]) * u], a = medyk?.g.rotation.y ?? 0, C = Math.cos(a) * 0.1, S = Math.sin(a) * 0.1;
    if (miejsce === "glowa" || b.co === "twarz") return rola === "lekarz" ? { rana: [G[0] - C, G[1] + 0.06, G[2] + S], ranaDruga: [G[0] + C, G[1] + 0.06, G[2] - S], twarz: G } : (() => { const r = w("clavicle_r") ?? G, l = w("clavicle_l") ?? G; return { rana: sr(r, l, 0.1, 0.06), ranaDruga: sr(r, l, 0.8, 0.06), twarz: G }; })();
    if (rola === "lekarz") { const r = w("upperarm_r") ?? G, l = w("upperarm_l") ?? G, m = medyk?.g.position, blizej = m && Math.hypot(r[0] - m.x, r[2] - m.z) < Math.hypot(l[0] - m.x, l[2] - m.z) ? r : l; return { rana: [blizej[0], blizej[1] + 0.07, blizej[2]], ranaDruga: sr(blizej, G, 0.45, 0.02), twarz: G }; }
    const s = b.strona, kol = w(`calf_${s}`), st = w(`foot_${s}`), ud = w(`thigh_${s}`); if (!kol || !st || !ud) return null; const u = b.co === "kolano" ? -0.16 : b.co === "lydka" ? 0.35 : 0.86, gr = b.co === "kostka" ? 0.05 : 0.065; return { rana: u < 0 ? sr(kol, ud, -u, gr) : sr(kol, st, u, gr), ranaDruga: sr(kol, st, Math.max(0.06, u - 0.4), gr), twarz: G };
  }
  /** Medyk klęczy przy rannym i pracuje (ruch/opatrunek.ts); null — idzie, stoi albo już skończył. */
  private opatruje(p: Postac, id: string, q: Pomocnik, od: { przerwy?: Przerwy; t: number }, f: number, ranny: Postac | undefined, postac?: (id: string) => Postac | undefined): ZlecRuchu | null {
    let z = this.zlecone.get(id); if (z && (od.t > z.od + z.zl.T || od.t < z.od || q.faza === 0)) { this.zlecone.delete(id); z = undefined; }
    const krew = q.krew?.faza === "opatrunek" ? q.krew : null, kto = krew ? postac?.(krew.z.id) : ranny; if (!z && (q.faza !== 1 || !q.poza || !kto)) return null; const W = this.rana(kto, q.rola, p, krew ? (krew.rana === "kolano" ? "kolano" : "glowa") : q.bada ? "glowa" : undefined); if (!W && !z) return null;
    if (!z) { const T = krew ? 6 : od.przerwy!.leczonyDo + 1 - od.t; if (T < 2.2 || W!.rana[1] > 1) return null; const c = q.c; z = { od: od.t, zl: { nr: `${id}|opatruje|${Math.round(od.t * 10)}`, co: "opatruje", rodzaj: q.bada || krew?.rana === "glowa" ? "glowa" : "noga", noga: "r", tK: 0, t: 0, T, x: c.p[0] * f, z: c.p[1] * f, hx: c.h[0] * f, hz: c.h[1] * f, pilka: [...W!.rana], kier: [0, 0, 1], sila: 0, v: 0, zmecz: 0, punkty: { ...W! } } }; this.zlecone.set(id, z); }
    const P = z.zl.punkty!; if (W) for (const n of ["rana", "ranaDruga", "twarz"] as const) for (let i = 0; i < 3; i++) P[n][i] += (W[n][i] - P[n][i]) * 0.3; return { ...z.zl, t: od.t - z.od };
  }
  klatka(od: { przerwy?: Przerwy; t: number }, f: number, dt: number, widac: boolean, kam: THREE.Camera, postac?: (id: string) => Postac | undefined) {
    const P = od.przerwy?.pomoc; if (!P || (!P.size && !this.p.size)) return; const na = new Set<string>(), lez = od.przerwy!.leczonyId, gl = lez ? postac?.(lez)?.rig?.kosci.head : undefined; let G: [number, number, number] | null = null; if (gl) { const e = gl.matrixWorld.elements; if (e[13] < 0.6) { G = [e[12], e[13], e[14]]; od.przerwy!.glowaLez = [e[12] * f, e[14] * f]; } }
    const ranny = lez ? postac?.(lez) : undefined, W = this.rana(ranny, "fizjo"); if (W && G) od.przerwy!.ranaLez = [W.rana[0] * f, W.rana[2] * f];
    for (const q of P.values()) { const id = `${q.rola}|${q.sd}`; na.add(id); const p = this.osoba(q.rola, q.sd); if (!p) continue; const c = q.c, v = Math.hypot(c.v[0], c.v[1]); p.g.visible = widac; p.g.position.set(c.p[0] * f, 0, c.p[1] * f); p.g.rotation.y = Math.atan2(c.h[0] * f, c.h[1] * f); const zTorba = q.rola === "fizjo" || ![...P.values()].some((x) => x.rola === "fizjo" && x.sd === q.sd); const op = this.opatruje(p, id, q, od, f, ranny, postac); if (op) { ruchZPoz(p, op, 1, dt, R3.set(op.pilka[0], op.pilka[1], op.pilka[2])); } else obokZPoz(p, v < 0.3 && (!q.poza || q.faza === 1) ? stoiObok(p, id, "sztab", q.sd, zTorba && q.faza !== 1 ? "r" : undefined) : null, v, dt, undefined, true); zyjTwarz(p, { id, rola: "sztab", sd: q.sd as 0 | 1, zmecz: 0 }, od.t); const tb = this.torby.get(p); if (tb) tb.dol = q.faza === 1; const tor = zTorba && widac ? this.uchwyt(p, v, dt) : null; dlonie(p, tor && !op ? { r: tor } : null, dt); animuj(p, v, dt); policzPoze(p, kam, id); this.postaw(p, dt, widac && zTorba); }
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
