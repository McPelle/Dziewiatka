// OBSŁUGA NAWIERZCHNI NA OBRAZIE: pełna postać z mopem albo grabiami (logika: emocje/nawierzchnia.ts). Chód, postawa, twarz i ubranie jak u wszystkich przy boisku, dłonie leżą na trzonku, koniec narzędzia na podłożu.
// Postacie powstają w tle dopiero, gdy mają wyjść; na „Słabym” nie powstają wcale (pamięć). Narzędzia bez znaków. Wymiary: MODEL (mop płaski 60 cm, grabie 70 cm, trzonek 1,45 m).
import * as THREE from "three";
import { dnaTla } from "../../../../src/engine/dna";
import { ustawLodSceny, wypalKsztaltBlisko, wypalKsztaltLod } from "../../../../src/ui/three/lodKsztalt";
import { postacZUbioruKroki } from "./osobyKroki";
import { ubiorOsoby } from "../../../../src/ui/ubiorOsob";
import { animuj, type Postac } from "../../../../src/ui/three/zawodnik3d";
import type { Narzedzie, ObslugaNawierzchni, Porzadkowy } from "../emocje/nawierzchnia";
import { dlonie, policzPoze } from "./cialo3d";
import { wzrokLudzi } from "./pieczone";
import { poKolei } from "./szybkieWczytanie";
import { zyjTwarz } from "./twarze3d";
import { obokZPoz, stoiObok } from "./warstwaPoz";

const DL = 1.45, GORA = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), G = new THREE.Vector3(), K = new THREE.Vector3();
/** Trzonek wzdłuż osi Y (koniec roboczy w zerze) i głowica: płaski mop z frędzlami albo grabie z zębami. */
export function narzedzie(co: Narzedzie): THREE.Group {
  const g = new THREE.Group(), drewno = new THREE.MeshStandardMaterial({ color: co === "mop" ? "#c8ccd2" : "#b98a55", roughness: co === "mop" ? 0.35 : 0.72, metalness: co === "mop" ? 0.6 : 0 }), t = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, DL, 14).translate(0, DL / 2, 0), drewno); t.castShadow = true; g.add(t); const gl = new THREE.Group(); gl.name = "glowica"; g.add(gl);
  if (co === "mop") { const p = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.018, 0.1).translate(0, 0.022, 0), new THREE.MeshStandardMaterial({ color: "#2f63b8", roughness: 0.5 })), f = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.016, 0.15, 48, 1, 6), new THREE.MeshStandardMaterial({ color: "#eef0f2", roughness: 1 })), q = f.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i); q.setXYZ(i, x, q.getY(i) + 0.008 + 0.003 * Math.sin(x * 130), z * (1 + 0.1 * Math.sin(x * 97))); } f.geometry.computeVertexNormals(); gl.add(p, f); }
  else { const m = new THREE.MeshStandardMaterial({ color: "#3b4148", roughness: 0.45, metalness: 0.5 }), b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.022, 0.03).translate(0, 0.055, 0), m); gl.add(b); const z = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.0025, 0.075, 6).translate(0, 0.02, 0), m, 15); for (let i = 0; i < 15; i++) z.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-0.33 + i * 0.0471, 0, 0)); z.frustumCulled = false; gl.add(z); }
  g.traverse((x) => { if ((x as THREE.Mesh).isMesh) x.castShadow = true; }); return g;
}
/** Ciało, narzędzie i dłonie na trzonku w tej klatce (wspólne dla gry i podglądu). `wzrok` — punkt roboczy, na który patrzy. */
export function ulozObsluge(p: Postac, q: Porzadkowy, n: THREE.Group, dt: number, /** podgląd bez przeglądarki sam dokłada klip chodu */ bezKlipu = false): void {
  const c = q.c, g = p.g; g.position.set(c.p[0], 0, c.p[1]); g.rotation.y = Math.atan2(c.h[0], c.h[1]); const v = Math.hypot(c.v[0], c.v[1]), sk = g.scale.y || 1, hx = c.h[0], hz = c.h[1], lx = hz, lz = -hx, praca = q.etap === "pracuje";
  // koniec narzędzia: przy pracy na podłożu przed stopami i jeździ tam i z powrotem; w drodze niesione ukośnie przed sobą
  const r = praca ? (q.narzedzie === "grabie" ? 0.92 + 0.26 * Math.sin(q.faza) : 0.98 + 0.05 * Math.sin(q.faza)) : 0.5, yk = praca ? (q.narzedzie === "grabie" ? 0.012 + 0.05 * Math.max(0, Math.cos(q.faza)) /* przy wysuwaniu lekko uniesione */ : 0.002) : 0.52; G.set(c.p[0] + hx * r - lx * (praca ? 0.04 : 0.46), yk, c.p[1] + hz * r - lz * (praca ? 0.04 : 0.46)); K.set(c.p[0] + hx * (praca ? 0.16 : 0.24) + lx * (praca ? 0.13 : 0.3), (praca ? 1.16 : 1.22) * sk, c.p[1] + hz * (praca ? 0.16 : 0.24) + lz * (praca ? 0.13 : 0.3)); D.subVectors(K, G).normalize();
  n.position.copy(G); n.quaternion.setFromUnitVectors(GORA, D); const gl = n.getObjectByName("glowica"); if (gl) { gl.quaternion.copy(n.quaternion).invert(); gl.rotateY(g.rotation.y); if (!praca) gl.rotateX(0.5); }
  const na = (s: number): [number, number, number] => [G.x + D.x * s, G.y + D.y * s, G.z + D.z * s], gora = Math.min(DL - 0.08, K.distanceTo(G) * 0.98);
  obokZPoz(p, v < 0.12 ? stoiObok(p, q.id, "podajacy", 0, "obie") : null, v, dt, wzrokLudzi.pilka, true); dlonie(p, { l: na(gora), r: na(gora - (praca ? 0.42 : 0.5)) }, dt); if (p.rig) { p.rig.pochylenie = praca ? 0.16 : 0; p.rig.patrz = praca ? (p.g.userData.wzrokPracy ??= new THREE.Vector3() as THREE.Vector3).set(G.x, 0.05, G.z) : undefined; }
  if (bezKlipu) return; zyjTwarz(p, { id: q.id, rola: "sztab", sd: 0, zmecz: 0 }); animuj(p, v, dt);
}
interface Zywy { p: Postac | null; gotowy: boolean; n: THREE.Group; nrC: number }

