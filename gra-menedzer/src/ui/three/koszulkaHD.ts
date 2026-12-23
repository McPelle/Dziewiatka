// 2.1.18 (sesja 4K, stroje): koszulka wysokopoligonowa — podział siatki stroju z przeniesieniem wag skóry i morfów.
// Wzorzec: Gra B (N3 1:04–1:06, N10 0:32) — barki i pachy gładkie, nadruk biegnie po tkaninie bez załamań.
// Siatka koszulki z modelu (MakeHuman/MPFB CC0) ma kilka tysięcy trójkątów: na barku krawędzie łamią się o 40–67°, a granice
// pasów nadruku idą po fasetach. Podział jak Loop (1 poziom, ×4 trójkąty), w wersji INTERPOLUJĄCEJ: stare wierzchołki zostają na
// miejscu (dopasowanie stroju do ciała z modelu nie zmienia się), nowe punkty krawędzi wypychane tylko NA ZEWNĄTRZ (wypukłość barku,
// klatki) — nigdy do środka, więc tkanina nie wchodzi w skórę bardziej niż w siatce bazowej (strażnik: parytet 164, sesja 5).
// Szwy UV: topologia po spawaniu położeń (gładko przez szew), atrybuty (UV, wagi) osobno po każdej stronie szwu.
// Brzegi (dekolt, dół, rękawy): reguła brzegowa — brzeg gładki, ale w miejscu.
// LOD: wersja HD tylko blisko kamery (pilkarzModel.lodPostaci), daleko — siatka bazowa (słabe telefony: profil „lekka” — zawsze bazowa).
import * as THREE from "three";

export interface SiatkaSurowa {
  /** położenia (n×3) */ P: Float32Array;
  /** trójkąty (indeksy) */ T: Uint32Array;
  /** atrybuty interpolowane liniowo (UV, kolory…) */ lin: { nazwa: string; d: Float32Array; k: number }[];
  /** wagi skóry: indeksy kości (n×4) i wagi (n×4) */ J?: Float32Array; W?: Float32Array;
  /** morfy położeń (n×3 każdy) */ morfy?: { nazwa: string; d: Float32Array }[];
  /** skóra pod strojem (spoczynek): na szwach kości (koniec tułowia — koniec rękawa) punkt krawędzi bierze wagi najbliższej skóry */ skora?: { P: Float32Array; J: Float32Array; W: Float32Array };
  /** wypukłość punktów krawędzi (domyślnie SILA) */ sila?: number;
}

/** Ile wypukłości przenosić (0 — podział liniowy, 1 — pełna reguła Loop dla punktów krawędzi). */
const SILA = 1;

