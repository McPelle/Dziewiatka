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
export interface PrzodUd { z: Float32Array; x: Float32Array; /** napięty przód (z w siatce co 1 cm) — patrz `napietyPrzod` */ m: Float32Array; /** przód siatki przed napięciem */ m0: Float32Array }
const Y0 = 0.7, IL = 36, H = 0.01;
export function przodUd(g: THREE.BufferGeometry): PrzodUd {
  const P = g.getAttribute("position") as Atr, z0 = new Float32Array(IL).fill(-9), x0 = new Float32Array(IL); for (let i = 0; i < P.count; i++) { const x = Math.abs(P.getX(i)), b = Math.round((P.getY(i) - Y0) / H), z = P.getZ(i); if (x < 0.05 || x > 0.19) continue; for (let q = Math.max(0, b - 1); q <= Math.min(IL - 1, b + 1); q++) if (z > z0[q]) { z0[q] = z; x0[q] = x; } }
  const gl = (A: Float32Array) => A.map((_, b) => { let s = 0, w = 0; for (let q = Math.max(0, b - 4); q <= Math.min(IL - 1, b + 4); q++) { if (z0[q] < -1) continue; const h = Math.exp(-(((q - b) / 2.2) ** 2)); s += A[q] * h; w += h; } return w ? s / w : 0; }); return { z: gl(z0), x: gl(x0), ...napietyPrzod(g) };
}
const MX = 37, MY = 30, MX0 = -0.18, MY0 = 0.74;
/** Przód luźnych spodenek jak tkanina napięta od gumy w pasie do ud: wysokości przodu siatki, na nich najmniejsza powłoka wypukła w poprzek i z góry na dół (zakrywa wklęsły brzuch, pachwiny i
 *  miejsce między udami), lekko wygładzona. Z niej położenie punktów i kierunek światła — ten sam na gęstej i rzadkiej siatce. */
