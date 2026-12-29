// Fałdy i luźniejsza sylwetka stroju postaci 4K z symulacji tkaniny (grafika 4K, etap 5) — zamiast gładkiej powłoki na ciele. Mapa fałd w układzie UV
// stroju (nachylenie + cień w bruzdach) i przesunięcie wierzchołków siatki wzdłuż normalnej: koszulka odstaje w pasie i na plecach, spodenki opadają.
// Podpięcie: pilkarzModel (luznyStroj — raz po wczytaniu modelu, przed gęstą siatką koszulki), zasoby/tkaniny.nalozTkanine (shader).
import * as THREE from "three";
import { FALDY_STROJU } from "./zasoby/strojFaldyDane";

/** okno UV map (u0, v0, u1, v1) — jak w stroj_faldy.py */
export const OKNO_FALD: Record<"koszulka" | "spodenki", [number, number, number, number]> = { koszulka: [0, 0.165, 0.505, 1], spodenki: [0, 0.63, 0.705, 0.965] };
const mapy: Partial<Record<"koszulka" | "spodenki", THREE.Texture>> = {};
export function mapaFald(r: "koszulka" | "spodenki"): THREE.Texture {
  let t = mapy[r]; if (!t) { t = new THREE.TextureLoader().load(FALDY_STROJU[r].mapa); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; t.userData.wspolna = true; mapy[r] = t; } return t;
}
const bajty = (s: string) => { const b = atob(s), w = new Int8Array(b.length); for (let i = 0; i < b.length; i++) w[i] = b.charCodeAt(i); return w; };

/** Sylwetka z symulacji: przesuwa wierzchołki koszulki i spodenek (oraz scalonego stroju dalszych planów) wzdłuż normalnych. Raz na model. */
export function luznyStroj(scena: THREE.Object3D): void {
  const zr: { x: number; y: number; z: number; nx: number; ny: number; nz: number; d: number }[] = [], lody: THREE.BufferGeometry[] = [];
  scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name, g = m.geometry; if (g.userData.luzny) return;
    if (n === "StrojLod") { lody.push(g); return; } const r = n === "Koszulka" ? "koszulka" : n === "Spodenki" ? "spodenki" : null; if (!r) return;
    const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), d = bajty(FALDY_STROJU[r].przes); if (d.length !== P.count) return; // inny model niż w symulacji — bez zmian
    const W = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const k = d[i] * 0.0002, x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); zr.push({ x, y, z, nx, ny, nz, d: k }); W[i * 3] = x + nx * k; W[i * 3 + 1] = y + ny * k; W[i * 3 + 2] = z + nz * k; }
    g.setAttribute("position", new THREE.BufferAttribute(W, 3)); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.luzny = true; });
  if (!zr.length) return;
  for (const g of lody) { const P = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal"), W = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i); let b = 0.015 ** 2, k = 0;
      if (y > 0.66 && y < 1.64) for (const q of zr) { const dx = q.x - x, dy = q.y - y, dz = q.z - z, r = dx * dx + dy * dy + dz * dz; if (r < b && q.nx * nx + q.ny * ny + q.nz * nz > 0.4) { b = r; k = q.d; } }
      W[i * 3] = x + nx * k; W[i * 3 + 1] = y + ny * k; W[i * 3 + 2] = z + nz * k; }
    g.setAttribute("position", new THREE.BufferAttribute(W, 3)); g.computeBoundingSphere(); g.userData.luzny = true; }
}

/** Fałdy w shaderze tkaniny (po splocie): normalna z mapy w układzie UV stroju; `w` — siła, zwraca też cień bruzdy w `tkBruzda`. */
export const GLSL_FALDY_4K = /* glsl */ `
{ vec2 fU = (vTkUv - uTkOkno.xy) / (uTkOkno.zw - uTkOkno.xy); vec3 fM = texture2D(uTkFaldy4, fU).rgb; vec2 fN = (fM.xy * 2.0 - 1.0) * uTkSila * 2.1; tkBruzda = fM.b;
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a = cross(q1, normal), b = cross(normal, q0); vec2 s0 = dFdx(vTkUv), s1 = dFdy(vTkUv); vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y; float dt = max(dot(tx, tx), dot(ty, ty));
  if (dt > 0.0) normal = normalize(normal + (tx * fN.x + ty * fN.y) * inversesqrt(dt)); }`;