/** Podział 1 poziomu (×4 trójkąty) na danych surowych — wspólny dla gry (three.js) i strażników bez renderera. */
export function podzielSiatke(s: SiatkaSurowa): SiatkaSurowa & { N: Float32Array } {
  const { P, T } = s, n = P.length / 3;
  // spawanie położeń (szwy UV to nie brzeg)
  const id = new Int32Array(n), mapa = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; const v = mapa.get(k); id[i] = v ?? i; if (v === undefined) mapa.set(k, i); }
  // krawędzie spawane: trójkąty i wierzchołki przeciwległe
  const kl = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  const kraw = new Map<number, number[]>(); // klucz → [a, b, przeciwległe…]
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = id[T[t + e]], b = id[T[t + (e + 1) % 3]], c = id[T[t + (e + 2) % 3]], k = kl(a, b);
    const w = kraw.get(k); if (w) w.push(c); else kraw.set(k, [a, b, c]);
  }
  // sąsiedzi spawani i brzeg
  const sas = new Map<number, Set<number>>(), brzeg = new Uint8Array(n), sasB = new Map<number, number[]>();
  for (const [, w] of kraw) { const [a, b] = w; (sas.get(a) ?? sas.set(a, new Set()).get(a)!).add(b); (sas.get(b) ?? sas.set(b, new Set()).get(b)!).add(a);
    if (w.length === 3) { brzeg[a] = brzeg[b] = 1; (sasB.get(a) ?? sasB.set(a, []).get(a)!).push(b); (sasB.get(b) ?? sasB.set(b, []).get(b)!).push(a); } }
  /** punkty krawędzi dla kształtu Q (baza albo baza + morf) */
  const punktyKrawedzi = (Q: Float32Array) => {
  // normalne spawane (do wypychania na zewnątrz)
  const N0 = new Float32Array(n * 3); const P = Q;
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { N0[id[v] * 3] += nx; N0[id[v] * 3 + 1] += ny; N0[id[v] * 3 + 2] += nz; }
  }
  for (let i = 0; i < n; i++) { if (id[i] !== i) continue; const l = Math.hypot(N0[i * 3], N0[i * 3 + 1], N0[i * 3 + 2]) || 1; N0[i * 3] /= l; N0[i * 3 + 1] /= l; N0[i * 3 + 2] /= l; }
  // „przesunięcie Loop” starego wierzchołka (limit − położenie) — do interpolacji: punkty krawędzi dostają −średnią z końców
  const dV = new Float32Array(n * 3);
  for (const [v, S] of sas) {
    const px = P[v * 3], py = P[v * 3 + 1], pz = P[v * 3 + 2]; let qx = 0, qy = 0, qz = 0;
    if (brzeg[v]) { const B = sasB.get(v) ?? []; if (B.length !== 2) continue; for (const u of B) { qx += P[u * 3]; qy += P[u * 3 + 1]; qz += P[u * 3 + 2]; } dV[v * 3] = qx / 8 + px * 0.75 - px; dV[v * 3 + 1] = qy / 8 + py * 0.75 - py; dV[v * 3 + 2] = qz / 8 + pz * 0.75 - pz; continue; }
    const k = S.size, be = k === 3 ? 3 / 16 : 3 / (8 * k);
    for (const u of S) { qx += P[u * 3]; qy += P[u * 3 + 1]; qz += P[u * 3 + 2]; }
    dV[v * 3] = (1 - k * be) * px + be * qx - px; dV[v * 3 + 1] = (1 - k * be) * py + be * qy - py; dV[v * 3 + 2] = (1 - k * be) * pz + be * qz - pz;
  }
  // punkty krawędzi (położenie wspólne dla spawanej krawędzi)
  const pkt = new Map<number, [number, number, number]>();
  for (const [k, w] of kraw) {
    const [a, b] = w, mx = (P[a * 3] + P[b * 3]) / 2, my = (P[a * 3 + 1] + P[b * 3 + 1]) / 2, mz = (P[a * 3 + 2] + P[b * 3 + 2]) / 2;
    let sx: number, sy: number, sz: number;
    if (w.length === 4) { const c = w[2], d = w[3]; sx = 0.375 * (P[a * 3] + P[b * 3]) + 0.125 * (P[c * 3] + P[d * 3]); sy = 0.375 * (P[a * 3 + 1] + P[b * 3 + 1]) + 0.125 * (P[c * 3 + 1] + P[d * 3 + 1]); sz = 0.375 * (P[a * 3 + 2] + P[b * 3 + 2]) + 0.125 * (P[c * 3 + 2] + P[d * 3 + 2]); }
    else { sx = mx; sy = my; sz = mz; }
    // interpolacja: odjęcie średniego przesunięcia końców (stare wierzchołki zostają na miejscu)
    sx -= (dV[a * 3] + dV[b * 3]) / 2; sy -= (dV[a * 3 + 1] + dV[b * 3 + 1]) / 2; sz -= (dV[a * 3 + 2] + dV[b * 3 + 2]) / 2;
    // tylko na zewnątrz (wzdłuż normalnej), z ograniczeniem do 1/4 długości krawędzi
    let nx = N0[a * 3] + N0[b * 3], ny = N0[a * 3 + 1] + N0[b * 3 + 1], nz = N0[a * 3 + 2] + N0[b * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const dl = Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
    const wyp = Math.min(dl * 0.25, Math.max(0, ((sx - mx) * nx + (sy - my) * ny + (sz - mz) * nz) * (s.sila ?? SILA)));
    pkt.set(k, [mx + nx * wyp, my + ny * wyp, mz + nz * wyp]);
  }
    return pkt;
  };
  const pkt = punktyKrawedzi(P);
  // nowe wierzchołki: stare (n) + punkt krawędzi dla każdej pary rzeczywistych indeksów (osobno po stronach szwu UV)
  const nowe = new Map<number, number>(), para: [number, number][] = [];
  const kp = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  const T2: number[] = [];
  const srodek = (a: number, b: number) => { const k = kp(a, b); let v = nowe.get(k); if (v === undefined) { v = n + para.length; nowe.set(k, v); para.push([a, b]); } return v; };
  for (let t = 0; t < T.length; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2], ab = srodek(a, b), bc = srodek(b, c), ca = srodek(c, a);
    T2.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const m = n + para.length, P2 = new Float32Array(m * 3); P2.set(P);
  para.forEach(([a, b], i) => { const q = pkt.get(kl(id[a], id[b]))!; P2.set(q, (n + i) * 3); });
  const lin = s.lin.map((at) => { const d = new Float32Array(m * at.k); d.set(at.d); para.forEach(([a, b], i) => { for (let c = 0; c < at.k; c++) d[(n + i) * at.k + c] = (at.d[a * at.k + c] + at.d[b * at.k + c]) / 2; }); return { ...at, d }; });
  // morfy: ten sam operator (liniowy) na przesunięciach — punkt krawędzi = średnia (+ wypchnięcie bez zmian w morfie)
  // morfy: punkty krawędzi liczone na kształcie po morfie (wypukłość masywnej sylwetki też na zewnątrz) − punkty bazy
  const morfy = s.morfy?.map((mf) => { const d = new Float32Array(m * 3); d.set(mf.d);
    let zero = true; for (let i = 0; i < mf.d.length; i++) if (Math.abs(mf.d[i]) > 1e-6) { zero = false; break; }
    if (zero) return { ...mf, d };
    const Q = Float32Array.from(P); for (let i = 0; i < Q.length; i++) Q[i] += mf.d[i]; const pm = punktyKrawedzi(Q);
    para.forEach(([a, b], i) => { const k = kl(id[a], id[b]), q0 = pkt.get(k)!, q1 = pm.get(k)!; for (let c = 0; c < 3; c++) d[(n + i) * 3 + c] = q1[c] - q0[c]; }); return { ...mf, d }; });
  // wagi skóry: suma wpływów obu końców, 4 największe, normalizacja
  let J2: Float32Array | undefined, W2: Float32Array | undefined;
  if (s.J && s.W) {
    J2 = new Float32Array(m * 4); W2 = new Float32Array(m * 4); J2.set(s.J); W2.set(s.W);
    // szew kości (np. pacha/bark: tułów ↔ ramię) — średnia wag zapada się w ruchu (2.1.18: −3 mm w strażniku przy rękach w górze);
    // tam wagi najbliższej skóry (tkanina idzie za ciałem, odstęp z modelu zostaje)
    const dom = (v: number) => { let b = -1, w = -1; for (let c = 0; c < 4; c++) if (s.W![v * 4 + c] > w) { w = s.W![v * 4 + c]; b = s.J![v * 4 + c]; } return b; };
    const sk = s.skora, kom = 0.02, siat = new Map<string, number[]>();
    if (sk) for (let j = 0; j < sk.P.length / 3; j++) { const k = `${Math.floor(sk.P[j * 3] / kom)},${Math.floor(sk.P[j * 3 + 1] / kom)},${Math.floor(sk.P[j * 3 + 2] / kom)}`; (siat.get(k) ?? siat.set(k, []).get(k)!).push(j); }
    const najSk = (x: number, y: number, z: number) => { let best = 0.04 ** 2, bj = -1; const cx = Math.floor(x / kom), cy = Math.floor(y / kom), cz = Math.floor(z / kom);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (const j of siat.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (sk!.P[j * 3] - x) ** 2 + (sk!.P[j * 3 + 1] - y) ** 2 + (sk!.P[j * 3 + 2] - z) ** 2; if (d < best) { best = d; bj = j; } } return bj; };
    para.forEach(([a, b], i) => {
      if (sk && dom(a) !== dom(b)) { const j = najSk(P2[(n + i) * 3], P2[(n + i) * 3 + 1], P2[(n + i) * 3 + 2]); if (j >= 0) { for (let c = 0; c < 4; c++) { J2![(n + i) * 4 + c] = sk.J[j * 4 + c]; W2![(n + i) * 4 + c] = sk.W[j * 4 + c]; } return; } }
      const acc = new Map<number, number>();
      for (const v of [a, b]) for (let c = 0; c < 4; c++) { const w = s.W![v * 4 + c]; if (w > 0) acc.set(s.J![v * 4 + c], (acc.get(s.J![v * 4 + c]) ?? 0) + w / 2); }
      const top = [...acc].sort((x, y) => y[1] - x[1]).slice(0, 4), sw = top.reduce((q, [, w]) => q + w, 0) || 1;
      top.forEach(([j, w], c) => { J2![(n + i) * 4 + c] = j; W2![(n + i) * 4 + c] = w / sw; });
    });
  }
  // normalne gładkie przez szwy UV (po spawaniu)
  const id2 = new Int32Array(m), mapa2 = new Map<string, number>();
  for (let i = 0; i < m; i++) { const k = `${Math.round(P2[i * 3] * 1e5)},${Math.round(P2[i * 3 + 1] * 1e5)},${Math.round(P2[i * 3 + 2] * 1e5)}`; const v = mapa2.get(k); id2[i] = v ?? i; if (v === undefined) mapa2.set(k, i); }
  const Na = new Float32Array(m * 3);
  for (let t = 0; t < T2.length; t += 3) {
    const a = T2[t], b = T2[t + 1], c = T2[t + 2];
    const ux = P2[b * 3] - P2[a * 3], uy = P2[b * 3 + 1] - P2[a * 3 + 1], uz = P2[b * 3 + 2] - P2[a * 3 + 2], vx = P2[c * 3] - P2[a * 3], vy = P2[c * 3 + 1] - P2[a * 3 + 1], vz = P2[c * 3 + 2] - P2[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { Na[id2[v] * 3] += nx; Na[id2[v] * 3 + 1] += ny; Na[id2[v] * 3 + 2] += nz; }
  }
  const N2 = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) { const j = id2[i], l = Math.hypot(Na[j * 3], Na[j * 3 + 1], Na[j * 3 + 2]) || 1; N2[i * 3] = Na[j * 3] / l; N2[i * 3 + 1] = Na[j * 3 + 1] / l; N2[i * 3 + 2] = Na[j * 3 + 2] / l; }
  return { P: P2, T: Uint32Array.from(T2), lin, J: J2, W: W2, morfy, N: N2 };
}

