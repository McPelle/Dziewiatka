// Bryły obiektów hali i plaży (areny.ts, hale.ts) zbierane w dwie siatki: zwykłą i tkaniny z dwóch stron — cała dekoracja to kilka wywołań rysowania.
import * as THREE from "three";
import { Geo, belka, kolor } from "../../../../src/ui/three/trybuny3d";
import { strumien } from "../../../../src/ui/futsalPlaza/generatorObiektow";

export type V3 = [number, number, number];
export const BIEL = 0xf4f4f0, STAL = 0xb7bcc1, CIEMNY = 0x2a2f35, DREWNO = 0x9b7a55, los = (k: string) => strumien(k, "x").f;
export const jasniej = (h: number, q: number) => kolor(h).clone().lerp(new THREE.Color(0xffffff), q), ciemniej = (h: number, q: number) => kolor(h).clone().multiplyScalar(1 - q);
export class Bryly {
  b = new Geo(); t = new Geo();
  rura(a: V3, c: V3, gr = 0.05, k: THREE.Color = kolor(STAL)) { belka(this.b, a, c, gr, k); }
  /** Pasy tkaniny: czworokąt a→b (dół) i d→c (góra) podzielony na `n` pasów w dwóch barwach. */
  pasy(a: V3, b: V3, c: V3, d: V3, n: number, k1: THREE.Color, k2: THREE.Color) { const m = (p: V3, q: V3, s: number): V3 => [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s, p[2] + (q[2] - p[2]) * s]; for (let i = 0; i < n; i++) this.t.quad(m(a, b, i / n), m(a, b, (i + 1) / n), m(d, c, (i + 1) / n), m(d, c, i / n), i % 2 ? k2 : k1); }
  wstaw(g: THREE.Group, nazwa: string, lekka: boolean) {
    const d = (x: Geo, m: THREE.Material, n: string) => { if (x.pusta) return; const s = new THREE.Mesh(x.zbuduj(), m); s.name = n; s.castShadow = !lekka; s.receiveShadow = true; g.add(s); };
    d(this.b, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide /* Geo.box ma ściany nawinięte do środka: bez tego beton i ściany były prawie czarne */ }), nazwa); d(this.t, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide }), `${nazwa}Tkanina`);
  }
}