function napietyPrzod(g: THREE.BufferGeometry): { m: Float32Array; m0: Float32Array } {
  const P = g.getAttribute("position") as Atr, I = g.getIndex()!, Z = new Float32Array(MX * MY).fill(-9), v = [0, 1, 2].map(() => new THREE.Vector3());
  for (let t = 0; t + 2 < I.count; t += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I.getX(t + k)); const [a, b, c] = v, d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(d) < 1e-9 || Math.max(a.z, b.z, c.z) < 0.03) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - MX0) / H)), i1 = Math.min(MX - 1, Math.floor((Math.max(a.x, b.x, c.x) - MX0) / H)), j0 = Math.max(0, Math.ceil((Math.min(a.y, b.y, c.y) - MY0) / H)), j1 = Math.min(MY - 1, Math.floor((Math.max(a.y, b.y, c.y) - MY0) / H));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = MX0 + i * H, y = MY0 + j * H, l = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, m = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d; if (l < -1e-3 || m < -1e-3 || l + m > 1.001) continue; const z = l * a.z + m * b.z + (1 - l - m) * c.z; if (z > Z[j * MX + i]) Z[j * MX + i] = z; } }
  const m0 = Z.slice();
  const powloka = (n: number, ix: (k: number) => number) => { const s: number[] = []; for (let k = 0; k < n; k++) { const z = Z[ix(k)]; if (z < -1) continue; while (s.length > 1) { const a = s[s.length - 2], b = s[s.length - 1]; if ((Z[ix(b)] - Z[ix(a)]) * (k - a) <= (z - Z[ix(a)]) * (b - a)) s.pop(); else break; } s.push(k); } for (let q = 0; q + 1 < s.length; q++) for (let k = s[q] + 1; k < s[q + 1]; k++) Z[ix(k)] = Z[ix(s[q])] + ((Z[ix(s[q + 1])] - Z[ix(s[q])]) * (k - s[q])) / (s[q + 1] - s[q]); };
  for (let r = 0; r < 2; r++) { for (let j = 0; j < MY; j++) powloka(MX, (k) => j * MX + k); for (let i = 0; i < MX; i++) powloka(MY - 6, (k) => (k + 6) * MX + i); } // z góry na dół dopiero od 0,80 m: niżej są już dwie nogawki
  for (let r = 0; r < 2; r++) { const W = Z.slice(); for (let j = 0; j < MY; j++) for (let i = 0; i < MX; i++) { if (W[j * MX + i] < -1) continue; let s = 0, w = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const q = W[(j + b) * MX + i + a]; if (j + b < 0 || j + b >= MY || i + a < 0 || i + a >= MX || q < -1) continue; const h = Math.exp(-(a * a + b * b) / 3); s += q * h; w += h; } Z[j * MX + i] = s / w; } }
  return { m: Z, m0 };
}
/** Wysokość napiętego przodu i jej spadki w punkcie (x, y); null — poza mapą. */
function zPrzodu(M: Float32Array, x: number, y: number): [number, number, number] | null {
  const u = (x - MX0) / H, w = Math.min(MY - 1.001, (y - MY0) / H), i = Math.floor(u), j = Math.floor(w); if (i < 0 || i >= MX - 1 || j < 0) return null; const a = M[j * MX + i], b = M[j * MX + i + 1], c = M[(j + 1) * MX + i], d = M[(j + 1) * MX + i + 1]; if (Math.min(a, b, c, d) < -1) return null;
  const f = u - i, e = w - j; return [(a * (1 - f) + b * f) * (1 - e) + (c * (1 - f) + d * f) * e, ((b - a) * (1 - e) + (d - c) * e) / H, ((c - a) * (1 - f) + (d - b) * f) / H];
}
/** Jak mocno punkt należy do napiętego przodu (0–1): przód, od kroku do gumy, bez boków. */
const naPrzodzie = (a: number, y: number, z: number) => ss(0.765, 0.825, y) * ss(0.03, 0.07, z) * (1 - ss(0.13, 0.165, a));
const naY = (A: Float32Array, y: number) => { const q = Math.min(IL - 1.001, Math.max(0, (y - Y0) / H)), a = Math.floor(q); return A[a] + (A[a + 1] - A[a]) * (q - a); };
const opuszczenie = (a: number, y: number) => LUZ_SPODENEK.opad * (1 - ss(0.004, 0.085, a)) * ss(0.68, LUZ_SPODENEK.krok - 0.04, y) * (1 - ss(LUZ_SPODENEK.krok + 0.005, 0.965, y));
/** Punkt spodenek (poza spoczynkowa) w luźnym kroju — czysta funkcja położenia, więc punkty na szwach zostają razem. */
export function luznyPunkt(p: { x: number; y: number; z: number }, U: PrzodUd): void {
  const L = LUZ_SPODENEK, zn = p.x < 0 ? -1 : 1, a = Math.abs(p.x), y = p.y;
  // nogawka: brzeg odsuwa się od osi uda, ku biodru coraz mniej; od środka nóg bez zmian (nogawki nie wchodzą w siebie)
  { const t = BIODRO.y - y, qx = a - BIODRO.x - OX * t, qz = p.z - BIODRO.z - OZ * t, r = Math.hypot(qx, qz) || 1, d = L.dol * (1 - ss(KROJ_SPODENEK.brzeg + 0.02, 0.93, y)) * ss(-0.75, 0.1, qx / r); p.x += (zn * qx * d) / r; p.z += (qz * d) / r; }
  // klin pod krokiem (ścianki do 1 cm od środka) zamknięty: lewa i prawa nogawka schodzą się w jednej linii zamiast zostawiać szparę
  p.x *= 1 - (1 - ss(0.0095, 0.014, a)) * ss(0.78, 0.8, y) * (1 - ss(0.85, 0.87, y));
  // krok niżej; im dalej od środka i od kroku, tym mniej
  p.y -= opuszczenie(a, y);
  // przód: napięty od gumy do ud, między udami z lekkim wgłębieniem
  { const m = zPrzodu(U.m, p.x, p.y), w = naPrzodzie(a, p.y, p.z); if (m && w > 0) { const cel = m[0] - L.wciecie * (1 - ss(0, 0.07, a)) * (1 - ss(0.86, 0.95, p.y)); if (cel > p.z) p.z += (cel - p.z) * w; } }
}
let PRZOD: PrzodUd | null = null;
/** Siedzący: luźny przód i niski krok nie mają w siadzie gdzie opaść (przód wychodził przez znacznik, przy udzie zostawała szpara) — punkt wraca do kroju po ciele, a dalej układa go spodenkiNaUdzie. */
export function bezLuzu(p: { x: number; y: number; z: number }): void {
  if (!PRZOD) return; const a = Math.abs(p.x), m = zPrzodu(PRZOD.m, p.x, p.y), n = zPrzodu(PRZOD.m0, p.x, p.y), w = naPrzodzie(a, p.y, p.z); if (m && n && w > 0) p.z -= Math.max(0, m[0] - n[0]) * w;
  let y = p.y; for (let k = 0; k < 12; k++) y = p.y + opuszczenie(a, y); p.y = y;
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
function lagodneWagi(g: THREE.BufferGeometry, nasz: (i: number) => boolean, wsp: ArrayLike<number>, razy = 4): void {
  const P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, I = g.getIndex(); if (!J || !W || !I) return;
  const sila = (i: number) => 0.6 * ss(0.72, 0.78, P.getY(i)) * (1 - ss(0.96, 1.0, P.getY(i))) * ss(0.0, 0.05, P.getZ(i)), sas = new Map<number, Set<number>>(), dod = (a: number, b: number) => { if (a === b) return; const s = sas.get(a); if (s) s.add(b); else sas.set(a, new Set([b])); };
  for (let t = 0; t + 2 < I.count; t += 3) { const w = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!w.every(nasz)) continue; for (let k = 0; k < 3; k++) { dod(wsp[w[k]], wsp[w[(k + 1) % 3]]); dod(wsp[w[(k + 1) % 3]], wsp[w[k]]); } }
  let w = new Map<number, Map<number, number>>(); for (const i of sas.keys()) { const m = new Map<number, number>(); for (let c = 0; c < 4; c++) { const v = W.getComponent(i, c); if (v > 0) m.set(J.getComponent(i, c), (m.get(J.getComponent(i, c)) ?? 0) + v); } w.set(i, m); }
  // najpierw według miejsca na tkaninie (średnia ważona polem ścian w promieniu ok. 4 cm): w siatce obok siebie leżały punkty idące za miednicą i za udami — w wykroku jeden zjeżdżał pod drugi
  // i ściany zawijały się w literę V od pasa do pachwin. 4 cm: przejście na tyle łagodne, że przy kroku do ok. 30° żadna ściana przodu nie staje tyłem
  { const nr = new Map<number, number>(); for (const m of w.values()) for (const b of m.keys()) if (!nr.has(b)) nr.set(b, nr.size); const K = nr.size, kosc = [...nr.keys()], X: number[] = [], V: number[] = [], A = [0, 1, 2].map(() => new THREE.Vector3()), DWA_S2 = 2 * 0.042 ** 2;
    for (let t = 0; t + 2 < I.count; t += 3) { const v = [0, 1, 2].map((k) => I.getX(t + k)); if (!v.every(nasz)) continue; for (let k = 0; k < 3; k++) A[k].fromBufferAttribute(P, v[k]); const x = (A[0].x + A[1].x + A[2].x) / 3, y = (A[0].y + A[1].y + A[2].y) / 3, z = (A[0].z + A[1].z + A[2].z) / 3; if (z < 0.03 || y < 0.7 || y > 1.05) continue;
      const pole = A[1].sub(A[0]).cross(A[2].sub(A[0])).length(); if (pole < 1e-9) continue; X.push(x, y, z, pole); const s = new Array<number>(K).fill(0); for (const i of v) for (const [b, q] of w.get(wsp[i]) ?? []) s[nr.get(b)!] += q / 3; V.push(...s); }
    const N = X.length / 4, n = new Map(w), su = new Float64Array(K); for (const i of sas.keys()) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = ss(0.74, 0.8, y) * (1 - ss(0.965, 1.0, y)) * ss(0.03, 0.07, z); if (s < 0.01) continue; su.fill(0); let c = 0;
      for (let q = 0; q < N; q++) { const d = (X[q * 4] - x) ** 2 + (X[q * 4 + 1] - y) ** 2 + (X[q * 4 + 2] - z) ** 2; if (d > 0.015) continue; const h = Math.exp(-d / DWA_S2) * X[q * 4 + 3]; c += h; for (let b = 0; b < K; b++) su[b] += V[q * K + b] * h; }
      if (c <= 0) continue; const m = new Map<number, number>(); for (const [b, q] of w.get(i)!) m.set(b, q * (1 - s)); for (let b = 0; b < K; b++) if (su[b] > 0) m.set(kosc[b], (m.get(kosc[b]) ?? 0) + (su[b] / c) * s); n.set(i, m); } w = n; }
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
/** Przód bez drzazg: punkty bliżej niż 3,5 mm łączą się w jeden (ściana między nimi miała 2–3 mm na 4 cm i w wykroku stawała tyłem — kropkowana litera V od pasa do pachwin), a ściany leżące
 *  w kroku jedna na drugiej zostają raz albo, gdy patrzą w przeciwne strony, wcale. Łączenie, które odwróciłoby sąsiednią ścianę, jest pomijane. */