const pamiec = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/** Geometria HD koszulki (raz na geometrię źródłową; wszystkie postaci dzielą wynik). */
export function koszulkaHD(g: THREE.BufferGeometry, skora?: SiatkaSurowa["skora"]): THREE.BufferGeometry {
  const z = pamiec.get(g); if (z) return z;
  const pa = g.getAttribute("position"), n = pa.count, P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = pa.getX(i); P[i * 3 + 1] = pa.getY(i); P[i * 3 + 2] = pa.getZ(i); }
  const ix = g.getIndex(), T = ix ? Uint32Array.from({ length: ix.count }, (_, i) => ix.getX(i)) : Uint32Array.from({ length: n }, (_, i) => i);
  const czytaj = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { const d = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) d[i * a.itemSize + c] = a.getComponent(i, c); return d; };
  const pomin = new Set(["position", "normal", "skinIndex", "skinWeight", "tangent"]);
  const lin = Object.entries(g.attributes).filter(([k]) => !pomin.has(k)).map(([nazwa, a]) => ({ nazwa, d: czytaj(a), k: a.itemSize }));
  const si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight");
  const morfy = (g.morphAttributes.position ?? []).map((a, i) => ({ nazwa: String(i), d: czytaj(a) }));
  const morfyN = (g.morphAttributes.normal ?? []).map((a, i) => ({ nazwa: `n${i}`, d: czytaj(a) }));
  const w = podzielSiatke({ P, T, lin, J: si ? czytaj(si) : undefined, W: sw ? czytaj(sw) : undefined, morfy: [...morfy, ...morfyN], skora });
  const h = new THREE.BufferGeometry();
  h.setAttribute("position", new THREE.BufferAttribute(w.P, 3)); h.setAttribute("normal", new THREE.BufferAttribute(w.N, 3));
  for (const a of w.lin) { const src = g.getAttribute(a.nazwa) as THREE.BufferAttribute; h.setAttribute(a.nazwa, new THREE.BufferAttribute(a.d, a.k, src.normalized)); }
  if (w.J && w.W) { h.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Uint16Array.from(w.J), 4)); h.setAttribute("skinWeight", new THREE.BufferAttribute(w.W, 4)); }
  if (morfy.length) h.morphAttributes.position = w.morfy!.slice(0, morfy.length).map((m) => new THREE.BufferAttribute(m.d, 3));
  if (morfyN.length) h.morphAttributes.normal = w.morfy!.slice(morfy.length).map((m) => new THREE.BufferAttribute(m.d, 3));
  h.morphTargetsRelative = g.morphTargetsRelative;
  h.setIndex(new THREE.BufferAttribute(w.P.length / 3 > 65535 ? w.T : Uint16Array.from(w.T), 1));
  h.computeBoundingBox(); h.computeBoundingSphere();
  h.name = `${g.name || "Koszulka"}_HD`; h.userData = { ...g.userData, hd: true, baza: g };
  pamiec.set(g, h);
  return h;
}

