// 2.2.0: szalik kibica z bliska — dzianina z grubością, zagięciami, frędzlami i wzorem w barwach klubu. Wymiary z opisów sklepów klubowych i producentów
// (135 × 16,5 cm, frędzle ok. 9 cm, dzianina akrylowa); na szyi złożony wzdłuż na pół. Ułożenie i rodzaje wzorów — MODEL. Zastępuje dwie deski i obręcz
// szalika sztabu w tej samej grupie na kości szyi, więc zakładanie i ruch zostają bez zmian.
import * as THREE from "three";
import type { Postac } from "./zawodnik3d";

const PAMIEC = new Map<string, THREE.Texture>();
/** pasy, połówki, ramka, wąskie prążki albo jednolity z belkami na końcach; u — wzdłuż szalika, v — w poprzek */
function dzianina(k1: string, k2: string, wzor: number): THREE.Texture | null {
  if (typeof document === "undefined") return null; const kl = `${k1}|${k2}|${wzor % 5}`, j = PAMIEC.get(kl); if (j) return j;
  const c = document.createElement("canvas"); c.width = 512; c.height = 96; const x = c.getContext("2d")!; x.fillStyle = k1; x.fillRect(0, 0, 512, 96); x.fillStyle = k2;
  if (wzor % 5 === 0) for (let i = 0; i < 8; i++) x.fillRect(i * 64 + 32, 0, 32, 96); else if (wzor % 5 === 1) x.fillRect(0, 48, 512, 48); else if (wzor % 5 === 2) { x.fillRect(0, 8, 512, 12); x.fillRect(0, 76, 512, 12); } else if (wzor % 5 === 3) for (let i = 0; i < 32; i++) x.fillRect(i * 16, 0, 6, 96); else { x.fillRect(400, 0, 26, 96); x.fillRect(446, 0, 26, 96); }
  for (let i = 0; i < 512; i += 4) { x.fillStyle = "rgba(0,0,0,0.13)"; x.fillRect(i, 0, 1, 96); } for (let i = 0; i < 96; i += 4) { x.fillStyle = "rgba(255,255,255,0.05)"; x.fillRect(0, i, 512, 1); } // oczka
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.userData.wspolna = true; PAMIEC.set(kl, t); return t;
}
/** siatka z funkcji (u, v) → punkt; zamknięta po v, gdy `kolo` */
function plat(nu: number, nv: number, f: (u: number, v: number) => [number, number, number], uv: (u: number, v: number) => [number, number]): THREE.BufferGeometry {
  const P: number[] = [], U: number[] = [], I: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); U.push(...uv(i / nu, j / nv)); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/** Zamienia prosty szalik (grupa „szalikSztabu”) na dzianinę; `nr` — ułożenie i wzór tej osoby. */
