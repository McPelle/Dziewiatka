// TRENERZY W HALI I NA PLAŻY: postać z ławki gry (ui/futsalPlaza/lawkaFP) stała jak posąg. Tu żyje: mówi do drużyny w przerwie na żądanie, w grze pokazuje i woła,
// po golu się cieszy, po pudle i straconej bramce łapie się za głowę — te same klipy co trenerzy na dużym boisku (silnik/ludzie.ts).
import * as THREE from "three";
import { gestStudia } from "../../../../src/ui/three/sedziowie3d";
import { ustawLodSceny } from "../../../../src/ui/three/lodKsztalt";
import { animuj, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { czyWyciszony } from "../../../../src/ui/three/dzwiek";
import { dzwiekMeczu } from "../../../../src/ui/dzwiek/dzwiekMeczu";
import { dlonie, klipNaGore, policzPoze } from "./cialo3d";

interface Trener { p: Postac; sd: 0 | 1; gest: string | null; poza: string | null; do: number; nast: number }
export interface OdTrenerow { t: number; g?: { posiada: 0 | 1 | null; faza: string }; zdarzenia?: readonly { t: number; typ: string; sd?: 0 | 1 }[]; przerwy?: { mowia?: { od: number; do: number } | null } }

export class TrenerzyHali {
  private l: Trener[] | null = null; private szukano = 0; private ost = -1; private nr = 0; private V = new THREE.Vector3(); private kula = new THREE.Sphere(this.V, 1.3); private F = new THREE.Frustum(); private M = new THREE.Matrix4(); private ziarno = 77;
  private los() { this.ziarno = (Math.imul(this.ziarno, 1103515245) + 12345) >>> 0; return (this.ziarno >>> 8) / 16777216; }
  klatka(scena: THREE.Scene, od: OdTrenerow, dt: number, kam: THREE.PerspectiveCamera, wysObrazu: number) {
    this.nr++; if (!this.l) { if (this.szukano > 40 || this.nr % 30 !== 1) return; this.szukano++; const l: Trener[] = []; scena.traverse((o) => { const p = o.name === "sztab-fp-trener" ? (o.userData.postac as Postac | undefined) : undefined; if (p?.rig) l.push({ p, sd: o.userData.sd as 0 | 1, gest: null, poza: null, do: 0, nast: od.t + 1 + this.los() * 4 }); }); if (l.length) this.l = l; return; }
    const t = od.t, nowe = (od.zdarzenia ?? []).filter((z) => z.t > this.ost && z.t <= t); if (this.ost < 0) nowe.length = 0; this.ost = t; const mow = od.przerwy?.mowia, mowi = !!mow && t >= mow.od && t < mow.do;
    kam.updateMatrixWorld(); this.F.setFromProjectionMatrix(this.M.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); const px = (1.8 * wysObrazu) / (2 * Math.tan((kam.fov * Math.PI) / 360));
    for (const q of this.l) {
      for (const z of nowe) { const moj = z.sd === q.sd; if (z.typ === "gol") { if (moj) { q.poza = this.los() < 0.5 ? "radoscPiesc" : "lawkaRadosc"; q.gest = null; q.do = t + 3.4; } else { q.poza = null; q.gest = "lawkaZaGlowe"; q.do = t + 2.4; } } else if (moj && (z.typ === "obok" || z.typ === "slupek")) { q.poza = null; q.gest = "lawkaZaGlowe"; q.do = t + 1.7; } else if (!moj && z.typ === "faul" && this.los() < 0.6) { q.poza = null; q.gest = "trenerZlosc"; q.do = t + 2.4; } }
      if (mowi) { q.poza = null; q.gest = "trenerDyryguje"; q.do = t + 0.3; q.nast = t + 3; } else if (t > q.do) { q.gest = q.poza = null; if (t > q.nast) { const r = this.los(); q.nast = t + 4 + this.los() * 6; if (r < 0.45) { q.gest = od.g?.posiada === q.sd || this.los() < 0.5 ? "trenerDyryguje" : "wolaPilke"; q.do = t + 1.8 + this.los() * 1.4; } else if (r < 0.75) { q.poza = "rekeSkrzyz"; q.do = t + 4 + this.los() * 4; } } }
      q.p.g.getWorldPosition(this.V); this.V.y = 0.9; if (!q.p.g.visible || !this.F.intersectsSphere(this.kula)) continue; const d = kam.position.distanceTo(this.V), akt = (q.p.g.userData.lodAkt as 0 | 1 | 2) ?? 1, k = px / Math.max(0.5, d), n = k >= 160 * (akt === 0 ? 0.87 : 1.15) ? 0 : k >= 55 * (akt <= 1 ? 0.87 : 1.15) ? 1 : 2; if (n !== akt) ustawLodSceny(q.p.g, n as 0 | 1 | 2);
      const co = d > 22 ? 2 : 1; if (co > 1 && this.nr % co) continue; if (q.poza && !gestStudia(q.p, q.poza, 0.3)) { q.p.poza = q.poza as Postac["poza"]; q.p.pozaT = 0.3; } q.p.rig!.gornaPoza = q.gest && !q.poza ? klipNaGore(q.p.rig!, q.gest) : undefined; dlonie(q.p, null, dt * co); animuj(q.p, 0, dt * co); policzPoze(q.p, kam, `trener-fp|${q.sd}`);
    }
  }
}

/** Syrena stolika (Futsal, Przepisy 6 i 7: mierzący czas daje sygnał inny niż gwizdek — przerwa na żądanie, koniec części gry). */
export function syrena() {
  const c = dzwiekMeczu.kontekst; if (!c || c.state !== "running" || czyWyciszony()) return; const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.03); g.gain.setValueAtTime(0.13, t + 1); g.gain.linearRampToValueAtTime(0, t + 1.12); f.connect(g).connect(c.destination);
  for (const h of [311, 415, 622]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + 1.15); }
}
