// 2.3.0 UBIÓR: spodnie pod koszulką noszoną na wierzchu (polo sztabu hali, ubranie z szafy bez kurtki). Pas i biodra spodni leżały w tej samej odległości od ciała co rąbek koszulki: z bliska rąbek był
// poszarpany, z daleka w kroku wychodził przez nie kawałek koszulki. Od rąbka w górę spodnie cofają się ku osi ciała (do 2,1 cm — niewidoczne, bo zakryte). MODEL: głębokość i zakres.
import * as THREE from "three";
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gotowe = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Kopia siatki (raz na geometrię) z cofniętym pasem; `czesc` — numer części spodni w scalonej siatce dalszego planu (_czesc). */
export function spodniePodKoszula(g: THREE.BufferGeometry, czesc = -1): THREE.BufferGeometry {
  let h = gotowe.get(g); if (h) return h; const P = g.getAttribute("position"), C = g.getAttribute("_czesc"), d = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { let x = P.getX(i), z = P.getZ(i); const y = P.getY(i), w = czesc >= 0 && (!C || Math.round(C.getX(i)) !== czesc) ? 0 : ss(0.83, 0.965, y); if (w) { const dz = z - 0.02, r = Math.hypot(x, dz) || 1, k = 1 - (0.021 * w) / Math.max(0.05, r); x *= k; z = 0.02 + dz * k; } d[i * 3] = x; d[i * 3 + 1] = y; d[i * 3 + 2] = z; }
  h = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) h.setAttribute(n, g.attributes[n]); for (const n of Object.keys(g.morphAttributes)) h.morphAttributes[n] = g.morphAttributes[n]; h.morphTargetsRelative = g.morphTargetsRelative; h.setAttribute("position", new THREE.BufferAttribute(d, 3)); h.setIndex(g.getIndex()); for (const q of g.groups) h.addGroup(q.start, q.count, q.materialIndex);
  h.name = g.name; h.userData = { ...g.userData }; h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; gotowe.set(g, h); return h;
}
