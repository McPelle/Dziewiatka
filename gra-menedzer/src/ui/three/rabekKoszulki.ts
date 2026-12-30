// 2.2.0 UBIÓR: równy rąbek koszulki w ruchu. Wagi kości przy dolnym brzegu były z siatki ciała — sąsiednie punkty szły za udem w różnym stopniu i w biegu brzeg
// wychodził „pogryziony”. Tu wagi zależą tylko od miejsca dookoła ciała i wysokości, wygładzone po obwodzie: obszyty dół unosi się i faluje jako całość.
import * as THREE from "three";
/** Wysokość dolnego brzegu koszulki w spoczynku (m). */
export const RABEK_KOSZULKI = 0.974;
const GORA = 1.12, KAT = 48, POZ = 6;
/** `czesc` — które wierzchołki to koszulka (siatki dalszych planów są scalone ze spodenkami i getrami). */
export function rownyRabek(g: THREE.BufferGeometry, czesc: (i: number) => boolean = () => true): void {
  const P = g.getAttribute("position"), A = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"); if (!P || !A || !W || g.userData.rownyRabek) return; g.userData.rownyRabek = true;
  type S = Map<number, number>; const siatka: S[][] = Array.from({ length: POZ }, () => Array.from({ length: KAT }, () => new Map())), ile = siatka.map((r) => r.map(() => 0)), moje: number[] = [];
  const wsp = (i: number) => { const x = P.getX(i), y = P.getY(i); if (y > GORA || Math.abs(x) > 0.236 || !czesc(i)) return null; return { k: ((Math.atan2(x, P.getZ(i) - 0.035) / (2 * Math.PI) + 1) % 1) * KAT, p: Math.min(1, Math.max(0, (y - RABEK_KOSZULKI + 0.012) / (GORA - RABEK_KOSZULKI + 0.012))) * (POZ - 1), y }; };
  for (let i = 0; i < P.count; i++) { const q = wsp(i); if (!q) continue; moje.push(i); const r = Math.round(q.p), k = Math.floor(q.k) % KAT, m = siatka[r][k]; ile[r][k]++; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c), b = A.getComponent(i, c); if (w) m.set(b, (m.get(b) ?? 0) + w); } }
  if (moje.length < 40) return;
  { const Q = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { Q[i * 3] = P.getX(i); Q[i * 3 + 1] = P.getY(i); Q[i * 3 + 2] = P.getZ(i); } for (const i of moje) Q[i * 3 + 1] = Math.max(Q[i * 3 + 1], RABEK_KOSZULKI); g.setAttribute("position", new THREE.BufferAttribute(Q, 3)); } // języczek na środku pleców (siatka modelu) wyrównany do brzegu
  const kosci = [...new Set(siatka.flat().flatMap((m) => [...m.keys()]))], T = new Map(kosci.map((b) => [b, siatka.map((r, y) => { let v = r.map((m, k) => (ile[y][k] ? (m.get(b) ?? 0) / ile[y][k] : NaN));
    if (v.every(Number.isNaN)) return v; v = v.map((x, k) => { if (!Number.isNaN(x)) return x; for (let d = 1; d < KAT; d++) { const a = v[(k + d) % KAT], c = v[(k - d + KAT) % KAT]; if (!Number.isNaN(a) || !Number.isNaN(c)) return Number.isNaN(a) ? c : Number.isNaN(c) ? a : (a + c) / 2; } return 0; });
    for (let n = 0; n < 14; n++) v = v.map((x, k) => 0.5 * x + 0.25 * (v[(k + 1) % KAT] + v[(k + KAT - 1) % KAT])); return v; })]));
  for (const w of T.values()) for (let y = 0; y < POZ; y++) if (Number.isNaN(w[y][0])) w[y] = (w.slice(y).find((r) => !Number.isNaN(r[0])) ?? w.slice(0, y).reverse().find((r) => !Number.isNaN(r[0])) ?? w[y].map(() => 0)).slice();
  const A2 = A.clone() as THREE.BufferAttribute, W2 = new THREE.BufferAttribute(new Float32Array(W.count * 4), 4); for (let i = 0; i < W.count; i++) for (let c = 0; c < 4; c++) W2.setComponent(i, c, W.getComponent(i, c));
  for (const i of moje) { const q = wsp(i)!, t = Math.min(1, Math.max(0, (GORA - q.y) / (GORA - RABEK_KOSZULKI - 0.05))), f = t * t * (3 - 2 * t), k0 = Math.floor(q.k - 0.5 + KAT) % KAT, fk = (q.k - 0.5 + KAT) % 1, y0 = Math.min(POZ - 2, Math.floor(q.p)), fy = q.p - y0, m = new Map<number, number>();
    for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c); if (w) m.set(A.getComponent(i, c), (m.get(A.getComponent(i, c)) ?? 0) + w * (1 - f)); }
    for (const [b, w] of T) { const v = (w[y0][k0] * (1 - fk) + w[y0][(k0 + 1) % KAT] * fk) * (1 - fy) + (w[y0 + 1][k0] * (1 - fk) + w[y0 + 1][(k0 + 1) % KAT] * fk) * fy; if (v > 1e-4) m.set(b, (m.get(b) ?? 0) + v * f); }
    const naj = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4), s = naj.reduce((a, b) => a + b[1], 0) || 1; for (let c = 0; c < 4; c++) { A2.setComponent(i, c, naj[c]?.[0] ?? 0); W2.setComponent(i, c, (naj[c]?.[1] ?? 0) / s); } }
  g.setAttribute("skinIndex", A2); g.setAttribute("skinWeight", W2);
}
/** Wszystkie siatki koszulki modelu: bliska i dalsze plany. Raz po wczytaniu, po gęstej siatce koszulki. */
export function rabekModelu(scena: THREE.Object3D): void {
  scena.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const n = (Array.isArray(m.material) ? m.material[0] : m.material)?.name; if (n === "Koszulka") { rownyRabek(m.geometry); const hd = m.geometry.userData.hdGeo as THREE.BufferGeometry | undefined; if (hd) rownyRabek(hd); } else if (n === "StrojLod") { const c = m.geometry.getAttribute("_czesc"); if (c) rownyRabek(m.geometry, (i) => Math.round(c.getX(i)) === 4); } });
}