/** Wygładzenie siatki koszulki na barkach i górze tułowia (Taubin λ|μ — bez kurczenia), przed podziałem.
 *  Załamania siatki modelu (do 67° na barku) znikają; brzegi (dekolt, rękawy, dół) zostają w miejscu; tkanina nigdy bliżej skóry
 *  niż w modelu (min. 2 mm albo dawny odstęp, jeśli był mniejszy) — skóra: położenia i normalne ciała w pozie spoczynkowej. */
export function wygladzKoszulke(P: Float32Array, T: Uint32Array, skora: { P: Float32Array; N: Float32Array }, iteracje = 16): { przesuniecieMaksMm: number; wypchniete: number } {
  const n = P.length / 3, id = new Int32Array(n), mapa = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; const v = mapa.get(k); id[i] = v ?? i; if (v === undefined) mapa.set(k, i); }
  const kl = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a), E = new Map<number, number>();
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const k = kl(id[T[t + e]], id[T[t + (e + 1) % 3]]); E.set(k, (E.get(k) ?? 0) + 1); }
  const sas = new Map<number, number[]>(), brzeg = new Uint8Array(n);
  for (const [k, c] of E) { const a = Math.floor(k / 4194304), b = k % 4194304; (sas.get(a) ?? sas.set(a, []).get(a)!).push(b); (sas.get(b) ?? sas.set(b, []).get(b)!).push(a); if (c === 1) brzeg[a] = brzeg[b] = 1; }
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const V = [...sas.keys()], strefa = new Float32Array(n);
  for (const v of V) strefa[v] = brzeg[v] ? 0 : ss(1.26, 1.34, P[v * 3 + 1]);
  // pary z najbliższą skórą (spoczynek)
  const kom = 0.02, siatka = new Map<string, number[]>(), kk = (x: number, y: number, z: number) => `${Math.floor(x / kom)},${Math.floor(y / kom)},${Math.floor(z / kom)}`;
  for (let j = 0; j < skora.P.length / 3; j++) { const k = kk(skora.P[j * 3], skora.P[j * 3 + 1], skora.P[j * 3 + 2]); (siatka.get(k) ?? siatka.set(k, []).get(k)!).push(j); }
  const najSk = (x: number, y: number, z: number) => { let best = 0.04 * 0.04, bj = -1; const cx = Math.floor(x / kom), cy = Math.floor(y / kom), cz = Math.floor(z / kom);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (const j of siatka.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (skora.P[j * 3] - x) ** 2 + (skora.P[j * 3 + 1] - y) ** 2 + (skora.P[j * 3 + 2] - z) ** 2; if (d < best) { best = d; bj = j; } } return bj; };
  const odl = (v: number, j: number) => (P[v * 3] - skora.P[j * 3]) * skora.N[j * 3] + (P[v * 3 + 1] - skora.P[j * 3 + 1]) * skora.N[j * 3 + 1] + (P[v * 3 + 2] - skora.P[j * 3 + 2]) * skora.N[j * 3 + 2];
  const d0 = new Float32Array(n).fill(NaN);
  for (const v of V) if (strefa[v] > 0) { const j = najSk(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (j >= 0) d0[v] = odl(v, j); }
  const P0 = Float32Array.from(P), tmp = new Float32Array(n * 3);
  for (let it = 0; it < iteracje * 2; it++) {
    const lam = it % 2 === 0 ? 0.5 : -0.53;
    for (const v of V) { const S = sas.get(v)!; let x = 0, y = 0, z = 0; for (const u of S) { x += P[u * 3]; y += P[u * 3 + 1]; z += P[u * 3 + 2]; }
      const f = lam * strefa[v]; tmp[v * 3] = P[v * 3] + f * (x / S.length - P[v * 3]); tmp[v * 3 + 1] = P[v * 3 + 1] + f * (y / S.length - P[v * 3 + 1]); tmp[v * 3 + 2] = P[v * 3 + 2] + f * (z / S.length - P[v * 3 + 2]); }
    for (const v of V) { P[v * 3] = tmp[v * 3]; P[v * 3 + 1] = tmp[v * 3 + 1]; P[v * 3 + 2] = tmp[v * 3 + 2]; }
  }
  // ślizg po powierzchni tylko na tułowiu; na barkach i rękawach składowa wzdłuż normalnej (rękawy i opaska zostają na miejscu)
  { const Nw = new Float32Array(n * 3);
    for (let t = 0; t < T.length; t += 3) { const a = id[T[t]], b = id[T[t + 1]], c = id[T[t + 2]];
      const ux = P0[b * 3] - P0[a * 3], uy = P0[b * 3 + 1] - P0[a * 3 + 1], uz = P0[b * 3 + 2] - P0[a * 3 + 2], vx = P0[c * 3] - P0[a * 3], vy = P0[c * 3 + 1] - P0[a * 3 + 1], vz = P0[c * 3 + 2] - P0[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const v of [a, b, c]) { Nw[v * 3] += nx; Nw[v * 3 + 1] += ny; Nw[v * 3 + 2] += nz; } }
    for (const v of V) { const l = Math.hypot(Nw[v * 3], Nw[v * 3 + 1], Nw[v * 3 + 2]) || 1, nx = Nw[v * 3] / l, ny = Nw[v * 3 + 1] / l, nz = Nw[v * 3 + 2] / l;
      const d = (P[v * 3] - P0[v * 3]) * nx + (P[v * 3 + 1] - P0[v * 3 + 1]) * ny + (P[v * 3 + 2] - P0[v * 3 + 2]) * nz;
      const tw = ss(0.22, 0.16, Math.abs(P0[v * 3])); // tułów: pełne wygładzenie (fałdy siatki), barki/rękawy: tylko wzdłuż normalnej
      for (let c = 0; c < 3; c++) { const nc = [nx, ny, nz][c]; P[v * 3 + c] = P0[v * 3 + c] + nc * d + (P[v * 3 + c] - P0[v * 3 + c] - nc * d) * tw; } } }
  // odstęp od skóry nie mniejszy niż w modelu (lub 2 mm)
  let wyp = 0, maks = 0;
  for (const v of V) {
    if (strefa[v] > 0 && !Number.isNaN(d0[v])) { const j = najSk(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (j >= 0) { const d = odl(v, j), dmin = Math.min(Math.max(d0[v], 0), 0.002);
      if (d < dmin) { const s = dmin - d; P[v * 3] += skora.N[j * 3] * s; P[v * 3 + 1] += skora.N[j * 3 + 1] * s; P[v * 3 + 2] += skora.N[j * 3 + 2] * s; wyp++; } } }
    maks = Math.max(maks, Math.hypot(P[v * 3] - P0[v * 3], P[v * 3 + 1] - P0[v * 3 + 1], P[v * 3 + 2] - P0[v * 3 + 2]));
  }
  for (let i = 0; i < n; i++) if (id[i] !== i) { P[i * 3] = P[id[i] * 3]; P[i * 3 + 1] = P[id[i] * 3 + 1]; P[i * 3 + 2] = P[id[i] * 3 + 2]; }
  return { przesuniecieMaksMm: +(maks * 1000).toFixed(1), wypchniete: wyp };
}

/** Przygotowanie koszulki modelu (raz po wczytaniu): wygładzenie barków na siatce bazowej (wszystkie LOD), normalne od nowa. */
export function przygotujKoszulke(scena: THREE.Object3D): void {
  let ko: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined;
  scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; const nm = (Array.isArray(m.material) ? m.material[0] : m.material)?.name; if (nm === "Koszulka") ko ??= m; if (nm === "Skora") sk ??= m; });
  if (!ko || !sk || ko.geometry.userData.wygladzona2118) return;
  const g = ko.geometry, pa = g.getAttribute("position") as THREE.BufferAttribute, ix = g.getIndex(); if (!ix) return;
  const P = new Float32Array(pa.count * 3); for (let i = 0; i < pa.count; i++) { P[i * 3] = pa.getX(i); P[i * 3 + 1] = pa.getY(i); P[i * 3 + 2] = pa.getZ(i); }
  const sp = sk.geometry.getAttribute("position"), sn = sk.geometry.getAttribute("normal");
  const SP = new Float32Array(sp.count * 3), SN = new Float32Array(sp.count * 3); for (let i = 0; i < sp.count; i++) { SP[i * 3] = sp.getX(i); SP[i * 3 + 1] = sp.getY(i); SP[i * 3 + 2] = sp.getZ(i); SN[i * 3] = sn.getX(i); SN[i * 3 + 1] = sn.getY(i); SN[i * 3 + 2] = sn.getZ(i); }
  const P0 = Float32Array.from(P);
  const T = Uint32Array.from({ length: ix.count }, (_, i) => ix.getX(i));
  g.userData.wygladzenie2118 = wygladzKoszulke(P, T, { P: SP, N: SN });
  for (let i = 0; i < pa.count; i++) pa.setXYZ(i, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  // wagi skóry w indeksach szkieletu koszulki (szwy kości przy podziale)
  const ksi = sk.geometry.getAttribute("skinIndex"), ksw = sk.geometry.getAttribute("skinWeight");
  const mapa = sk.skeleton.bones.map((b) => ko!.skeleton.bones.indexOf(b));
  const SJ = new Float32Array(sp.count * 4), SW = new Float32Array(sp.count * 4);
  for (let i = 0; i < sp.count; i++) for (let c = 0; c < 4; c++) { SJ[i * 4 + c] = Math.max(0, mapa[ksi.getComponent(i, c)] ?? 0); SW[i * 4 + c] = ksw.getComponent(i, c); }
  const skoraHD = { P: SP, J: SJ, W: SW };
  void P0; pa.needsUpdate = true;
  { // normalne gładkie przez szwy UV (spawane położenia) — computeVertexNormals rozcina je na szwach
    const n = pa.count, id = new Int32Array(n), mp = new Map<string, number>(), A = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; const v = mp.get(k); id[i] = v ?? i; if (v === undefined) mp.set(k, i); }
    for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2);
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const v of [a, b, c]) { A[id[v] * 3] += nx; A[id[v] * 3 + 1] += ny; A[id[v] * 3 + 2] += nz; } }
    const na = g.getAttribute("normal") as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) { const j = id[i], l = Math.hypot(A[j * 3], A[j * 3 + 1], A[j * 3 + 2]) || 1; na.setXYZ(i, A[j * 3] / l, A[j * 3 + 1] / l, A[j * 3 + 2] / l); }
    na.needsUpdate = true;
  } g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.wygladzona2118 = true;
  g.userData.hdGeo = koszulkaHD(g, skoraHD); // LOD0 blisko kamery (pilkarzModel)
}

