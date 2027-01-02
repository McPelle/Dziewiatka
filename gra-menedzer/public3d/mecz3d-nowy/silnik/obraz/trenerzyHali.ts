// TRENERZY W HALI I NA PLAŻY: postać z ławki gry (ui/futsalPlaza/lawkaFP) stała jak posąg. Tu żyje: mówi do drużyny w przerwie na żądanie, w grze pokazuje i woła,
// po golu się cieszy, po pudle i straconej bramce łapie się za głowę — te same klipy co trenerzy na dużym boisku (silnik/ludzie.ts).
import { gestZPoz, obokZPoz, stoiObok } from "./warstwaPoz";
import { maGest } from "../ruch/gesty";
import { zyjTwarz } from "./twarze3d";
import * as THREE from "three";
import { gestStudia } from "../../../../src/ui/three/sedziowie3d";
import { ustawLodSceny } from "../../../../src/ui/three/lodKsztalt";
import { animuj, type Postac } from "../../../../src/ui/three/zawodnik3d";
import { czyWyciszony } from "../../../../src/ui/three/dzwiek";
import { dzwiekMeczu } from "../../../../src/ui/dzwiek/dzwiekMeczu";
import { szczegolyDyscypliny3d } from "../../../../src/ui/futsalPlaza/profilDyscypliny3d";
import { HX, HZ } from "../gra/model";
import { piskPodeszew } from "./piskPodeszew";
import { dlonie, klipNaGore, policzPoze } from "./cialo3d";
import { PodaniaRak } from "../podanieReki";
import { uscisk } from "./uscisk3d";

interface Trener { p: Postac; sd: 0 | 1; wzrok?: THREE.Vector3; /** miejsce przy ławce, gdy poszedł podać rękę */ dom?: { p: THREE.Vector3; ry: number }; gest: string | null; poza: string | null; do: number; nast: number }
export interface OdTrenerow { t: number; lawkaPo?(sd: number): number; g?: { posiada: 0 | 1 | null; faza: string; mala?: string | null; /** faule akumulowane drużyn w tej połowie */ akum?: readonly [number, number]; zaw?: readonly { id: string; poza: boolean; c: { p: readonly number[]; v: readonly number[]; y: number } }[] }; f?: number; zdarzenia?: readonly { t: number; typ: string; sd?: 0 | 1 }[]; przerwy?: { mowia?: { od: number; do: number } | null; trenerzyHali?: { od: number; do: number; x: number; z: number } | null } }

