// 2.2.0 UBIÓR (gracz 30.12: „koszulka leży jak farba na ciele”): luz materiału koszulki — 11 × 11, hala i plaża, wszystkie osoby na tym modelu.
// WZÓR (sprawdzony przed pracą): 1) koszulka M położona płasko ma ok. 52 cm między pachami i 71 cm długości (tabela sprzedawcy koszulek:
// footballshirtcollective.com/blogs/collectors-club/size-guide), wersja meczowa ok. 4–5 cm węższa niż kibicowska (first11shirts.com/pages/vintage-football-shirt-fit-guide,
// ultrafootball.com — „authentic” ciaśniejsza od „replica”); 2) fałdy biegną od punktów podparcia (klatka, łopatki, pacha) w dół i skośnie wokół tułowia
// (pluralsight.com „The 6 fold types”: fałdy rurkowe i spiralne). NIEPOTWIERDZONE: szerokość dołu koszulki, kroje futsalu i plaży — brak tabel z wymiarami; przyjęty ten sam krój.
// MODEL: tkanina wisi na klatce, bokach i łopatkach — poniżej nich promień maleje najwyżej o 4 cm na metr zamiast wcinać się w talię; do tego fałdy do 6 mm.
// Zmieniane są tylko wierzchołki tułowia (nie rękawy, dekolt i barki) raz na wczytanie modelu; morfy budowy dodają się jak dotąd.
import * as THREE from "three";
import { KATY, ksztaltTulei, trojkatyKonczyny, type KsztaltTulei } from "./tuleja3d";

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Układ tułowia: t w dół od 1,46 m, kąt od przodu. */
const U = { O: new THREE.Vector3(0, 1.46, 0.035), T: new THREE.Vector3(0, -1, 0), N: new THREE.Vector3(0, 0, 1), L: new THREE.Vector3(-1, 0, 0) };
export const LUZ = { /** o ile metr niżej tkanina może się zwęzić */ spadek: 0.05, /** stały odstęp od ciała w pasie i na dole (m) */ odstep: 0.006, /** amplituda fałd (m) */ faldy: 0.013, gora: 1.41, /** od tej wysokości (pod pachą) tkanina wisi */ wisi: 1.335, /** niżej siatka się kończy — odsunięcie jak na tej wysokości */ dol: 1.035, /** luz rękawa przy brzegu (m) */ rekaw: 0.009 } as const;
/** Fałdy: rurkowe przy dole, skośne od pach do pasa (lewa i prawa strona różne — tkanina nie jest symetryczna). */
function falda(k: number, y: number): number {
  const d = ss(1.24, 1.0, y), p = ss(1.36, 1.24, y) * ss(1.0, 1.12, y), s = Math.sin(k), c = Math.cos(k);
  return d * (0.55 * Math.sin(7 * k + 1.3 + 0.9 * Math.sin(2 * k)) + 0.35 * Math.sin(12 * k + 9 * y)) + p * (0.75 * Math.max(0, Math.sin(26 * y + 4.4 * Math.abs(s) * 2.2 + (s > 0 ? 0.6 : 2.1))) * Math.abs(s) ** 0.7 + 0.3 * Math.sin(5 * k - 21 * y) * (0.4 + 0.6 * Math.abs(c)));
}
/** Bark i oś ramienia modelu (upperarm → lowerarm w spoczynku). */
const BARK = new THREE.Vector3(0.236, 1.511, 0.024), OS = new THREE.Vector3(0.177, -0.205, -0.003).normalize();
interface Luz { K: KsztaltTulei; /** odsunięcie tkaniny od siatki (m) */ G: number[][] }
function policz(m: THREE.SkinnedMesh): Luz | null {
  const SI = m.geometry.getAttribute("skinIndex"), SW = m.geometry.getAttribute("skinWeight"), B = m.skeleton.bones, reka = new Float32Array(SI.count);
  for (let i = 0; i < SI.count; i++) for (let c = 0; c < 4; c++) if (/arm|hand/i.test(B[SI.getComponent(i, c)]?.name ?? "")) reka[i] += SW.getComponent(i, c);
  const Q = trojkatyKonczyny([m], U, 1, -0.05, 0.56, -9).filter((q) => q.i.every((i) => reka[i] < 0.5)), dt = 0.01, PR = 52, K = ksztaltTulei(Q, { tp0: 0, PR, dt, maxR: 0.27, napiecie: 0.0005 }); if (!K) return null;
  const G: number[][] = []; let w = K.R[0].slice();
  for (let r = 0; r < PR; r++) { const y = 1.46 - r * dt, R = K.R[r]; let z = R.slice(); // dzianina przerzucona nad wklęsłościami (kręgosłup, mostek, pępek)
    for (let e = 0; e < 14; e++) z = z.map((x, j) => Math.max(R[j], (z[(j + KATY - 1) % KATY] + z[(j + 1) % KATY]) / 2 > x ? (z[(j + KATY - 1) % KATY] + 2 * x + z[(j + 1) % KATY]) / 4 : x));
    w = y > LUZ.wisi ? z : w.map((x, j) => Math.max(z[j], x - LUZ.spadek * dt)); const g = ss(LUZ.gora, 1.28, y), o = LUZ.odstep * ss(1.38, 1.15, y);
    G.push(R.map((b, j) => { const k = j / KATY * 2 * Math.PI, luz = Math.max(0, w[j] - b) + o; return g * Math.max(0.0015, luz + LUZ.faldy * falda(k, y) * Math.min(1, 0.35 + luz / 0.02)); })); }
  return { K, G };
}
function nalozNa(m: THREE.SkinnedMesh, l: Luz, g: THREE.BufferGeometry, tylko?: (i: number) => boolean): void {
  if (g.userData.luz220) return; g.userData.luz220 = true;
  const P = g.getAttribute("position") as THREE.BufferAttribute, SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"), B = m.skeleton.bones, n = P.count, ruch = new Float32Array(n), { K, G } = l, stare = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); stare.set([x, y, z], i * 3); if (Math.abs(x) > 0.24 && (!tylko || tylko(i))) { const e = Math.sign(x), t = (Math.abs(x) - BARK.x) * OS.x + (y - BARK.y) * OS.y + (z - BARK.z) * OS.z, w = ss(0.05, 0.17, t) * LUZ.rekaw; let a = 0; for (let c = 0; c < 4; c++) if (/arm|hand/i.test(B[SI.getComponent(i, c)]?.name ?? "")) a += SW.getComponent(i, c); if (w && a > 0.5) { const rx = Math.abs(x) - BARK.x - OS.x * t, ry = y - BARK.y - OS.y * t, rz = z - BARK.z - OS.z * t, rr = Math.hypot(rx, ry, rz) || 1, q = w * (0.75 + 0.35 * Math.sin(3 * Math.atan2(rz, rx) + 40 * t) - 0.25 * Math.min(0, ry / rr)) * ss(0.5, 0.9, a) / rr; P.setXYZ(i, x + e * rx * q, y + ry * q, z + rz * q); ruch[i] = q; continue; } } if (y > LUZ.gora || y < 0.9 || (tylko && !tylko(i))) continue; let a = 0; for (let c = 0; c < 4; c++) if (/arm|hand/i.test(B[SI.getComponent(i, c)]?.name ?? "")) a += SW.getComponent(i, c); const wt = 1 - ss(0.15, 0.6, a); if (!wt) continue;
    const r = Math.min(K.PR - 1.001, Math.max(0, (1.46 - Math.max(LUZ.dol, y)) / K.dt)), ra = Math.floor(r), f = r - ra, cx = K.osie[ra][0] * (1 - f) + K.osie[ra + 1][0] * f, cz = K.osie[ra][1] * (1 - f) + K.osie[ra + 1][1] * f, dl = -x - cx, dn = z - U.O.z - cz, k = ((Math.atan2(dl, dn) / (2 * Math.PI) * KATY) % KATY + KATY) % KATY, b = Math.floor(k) % KATY, h = k - Math.floor(k), b1 = (b + 1) % KATY;
    const od = Math.max(0.05, Math.hypot(dl, dn)), prosto = y < LUZ.dol + 0.012 ? Math.max(0, (K.R[ra][b] * (1 - h) + K.R[ra][b1] * h) - 0.001 - od) * ss(LUZ.dol + 0.012, LUZ.dol - 0.006, y) : 0, s = 1 + (prosto + (G[ra][b] * (1 - h) + G[ra][b1] * h) * (1 - f) + (G[ra + 1][b] * (1 - h) + G[ra + 1][b1] * h) * f) * wt / od; P.setXYZ(i, -(cx + dl * s), y, U.O.z + cz + dn * s); ruch[i] = s - 1; }
  P.needsUpdate = true; g.userData.przedLuzem = new THREE.BufferAttribute(stare, 3); g.userData.ruchLuzu = ruch;
  // normalne przez szwy UV (spawane położenia); poza ruszonym obszarem zostają dotychczasowe
  const I = g.index, N = g.getAttribute("normal") as THREE.BufferAttribute; if (!I || !N) return; const id = new Int32Array(n), mp = new Map<string, number>(), A = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = `${Math.round(stare[i * 3] * 1e5)},${Math.round(stare[i * 3 + 1] * 1e5)},${Math.round(stare[i * 3 + 2] * 1e5)}`, v = mp.get(k); id[i] = v ?? i; if (v === undefined) mp.set(k, i); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let t = 0; t + 2 < I.count; t += 3) { const v = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!ruch[v[0]] && !ruch[v[1]] && !ruch[v[2]]) continue; a.fromBufferAttribute(P, v[0]); b.fromBufferAttribute(P, v[1]).sub(a); c.fromBufferAttribute(P, v[2]).sub(a); b.cross(c); for (const i of v) { const j = id[i] * 3; A[j] += b.x; A[j + 1] += b.y; A[j + 2] += b.z; } }
  for (let i = 0; i < n; i++) { if (!ruch[i]) continue; const j = id[i] * 3, d = Math.hypot(A[j], A[j + 1], A[j + 2]); if (!d) continue; const w = ss(0.004, 0.03, ruch[i]); a.set(N.getX(i) * (1 - w) + A[j] / d * w, N.getY(i) * (1 - w) + A[j + 1] / d * w, N.getZ(i) * (1 - w) + A[j + 2] / d * w).normalize(); N.setXYZ(i, a.x, a.y, a.z); }
  N.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
}
/** Luz na wszystkich siatkach koszulki wczytanego modelu: podstawowa, HD i plany 1–2. Wołać raz, po przygotujKoszulke. */
export function luzKoszulki(scena: THREE.Object3D): void {
  const M: THREE.SkinnedMesh[] = []; scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) M.push(m); });
  const cz = (m: THREE.Mesh) => String(m.userData.czesc ?? m.name), k = M.find((m) => m.geometry.userData.postac4k && /^Koszulka/.test(cz(m))) ?? M.find((m) => m.geometry.userData.hdGeo); if (!k || k.geometry.userData.luz220) return;
  const hd = k.geometry.userData.hdGeo as THREE.BufferGeometry | undefined, l = policz(k); if (!l) return; nalozNa(k, l, k.geometry); if (hd) nalozNa(k, l, hd);
  for (const m of M) { const nr = m.geometry.getAttribute("_czesc"); if (nr && m !== k && (m.geometry.userData.scalone ?? "StrojLod") === "StrojLod") nalozNa(m, l, m.geometry, (i) => Math.round(nr.getX(i)) === 4); }
}