function przodBezDrzazg(g: THREE.BufferGeometry, nasz: (i: number) => boolean): void {
  const P = g.getAttribute("position") as Atr, J = g.getAttribute("skinIndex") as Atr | undefined, W = g.getAttribute("skinWeight") as Atr | undefined, M = (g.morphAttributes.position ?? []) as Atr[], I = g.getIndex()!, n = P.count;
  const wsp = sklejPunkty(n, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i), 1e-4), G = new Map<number, number[]>(), T = new Map<number, number[]>(); for (let i = 0; i < n; i++) if (nasz(i)) { const l = G.get(wsp[i]); if (l) l.push(i); else G.set(wsp[i], [i]); }
  for (let t = 0; t + 2 < I.count; t += 3) for (let k = 0; k < 3; k++) { const i = wsp[I.getX(t + k)]; if (!G.has(i)) continue; const l = T.get(i); if (l) l.push(t); else T.set(i, [t]); }
  // `dom` — dokąd przeszedł połączony punkt; na samym środku (szew) łączą się też punkty odległe o 2 cm w pionie: tam ściany były najwęższe
  const dom = new Map<number, number>(), kto = (i: number): number => { let k = wsp[i]; for (let n = dom.get(k); n !== undefined; n = dom.get(k)) k = n; return k; }, srodek = (i: number) => Math.abs(P.getX(i)) < 0.002 && P.getY(i) > 0.895 && P.getY(i) < 0.935;
  const q = [0, 1, 2].map(() => new THREE.Vector3()), kier = (t: number, z: number, na: number) => { for (let k = 0; k < 3; k++) { const i = kto(I.getX(t + k)); q[k].fromBufferAttribute(P, i === z ? na : i); } return q[1].sub(q[0]).cross(q[2].sub(q[0])).clone(); }, wPolu = (i: number) => P.getZ(i) > 0.06 && P.getY(i) > 0.86 && P.getY(i) < 0.99;
  for (const a of [...G.keys()]) { if (dom.has(a) || !wPolu(a)) continue; const ta = T.get(a) ?? []; for (let n = 0; n < ta.length; n++) for (let k = 0; k < 3; k++) { const b = kto(I.getX(ta[n] + k)); if (b === a || !G.has(b) || !wPolu(b) || Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)) > (srodek(a) && srodek(b) ? 0.02 : 0.0036)) continue;
      const tb = T.get(b) ?? []; if (!tb.every((u) => { const s = kier(u, -1, -1), o = kier(u, b, a); return o.length() < 1e-9 || s.length() < 1e-9 || o.dot(s) > 0.3 * o.length() * s.length(); })) continue;
      for (const i of G.get(b)!) { for (const A of [P, ...M]) A.setXYZ(i, A.getX(a), A.getY(a), A.getZ(a)); if (J && W) for (let c = 0; c < 4; c++) { J.setComponent(i, c, J.getComponent(a, c)); W.setComponent(i, c, W.getComponent(a, c)); } } dom.set(b, a); G.get(a)!.push(...G.get(b)!); ta.push(...tb); } }
  if (dom.size) for (const A of [P, J, W, ...M]) if (A) A.needsUpdate = true;
  const S = new Map<string, number[]>(), precz = new Set<number>(); for (let t = 0; t + 2 < I.count; t += 3) { const v = [0, 1, 2].map((k) => I.getX(t + k)); if (!v.every(nasz) || v.some((i) => P.getY(i) > 0.97)) continue; const w = v.map(kto); if (new Set(w).size < 3) continue; const k = [...w].sort((a, b) => a - b).join(","), l = S.get(k); if (l) l.push(t); else S.set(k, [t]); }
  for (const l of S.values()) { if (l.length !== 2) continue; const [a, b] = l, zg = kier(a, -1, -1).dot(kier(b, -1, -1)) > 0; precz.add(b); if (!zg) precz.add(a); }
  if (precz.size && !g.groups.length) { const wy: number[] = []; for (let t = 0; t + 2 < I.count; t += 3) if (!precz.has(t)) wy.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? Uint32Array.from(wy) : Uint16Array.from(wy), 1)); }
}
/** Raz na siatkę: `czesc` < 0 — same spodenki, inaczej część scalonej siatki dalszego planu. */
export function luzneSpodenki(g: THREE.BufferGeometry, czesc: number, U: PrzodUd): void {
  const P = g.getAttribute("position") as Atr, N = g.getAttribute("normal") as Atr | undefined, C = g.getAttribute("_czesc") as Atr | undefined, I = g.getIndex(); if (g.userData.luzneSpodenki || !I || (czesc >= 0 && !C)) return; g.userData.luzneSpodenki = true; if (czesc < 0) PRZOD = U;
  const nasz = (i: number) => czesc < 0 || Math.round(C!.getX(i)) === czesc, v = { x: 0, y: 0, z: 0 }, ile = new Float32Array(P.count);
  zlaczBliskie(g, nasz);
  // punkty w tym samym miejscu (szwy UV) mają jedno przesunięcie, a punkt leżący na krawędzi innej ściany (drzazga szwu) jedzie dokładnie z tą krawędzią — inaczej szew rozchodził się w kreski
  const wsp = sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i)), D0 = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { if (!nasz(i) || P.getY(i) > 1.03 || wsp[i] !== i) continue; v.x = P.getX(i); v.y = P.getY(i); v.z = P.getZ(i); luznyPunkt(v, U); D0[i * 3] = v.x - P.getX(i); D0[i * 3 + 1] = v.y - P.getY(i); D0[i * 3 + 2] = v.z - P.getZ(i); }
  const q3 = [0, 1, 2].map(() => new THREE.Vector3()), kr = new THREE.Vector3(), drz: [number, number, number, number][] = []; for (let t = 0; t + 2 < I.count; t += 3) { const w = [I.getX(t), I.getX(t + 1), I.getX(t + 2)]; if (!w.every(nasz)) continue; for (let k = 0; k < 3; k++) q3[k].fromBufferAttribute(P, w[k]); const d = [0, 1, 2].map((k) => q3[(k + 1) % 3].distanceTo(q3[(k + 2) % 3])), m = d.indexOf(Math.max(...d)), a = (m + 1) % 3, b = (m + 2) % 3; if (d[m] < 1e-5) continue; kr.copy(q3[b]).sub(q3[a]); const u = Math.min(1, Math.max(0, q3[m].clone().sub(q3[a]).dot(kr) / kr.lengthSq())); if (kr.multiplyScalar(u).add(q3[a]).distanceTo(q3[m]) < 4e-4) drz.push([wsp[w[a]], wsp[w[b]], wsp[w[m]], u]); }
  for (let r = 0; r < 6; r++) for (const [a, b, m, u] of drz) if (m !== a && m !== b) for (let c = 0; c < 3; c++) D0[m * 3 + c] = D0[a * 3 + c] + (D0[b * 3 + c] - D0[a * 3 + c]) * u;
  for (let i = 0; i < P.count; i++) { if (!nasz(i)) continue; const k = wsp[i] * 3; ile[i] = Math.hypot(D0[k], D0[k + 1], D0[k + 2]); if (ile[i] > 0) P.setXYZ(i, P.getX(i) + D0[k], P.getY(i) + D0[k + 1], P.getZ(i) + D0[k + 2]); } P.needsUpdate = true;
  rozluznijKrok(g, nasz, ile); lagodneWagi(g, nasz, sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i), 2e-4)); przodBezDrzazg(g, nasz); if (!N) return;
  // światło z nowego kształtu, tylko tam, gdzie punkty się przesunęły; punkty w tym samym miejscu dostają jedno światło, spód podwinięcia zostaje spodem
  const id = new Map<string, number>(), gr = new Int32Array(P.count).fill(-1), S: number[] = []; for (let i = 0; i < P.count; i++) { if (!nasz(i)) continue; const k = `${Math.round(P.getX(i) * 1e4)},${Math.round(P.getY(i) * 1e4)},${Math.round(P.getZ(i) * 1e4)}`; let q = id.get(k); if (q === undefined) { q = S.length / 3; id.set(k, q); S.push(0, 0, 0); } gr[i] = q; }
  const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(); const I2 = g.getIndex()!; for (let t = 0; t + 2 < I2.count; t += 3) { const a = I2.getX(t), b = I2.getX(t + 1), c = I2.getX(t + 2); if (gr[a] < 0 || gr[b] < 0 || gr[c] < 0) continue; A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b).sub(A); D.fromBufferAttribute(P, c).sub(A); B.cross(D); for (const i of [a, b, c]) { S[gr[i] * 3] += B.x; S[gr[i] * 3 + 1] += B.y; S[gr[i] * 3 + 2] += B.z; } }
  for (let i = 0; i < P.count; i++) { const w = ss(0.001, 0.008, ile[i]); if (w <= 0 || P.getY(i) < KROJ_SPODENEK.brzeg + 0.02) continue; A.set(S[gr[i] * 3], S[gr[i] * 3 + 1], S[gr[i] * 3 + 2]); if (A.length() < 1e-9) continue; A.normalize(); B.set(N.getX(i), N.getY(i), N.getZ(i)); if (A.dot(B) < 0) continue; B.lerp(A, w).normalize(); N.setXYZ(i, B.x, B.y, B.z); }
  // przód świeci jak jedna napięta tkanina (kierunek z mapy, nie z rzadkich ścian): bez litery V od pasa do kroku i bez ciemnej plamy w kroku
  for (let i = 0; i < P.count; i++) { if (!nasz(i) || P.getY(i) > 1.03) continue; const x = P.getX(i), y = P.getY(i), w = naPrzodzie(Math.abs(x), y, P.getZ(i)), m = w > 0 ? zPrzodu(U.m, x, y) : null; B.set(N.getX(i), N.getY(i), N.getZ(i)); if (!m || B.z < -0.2) continue; A.set(-m[1], -m[2], 1).normalize(); B.lerp(A, 0.85 * w).normalize(); N.setXYZ(i, B.x, B.y, B.z); }
  // oba brzegi szwu dostają ten sam kierunek światła: ruch nogi odsuwa tkaninę wzdłuż niego, więc przy dwóch różnych szew na środku rozchodził się w kreskę
  const R = new Float32Array(S.length); for (let i = 0; i < P.count; i++) if (gr[i] >= 0 && N.getZ(i) > 0.2) for (let c = 0; c < 3; c++) R[gr[i] * 3 + c] += N.getComponent(i, c);
  for (let i = 0; i < P.count; i++) { if (gr[i] < 0 || P.getY(i) < KROJ_SPODENEK.brzeg + 0.02 || N.getZ(i) <= 0.2) continue; A.set(R[gr[i] * 3], R[gr[i] * 3 + 1], R[gr[i] * 3 + 2]).normalize(); N.setXYZ(i, A.x, A.y, A.z); } N.needsUpdate = true;
}
