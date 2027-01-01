// Luźny krój spodenek meczowych. Zdjęcia z meczów i sparingów 2026/27 (galerie cracovia.pl: Cracovia, Başakşehir, Pafos; lechpoznan.pl: Klaksvik, Bohemians) pokazują: krok wisi kilka
// centymetrów pod ciałem, przód opada gładko od bioder i przechodzi z uda na udo bez wcięcia w pachwinach, nogawka rozszerza się ku dołowi. Siatka modelu szła po ciele: krok 20 cm nad
// brzegiem i rowki przy udach — wyglądało to jak legginsy. Zmienia się tylko położenie istniejących punktów, więc pamięć i liczba trójkątów zostają. Wielkości w metrach: MODEL dobrany do zdjęć.
import * as THREE from "three";
import { BIODRO, KOLANO, KROJ_SPODENEK } from "./krojStroju";
import { sklejPunkty } from "./sprzet3d";
import { wagiCale } from "./wagiKosci";

type Atr = THREE.BufferAttribute;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const OX = (KOLANO.x - BIODRO.x) / (BIODRO.y - KOLANO.y), OZ = (KOLANO.z - BIODRO.z) / (BIODRO.y - KOLANO.y);
/** `opad` — o tyle niżej krok; `krok` — wysokość kroku w modelu; `wciecie` — najgłębiej tyle przód między udami leży za linią ud; `dol` — o tyle dalej od uda brzeg nogawki. */
export const LUZ_SPODENEK = { opad: 0.05, krok: 0.835, wciecie: 0.005, dol: 0.007 } as const;
/** Przód ud (największe z) na każdym centymetrze wysokości: od 0,70 m, wygładzony. */
export interface PrzodUd { z: Float32Array; x: Float32Array }
const Y0 = 0.7, IL = 36, H = 0.01;
export function przodUd(g: THREE.BufferGeometry): PrzodUd {
  const P = g.getAttribute("position") as Atr, z0 = new Float32Array(IL).fill(-9), x0 = new Float32Array(IL); for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), b = Math.round((P.getY(i) - Y0) / H), z = P.getZ(i); if (x < 0.05 || x > 0.19) continue; for (let q = Math.max(0, b - 1); q <= Math.min(IL - 1, b + 1); q++) if (z > z0[q]) { z0[q] = z; x0[q] = x; } }
  const gl = (A: Float32Array) => A.map((_, b) => { let s = 0, w = 0; for (let q = Math.max(0, b - 4); q <= Math.min(IL - 1, b + 4); q++) { if (z0[q] < -1) continue; const h = Math.exp(-(((q - b) / 2.2) ** 2)); s += A[q] * h; w += h; } return w ? s / w : 0; }); return { z: gl(z0), x: gl(x0) };
}
const naY = (A: Float32Array, y: number) => { const q = Math.min(IL - 1.001, Math.max(0, (y - Y0) / H)), a = Math.floor(q); return A[a] + (A[a + 1] - A[a]) * (q - a); };
/** Punkt spodenek (poza spoczynkowa) w luźnym kroju — czysta funkcja położenia, więc punkty na szwach zostają razem. */
export function luznyPunkt(p: { x: number; y: number; z: number }, U: PrzodUd): void {
  const L = LUZ_SPODENEK, zn = p.x < 0 ? -1 : 1, a = Math.abs(p.x), y = p.y;
  // nogawka: brzeg odsuwa się od osi uda, ku biodru coraz mniej; od środka nóg bez zmian (nogawki nie wchodzą w siebie)
  { const t = BIODRO.y - y, qx = a - BIODRO.x - OX * t, qz = p.z - BIODRO.z - OZ * t, r = Math.hypot(qx, qz) || 1, d = L.dol * (1 - ss(KROJ_SPODENEK.brzeg + 0.02, 0.93, y)) * ss(-0.75, 0.1, qx / r); p.x += (zn * qx * d) / r; p.z += (qz * d) / r; }
  // przód między udami: linia od uda do uda z lekkim wgłębieniem zamiast rowków w pachwinach
  { const xg = Math.max(0.06, naY(U.x, y)), w = ss(0.69, 0.84, y) * (1 - ss(0.95, 1.02, y)) * ss(0.03, 0.065, p.z); if (w > 0 && a < xg) { const cel = naY(U.z, y) - L.wciecie * (1 - (a / xg) ** 2); if (cel > p.z) p.z += (cel - p.z) * w; } }
  // klin pod krokiem (ścianki do 1 cm od środka) zamknięty: lewa i prawa nogawka schodzą się w jednej linii zamiast zostawiać szparę
  p.x *= 1 - (1 - ss(0.0095, 0.014, a)) * ss(0.78, 0.8, y) * (1 - ss(0.85, 0.87, y));
  // krok niżej; im dalej od środka i od kroku, tym mniej
  p.y -= L.opad * (1 - ss(0.004, 0.085, a)) * ss(0.68, L.krok - 0.04, y) * (1 - ss(L.krok + 0.005, 0.965, y));
}
/** Punkty szwu odległe o mniej niż 0,3 mm łączą się w jeden (położenie, kości, kształty budowy): ściany zerowej szerokości między nimi obracały się w pozie tyłem i rysowały się jako
 *  ciemne kreski w kroku. Nic nie znika z siatki — taka ściana ma po prostu dwa rogi w tym samym miejscu. */