export class TrenerzyHali {
  private l: Trener[] | null = null; private szukano = 0; private ost = -1; private nr = 0; private V = new THREE.Vector3(); private kula = new THREE.Sphere(this.V, 1.3); private F = new THREE.Frustum(); private M = new THREE.Matrix4(); private ziarno = 77;
  private los() { this.ziarno = (Math.imul(this.ziarno, 1103515245) + 12345) >>> 0; return (this.ziarno >>> 8) / 16777216; }
  /** po której stronie drużyna ma teraz ławkę (futsal: po zmianie stron po drugiej) */ private bok: (sd: number) => number = (sd) => (sd ? 1 : -1);
  private rece = new PodaniaRak(); private W = new THREE.Vector3();
  /** Po meczu: dwa kroki do siebie sprzed ławek, uścisk dłoni, potem wraca na swoje miejsce. */
  private podchodzi(q: Trener, us: { od: number; do: number; x: number; z: number } | null, t: number, dt: number, kam: THREE.PerspectiveCamera) {
    const g = q.p.g, r = q.p.rig!; if (!us) { if (q.dom) { g.position.copy(q.dom.p); g.rotation.y = q.dom.ry; q.dom = undefined; uscisk(q.p, null); r.patrz = undefined; } return; } q.dom ??= { p: g.position.clone(), ry: g.rotation.y }; const s = this.bok(q.sd), u = t - us.od, d = 0.44 + Math.max(0, 1.35 - u * 1.3), v = d > 0.44 ? 1.3 : 0;
    this.W.set(us.x + s * d, 0, us.z); if (g.parent) { g.parent.updateWorldMatrix(true, false); g.parent.worldToLocal(this.W); g.parent.getWorldQuaternion(this.Q); } g.position.copy(this.W); this.E.setFromQuaternion(this.Q, "YXZ"); g.rotation.y = (s > 0 ? -Math.PI / 2 : Math.PI / 2) - (g.parent ? this.E.y : 0); g.visible = true;
    const k = this.rece.dane(`trener-fp|${q.sd}`, t); q.p.poza = "stoi"; q.p.pozaT = 0; r.gornaPoza = undefined; uscisk(q.p, k?.d); r.patrz = k ? (q.wzrok ??= new THREE.Vector3()).set(...k.patrzy) : undefined; dlonie(q.p, k?.lewa ? { l: k.lewa } : null, dt); if ((g.userData.lodAkt ?? 1) !== 0) ustawLodSceny(g, 0); animuj(q.p, v, dt); policzPoze(q.p, kam, `trener-fp|${q.sd}`);
  }
  private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private znaki: [THREE.Mesh | null, THREE.Mesh | null] = [null, null];
  /** Piąty faul drużyny: na stoliku mierzącego czas staje po jej stronie czerwona tabliczka (Przepisy Gry w Futsal, art. 6) i stoi do końca połowy. */
  private piecFauli(scena: THREE.Scene, od: OdTrenerow): void { const A = od.g?.akum; if (!A || od.g?.mala !== "futsal") return; for (const sd of [0, 1] as const) { const jest = A[sd] >= 5; let m = this.znaki[sd]; if (!jest) { if (m) m.visible = false; continue; } if (!m) { const c = document.createElement("canvas"); c.width = 96; c.height = 128; const x = c.getContext("2d"); if (x) { x.fillStyle = "#cf1f2a"; x.fillRect(0, 0, 96, 128); x.strokeStyle = "#ffffff"; x.lineWidth = 5; x.strokeRect(6, 6, 84, 116); x.fillStyle = "#ffffff"; x.font = "800 92px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("5", 48, 70); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const bok = new THREE.MeshStandardMaterial({ color: "#8f1620", roughness: 0.5 }), lico = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }), [sx, sy, sz] = szczegolyDyscypliny3d("futsal", 2 * HX, 2 * HZ).stolik; m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.012), [bok, bok, bok, bok, lico, lico]); m.name = "znak-piec-fauli"; m.userData.srodek = [sx, sy + 0.1, sz - 0.12]; m.castShadow = true; scena.add(m); this.znaki[sd] = m; } { const [x, y, zz] = m.userData.srodek as [number, number, number], b = this.bok(sd); m.position.set(x + b * 0.46, y, zz); m.rotation.set(0.14, -b * 0.12, 0); } m.visible = true; } }
  klatka(scena: THREE.Scene, od: OdTrenerow, dt: number, kam: THREE.PerspectiveCamera, wysObrazu: number) {
    if (od.lawkaPo) this.bok = (sd) => od.lawkaPo!(sd); this.nr++; if (this.nr % 20 === 3) this.piecFauli(scena, od); if (od.g?.mala === "futsal" && od.g.zaw) piskPodeszew(od.g.zaw, od.t, od.f ?? 1, kam); if (!this.l) { if (this.szukano > 40 || this.nr % 30 !== 1) return; this.szukano++; const l: Trener[] = []; scena.traverse((o) => { const p = o.name === "sztab-fp-trener" ? (o.userData.postac as Postac | undefined) : undefined; if (p?.rig) l.push({ p, sd: o.userData.sd as 0 | 1, gest: null, poza: null, do: 0, nast: od.t + 1 + this.los() * 4 }); }); if (l.length) this.l = l; return; }
    const t = od.t, nowe = (od.zdarzenia ?? []).filter((z) => z.t > this.ost && z.t <= t); if (this.ost < 0) nowe.length = 0; this.ost = t; const mow = od.przerwy?.mowia, mowi = !!mow && t >= mow.od && t < mow.do;
    kam.updateMatrixWorld(); this.F.setFromProjectionMatrix(this.M.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse)); const px = (1.8 * wysObrazu) / (2 * Math.tan((kam.fov * Math.PI) / 360));
    const us = od.przerwy?.trenerzyHali, ida = !!us && t >= us.od && t < us.do && this.l.length > 1; if (ida && !this.rece.sa && t < us!.od + 1) { const [a, b] = this.l; const o = (q: Trener) => ({ id: `trener-fp|${q.sd}`, sk: q.p.g.scale.y || 1, poz: (): [number, number] => { q.p.g.getWorldPosition(this.W); return [this.W.x, this.W.z]; } }); this.rece.dodaj(o(a), o(b), us!.od + 0.9, 2.5); } if (this.rece.sa) this.rece.krok(t, 0);
    for (const q of this.l) {
      if (ida || q.dom) { this.podchodzi(q, ida ? us! : null, t, dt, kam); if (ida) continue; }
      for (const z of nowe) { const moj = z.sd === q.sd; if (z.typ === "gol") { if (moj) { q.poza = this.los() < 0.5 ? "radoscPiesc" : "lawkaRadosc"; q.gest = null; q.do = t + 3.4; } else { q.poza = null; q.gest = "lawkaZaGlowe"; q.do = t + 2.4; } } else if (moj && (z.typ === "obok" || z.typ === "slupek")) { q.poza = null; q.gest = "lawkaZaGlowe"; q.do = t + 1.7; } else if (!moj && z.typ === "faul" && this.los() < 0.6) { q.poza = null; q.gest = "trenerZlosc"; q.do = t + 2.4; } }
      if (mowi) { q.poza = null; q.gest = "trenerDyryguje"; q.do = t + 0.3; q.nast = t + 3; } else if (t > q.do) { q.gest = q.poza = null; if (t > q.nast) { const r = this.los(); q.nast = t + 4 + this.los() * 6; if (r < 0.45) { q.gest = od.g?.posiada === q.sd || this.los() < 0.5 ? "trenerDyryguje" : "wolaPilke"; q.do = t + 1.8 + this.los() * 1.4; } else if (r < 0.75) { q.poza = "rekeSkrzyz"; q.do = t + 4 + this.los() * 4; } } }
      q.p.g.getWorldPosition(this.V); this.V.y = 0.9; if (!q.p.g.visible || !this.F.intersectsSphere(this.kula)) continue; const d = kam.position.distanceTo(this.V), akt = (q.p.g.userData.lodAkt as 0 | 1 | 2) ?? 1, k = px / Math.max(0.5, d), n = k >= 160 * (akt === 0 ? 0.87 : 1.15) ? 0 : k >= 55 * (akt <= 1 ? 0.87 : 1.15) ? 1 : 2; if (n !== akt) ustawLodSceny(q.p.g, n as 0 | 1 | 2);
      const co = d > 22 ? 2 : 1; if (co > 1 && this.nr % co) continue; let gestZ = false; { const gest = maGest(q.gest) ? q.gest : maGest(q.poza) ? q.poza : null, czeka = (!q.gest || !!gest) && (!q.poza || /^reke/.test(q.poza) || q.poza === gest); obokZPoz(q.p, czeka ? stoiObok(q.p, `trener-fp|${q.sd}`, "trener", q.sd) : null, 0, dt * co); gestZ = gestZPoz(q.p, czeka ? gest : null, dt * co); if (czeka && q.poza !== gest) q.poza = null; zyjTwarz(q.p, { id: `trener-fp|${q.sd}`, rola: "trener", sd: q.sd, zmecz: 0 }, od.t); } if (q.poza && !gestZ && !gestStudia(q.p, q.poza, 0.3)) { q.p.poza = q.poza as Postac["poza"]; q.p.pozaT = 0.3; } q.p.rig!.gornaPoza = q.gest && !q.poza && !gestZ ? klipNaGore(q.p.rig!, q.gest) : undefined; dlonie(q.p, null, dt * co); animuj(q.p, 0, dt * co); policzPoze(q.p, kam, `trener-fp|${q.sd}`);
    }
  }
}

/** Syrena stolika (Futsal, Przepisy 6 i 7: mierzący czas daje sygnał inny niż gwizdek — przerwa na żądanie, koniec części gry). */
export function syrena() {
  const c = dzwiekMeczu.kontekst; if (!c || c.state !== "running" || czyWyciszony()) return; const t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.03); g.gain.setValueAtTime(0.13, t + 1); g.gain.linearRampToValueAtTime(0, t + 1.12); f.connect(g).connect(c.destination);
  for (const h of [311, 415, 622]) { const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = h; o.connect(f); o.start(t); o.stop(t + 1.15); }
}