export class Nawierzchnia3d {
  private l = new Map<string, Zywy>(); private powstaje = false;
  constructor(private scena: THREE.Object3D, private klucz: string, private plaza: boolean, private lekka: boolean) {}
  /** postać gotowa: dopiero wtedy scena może ją pokazać z bliska */ gotowe(): boolean { return this.l.size > 0 && [...this.l.values()].every((q) => q.gotowy); }
  private zrob(q: Porzadkowy): void {
    if (this.powstaje || this.lekka) return; this.powstaje = true; const id = `${this.klucz}|${q.id}`, dna = dnaTla("inna", this.klucz, 870 + q.nr * 7);
    void poKolei(async () => { try { const u = ubiorOsoby("podajacy", id, { temp: this.plaza ? 26 : 19, opad: null, barwy: ["#f2c230", "#1d2536"] } as never); u.skala = 0.97; const p = await postacZUbioruKroki(u, { dna, osoba: id, seed: 640 + q.nr, lekka: false, twarzOs: { seed: `nawierzchnia:${id}`, dna, rola: "junior", wiek: 18, cechy: { zarost: 0 } } } as never, false); if (p) { p.g.traverse((x) => { if (x.name === "rekwizyt-pilka") x.visible = false; }); p.g.userData.lodAkt ??= 0; p.g.visible = false; wypalKsztaltLod(p.g); wypalKsztaltBlisko(p.g); this.scena.add(p.g); } const n = narzedzie(q.narzedzie); n.visible = false; this.scena.add(n); this.l.set(q.id, { p: p ?? null, gotowy: !!p, n, nrC: -1 }); } catch (e) { console.warn("[mecz3d] obsługa nawierzchni", e); this.l.set(q.id, { p: null, gotowy: false, n: new THREE.Group(), nrC: -1 }); } finally { this.powstaje = false; } });
  }
  /** Co klatkę. `px` — ile pikseli ma człowiek 1 m od kamery. */
  klatka(o: ObslugaNawierzchni, dt: number, kam: THREE.PerspectiveCamera, px: number): void {
    o.gotowa = this.gotowe(); for (const q of o.osoby) {
      const z = this.l.get(q.id); if (!z) { this.zrob(q); continue; } const p = z.p; if (!p) continue; const c = q.c, g = p.g, widac = q.etap !== "stoi"; g.visible = z.n.visible = widac; if (!widac) continue; const d = Math.max(0.5, Math.hypot(c.p[0] - kam.position.x, 0.9 - kam.position.y, c.p[1] - kam.position.z)), akt = (g.userData.lodAkt as 0 | 1 | 2) ?? 0, k = px / d, n = k >= 160 * (akt === 0 ? 0.87 : 1.15) ? 0 : k >= 55 * (akt <= 1 ? 0.87 : 1.15) ? 1 : 2; if (n !== akt) ustawLodSceny(g, n as 0 | 1 | 2);
      ulozObsluge(p, q, z.n, dt); policzPoze(p, kam, q.id); z.nrC = q.nrC;
    }
  }
}