function zlaczBliskie(g: THREE.BufferGeometry, nasz: (i: number) => boolean): void {
  const P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, M = (g.morphAttributes.position ?? []) as Atr[], w = sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i), 3e-4);
  for (let i = 0; i < P.count; i++) { const k = w[i]; if (k === i || !nasz(i) || !nasz(k) || P.getY(i) < KROJ_SPODENEK.brzeg + 0.012 || P.getY(i) > 1.0) continue; for (const A of [P, ...M]) A.setXYZ(i, A.getX(k), A.getY(k), A.getZ(k)); if (J && W) for (let c = 0; c < 4; c++) { J.setComponent(i, c, J.getComponent(k, c)); W.setComponent(i, c, W.getComponent(k, c)); } }
  for (const A of [P, J, W, ...M]) if (A) A.needsUpdate = true;
}
/** Tkanina w pachwinach: w modelu miednica i udo dzieliły się kośćmi na 2–3 cm, więc przy każdym kroku materiał łamał się w ostrą zakładkę (numer na nogawce pękał, na krawędzi było widać spód).
 *  Luźne spodenki układają się łagodnie — wagi kości wygładzone po sąsiadach na przodzie, od kroku do bioder. */
function lagodneWagi(g: THREE.BufferGeometry, nasz: (i: number) => boolean, wsp: ArrayLike<number>, razy = 14): void {
  const P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, I = g.getIndex(); if (!J || !W || !I) return;
  const sila = (i: number) => 0.6 * ss(0.72, 0.78, P.getY(i)) * (1 - ss(0.96, 1.0, P.getY(i))) * ss(0.0, 0.05, P.getZ(i)), sas = new Map<number, Set<number>>(), dod = (a: number, b: number) => { if (a === b) return; const s = sas.get(a); if (s) s.add(b); else sas.set(a, new Set([b])); };
  for (let t = 0; t + 2 < I.count; t += 3) { const w = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!w.every(nasz)) continue; for (let k = 0; k < 3; k++) { dod(wsp[w[k]], wsp[w[(k + 1) % 3]]); dod(wsp[w[(k + 1) % 3]], wsp[w[k]]); } }
  let w = new Map<number, Map<number, number>>(); for (const i of sas.keys()) { const m = new Map<number, number>(); for (let c = 0; c < 4; c++) { const v = W.getComponent(i, c); if (v > 0) m.set(J.getComponent(i, c), (m.get(J.getComponent(i, c)) ?? 0) + v); } w.set(i, m); }
  const ruch = [...sas.keys()].filter((i) => sila(i) > 0.01); for (let r = 0; r < razy; r++) { const n = new Map(w); for (const i of ruch) { const s = sila(i), m = new Map<number, number>(); let su = 0; const L = [...sas.get(i)!].map((q) => { const h = 1 / (0.004 + Math.hypot(P.getX(q) - P.getX(i), P.getY(q) - P.getY(i), P.getZ(q) - P.getZ(i))); su += h; return [q, h] as const; }); for (const [b, v] of w.get(i)!) m.set(b, v * (1 - s)); for (const [q, h] of L) for (const [b, v] of w.get(q)!) m.set(b, (m.get(b) ?? 0) + (v * s * h) / su); n.set(i, m); } w = n; }
  const nowe = new Map(ruch.map((i) => { const l = [...w.get(i)!].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), su = l.reduce((a, b) => a + b[1], 0) || 1, q = wagiCale(l.map((a) => a[1] / su), W.normalized); return [i, l.map((a, e) => [a[0], W.normalized ? q[e] / 255 : q[e]] as const)] as const; }));
  for (let i = 0; i < P.count; i++) { const l = nasz(i) ? nowe.get(wsp[i]) : undefined; if (l) for (let e = 0; e < 4; e++) { J.setComponent(i, e, l[e]?.[0] ?? 0); W.setComponent(i, e, l[e]?.[1] ?? 0); } } J.needsUpdate = W.needsUpdate = true;
}
/** Pod krokiem obie nogawki mają teraz wspólne punkty (położenie, kształty budowy), a ściany wokół są rozluźnione: po opuszczeniu kroku kilka z nich stało tyłem do przodu. */
function rozluznijKrok(g: THREE.BufferGeometry, nasz: (i: number) => boolean, ile: Float32Array): void {
  const P = g.getAttribute("position") as Atr, M = (g.morphAttributes.position ?? []) as Atr[], I = g.getIndex()!, wsp = sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i), 6e-4), G = new Map<number, number[]>(), sr = (i: number) => Math.abs(P.getX(i)) < 0.06 && P.getY(i) > 0.7 && P.getY(i) < 0.85;
  for (let i = 0; i < P.count; i++) if (nasz(i) && sr(wsp[i])) { const l = G.get(wsp[i]); if (l) l.push(i); else G.set(wsp[i], [i]); } for (const l of G.values()) if (l.length > 1) for (const A of [P, ...M]) for (let c = 0; c < 3; c++) { let s = 0; for (const i of l) s += A.getComponent(i, c); for (const i of l) A.setComponent(i, c, s / l.length); }
  const sas = new Map<number, Set<number>>(), dod = (a: number, b: number) => { if (a === b || !G.has(a)) return; const s = sas.get(a); if (s) s.add(b); else sas.set(a, new Set([b])); }; for (let t = 0; t + 2 < I.count; t += 3) { const w = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (w.every(nasz)) for (let k = 0; k < 3; k++) { dod(wsp[w[k]], wsp[w[(k + 1) % 3]]); dod(wsp[w[(k + 1) % 3]], wsp[w[k]]); } }
  for (let r = 0; r < 10; r++) { const n: [number, number, number, number][] = []; for (const [i, s] of sas) { const x = Math.abs(P.getX(i)), y = P.getY(i), w = 0.5 * (1 - ss(0.025, 0.055, x)) * ss(0.715, 0.75, y) * (1 - ss(0.81, 0.845, y)); if (w < 0.01) continue; const o = [0, 0, 0]; for (const q of s) { o[0] += P.getX(q); o[1] += P.getY(q); o[2] += P.getZ(q); } n.push([i, P.getX(i) + (o[0] / s.size - P.getX(i)) * w, y + (o[1] / s.size - y) * w, P.getZ(i) + (o[2] / s.size - P.getZ(i)) * w]); }
    for (const [i, x, y, z] of n) { const d = Math.hypot(x - P.getX(i), y - P.getY(i), z - P.getZ(i)); for (const k of G.get(i)!) { P.setXYZ(k, x, y, z); ile[k] += d; } } }
  P.needsUpdate = true; for (const m of M) m.needsUpdate = true;
}
/** Raz na siatkę: `czesc` < 0 — same spodenki, inaczej część scalonej siatki dalszego planu. */
export function luzneSpodenki(g: THREE.BufferGeometry, czesc: number, U: PrzodUd): void {
  const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr | undefined, C = g.getAttribute("_czesc") as Atr | undefined, I = g.getIndex(); if (g.userData.luzneSpodenki || !I || (czesc >= 0 && !C)) return; g.userData.luzneSpodenki = true;
  const nasz = (i: number) => czesc < 0 || Math.round(C!.getX(i)) === czesc, v = { x: 0, y: 0, z: 0 }, ile = new Float32Array(P.count);
  zlaczBliskie(g, nasz);
  // punkty w tym samym miejscu (szwy UV) mają jedno przesunięcie, a punkt leżący na krawędzi innej ściany (drzazga szwu) jedzie dokładnie z tą krawędzią — inaczej szew rozchodził się w kreski
  const wsp = sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i)), D0 = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { if (!nasz(i) || P.getY(i) > 1.03 || wsp[i] !== i) continue; v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i); luznyPunkt(v, U); D0[i * 3] = v.x - P.getX(i); D0[i * 3 + 1] = v.y - P.getY(i); D0[i * 3 + 2] = v.z - P.getZ(i); }
  const q3 = [0, 1, 2].map(() => new THREE.Vector3()), kr = new THREE.Vector3(), drz: [number, number, number, number][] = []; for (let t = 0; t + 2 < I.count; t += 3) { const w = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!w.every(nasz)) continue; for (let k = 0; k < 3; k++) q3[k].fromBufferAttribute(P, w[k]); const d = [0, 1, 2].map((k) => q3[(k + 1) % 3].distanceTo(q3[(k + 2) % 3])), m = d.indexOf(Math.max(...d)), a = (m + 1) % 3, b = (m + 2) % 3; if (d[m] < 1e-5) continue; kr.copy(q3[b]).sub(q3[a]); const u = Math.min(1, Math.max(0, q3[m].clone().sub(q3[a]).dot(kr) / kr.lengthSq())); if (kr.multiplyScalar(u).add(q3[a]).distanceTo(q3[m]) < 4e-4) drz.push([wsp[w[a]], wsp[w[b]], wsp[w[m]], u]); }
  for (let r = 0; r < 6; r++) for (const [a, b, m, u] of drz) if (m !== a && m !== b) for (let c = 0; c < 3; c++) D0[m * 3 + c] = D0[a * 3 + c] + (D0[b * 3 + c] - D0[a * 3 + c]) * u;
  for (let i = 0; i < P.count; i++) { if (!nasz(i)) continue; const k = wsp[i] * 3; ile[i] = Math.hypot(D0[k], D0[k + 1], D0[k + 2]); if (ile[i] > 0) P.setXYZ(i, P.getX(i) + D0[k], P.getY(i) + D0[k + 1], P.getZ(i) + D0[k + 2]); } P.needsUpdate = true;
  rozluznijKrok(g, nasz, ile); lagodneWagi(g, nasz, sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i), 2e-4)); if (!N) return;
  // światło z nowego kształtu, tylko tam, gdzie punkty się przesunęły; punkty w tym samym miejscu dostają jedno światło, spód podwinięcia zostaje spodem
  const id = new Map<string, number>(), gr = new Int32Array(P.count).fill(-1), S: number[] = []; for (let i = 0; i < P.count; i++) { if (!nasz(i)) continue; const k = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`; let q = id.get(k); if (q === undefined) { q = S.length / 3; id.set(k, q); S.push(0, 0, 0); } gr[i] = q; }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(); for (let t = 0; t + 2 < I.count; t += 3) { const a = I.getX(t), b = I.getX(t + 1), c = I.getX(t + 2); if (gr[a] < 0 || gr[b] < 0 || gr[c] < 0) continue; A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b).sub(A); D.fromBufferAttribute(P, c).sub(A); B.cross(D); for (const i of [a, b, c]) { S[gr[i] * 3] += B.x; S[gr[i] * 3 + 1] += B.y; S[gr[i] * 3 + 2] += B.z; } }
  for (let i = 0; i < P.count; i++) { const w = ss(0.001, 0.008, ile[i]); if (w <= 0 || P.getY(i) < KROJ_SPODENEK.brzeg + 0.02) continue; A.set(S[gr[i] * 3], S[gr[i] * 3 + 1], S[gr[i] * 3 + 2]); if (A.length() < 1e-9) continue; A.normalize(); B.set(N.getX(i), N.getY(i), N.getZ(i)); if (A.dot(B) < 0) continue; B.lerp(A, w).normalize(); N.setXYZ(i, B.x, B.y, B.z); } N.needsUpdate = true;
}