export function szalikKibica(p: Postac, k1: string, k2: string, nr: number): void {
  const g = p.rig?.korzen.getObjectByName("szalikSztabu") as THREE.Group | undefined; if (!g) return; p.g.updateMatrixWorld(true);
  // przód koszulki tej osoby (brzuch, biust): końce leżą na nim, nie w nim; obwód szyi z jej skóry
  const przod = new Float32Array(10).fill(0.085), v = new THREE.Vector3(), inv = g.matrixWorld.clone().invert(); let rx = 0.058, rz0 = 0.055;
  p.g.traverse((o) => { const m = o as THREE.SkinnedMesh, c = m.userData.czesc as string; if (!m.isSkinnedMesh || m.userData.lod || (c !== "Koszulka" && c !== "Skora")) return; const P = m.geometry.getAttribute("position"); for (let i = 0; i < P.count; i++) { if (P.getY(i) < 1.1 || P.getY(i) > 1.64) continue; m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
    if (c === "Koszulka") { if (Math.abs(v.x) < 0.1 && v.y < 0.02 && v.y > -0.48) { const k = Math.min(9, Math.floor(-v.y / 0.05 + 0.4)); if (k >= 0) przod[k] = Math.max(przod[k], v.z); } } else if (Math.abs(v.y - 0.005) < 0.018 && Math.abs(v.x) < 0.09) { rx = Math.max(rx, Math.min(0.074, Math.abs(v.x))); rz0 = Math.max(rz0, Math.min(0.08, v.z)); } } });
  for (let k = 1; k < 10; k++) przod[k] = Math.max(przod[k], przod[k - 1] - 0.012); const zP = (y: number) => { const q = Math.max(0, Math.min(8.99, -y / 0.05)), k = Math.floor(q); return przod[k] + (przod[k + 1] - przod[k]) * (q - k); };
  const fa = nr * 1.7, mat = new THREE.MeshStandardMaterial({ color: "#d2d2d2", map: dzianina(k1, k2, nr), roughness: 1, side: THREE.DoubleSide }), matF = new THREE.MeshStandardMaterial({ color: new THREE.Color(k1).multiplyScalar(0.8), roughness: 1, side: THREE.DoubleSide }), siatki: THREE.Mesh[] = [];
  // zwój: przekrój spłaszczony i pofałdowany, z przodu niżej, z tyłu wyżej na karku
  siatki.push(new THREE.Mesh(plat(40, 12, (u, w) => { const a = u * Math.PI * 2, b = w * Math.PI * 2, prz = Math.cos(a), fal = 1 + 0.12 * Math.sin(a * 5 + fa) + 0.08 * Math.sin(a * 9 + fa * 2), gr = 0.0135 * fal, wys = 0.036 * (1 + 0.1 * Math.sin(a * 3 + fa)), od = 0.012 + gr * (1 + Math.cos(b)) + 0.004 * Math.sin(b * 3 + a * 4) - 0.012 * Math.sin(b), R = (r: number) => r + od; return [Math.sin(a) * R(rx), -0.004 - 0.018 * prz + wys * Math.sin(b), Math.cos(a) * R(rz0) + 0.004]; }, (u, w) => [u * 2.6, w]), mat));
  for (const s of [-1, 1]) { const dl = 0.335 + 0.012 * Math.sin(fa + s) /* oba końce prawie równe */, x0 = s * (0.02 + 0.01 * Math.sin(fa)), kat = s * (0.05 + 0.05 * Math.abs(Math.cos(fa * 1.3 + s))), szer = 0.105, wierz = s > 0 ? 0.014 : 0;
    const lin = (t: number, q: number, tyl: number): [number, number, number] => { const y = -0.012 - t * dl, w = (szer * (0.62 + 0.38 * Math.min(1, t * 2.2))) * (q - 0.5), f = Math.sin(q * Math.PI * 2 * 1.5 + fa + s) * 0.0065 * (1 - t * 0.35), kr = 0.011 * (1 - Math.pow(Math.abs(q * 2 - 1), 4)); const x = x0 + w + kat * t * dl, z = zP(y) + 0.016 + wierz * (1 - t * 0.6) + f + (tyl ? -0.002 : kr), g = Math.min(1, Math.max(0, (-0.045 - y) / 0.05)), zw = Math.min(z, (rz0 + 0.022) * Math.sqrt(Math.max(0.1, 1 - (x / (rx + 0.03)) ** 2)) + (tyl ? -0.002 : 0) + 0.004); /* górny brzeg schowany w zwoju, który na boki cofa się za szyję */ return [x, y, zw + (z - zw) * g * g * (3 - 2 * g)]; };
    siatki.push(new THREE.Mesh(plat(14, 16, (t, w) => (w <= 0.5 ? lin(t, w * 2, 0) : lin(t, 2 - w * 2, 1)), (t, w) => [0.05 + t * 0.95, w <= 0.5 ? w * 2 : 2 - w * 2]), mat));
    const P: number[] = [], I: number[] = [], ile = 15; for (let i = 0; i < ile; i++) { const q = (i + 0.5) / ile, a = lin(1, q, 0), h = 0.05 + 0.014 * Math.sin(i * 2.7 + fa), dx = 0.004 * Math.sin(i * 1.9 + fa), b = P.length / 3; P.push(a[0] - 0.0027, a[1] + 0.003, a[2] - 0.003, a[0] + 0.0027, a[1] + 0.003, a[2] - 0.003, a[0] + dx - 0.002, a[1] - h, a[2] - 0.004 + 0.004 * Math.sin(i * 3.1), a[0] + dx + 0.002, a[1] - h, a[2] - 0.004); I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    const fr = new THREE.BufferGeometry(); fr.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); fr.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((P.length / 3) * 2).fill(0), 2)); fr.setIndex(I); fr.computeVertexNormals(); siatki.push(new THREE.Mesh(fr, matF)); }
  g.clear(); for (const m of siatki) { m.userData.wszystkieLod = true; g.add(m); } p.g.updateMatrixWorld(true);
}
