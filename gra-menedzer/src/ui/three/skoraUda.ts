// 2.2.0 UBIÓR: pas uda pod nogawką (część „Lajkry”, od 0,62 m) ma być tą samą skórą co noga niżej. Model jest tam przecięty, a normalne na linii cięcia policzone osobno dla każdej ściany
// (2 mm dalej kierunek inny o 30°) — gdy nogawka się podnosiła, światło robiło na udzie prostokątne stopnie. Tu normalne linii cięcia i całego pasa biorą się z gładkiej skóry tuż pod
// cięciem, według kierunku dookoła uda. Raz po wczytaniu modelu, przed wypalaniem budowy osoby. MODEL: szerokość wygładzenia.
import * as THREE from "three";
const STYK = 0.62, SZER = 0.22;
export function skoraUda(scena: THREE.Object3D): void {
  let u: THREE.Mesh | undefined, s: THREE.Mesh | undefined; scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || Array.isArray(m.material) || (m.geometry.userData.lod ?? 0) !== 0) return; if (m.material.name === "Lajkry") u ??= m; else if (m.material.name === "Skora") s ??= m; });
  if (!u || !s || u.geometry.userData.skoraUda) return; const g = u.geometry, h = s.geometry, P = g.getAttribute("position"), Q = h.getAttribute("position"), N = h.getAttribute("normal"); if (!P || !Q || !N) return;
  const W = new Float32Array(P.count * 3), M = new Float32Array(Q.count * 3); for (let j = 0; j < Q.count; j++) for (let c = 0; c < 3; c++) M[j * 3 + c] = N.getComponent(j, c);
  for (const zn of [1, -1]) { const L: number[] = []; let cx = 0, cz = 0; for (let j = 0; j < Q.count; j++) if (Q.getX(j) * zn > 0 && Q.getY(j) > STYK - 0.042 && Q.getY(j) < STYK - 0.002) { L.push(j); cx += Q.getX(j); cz += Q.getZ(j); } if (L.length < 12) return; cx /= L.length; cz /= L.length;
    const kat = L.map((j) => Math.atan2(Q.getZ(j) - cz, Q.getX(j) - cx)), gladka = (x: number, z: number): [number, number, number] => { const k = Math.atan2(z - cz, x - cx), v = [Math.cos(k) * 0.02, 0, Math.sin(k) * 0.02]; L.forEach((j, i) => { const d = Math.atan2(Math.sin(kat[i] - k), Math.cos(kat[i] - k)) / SZER, w = Math.exp(-d * d); for (let c = 0; c < 3; c++) v[c] += w * N.getComponent(j, c); }); const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
    for (let i = 0; i < P.count; i++) if (P.getX(i) * zn > 0) W.set(gladka(P.getX(i), P.getZ(i)), i * 3);
    for (let j = 0; j < Q.count; j++) if (Q.getX(j) * zn > 0 && Math.abs(Q.getY(j) - STYK) < 2e-4) M.set(gladka(Q.getX(j), Q.getZ(j)), j * 3); }
  g.setAttribute("normal", new THREE.BufferAttribute(W, 3)); h.setAttribute("normal", new THREE.BufferAttribute(M, 3)); g.userData.skoraUda = true;
}
