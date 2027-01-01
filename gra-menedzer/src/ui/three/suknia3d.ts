// EM1: suknia do połowy łydki i dół płaszcza gości honorowych — jeden rękaw tkaniny od pasa, z obrysu spodni tej osoby, na kościach miednicy, ud i łydek (w siadzie idzie za nogami).
// WZÓR ubioru: zasady stref biznesowych — business casual u prezesa i VIP Wisły Kraków (en.wislakrakow.com/i/presidential-loge/147, /i/vip-lounge/149), garnitur albo elegancka suknia
// (uefa.com/uefasupercup/event-guide/hospitality), ciepły płaszcz zimą (seatunique.com/blog/sports-hospitality-dress-code). Długości, kolory i udziały: MODEL.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";

const gl = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** `dol` — wysokość brzegu [m] w spoczynku; `rozciecie` — płaszcz: rozchylony z przodu */
export function suknia(p: Postac, kolor: string, o: { dol?: number; rozciecie?: boolean } = {}): THREE.SkinnedMesh | null {
  let zr = null as THREE.SkinnedMesh | null; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.userData.czesc === "Spodnie" && !m.geometry.userData.scalone) zr ??= m; }); const sp = zr; if (!sp) return null;
  const P = sp.geometry.getAttribute("position"), B = sp.skeleton.bones, nr = (n: string) => B.findIndex((b) => b.name === n), [mi, uL, uP, lL, lP] = ["pelvis", "thigh_l", "thigh_r", "calf_l", "calf_r"].map(nr); if ([mi, uL, uP, lL, lP].some((i) => i < 0)) return null;
  const K = 28, W = 13, y0 = 1.06, y1 = o.dol ?? 0.36, poz: number[] = [], si: number[] = [], sw: number[] = [], ix: number[] = []; let rx0 = 0.16, rz0 = 0.11;
  for (let w = 0; w <= W; w++) { const y = y0 + ((y1 - y0) * w) / W; let rx = 0, z0 = 9, z1 = -9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < 0.035) { rx = Math.max(rx, Math.abs(P.getX(i))); z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); } if (!rx) { rx = rx0; z0 = -rz0; z1 = rz0; }
    rx = Math.max(rx0 * 0.995, Math.min(rx0 * 1.06, rx + 0.014)); const cz = Math.max(-0.02, Math.min(0.05, (z0 + z1) / 2)), rz = Math.max(rz0, (z1 - z0) / 2 + 0.014); rx0 = rx; rz0 = Math.min(rz, 0.19);
    for (let k = 0; k <= K; k++) { const roz = o.rozciecie ? 0.16 + 0.1 * (w / W) : 0, a = Math.PI / 2 + roz + ((Math.PI * 2 - 2 * roz) * k) / K, fa = 1 + 0.02 * (w / W) * Math.sin(a * 9); poz.push(Math.cos(a) * rx * fa, y, cz + Math.sin(a) * rz0 * fa);
      const x = Math.cos(a) * rx, l = gl(-0.09, 0.09, x), ud = gl(0.98, 0.82, y), ly = gl(0.56, 0.44, y); const wg: [number, number][] = ly > 0.001 ? [[uL, l * ud * (1 - ly)], [uP, (1 - l) * ud * (1 - ly)], [lL, l * ly], [lP, (1 - l) * ly]] : [[mi, 1 - ud], [uL, l * ud], [uP, (1 - l) * ud], [mi, 0]]; for (const [b, v] of wg) { si.push(b); sw.push(v); }
      if (w && k) { const q = w * (K + 1) + k; ix.push(q - K - 2, q - K - 1, q - 1, q - 1, q - K - 1, q); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.SkinnedMesh(g, new THREE.MeshStandardMaterial({ name: "suknia", color: kolor, roughness: 0.82, side: THREE.DoubleSide })); m.name = o.rozciecie ? "dolPlaszcza" : "suknia"; m.userData.czesc = "Suknia"; m.userData.wszystkieLod = true; m.castShadow = false; m.frustumCulled = false; sp.parent!.add(m); m.position.copy(sp.position); m.quaternion.copy(sp.quaternion); m.scale.copy(sp.scale); m.updateMatrixWorld(true); m.bind(sp.skeleton, sp.bindMatrix); return m;
}
