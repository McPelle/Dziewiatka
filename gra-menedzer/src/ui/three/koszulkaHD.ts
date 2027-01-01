// 2.1.18 (sesja 4K, stroje): koszulka wysokopoligonowa — podział siatki stroju z przeniesieniem wag skóry i morfów.
// Wzorzec: Gra B (N3 1:04–1:06, N10 0:32) — barki i pachy gładkie, nadruk biegnie po tkaninie bez załamań.
// Siatka koszulki z modelu (MakeHuman/MPFB CC0) ma kilka tysięcy trójkątów: na barku krawędzie łamią się o 40–67°, a granice
// pasów nadruku idą po fasetach. Podział jak Loop (1 poziom, ×4 trójkąty), w wersji INTERPOLUJĄCEJ: stare wierzchołki zostają na
// miejscu (dopasowanie stroju do ciała z modelu nie zmienia się), nowe punkty krawędzi wypychane tylko NA ZEWNĄTRZ (wypukłość barku,
// klatki) — nigdy do środka, więc tkanina nie wchodzi w skórę bardziej niż w siatce bazowej (strażnik: parytet 164, sesja 5).
// Szwy UV: topologia po spawaniu położeń (gładko przez szew), atrybuty (UV, wagi) osobno po każdej stronie szwu.
// Brzegi (dekolt, dół, rękawy): reguła brzegowa — brzeg gładki, ale w miejscu.
// LOD: wersja HD tylko blisko kamery (pilkarzModel.lodPostaci), daleko — siatka bazowa (słabe telefony: profil „lekka” — zawsze bazowa).
import { pora, oddechKroku, poraP, miejsce, petlaPo, mapaPoLubNic, mapaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce(), kL39_ = miejsce(), kL40_ = miejsce(), kL41_ = miejsce(), kL42_ = miejsce(), kL43_ = miejsce(), kL44_ = miejsce(), kL45_ = miejsce(), kL46_ = miejsce(), kL47_ = miejsce(), kL48_ = miejsce(), kL49_ = miejsce(), kL50_ = miejsce(), kL51_ = miejsce(), kL52_ = miejsce(), kL53_ = miejsce(), kL54_ = miejsce(), kL55_ = miejsce(), kL56_ = miejsce(), kL57_ = miejsce(), kL58_ = miejsce(), kL59_ = miejsce(), kL60_ = miejsce(), kL61_ = miejsce(), kL62_ = miejsce(), kL63_ = miejsce(), kL64_ = miejsce(), kL65_ = miejsce(), kL66_ = miejsce(), kL67_ = miejsce(), kL68_ = miejsce(), kL69_ = miejsce(), kL70_ = miejsce(), kL71_ = miejsce(), kL72_ = miejsce(), kL73_ = miejsce(), kL74_ = miejsce(), kL75_ = miejsce(), kL76_ = miejsce(), kL77_ = miejsce(), kL78_ = miejsce(), kL79_ = miejsce(), kL80_ = miejsce(), kL81_ = miejsce(), kL82_ = miejsce(), kL83_ = miejsce(), kL84_ = miejsce(), kL85_ = miejsce(), kL86_ = miejsce(), kL87_ = miejsce(), kL88_ = miejsce(), kL89_ = miejsce(), kL90_ = miejsce(), kL91_ = miejsce(), kL92_ = miejsce(), kL93_ = miejsce(), kL94_ = miejsce(), kL95_ = miejsce(), kL96_ = miejsce(), kL97_ = miejsce(), kL98_ = miejsce(), kL99_ = miejsce(), kL100_ = miejsce(), kL101_ = miejsce(), kL102_ = miejsce(), kL103_ = miejsce(), kL104_ = miejsce(), kL105_ = miejsce(), kL106_ = miejsce(), kL107_ = miejsce(), kL108_ = miejsce(), kL109_ = miejsce(), kL110_ = miejsce(), kL111_ = miejsce(), kL112_ = miejsce(), kL113_ = miejsce(), kL114_ = miejsce(), kL115_ = miejsce(), kL116_ = miejsce(), kL117_ = miejsce(), kL118_ = miejsce(), kL119_ = miejsce(), kL120_ = miejsce(), kL121_ = miejsce(), kL122_ = miejsce(), kL123_ = miejsce(), kL124_ = miejsce(), kL125_ = miejsce(), kL126_ = miejsce(), kL127_ = miejsce(), kL128_ = miejsce(), kL129_ = miejsce(), kL130_ = miejsce(), kL131_ = miejsce(), kL132_ = miejsce(), kL133_ = miejsce();
import * as THREE from "three";
import { wspolneZero } from "../jakosc4k/morfyBezBuforow";
import { rownyDekolt } from "./dekoltKoszulki4k";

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
      const top = [...acc].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 4) /* remis wag rozstrzyga numer kości — ta sama czwórka po obu stronach szwu UV (inaczej szew rozchylał się o 0,4 mm) */, sw = top.reduce((q, [, w]) => q + w, 0) || 1;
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
/** podzielSiatke w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function podzielSiatkeKroki(s: SiatkaSurowa): Promise<SiatkaSurowa & { N: Float32Array }> {
  const { P, T } = s, n = P.length / 3;
  // spawanie położeń (szwy UV to nie brzeg)
  if (pora()) await oddechKroku(); const id = new Int32Array(n), mapa = new Map<string, number>();
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL36_)) await oddechKroku();  const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; if (poraP(kL34_)) await oddechKroku(); const v = mapa.get(k); id[i] = v ?? i; if (poraP(kL35_)) await oddechKroku(); if (v === undefined) mapa.set(k, i); }
  // krawędzie spawane: trójkąty i wierzchołki przeciwległe
  if (pora()) await oddechKroku(); const kl = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  if (pora()) await oddechKroku(); const kraw = new Map<number, number[]>(); // klucz → [a, b, przeciwległe…]
  if (pora()) await oddechKroku(); for (let t = 0; t < T.length; t += 3) { if (poraP(kL39_)) await oddechKroku(); for (let e = 0; e < 3; e++) {
    const a = id[T[t + e]], b = id[T[t + (e + 1) % 3]], c = id[T[t + (e + 2) % 3]], k = kl(a, b);
    if (poraP(kL37_)) await oddechKroku(); const w = kraw.get(k); if (poraP(kL38_)) await oddechKroku(); if (w) w.push(c); else kraw.set(k, [a, b, c]);
  } }
  // sąsiedzi spawani i brzeg
  if (pora()) await oddechKroku(); const sas = new Map<number, Set<number>>(), brzeg = new Uint8Array(n), sasB = new Map<number, number[]>();
  if (pora()) await oddechKroku(); for (const [, w] of kraw) { if (poraP(kL45_)) await oddechKroku();  const [a, b] = w; if (poraP(kL40_)) await oddechKroku(); (sas.get(a) ?? sas.set(a, new Set()).get(a)!).add(b); if (poraP(kL41_)) await oddechKroku(); (sas.get(b) ?? sas.set(b, new Set()).get(b)!).add(a);
    if (poraP(kL44_)) await oddechKroku(); if (w.length === 3) { brzeg[a] = brzeg[b] = 1; if (poraP(kL42_)) await oddechKroku(); (sasB.get(a) ?? sasB.set(a, []).get(a)!).push(b); if (poraP(kL43_)) await oddechKroku(); (sasB.get(b) ?? sasB.set(b, []).get(b)!).push(a); } }
  /** punkty krawędzi dla kształtu Q (baza albo baza + morf) */
  if (pora()) await oddechKroku(); const punktyKrawedzi = (Q: Float32Array) => {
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
  if (pora()) await oddechKroku(); const pkt = punktyKrawedzi(P);
  // nowe wierzchołki: stare (n) + punkt krawędzi dla każdej pary rzeczywistych indeksów (osobno po stronach szwu UV)
  if (pora()) await oddechKroku(); const nowe = new Map<number, number>(), para: [number, number][] = [];
  if (pora()) await oddechKroku(); const kp = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  if (pora()) await oddechKroku(); const T2: number[] = [];
  if (pora()) await oddechKroku(); const srodek = (a: number, b: number) => { const k = kp(a, b); let v = nowe.get(k); if (v === undefined) { v = n + para.length; nowe.set(k, v); para.push([a, b]); } return v; };
  if (pora()) await oddechKroku(); for (let t = 0; t < T.length; t += 3) { if (poraP(kL47_)) await oddechKroku(); 
    const a = T[t], b = T[t + 1], c = T[t + 2], ab = srodek(a, b), bc = srodek(b, c), ca = srodek(c, a);
    if (poraP(kL46_)) await oddechKroku(); T2.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  if (pora()) await oddechKroku(); const m = n + para.length, P2 = new Float32Array(m * 3); if (pora()) await oddechKroku(); P2.set(P);
  if (pora()) await oddechKroku(); (await petlaPo(para, ([a, b], i) => { const q = pkt.get(kl(id[a], id[b]))!; P2.set(q, (n + i) * 3); }, kL48_));
  if (pora()) await oddechKroku(); const lin = s.lin.map((at) => { const d = new Float32Array(m * at.k); d.set(at.d); para.forEach(([a, b], i) => { for (let c = 0; c < at.k; c++) d[(n + i) * at.k + c] = (at.d[a * at.k + c] + at.d[b * at.k + c]) / 2; }); return { ...at, d }; });
  // morfy: ten sam operator (liniowy) na przesunięciach — punkt krawędzi = średnia (+ wypchnięcie bez zmian w morfie)
  // morfy: punkty krawędzi liczone na kształcie po morfie (wypukłość masywnej sylwetki też na zewnątrz) − punkty bazy
  if (pora()) await oddechKroku(); const morfy = (await mapaPoLubNic(s.morfy, (mf) => { const d = new Float32Array(m * 3); d.set(mf.d);
    let zero = true; for (let i = 0; i < mf.d.length; i++) if (Math.abs(mf.d[i]) > 1e-6) { zero = false; break; }
    if (zero) return { ...mf, d };
    const Q = Float32Array.from(P); for (let i = 0; i < Q.length; i++) Q[i] += mf.d[i]; const pm = punktyKrawedzi(Q);
    para.forEach(([a, b], i) => { const k = kl(id[a], id[b]), q0 = pkt.get(k)!, q1 = pm.get(k)!; for (let c = 0; c < 3; c++) d[(n + i) * 3 + c] = q1[c] - q0[c]; }); return { ...mf, d }; }));
  // wagi skóry: suma wpływów obu końców, 4 największe, normalizacja
  if (pora()) await oddechKroku(); let J2: Float32Array | undefined, W2: Float32Array | undefined;
  if (pora()) await oddechKroku(); if (s.J && s.W) {
    if (pora()) await oddechKroku(); J2 = new Float32Array(m * 4); if (pora()) await oddechKroku(); W2 = new Float32Array(m * 4); if (pora()) await oddechKroku(); J2.set(s.J); if (pora()) await oddechKroku(); W2.set(s.W);
    // szew kości (np. pacha/bark: tułów ↔ ramię) — średnia wag zapada się w ruchu (2.1.18: −3 mm w strażniku przy rękach w górze);
    // tam wagi najbliższej skóry (tkanina idzie za ciałem, odstęp z modelu zostaje)
    if (pora()) await oddechKroku(); const dom = (v: number) => { let b = -1, w = -1; for (let c = 0; c < 4; c++) if (s.W![v * 4 + c] > w) { w = s.W![v * 4 + c]; b = s.J![v * 4 + c]; } return b; };
    if (pora()) await oddechKroku(); const sk = s.skora, kom = 0.02, siat = new Map<string, number[]>();
    if (pora()) await oddechKroku(); if (sk) for (let j = 0; j < sk.P.length / 3; j++) { if (poraP(kL50_)) await oddechKroku();  const k = `${Math.floor(sk.P[j * 3] / kom)},${Math.floor(sk.P[j * 3 + 1] / kom)},${Math.floor(sk.P[j * 3 + 2] / kom)}`; if (poraP(kL49_)) await oddechKroku(); (siat.get(k) ?? siat.set(k, []).get(k)!).push(j); }
    if (pora()) await oddechKroku(); const najSk = (x: number, y: number, z: number) => { let best = 0.04 ** 2, bj = -1; const cx = Math.floor(x / kom), cy = Math.floor(y / kom), cz = Math.floor(z / kom);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (const j of siat.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (sk!.P[j * 3] - x) ** 2 + (sk!.P[j * 3 + 1] - y) ** 2 + (sk!.P[j * 3 + 2] - z) ** 2; if (d < best) { best = d; bj = j; } } return bj; };
    if (pora()) await oddechKroku(); (await petlaPo(para, ([a, b], i) => {
      if (sk && dom(a) !== dom(b)) { const j = najSk(P2[(n + i) * 3], P2[(n + i) * 3 + 1], P2[(n + i) * 3 + 2]); if (j >= 0) { for (let c = 0; c < 4; c++) { J2![(n + i) * 4 + c] = sk.J[j * 4 + c]; W2![(n + i) * 4 + c] = sk.W[j * 4 + c]; } return; } }
      const acc = new Map<number, number>();
      for (const v of [a, b]) for (let c = 0; c < 4; c++) { const w = s.W![v * 4 + c]; if (w > 0) acc.set(s.J![v * 4 + c], (acc.get(s.J![v * 4 + c]) ?? 0) + w / 2); }
      const top = [...acc].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 4) /* remis wag rozstrzyga numer kości — ta sama czwórka po obu stronach szwu UV (inaczej szew rozchylał się o 0,4 mm) */, sw = top.reduce((q, [, w]) => q + w, 0) || 1;
      top.forEach(([j, w], c) => { J2![(n + i) * 4 + c] = j; W2![(n + i) * 4 + c] = w / sw; });
    }, kL51_));
  }
  // normalne gładkie przez szwy UV (po spawaniu)
  if (pora()) await oddechKroku(); const id2 = new Int32Array(m), mapa2 = new Map<string, number>();
  if (pora()) await oddechKroku(); for (let i = 0; i < m; i++) { if (poraP(kL54_)) await oddechKroku();  const k = `${Math.round(P2[i * 3] * 1e5)},${Math.round(P2[i * 3 + 1] * 1e5)},${Math.round(P2[i * 3 + 2] * 1e5)}`; if (poraP(kL52_)) await oddechKroku(); const v = mapa2.get(k); id2[i] = v ?? i; if (poraP(kL53_)) await oddechKroku(); if (v === undefined) mapa2.set(k, i); }
  if (pora()) await oddechKroku(); const Na = new Float32Array(m * 3);
  if (pora()) await oddechKroku(); for (let t = 0; t < T2.length; t += 3) { if (poraP(kL56_)) await oddechKroku(); 
    const a = T2[t], b = T2[t + 1], c = T2[t + 2];
    const ux = P2[b * 3] - P2[a * 3], uy = P2[b * 3 + 1] - P2[a * 3 + 1], uz = P2[b * 3 + 2] - P2[a * 3 + 2], vx = P2[c * 3] - P2[a * 3], vy = P2[c * 3 + 1] - P2[a * 3 + 1], vz = P2[c * 3 + 2] - P2[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (poraP(kL55_)) await oddechKroku(); for (const v of [a, b, c]) { Na[id2[v] * 3] += nx; Na[id2[v] * 3 + 1] += ny; Na[id2[v] * 3 + 2] += nz; }
  }
  if (pora()) await oddechKroku(); const N2 = new Float32Array(m * 3);
  if (pora()) await oddechKroku(); for (let i = 0; i < m; i++) { if (poraP(kL57_)) await oddechKroku();  const j = id2[i], l = Math.hypot(Na[j * 3], Na[j * 3 + 1], Na[j * 3 + 2]) || 1; N2[i * 3] = Na[j * 3] / l; N2[i * 3 + 1] = Na[j * 3 + 1] / l; N2[i * 3 + 2] = Na[j * 3 + 2] / l; }
  if (pora()) await oddechKroku(); return { P: P2, T: Uint32Array.from(T2), lin, J: J2, W: W2, morfy, N: N2 };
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
  if (morfy.length) h.morphAttributes.position = w.morfy!.slice(0, morfy.length).map((m) => wspolneZero(new THREE.BufferAttribute(m.d, 3)));
  if (morfyN.length) h.morphAttributes.normal = w.morfy!.slice(morfy.length).map((m) => wspolneZero(new THREE.BufferAttribute(m.d, 3)));
  h.morphTargetsRelative = g.morphTargetsRelative;
  h.setIndex(new THREE.BufferAttribute(w.P.length / 3 > 65535 ? w.T : Uint16Array.from(w.T), 1));
  h.computeBoundingBox(); h.computeBoundingSphere();
  h.name = `${g.name || "Koszulka"}_HD`; h.userData = { ...g.userData, hd: true, baza: g };
  pamiec.set(g, h);
  return h;
}
/** koszulkaHD w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function koszulkaHDKroki(g: THREE.BufferGeometry, skora?: SiatkaSurowa["skora"]): Promise<THREE.BufferGeometry> {
  const z = pamiec.get(g); if (pora()) await oddechKroku(); if (z) return z;
  if (pora()) await oddechKroku(); const pa = g.getAttribute("position"), n = pa.count, P = new Float32Array(n * 3); if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL31_)) await oddechKroku();  P[i * 3] = pa.getX(i); if (poraP(kL29_)) await oddechKroku(); P[i * 3 + 1] = pa.getY(i); if (poraP(kL30_)) await oddechKroku(); P[i * 3 + 2] = pa.getZ(i); }
  if (pora()) await oddechKroku(); const ix = g.getIndex(), T = ix ? Uint32Array.from({ length: ix.count }, (_, i) => ix.getX(i)) : Uint32Array.from({ length: n }, (_, i) => i);
  if (pora()) await oddechKroku(); const czytaj = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => { const d = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) d[i * a.itemSize + c] = a.getComponent(i, c); return d; };
  if (pora()) await oddechKroku(); const pomin = new Set(["position", "normal", "skinIndex", "skinWeight", "tangent"]);
  if (pora()) await oddechKroku(); const lin = Object.entries(g.attributes).filter(([k]) => !pomin.has(k)).map(([nazwa, a]) => ({ nazwa, d: czytaj(a), k: a.itemSize }));
  if (pora()) await oddechKroku(); const si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight");
  if (pora()) await oddechKroku(); const morfy = (g.morphAttributes.position ?? []).map((a, i) => ({ nazwa: String(i), d: czytaj(a) }));
  if (pora()) await oddechKroku(); const morfyN = (g.morphAttributes.normal ?? []).map((a, i) => ({ nazwa: `n${i}`, d: czytaj(a) }));
  if (pora()) await oddechKroku(); const w = (await podzielSiatkeKroki({ P, T, lin, J: si ? czytaj(si) : undefined, W: sw ? czytaj(sw) : undefined, morfy: [...morfy, ...morfyN], skora }));
  if (pora()) await oddechKroku(); const h = new THREE.BufferGeometry();
  if (pora()) await oddechKroku(); h.setAttribute("position", new THREE.BufferAttribute(w.P, 3)); if (pora()) await oddechKroku(); h.setAttribute("normal", new THREE.BufferAttribute(w.N, 3));
  if (pora()) await oddechKroku(); for (const a of w.lin) { if (poraP(kL33_)) await oddechKroku();  const src = g.getAttribute(a.nazwa) as THREE.BufferAttribute; if (poraP(kL32_)) await oddechKroku(); h.setAttribute(a.nazwa, new THREE.BufferAttribute(a.d, a.k, src.normalized)); }
  if (pora()) await oddechKroku(); if (w.J && w.W) { if (pora()) await oddechKroku(); h.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(Uint16Array.from(w.J), 4)); if (pora()) await oddechKroku(); h.setAttribute("skinWeight", new THREE.BufferAttribute(w.W, 4)); }
  if (pora()) await oddechKroku(); if (morfy.length) h.morphAttributes.position = w.morfy!.slice(0, morfy.length).map((m) => wspolneZero(new THREE.BufferAttribute(m.d, 3)));
  if (pora()) await oddechKroku(); if (morfyN.length) h.morphAttributes.normal = w.morfy!.slice(morfy.length).map((m) => wspolneZero(new THREE.BufferAttribute(m.d, 3)));
  if (pora()) await oddechKroku(); h.morphTargetsRelative = g.morphTargetsRelative;
  if (pora()) await oddechKroku(); h.setIndex(new THREE.BufferAttribute(w.P.length / 3 > 65535 ? w.T : Uint16Array.from(w.T), 1));
  if (pora()) await oddechKroku(); h.computeBoundingBox(); if (pora()) await oddechKroku(); h.computeBoundingSphere();
  if (pora()) await oddechKroku(); h.name = `${g.name || "Koszulka"}_HD`; if (pora()) await oddechKroku(); h.userData = { ...g.userData, hd: true, baza: g };
  if (pora()) await oddechKroku(); pamiec.set(g, h);
  if (pora()) await oddechKroku(); return h;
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
/** wygladzKoszulke w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function wygladzKoszulkeKroki(P: Float32Array, T: Uint32Array, skora: { P: Float32Array; N: Float32Array }, iteracje = 16): Promise<{ przesuniecieMaksMm: number; wypchniete: number }> {
  const n = P.length / 3, id = new Int32Array(n), mapa = new Map<string, number>();
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL109_)) await oddechKroku();  const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; if (poraP(kL107_)) await oddechKroku(); const v = mapa.get(k); id[i] = v ?? i; if (poraP(kL108_)) await oddechKroku(); if (v === undefined) mapa.set(k, i); }
  if (pora()) await oddechKroku(); const kl = (a: number, b: number) => (a < b ? a * 4194304 + b : b * 4194304 + a), E = new Map<number, number>();
  if (pora()) await oddechKroku(); for (let t = 0; t < T.length; t += 3) { if (poraP(kL111_)) await oddechKroku(); for (let e = 0; e < 3; e++) { const k = kl(id[T[t + e]], id[T[t + (e + 1) % 3]]); if (poraP(kL110_)) await oddechKroku(); E.set(k, (E.get(k) ?? 0) + 1); } }
  if (pora()) await oddechKroku(); const sas = new Map<number, number[]>(), brzeg = new Uint8Array(n);
  if (pora()) await oddechKroku(); for (const [k, c] of E) { if (poraP(kL114_)) await oddechKroku();  const a = Math.floor(k / 4194304), b = k % 4194304; if (poraP(kL112_)) await oddechKroku(); (sas.get(a) ?? sas.set(a, []).get(a)!).push(b); if (poraP(kL113_)) await oddechKroku(); (sas.get(b) ?? sas.set(b, []).get(b)!).push(a); if (c === 1) brzeg[a] = brzeg[b] = 1; }
  if (pora()) await oddechKroku(); const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  if (pora()) await oddechKroku(); const V = [...sas.keys()], strefa = new Float32Array(n);
  if (pora()) await oddechKroku(); for (const v of V) { if (poraP(kL115_)) await oddechKroku(); strefa[v] = brzeg[v] ? 0 : ss(1.26, 1.34, P[v * 3 + 1]); }
  // pary z najbliższą skórą (spoczynek)
  if (pora()) await oddechKroku(); const kom = 0.02, siatka = new Map<string, number[]>(), kk = (x: number, y: number, z: number) => `${Math.floor(x / kom)},${Math.floor(y / kom)},${Math.floor(z / kom)}`;
  if (pora()) await oddechKroku(); for (let j = 0; j < skora.P.length / 3; j++) { if (poraP(kL117_)) await oddechKroku();  const k = kk(skora.P[j * 3], skora.P[j * 3 + 1], skora.P[j * 3 + 2]); if (poraP(kL116_)) await oddechKroku(); (siatka.get(k) ?? siatka.set(k, []).get(k)!).push(j); }
  if (pora()) await oddechKroku(); const najSk = (x: number, y: number, z: number) => { let best = 0.04 * 0.04, bj = -1; const cx = Math.floor(x / kom), cy = Math.floor(y / kom), cz = Math.floor(z / kom);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) for (const j of siatka.get(`${cx + a},${cy + b},${cz + c}`) ?? []) { const d = (skora.P[j * 3] - x) ** 2 + (skora.P[j * 3 + 1] - y) ** 2 + (skora.P[j * 3 + 2] - z) ** 2; if (d < best) { best = d; bj = j; } } return bj; };
  if (pora()) await oddechKroku(); const odl = (v: number, j: number) => (P[v * 3] - skora.P[j * 3]) * skora.N[j * 3] + (P[v * 3 + 1] - skora.P[j * 3 + 1]) * skora.N[j * 3 + 1] + (P[v * 3 + 2] - skora.P[j * 3 + 2]) * skora.N[j * 3 + 2];
  if (pora()) await oddechKroku(); const d0 = new Float32Array(n).fill(NaN);
  if (pora()) await oddechKroku(); for (const v of V) { if (poraP(kL119_)) await oddechKroku(); if (strefa[v] > 0) { const j = najSk(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (poraP(kL118_)) await oddechKroku(); if (j >= 0) d0[v] = odl(v, j); } }
  if (pora()) await oddechKroku(); const P0 = Float32Array.from(P), tmp = new Float32Array(n * 3);
  if (pora()) await oddechKroku(); for (let it = 0; it < iteracje * 2; it++) { if (poraP(kL124_)) await oddechKroku(); 
    const lam = it % 2 === 0 ? 0.5 : -0.53;
    if (poraP(kL122_)) await oddechKroku(); for (const v of V) { if (poraP(kL121_)) await oddechKroku();  const S = sas.get(v)!; let x = 0, y = 0, z = 0; if (poraP(kL120_)) await oddechKroku(); for (const u of S) { x += P[u * 3]; y += P[u * 3 + 1]; z += P[u * 3 + 2]; }
      const f = lam * strefa[v]; tmp[v * 3] = P[v * 3] + f * (x / S.length - P[v * 3]); tmp[v * 3 + 1] = P[v * 3 + 1] + f * (y / S.length - P[v * 3 + 1]); tmp[v * 3 + 2] = P[v * 3 + 2] + f * (z / S.length - P[v * 3 + 2]); }
    if (poraP(kL123_)) await oddechKroku(); for (const v of V) { P[v * 3] = tmp[v * 3]; P[v * 3 + 1] = tmp[v * 3 + 1]; P[v * 3 + 2] = tmp[v * 3 + 2]; }
  }
  // ślizg po powierzchni tylko na tułowiu; na barkach i rękawach składowa wzdłuż normalnej (rękawy i opaska zostają na miejscu)
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const Nw = new Float32Array(n * 3);
    if (pora()) await oddechKroku(); for (let t = 0; t < T.length; t += 3) { if (poraP(kL126_)) await oddechKroku();  const a = id[T[t]], b = id[T[t + 1]], c = id[T[t + 2]];
      const ux = P0[b * 3] - P0[a * 3], uy = P0[b * 3 + 1] - P0[a * 3 + 1], uz = P0[b * 3 + 2] - P0[a * 3 + 2], vx = P0[c * 3] - P0[a * 3], vy = P0[c * 3 + 1] - P0[a * 3 + 1], vz = P0[c * 3 + 2] - P0[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (poraP(kL125_)) await oddechKroku(); for (const v of [a, b, c]) { Nw[v * 3] += nx; Nw[v * 3 + 1] += ny; Nw[v * 3 + 2] += nz; } }
    if (pora()) await oddechKroku(); for (const v of V) { if (poraP(kL129_)) await oddechKroku();  const l = Math.hypot(Nw[v * 3], Nw[v * 3 + 1], Nw[v * 3 + 2]) || 1, nx = Nw[v * 3] / l, ny = Nw[v * 3 + 1] / l, nz = Nw[v * 3 + 2] / l;
      const d = (P[v * 3] - P0[v * 3]) * nx + (P[v * 3 + 1] - P0[v * 3 + 1]) * ny + (P[v * 3 + 2] - P0[v * 3 + 2]) * nz;
      if (poraP(kL127_)) await oddechKroku(); const tw = ss(0.22, 0.16, Math.abs(P0[v * 3])); // tułów: pełne wygładzenie (fałdy siatki), barki/rękawy: tylko wzdłuż normalnej
      if (poraP(kL128_)) await oddechKroku(); for (let c = 0; c < 3; c++) { const nc = [nx, ny, nz][c]; P[v * 3 + c] = P0[v * 3 + c] + nc * d + (P[v * 3 + c] - P0[v * 3 + c] - nc * d) * tw; } } }
  // odstęp od skóry nie mniejszy niż w modelu (lub 2 mm)
  if (pora()) await oddechKroku(); let wyp = 0, maks = 0;
  if (pora()) await oddechKroku(); for (const v of V) { if (poraP(kL132_)) await oddechKroku(); 
    if (strefa[v] > 0 && !Number.isNaN(d0[v])) { const j = najSk(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (poraP(kL130_)) await oddechKroku(); if (j >= 0) { const d = odl(v, j), dmin = Math.min(Math.max(d0[v], 0), 0.002);
      if (d < dmin) { const s = dmin - d; P[v * 3] += skora.N[j * 3] * s; P[v * 3 + 1] += skora.N[j * 3 + 1] * s; P[v * 3 + 2] += skora.N[j * 3 + 2] * s; wyp++; } } }
    if (poraP(kL131_)) await oddechKroku(); maks = Math.max(maks, Math.hypot(P[v * 3] - P0[v * 3], P[v * 3 + 1] - P0[v * 3 + 1], P[v * 3 + 2] - P0[v * 3 + 2]));
  }
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL133_)) await oddechKroku(); if (id[i] !== i) { P[i * 3] = P[id[i] * 3]; P[i * 3 + 1] = P[id[i] * 3 + 1]; P[i * 3 + 2] = P[id[i] * 3 + 2]; } }
  if (pora()) await oddechKroku(); return { przesuniecieMaksMm: +(maks * 1000).toFixed(1), wypchniete: wyp };
}

/** Luz rękawa nad skórą ramienia przy brzegu (m) i dodatek na mięsień naramienny przy barku (m) — Gra B N3 (Gvardiol od tyłu)
 *  i N10: rękaw leży przy ramieniu (≤ ~1,5 cm), linia barku naturalna, bez „bańki” nad stawem. */
export const KROJ_REKAWA = { luz: 0.008, naramienny: 0.003, zostaw: 0.1, morfy: 0.6, sztywOd: -0.04, sztywDo: 0.03 } as const;
const ssK = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Ramię w pozie spoczynkowej: staw barkowy O, łokieć E (m). */
export interface RamieBind { O: [number, number, number]; E: [number, number, number] }
/** 2.1.18 (koordynator: „rękawy/barki napompowane jak balony”): rękaw ściągnięty do ramienia — promień od osi kości ramiennej
 *  ograniczony do skóry ramienia przy brzegu rękawa (per kierunek wokół osi) + luz + naramienny (maleje do brzegu). Tylko w dół
 *  (nigdy na zewnątrz), z wagą kości ramienia (tułów i pacha bez zmian), miękko (nadmiar × zostaw). */
export function dopasujRekawy(P: Float32Array, wagaRamienia: (v: number, strona: 0 | 1) => number, ramiona: [RamieBind, RamieBind], skoraRamion: Float32Array): { maksMm: number; zmienione: number; maska: Float32Array; sztyw: Float32Array } {
  const n = P.length / 3, NS = 16, maska = new Float32Array(n), sztyw = new Float32Array(n); let maks = 0, zm = 0;
  for (const s of [0, 1] as const) { const R = ramiona[s], O = R.O, ax = [R.E[0] - O[0], R.E[1] - O[1], R.E[2] - O[2]], L = Math.hypot(ax[0], ax[1], ax[2]); const A = ax.map((v) => v / L);
    const X1 = [-A[1] * A[0], 1 - A[1] * A[1], -A[1] * A[2]], l1 = Math.hypot(X1[0], X1[1], X1[2]); for (let c = 0; c < 3; c++) X1[c] /= l1;
    const X2 = [A[1] * X1[2] - A[2] * X1[1], A[2] * X1[0] - A[0] * X1[2], A[0] * X1[1] - A[1] * X1[0]];
    const bieg = (x: number, y: number, z: number) => { const d = [x - O[0], y - O[1], z - O[2]], t = d[0] * A[0] + d[1] * A[1] + d[2] * A[2]; const q = [d[0] - A[0] * t, d[1] - A[1] * t, d[2] - A[2] * t];
      return { t, r: Math.hypot(q[0], q[1], q[2]), th: Math.atan2(q[0] * X2[0] + q[1] * X2[1] + q[2] * X2[2], q[0] * X1[0] + q[1] * X1[1] + q[2] * X1[2]), q }; };
    // skóra ramienia przy brzegu rękawa (t 9–15 cm): mediana promienia w 16 kierunkach
    const kos: number[][] = Array.from({ length: NS }, () => []);
    for (let i = 0; i < skoraRamion.length / 3; i++) { const b = bieg(skoraRamion[i * 3], skoraRamion[i * 3 + 1], skoraRamion[i * 3 + 2]); if (b.t < 0.09 || b.t > 0.15 || b.r > 0.12) continue; kos[((Math.round(b.th / (2 * Math.PI) * NS) % NS) + NS) % NS].push(b.r); }
    let sk = kos.map((v) => (v.sort((a, b) => a - b), v.length ? v[v.length >> 1] : NaN)); if (sk.filter((v) => !Number.isNaN(v)).length < NS / 2) continue;
    for (let it = 0; it < NS && sk.some(Number.isNaN); it++) sk = sk.map((v, k) => Number.isNaN(v) ? [sk[(k + 1) % NS], sk[(k + NS - 1) % NS]].filter((u) => !Number.isNaN(u)).reduce((a, b, _, x) => a + b / x.length, 0) || NaN : v);
    for (let it = 0; it < 2; it++) sk = sk.map((v, k) => (sk[(k + NS - 1) % NS] + 2 * v + sk[(k + 1) % NS]) / 4);
    const skR = (th: number) => { const f = ((th / (2 * Math.PI) * NS) % NS + NS) % NS, k = Math.floor(f), u = f - k; return sk[k % NS] * (1 - u) + sk[(k + 1) % NS] * u; };
    for (let v = 0; v < n; v++) { const w = wagaRamienia(v, s); if (w <= 0) continue; const b = bieg(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (b.t > L * 0.7 || b.r < 1e-4) continue;
      if (w > 0.05) sztyw[v] = Math.max(sztyw[v], ssK(-0.5, 0.3, Math.cos(b.th)) * ssK(KROJ_REKAWA.sztywOd, KROJ_REKAWA.sztywDo, b.t));
      const f = Math.min(1, w / 0.6) * ssK(-0.5, 0.3, Math.cos(b.th)) * ssK(-0.07, -0.01, b.t), rc = skR(b.th) + KROJ_REKAWA.luz + KROJ_REKAWA.naramienny * ssK(0.11, 0.01, b.t); if (f <= 0) continue; if (b.t < 0.09) maska[v] = Math.max(maska[v], f * ssK(0.09, 0.06, b.t)); if (b.r <= rc) continue;
      const rn = b.r - (b.r - rc) * (1 - KROJ_REKAWA.zostaw) * f, k = rn / b.r - 1;
      for (let c = 0; c < 3; c++) P[v * 3 + c] += b.q[c] * k; maks = Math.max(maks, b.r - rn); zm++; }
  }
  return { maksMm: +(maks * 1000).toFixed(1), zmienione: zm, maska, sztyw };
}

/** Linia barku (m): od szyi (x0) do czaszy rękawa (x1) górny obrys koszulki nie wyżej niż cięciwa — Gra B N3/N10: bark opada
 *  płynnie od kołnierza do rękawa, bez „poduszki” (siatka z modelu: plateau barku 2–3 cm nad cięciwą). k — ile nadmiaru zdjąć,
 *  pas — grubość warstwy przy górnym obrysie, która schodzi w dół (niżej tkanina bez zmian). */
export const LINIA_BARKU = { x0: 0.1, x1: 0.34, k: 0.75, pas: 0.06 } as const;
/** 2.1.18 (koordynator: „barki napompowane, sylwetka szeroka i lalkowata”): obniżenie plateau barku do cięciwy szyja → rękaw. */
export function obnizBarki(P: Float32Array): { maksMm: number } {
  const n = P.length / 3, { x0, x1, k, pas } = LINIA_BARKU, NB = Math.round((x1 - x0) / 0.01) + 1, top = new Float32Array(NB).fill(-9);
  for (let v = 0; v < n; v++) { const ax = Math.abs(P[v * 3]); if (Math.abs(P[v * 3 + 2]) > 0.06 || ax < x0 - 0.005 || ax > x1 + 0.005) continue; const b = Math.round((ax - x0) / 0.01); top[b] = Math.max(top[b], P[v * 3 + 1]); }
  for (let b = 0; b < NB; b++) if (top[b] < -1) top[b] = b > 0 ? top[b - 1] : top[b + 1]; if (top.some((y) => y < -1)) return { maksMm: 0 };
  const sg = top.map((_, b) => (top[Math.max(0, b - 1)] + 2 * top[b] + top[Math.min(NB - 1, b + 1)]) / 4);
  const nad = sg.map((y, b) => Math.max(0, y - (sg[0] + (sg[NB - 1] - sg[0]) * b / (NB - 1))) * k);
  const pr = (ax: number, a: Float32Array) => { const f = Math.min(NB - 1, Math.max(0, (ax - x0) / 0.01)), b = Math.floor(f), u = f - b; return a[b] * (1 - u) + a[Math.min(NB - 1, b + 1)] * u; };
  let maks = 0;
  for (let v = 0; v < n; v++) { const ax = Math.abs(P[v * 3]); if (ax <= x0 || ax >= x1) continue; const d = pr(ax, nad), yt = pr(ax, sg); if (d <= 0) continue;
    const y = P[v * 3 + 1], f = ssK(yt - pas, yt - 0.01, y); if (f <= 0) continue; P[v * 3 + 1] = y - d * f; maks = Math.max(maks, d * f); }
  return { maksMm: +(maks * 1000).toFixed(1) };
}

/** Krzywa brzegu dekoltu (koszulkaHD.wyprostujDekolt): środek szyi z = cz (x = 0), wysokość i promień = Σ C[h]·cos(hφ), φ = atan2(|x|, z − cz). */
export interface KrzywaDekoltu { cz: number; y: number[]; r: number[] }
const kosSzereg = (C: number[], f: number) => C.reduce((s2, c, h) => s2 + c * Math.cos(h * f), 0);
/** Punkt krzywej dekoltu na półprostej z (cx, cz0) w kierunku (sin a, cos a): odległość od (cx, cz0) i wysokość. */
export function dekoltWKierunku(k: KrzywaDekoltu, cx: number, cz0: number, a: number): { s: number; y: number } {
  const dx = Math.sin(a), dz = Math.cos(a); let s2 = 0.07, f = 0;
  for (let it = 0; it < 12; it++) { const px = cx + dx * s2, pz = cz0 + dz * s2; f = Math.atan2(Math.abs(px), pz - k.cz); s2 += kosSzereg(k.r, f) - Math.hypot(px, pz - k.cz); }
  return { s: s2, y: kosSzereg(k.y, f) };
}
/** Dekolt koszulki pod ściągacz (m): odstęp brzegu siatki od skóry szyi w poziomie, harmoniczne szeregu (symetryczny, cos nφ),
 *  pierścienie wierzchołków za brzegiem, które idą za nim (wagi). */
export const DEKOLT = { odstep: 0.011, harm: 4, pierscienie: [0.7, 0.45, 0.22] } as const;
/** 2.1.18 (gracz: „kołnierzyk idealnie prosty i idealnie wycięty”): brzeg dekoltu siatki koszulki (pętla krawędzi brzegowych)
 *  ustawiony na GŁADKIEJ, SYMETRYCZNEJ krzywej (wysokość i promień wokół szyi — szereg cosinusów do 4. harmonicznej) w stałym
 *  odstępie od szyi. Siatka z modelu miała brzeg zygzakiem (±0,5 cm na bokach) i 1,4–2,6 cm od szyi na barkach i z tyłu, więc
 *  między ściągaczem a koszulką było „wypełnienie” z widocznym schodkowym szwem. Teraz szew ściągacza leży na równym brzegu. */
export function wyprostujDekolt(P: Float32Array, T: Uint32Array, skora: Float32Array, skoraN?: Float32Array, skoraT?: ArrayLike<number>): { maksMm: number; n: number; wypchniete: number; ponad?: number; krzywa?: KrzywaDekoltu } {
  const n = P.length / 3, id = new Int32Array(n), mp = new Map<string, number>();
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; const v = mp.get(k); id[i] = v ?? i; if (v === undefined) mp.set(k, i); }
  const kr = new Map<string, number>(), sas = new Map<number, Set<number>>();
  for (let t = 0; t < T.length; t += 3) for (let e = 0; e < 3; e++) { const a = id[T[t + e]], b = id[T[t + (e + 1) % 3]], k = a < b ? `${a},${b}` : `${b},${a}`; kr.set(k, (kr.get(k) ?? 0) + 1);
    (sas.get(a) ?? sas.set(a, new Set()).get(a)!).add(b); (sas.get(b) ?? sas.set(b, new Set()).get(b)!).add(a); }
  const brzeg = new Set<number>(); for (const [k, c] of kr) if (c === 1) for (const v of k.split(",").map(Number)) if (P[v * 3 + 1] > 1.5 && Math.abs(P[v * 3]) < 0.16) brzeg.add(v);
  if (brzeg.size < 24) return { maksMm: 0, n: 0, wypchniete: 0 };
  // środek szyi (x = 0, z — środek przekroju skóry szyi tuż nad dekoltem)
  let yMin = 9; for (const v of brzeg) yMin = Math.min(yMin, P[v * 3 + 1]);
  let zMin = 9, zMax = -9; for (let i = 0; i < skora.length / 3; i++) { const y = skora[i * 3 + 1]; if (Math.abs(y - (yMin + 0.045)) > 0.005 || Math.abs(skora[i * 3]) > 0.03) continue; zMin = Math.min(zMin, skora[i * 3 + 2]); zMax = Math.max(zMax, skora[i * 3 + 2]); }
  if (zMax < zMin) return { maksMm: 0, n: 0, wypchniete: 0 }; const cz = (zMin + zMax) / 2;
  const fi = (v: number) => Math.atan2(Math.abs(P[v * 3]), P[v * 3 + 2] - cz); // 0 = przód, π = tył (symetria |x|)
  // promień szyi w kierunku φ na wysokości brzegu + 1–2 cm (koszyki 10°)
  const NBK = 19, rSz = new Float32Array(NBK).fill(9);
  const yB = (f: number) => { let s2 = 0, w = 0; for (const v of brzeg) { const d = Math.abs(fi(v) - f); if (d < 0.2) { s2 += P[v * 3 + 1]; w++; } } return w ? s2 / w : yMin; };
  for (let k = 0; k < NBK; k++) { const f = k * Math.PI / (NBK - 1), y0 = yB(f) + 0.012;
    for (let i = 0; i < skora.length / 3; i++) { const y = skora[i * 3 + 1]; if (Math.abs(y - y0) > 0.006) continue; const x = Math.abs(skora[i * 3]), z = skora[i * 3 + 2] - cz; if (Math.abs(Math.atan2(x, z) - f) > 0.09) continue; rSz[k] = Math.min(rSz[k], Math.hypot(x, z)); } }
  for (let k = 0; k < NBK; k++) if (rSz[k] > 1) rSz[k] = rSz[Math.max(0, k - 1)] < 1 ? rSz[Math.max(0, k - 1)] : rSz[Math.min(NBK - 1, k + 1)];
  if (rSz.some((r) => r > 1)) return { maksMm: 0, n: 0, wypchniete: 0 };
  const rSzF = (f: number) => { const u = Math.min(NBK - 1, Math.max(0, f / Math.PI * (NBK - 1))), k = Math.floor(u), t = u - k; return rSz[k] * (1 - t) + rSz[Math.min(NBK - 1, k + 1)] * t; };
  // cel: przesunięcie do środka po powierzchni (kierunek od wnętrza siatki do brzegu), potem gładka krzywa (cos nφ)
  const B = [...brzeg], cel = B.map((v) => { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], f = fi(v), r = Math.hypot(p[0], p[2] - cz), rt = rSzF(f) + DEKOLT.odstep;
    const w = [...(sas.get(v) ?? [])].filter((u) => !brzeg.has(u)); let ux = 0, uy = 0, uz = 0; for (const u of w) { ux += p[0] - P[u * 3]; uy += p[1] - P[u * 3 + 1]; uz += p[2] - P[u * 3 + 2]; }
    const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const uh = Math.hypot(ux, uz);
    if (r <= rt || uh < 0.2) return { f, r, y: p[1] }; const sd = (r - rt) / uh; return { f, r: rt, y: p[1] - uy * sd }; });
  const H = DEKOLT.harm, dopasuj = (val: number[], fs: number[] = cel.map((c) => c.f)) => { const M = Array.from({ length: H + 1 }, () => new Float64Array(H + 2));
    fs.forEach((f0, i) => { const b = Array.from({ length: H + 1 }, (_, h) => Math.cos(h * f0)); for (let a = 0; a <= H; a++) { for (let q = 0; q <= H; q++) M[a][q] += b[a] * b[q]; M[a][H + 1] += b[a] * val[i]; } });
    for (let a = 0; a <= H; a++) M[a][a] += 1e-6 * fs.length;
    for (let c = 0; c <= H; c++) { for (let r = 0; r <= H; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= H + 1; j++) M[r][j] -= k * M[c][j]; } }
    const C = M.map((row, a) => row[H + 1] / row[a]); return Object.assign((f: number) => C.reduce((s2, c, h) => s2 + c * Math.cos(h * f), 0), { C }); };
  const rF = dopasuj(cel.map((c) => c.r));
  // wysokość: krzywa nigdy w skórze — w punkcie docelowym (x, z) najwyższa skóra w promieniu 4 mm do 1,5 cm nad krzywą (bark/czworoboczny; wyżej = ściana szyi) + 3 mm;
  // dopasowanie z ograniczeniem (5 przejść: punkty pod skórą podniesione do wymaganej wysokości, ponowne dopasowanie)
  const yF0 = dopasuj(cel.map((c) => c.y)), NG = 73, fG = Array.from({ length: NG }, (_, i) => (i / (NG - 1)) * Math.PI);
  // skóra próbkowana PO TRÓJKĄTACH (siatka 6×6) — gruba siatka barku: same wierzchołki omijały garb między nimi
  const pS: number[] = []; if (skoraT) { for (let t = 0; t < skoraT.length; t += 3) { const a = skoraT[t] * 3, b = skoraT[t + 1] * 3, c = skoraT[t + 2] * 3;
      if (Math.max(skora[a + 1], skora[b + 1], skora[c + 1]) < 1.5 || Math.min(Math.abs(skora[a]), Math.abs(skora[b]), Math.abs(skora[c])) > 0.17) continue;
      for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, w = 1 - u - v; pS.push(Math.abs(skora[a] * u + skora[b] * v + skora[c] * w), skora[a + 1] * u + skora[b + 1] * v + skora[c + 1] * w, skora[a + 2] * u + skora[b + 2] * v + skora[c + 2] * w - cz); } } }
  else for (let i = 0; i < skora.length / 3; i++) pS.push(Math.abs(skora[i * 3]), skora[i * 3 + 1], skora[i * 3 + 2] - cz);
  const wym = fG.map((f) => { const r = rF(f), x = Math.sin(f) * r, z = Math.cos(f) * r, y0 = yF0(f); let h = -9;
    for (let i = 0; i < pS.length; i += 3) { const sy = pS[i + 1]; if (sy < y0 - 0.03 || sy > y0 + 0.015) continue; if (Math.hypot(pS[i] - x, pS[i + 2] - z) < 0.004) h = Math.max(h, sy); }
    return h + 0.003; });
  const fA = [...cel.map((c) => c.f), ...fG], yC = [...cel.map((c) => c.y), ...fG.map((f, i) => Math.max(yF0(f), wym[i]))]; let yF = dopasuj(yC, fA);
  for (let it = 0; it < 8; it++) { let zm = false; fG.forEach((f, i) => { const d = wym[i] - yF(f); if (d > 0.0002) { yC[cel.length + i] += d * 1.5; zm = true; } }); if (!zm) break; yF = dopasuj(yC, fA); }
  const dP = new Map<number, [number, number, number]>(); let maks = 0;
  B.forEach((v, i) => { const f = cel[i].f, r = rF(f), sx = Math.sign(P[v * 3]) || 1, nx = sx * Math.sin(f) * r, nz = cz + Math.cos(f) * r, ny = yF(f);
    const d: [number, number, number] = [nx - P[v * 3], ny - P[v * 3 + 1], nz - P[v * 3 + 2]]; dP.set(v, d); maks = Math.max(maks, Math.hypot(...d)); });
  // pierścienie za brzegiem idą za nim (bez rozciągniętych trójkątów); każdy bierze średnią przesunięć sąsiadów z poprzedniego pierścienia
  let front = new Set(B); const odw = new Set(B);
  for (const wg of DEKOLT.pierscienie) { const nast = new Set<number>(); for (const v of front) for (const u of sas.get(v) ?? []) if (!odw.has(u)) nast.add(u);
    for (const u of nast) { let s0 = 0, s1 = 0, s2 = 0, c = 0; for (const v of sas.get(u) ?? []) if (front.has(v)) { const d = dP.get(v)!; const k = brzeg.has(v) ? 1 : 1 / DEKOLT.pierscienie[Math.max(0, DEKOLT.pierscienie.indexOf(wg) - 1)]; s0 += d[0] * k; s1 += d[1] * k; s2 += d[2] * k; c++; }
      if (c) dP.set(u, [s0 / c * wg, s1 / c * wg, s2 / c * wg]); odw.add(u); }
    front = nast; }
  // nic z siatki koszulki ponad krzywą dekoltu przy szyi (podwójna warstwa/taśma karku z modelu przebijała ściągacz „klockiem”)
  let ponad = 0; for (let v = 0; v < n; v++) { if (id[v] !== v) continue; const d = dP.get(v) ?? [0, 0, 0], x = Math.abs(P[v * 3] + d[0]), y = P[v * 3 + 1] + d[1], z = P[v * 3 + 2] + d[2]; if (y < 1.5 || x > 0.16 || brzeg.has(v)) continue;
    const f = Math.atan2(x, z - cz), yk = yF(f) - 0.001; if (y > yk && Math.hypot(x, z - cz) < rF(f) + 0.02) { d[1] += yk - y; dP.set(v, d); ponad++; } }
  // skóra pod przesuniętą tkaniną (podstawa szyi, barki): tkanina nigdy pod skórą — co najmniej 2,5 mm nad nią wzdłuż normalnej skóry
  let wyp = 0;
  if (skoraN) { const C = 0.015, ks = new Map<string, number[]>(); for (let i = 0; i < skora.length / 3; i++) { if (skora[i * 3 + 1] < yMin - 0.08) continue; const k = `${Math.floor(skora[i * 3] / C)},${Math.floor(skora[i * 3 + 1] / C)},${Math.floor(skora[i * 3 + 2] / C)}`; (ks.get(k) ?? ks.set(k, []).get(k)!).push(i); }
    for (const [v, d] of dP) { const x = P[v * 3] + d[0], y = P[v * 3 + 1] + d[1], z = P[v * 3 + 2] + d[2]; let bd = 9, bi = -1; const cx = Math.floor(x / C), cy = Math.floor(y / C), cz2 = Math.floor(z / C);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of ks.get(`${cx + a},${cy + b},${cz2 + c}`) ?? []) { const q = (skora[i * 3] - x) ** 2 + (skora[i * 3 + 1] - y) ** 2 + (skora[i * 3 + 2] - z) ** 2; if (q < bd) { bd = q; bi = i; } }
      if (bi < 0) continue; const h = (x - skora[bi * 3]) * skoraN[bi * 3] + (y - skora[bi * 3 + 1]) * skoraN[bi * 3 + 1] + (z - skora[bi * 3 + 2]) * skoraN[bi * 3 + 2];
      if (h < 0.0025) { const k = 0.0025 - h; d[0] += skoraN[bi * 3] * k; d[1] += skoraN[bi * 3 + 1] * k; d[2] += skoraN[bi * 3 + 2] * k; wyp++; } } }
  for (let i = 0; i < n; i++) { const d = dP.get(id[i]); if (d) { P[i * 3] += d[0]; P[i * 3 + 1] += d[1]; P[i * 3 + 2] += d[2]; } }
  return { ponad, maksMm: +(maks * 1000).toFixed(1), n: B.length, wypchniete: wyp, krzywa: { cz, y: yF.C, r: rF.C } };
}
/** wyprostujDekolt w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function wyprostujDekoltKroki(P: Float32Array, T: Uint32Array, skora: Float32Array, skoraN?: Float32Array, skoraT?: ArrayLike<number>): Promise<{ maksMm: number; n: number; wypchniete: number; ponad?: number; krzywa?: KrzywaDekoltu }> {
  const n = P.length / 3, id = new Int32Array(n), mp = new Map<string, number>();
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL60_)) await oddechKroku();  const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; if (poraP(kL58_)) await oddechKroku(); const v = mp.get(k); id[i] = v ?? i; if (poraP(kL59_)) await oddechKroku(); if (v === undefined) mp.set(k, i); }
  if (pora()) await oddechKroku(); const kr = new Map<string, number>(), sas = new Map<number, Set<number>>();
  if (pora()) await oddechKroku(); for (let t = 0; t < T.length; t += 3) { if (poraP(kL64_)) await oddechKroku(); for (let e = 0; e < 3; e++) { const a = id[T[t + e]], b = id[T[t + (e + 1) % 3]], k = a < b ? `${a},${b}` : `${b},${a}`; if (poraP(kL61_)) await oddechKroku(); kr.set(k, (kr.get(k) ?? 0) + 1);
    if (poraP(kL62_)) await oddechKroku(); (sas.get(a) ?? sas.set(a, new Set()).get(a)!).add(b); if (poraP(kL63_)) await oddechKroku(); (sas.get(b) ?? sas.set(b, new Set()).get(b)!).add(a); } }
  if (pora()) await oddechKroku(); const brzeg = new Set<number>(); if (pora()) await oddechKroku(); for (const [k, c] of kr) { if (poraP(kL65_)) await oddechKroku(); if (c === 1) for (const v of k.split(",").map(Number)) if (P[v * 3 + 1] > 1.5 && Math.abs(P[v * 3]) < 0.16) brzeg.add(v); }
  if (pora()) await oddechKroku(); if (brzeg.size < 24) return { maksMm: 0, n: 0, wypchniete: 0 };
  // środek szyi (x = 0, z — środek przekroju skóry szyi tuż nad dekoltem)
  if (pora()) await oddechKroku(); let yMin = 9; if (pora()) await oddechKroku(); for (const v of brzeg) { if (poraP(kL66_)) await oddechKroku(); yMin = Math.min(yMin, P[v * 3 + 1]); }
  if (pora()) await oddechKroku(); let zMin = 9, zMax = -9; if (pora()) await oddechKroku(); for (let i = 0; i < skora.length / 3; i++) { if (poraP(kL70_)) await oddechKroku();  const y = skora[i * 3 + 1]; if (poraP(kL67_)) await oddechKroku(); if (Math.abs(y - (yMin + 0.045)) > 0.005 || Math.abs(skora[i * 3]) > 0.03) continue; if (poraP(kL68_)) await oddechKroku(); zMin = Math.min(zMin, skora[i * 3 + 2]); if (poraP(kL69_)) await oddechKroku(); zMax = Math.max(zMax, skora[i * 3 + 2]); }
  if (pora()) await oddechKroku(); if (zMax < zMin) return { maksMm: 0, n: 0, wypchniete: 0 }; if (pora()) await oddechKroku(); const cz = (zMin + zMax) / 2;
  if (pora()) await oddechKroku(); const fi = (v: number) => Math.atan2(Math.abs(P[v * 3]), P[v * 3 + 2] - cz); // 0 = przód, π = tył (symetria |x|)
  // promień szyi w kierunku φ na wysokości brzegu + 1–2 cm (koszyki 10°)
  if (pora()) await oddechKroku(); const NBK = 19, rSz = new Float32Array(NBK).fill(9);
  if (pora()) await oddechKroku(); const yB = (f: number) => { let s2 = 0, w = 0; for (const v of brzeg) { const d = Math.abs(fi(v) - f); if (d < 0.2) { s2 += P[v * 3 + 1]; w++; } } return w ? s2 / w : yMin; };
  if (pora()) await oddechKroku(); for (let k = 0; k < NBK; k++) { if (poraP(kL76_)) await oddechKroku();  const f = k * Math.PI / (NBK - 1), y0 = yB(f) + 0.012;
    if (poraP(kL75_)) await oddechKroku(); for (let i = 0; i < skora.length / 3; i++) { const y = skora[i * 3 + 1]; if (poraP(kL71_)) await oddechKroku(); if (Math.abs(y - y0) > 0.006) continue; if (poraP(kL72_)) await oddechKroku(); const x = Math.abs(skora[i * 3]), z = skora[i * 3 + 2] - cz; if (poraP(kL73_)) await oddechKroku(); if (Math.abs(Math.atan2(x, z) - f) > 0.09) continue; if (poraP(kL74_)) await oddechKroku(); rSz[k] = Math.min(rSz[k], Math.hypot(x, z)); } }
  if (pora()) await oddechKroku(); for (let k = 0; k < NBK; k++) { if (poraP(kL77_)) await oddechKroku(); if (rSz[k] > 1) rSz[k] = rSz[Math.max(0, k - 1)] < 1 ? rSz[Math.max(0, k - 1)] : rSz[Math.min(NBK - 1, k + 1)]; }
  if (pora()) await oddechKroku(); if (rSz.some((r) => r > 1)) return { maksMm: 0, n: 0, wypchniete: 0 };
  if (pora()) await oddechKroku(); const rSzF = (f: number) => { const u = Math.min(NBK - 1, Math.max(0, f / Math.PI * (NBK - 1))), k = Math.floor(u), t = u - k; return rSz[k] * (1 - t) + rSz[Math.min(NBK - 1, k + 1)] * t; };
  // cel: przesunięcie do środka po powierzchni (kierunek od wnętrza siatki do brzegu), potem gładka krzywa (cos nφ)
  if (pora()) await oddechKroku(); const B = [...brzeg], cel = (await mapaPo(B, (v) => { const p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], f = fi(v), r = Math.hypot(p[0], p[2] - cz), rt = rSzF(f) + DEKOLT.odstep;
    const w = [...(sas.get(v) ?? [])].filter((u) => !brzeg.has(u)); let ux = 0, uy = 0, uz = 0; for (const u of w) { ux += p[0] - P[u * 3]; uy += p[1] - P[u * 3 + 1]; uz += p[2] - P[u * 3 + 2]; }
    const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; const uh = Math.hypot(ux, uz);
    if (r <= rt || uh < 0.2) return { f, r, y: p[1] }; const sd = (r - rt) / uh; return { f, r: rt, y: p[1] - uy * sd }; }));
  if (pora()) await oddechKroku(); const H = DEKOLT.harm, dopasuj = (val: number[], fs: number[] = cel.map((c) => c.f)) => { const M = Array.from({ length: H + 1 }, () => new Float64Array(H + 2));
    fs.forEach((f0, i) => { const b = Array.from({ length: H + 1 }, (_, h) => Math.cos(h * f0)); for (let a = 0; a <= H; a++) { for (let q = 0; q <= H; q++) M[a][q] += b[a] * b[q]; M[a][H + 1] += b[a] * val[i]; } });
    for (let a = 0; a <= H; a++) M[a][a] += 1e-6 * fs.length;
    for (let c = 0; c <= H; c++) { for (let r = 0; r <= H; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= H + 1; j++) M[r][j] -= k * M[c][j]; } }
    const C = M.map((row, a) => row[H + 1] / row[a]); return Object.assign((f: number) => C.reduce((s2, c, h) => s2 + c * Math.cos(h * f), 0), { C }); };
  if (pora()) await oddechKroku(); const rF = dopasuj(cel.map((c) => c.r));
  // wysokość: krzywa nigdy w skórze — w punkcie docelowym (x, z) najwyższa skóra w promieniu 4 mm do 1,5 cm nad krzywą (bark/czworoboczny; wyżej = ściana szyi) + 3 mm;
  // dopasowanie z ograniczeniem (5 przejść: punkty pod skórą podniesione do wymaganej wysokości, ponowne dopasowanie)
  if (pora()) await oddechKroku(); const yF0 = dopasuj(cel.map((c) => c.y)), NG = 73, fG = Array.from({ length: NG }, (_, i) => (i / (NG - 1)) * Math.PI);
  // skóra próbkowana PO TRÓJKĄTACH (siatka 6×6) — gruba siatka barku: same wierzchołki omijały garb między nimi
  if (pora()) await oddechKroku(); const pS: number[] = []; if (pora()) await oddechKroku(); if (skoraT) { if (pora()) await oddechKroku(); for (let t = 0; t < skoraT.length; t += 3) { if (poraP(kL80_)) await oddechKroku();  const a = skoraT[t] * 3, b = skoraT[t + 1] * 3, c = skoraT[t + 2] * 3;
      if (poraP(kL78_)) await oddechKroku(); if (Math.max(skora[a + 1], skora[b + 1], skora[c + 1]) < 1.5 || Math.min(Math.abs(skora[a]), Math.abs(skora[b]), Math.abs(skora[c])) > 0.17) continue;
      if (poraP(kL79_)) await oddechKroku(); for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) { const u = i / 6, v = j / 6, w = 1 - u - v; pS.push(Math.abs(skora[a] * u + skora[b] * v + skora[c] * w), skora[a + 1] * u + skora[b + 1] * v + skora[c + 1] * w, skora[a + 2] * u + skora[b + 2] * v + skora[c + 2] * w - cz); } } }
  else for (let i = 0; i < skora.length / 3; i++) { if (poraP(kL81_)) await oddechKroku(); pS.push(Math.abs(skora[i * 3]), skora[i * 3 + 1], skora[i * 3 + 2] - cz); }
  if (pora()) await oddechKroku(); const wym = (await mapaPo(fG, (f) => { const r = rF(f), x = Math.sin(f) * r, z = Math.cos(f) * r, y0 = yF0(f); let h = -9;
    for (let i = 0; i < pS.length; i += 3) { const sy = pS[i + 1]; if (sy < y0 - 0.03 || sy > y0 + 0.015) continue; if (Math.hypot(pS[i] - x, pS[i + 2] - z) < 0.004) h = Math.max(h, sy); }
    return h + 0.003; }));
  if (pora()) await oddechKroku(); const fA = [...cel.map((c) => c.f), ...fG], yC = [...cel.map((c) => c.y), ...fG.map((f, i) => Math.max(yF0(f), wym[i]))]; if (pora()) await oddechKroku(); let yF = dopasuj(yC, fA);
  if (pora()) await oddechKroku(); for (let it = 0; it < 8; it++) { let zm = false; if (poraP(kL83_)) await oddechKroku(); (await petlaPo(fG, (f, i) => { const d = wym[i] - yF(f); if (d > 0.0002) { yC[cel.length + i] += d * 1.5; zm = true; } }, kL82_)); if (!zm) break; if (poraP(kL84_)) await oddechKroku(); yF = dopasuj(yC, fA); }
  if (pora()) await oddechKroku(); const dP = new Map<number, [number, number, number]>(); if (pora()) await oddechKroku(); let maks = 0;
  if (pora()) await oddechKroku(); (await petlaPo(B, (v, i) => { const f = cel[i].f, r = rF(f), sx = Math.sign(P[v * 3]) || 1, nx = sx * Math.sin(f) * r, nz = cz + Math.cos(f) * r, ny = yF(f);
    const d: [number, number, number] = [nx - P[v * 3], ny - P[v * 3 + 1], nz - P[v * 3 + 2]]; dP.set(v, d); maks = Math.max(maks, Math.hypot(...d)); }, kL85_));
  // pierścienie za brzegiem idą za nim (bez rozciągniętych trójkątów); każdy bierze średnią przesunięć sąsiadów z poprzedniego pierścienia
  if (pora()) await oddechKroku(); let front = new Set(B); if (pora()) await oddechKroku(); const odw = new Set(B);
  if (pora()) await oddechKroku(); for (const wg of DEKOLT.pierscienie) { if (poraP(kL93_)) await oddechKroku();  const nast = new Set<number>(); if (poraP(kL87_)) await oddechKroku(); for (const v of front) { if (poraP(kL86_)) await oddechKroku(); for (const u of sas.get(v) ?? []) if (!odw.has(u)) nast.add(u); }
    if (poraP(kL92_)) await oddechKroku(); for (const u of nast) { if (poraP(kL91_)) await oddechKroku();  let s0 = 0, s1 = 0, s2 = 0, c = 0; if (poraP(kL88_)) await oddechKroku(); for (const v of sas.get(u) ?? []) if (front.has(v)) { const d = dP.get(v)!; const k = brzeg.has(v) ? 1 : 1 / DEKOLT.pierscienie[Math.max(0, DEKOLT.pierscienie.indexOf(wg) - 1)]; s0 += d[0] * k; s1 += d[1] * k; s2 += d[2] * k; c++; }
      if (poraP(kL89_)) await oddechKroku(); if (c) dP.set(u, [s0 / c * wg, s1 / c * wg, s2 / c * wg]); if (poraP(kL90_)) await oddechKroku(); odw.add(u); }
    front = nast; }
  // nic z siatki koszulki ponad krzywą dekoltu przy szyi (podwójna warstwa/taśma karku z modelu przebijała ściągacz „klockiem”)
  if (pora()) await oddechKroku(); let ponad = 0; if (pora()) await oddechKroku(); for (let v = 0; v < n; v++) { if (poraP(kL99_)) await oddechKroku();  if (id[v] !== v) continue; if (poraP(kL94_)) await oddechKroku(); const d = dP.get(v) ?? [0, 0, 0], x = Math.abs(P[v * 3] + d[0]), y = P[v * 3 + 1] + d[1], z = P[v * 3 + 2] + d[2]; if (poraP(kL95_)) await oddechKroku(); if (y < 1.5 || x > 0.16 || brzeg.has(v)) continue;
    if (poraP(kL96_)) await oddechKroku(); const f = Math.atan2(x, z - cz), yk = yF(f) - 0.001; if (poraP(kL98_)) await oddechKroku(); if (y > yk && Math.hypot(x, z - cz) < rF(f) + 0.02) { d[1] += yk - y; if (poraP(kL97_)) await oddechKroku(); dP.set(v, d); ponad++; } }
  // skóra pod przesuniętą tkaniną (podstawa szyi, barki): tkanina nigdy pod skórą — co najmniej 2,5 mm nad nią wzdłuż normalnej skóry
  if (pora()) await oddechKroku(); let wyp = 0;
  if (pora()) await oddechKroku(); if (skoraN) { if (pora()) await oddechKroku(); const C = 0.015, ks = new Map<string, number[]>(); if (pora()) await oddechKroku(); for (let i = 0; i < skora.length / 3; i++) { if (poraP(kL102_)) await oddechKroku();  if (skora[i * 3 + 1] < yMin - 0.08) continue; if (poraP(kL100_)) await oddechKroku(); const k = `${Math.floor(skora[i * 3] / C)},${Math.floor(skora[i * 3 + 1] / C)},${Math.floor(skora[i * 3 + 2] / C)}`; if (poraP(kL101_)) await oddechKroku(); (ks.get(k) ?? ks.set(k, []).get(k)!).push(i); }
    if (pora()) await oddechKroku(); for (const [v, d] of dP) { if (poraP(kL105_)) await oddechKroku();  const x = P[v * 3] + d[0], y = P[v * 3 + 1] + d[1], z = P[v * 3 + 2] + d[2]; let bd = 9, bi = -1; if (poraP(kL103_)) await oddechKroku(); const cx = Math.floor(x / C), cy = Math.floor(y / C), cz2 = Math.floor(z / C);
      if (poraP(kL104_)) await oddechKroku(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const i of ks.get(`${cx + a},${cy + b},${cz2 + c}`) ?? []) { const q = (skora[i * 3] - x) ** 2 + (skora[i * 3 + 1] - y) ** 2 + (skora[i * 3 + 2] - z) ** 2; if (q < bd) { bd = q; bi = i; } }
      if (bi < 0) continue; const h = (x - skora[bi * 3]) * skoraN[bi * 3] + (y - skora[bi * 3 + 1]) * skoraN[bi * 3 + 1] + (z - skora[bi * 3 + 2]) * skoraN[bi * 3 + 2];
      if (h < 0.0025) { const k = 0.0025 - h; d[0] += skoraN[bi * 3] * k; d[1] += skoraN[bi * 3 + 1] * k; d[2] += skoraN[bi * 3 + 2] * k; wyp++; } } }
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL106_)) await oddechKroku();  const d = dP.get(id[i]); if (d) { P[i * 3] += d[0]; P[i * 3 + 1] += d[1]; P[i * 3 + 2] += d[2]; } }
  if (pora()) await oddechKroku(); return { ponad, maksMm: +(maks * 1000).toFixed(1), n: B.length, wypchniete: wyp, krzywa: { cz, y: yF.C, r: rF.C } };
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
  { // rękawy przy ramieniu (siatka bazowa — wszystkie LOD i wersja HD z niej): skóra ramienia = część „Przedramie” (pod rękawem jej nie ma)
    let pr: THREE.SkinnedMesh | undefined; scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isMesh && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Przedramie") pr ??= m; });
    const bi = (nm: string) => ko!.skeleton.bones.findIndex((b) => b.name === nm), poz = (i: number): [number, number, number] => { const v = new THREE.Vector3().setFromMatrixPosition(ko!.skeleton.boneInverses[i].clone().invert()); return [v.x, v.y, v.z]; };
    const kosci = (["l", "r"] as const).map((st) => [bi(`upperarm_${st}`), bi(`lowerarm_${st}`)]);
    if (pr && kosci.every(([a, b]) => a >= 0 && b >= 0)) {
      const pp = pr.geometry.getAttribute("position"), SR = new Float32Array(pp.count * 3); for (let i = 0; i < pp.count; i++) { SR[i * 3] = pp.getX(i); SR[i * 3 + 1] = pp.getY(i); SR[i * 3 + 2] = pp.getZ(i); }
      const ki = g.getAttribute("skinIndex"), kw = g.getAttribute("skinWeight");
      const wynR = dopasujRekawy(P, (v, st) => { let w = 0; for (let c = 0; c < 4; c++) { const b = ki.getComponent(v, c); if (b === kosci[st][0] || b === kosci[st][1]) w += kw.getComponent(v, c); } return w; },
        [{ O: poz(kosci[0][0]), E: poz(kosci[0][1]) }, { O: poz(kosci[1][0]), E: poz(kosci[1][1]) }], SR);
      g.userData.rekawy2118 = { maksMm: wynR.maksMm, zmienione: wynR.zmienione, bark: obnizBarki(P) };
      // czasza rękawa idzie z ramieniem (waga kości ramiennej → 1 od barku w dół): w pozie z opuszczonymi rękami (bind modelu = poza A)
      // mieszane wagi barku zostawiały górę rękawa w miejscu ramienia z pozy A — „bańka” nad stawem; pacha bez zmian
      for (let v = 0; v < ki.count; v++) { const sz = wynR.sztyw[v]; if (sz <= 0) continue; let cU = -1;
        for (let c = 0; c < 4; c++) { const b = ki.getComponent(v, c); if (b === kosci[0][0] || b === kosci[1][0]) cU = c; } if (cU < 0) continue;
        const wu = kw.getComponent(v, cU), wn = wu + (1 - wu) * sz, k = wu < 1 ? (1 - wn) / (1 - wu) : 0;
        for (let c = 0; c < 4; c++) kw.setComponent(v, c, c === cU ? wn : kw.getComponent(v, c) * k); }
      kw.needsUpdate = true;
      // morfy budowy (mięśnie, tusza) na barku i rękawie słabiej: tkanina leży na naramiennym, nie odwzorowuje jego objętości
      // (pod rękawem nie ma skóry — bez ryzyka przenikania; przy brzegu, nad skórą ramienia, morfy pełne)
      const dict = ko!.morphTargetDictionary ?? {}, ma = g.morphAttributes.position ?? [];
      for (const nm of ["c_miesnie", "tusza"]) { const a = ma[dict[nm]] as THREE.BufferAttribute | undefined; if (!a) continue;
        for (let v = 0; v < a.count; v++) if (wynR.maska[v] > 0) { const k = 1 - KROJ_REKAWA.morfy * wynR.maska[v]; a.setXYZ(v, a.getX(v) * k, a.getY(v) * k, a.getZ(v) * k); } a.needsUpdate = true; }
    }
  }
  const T = Uint32Array.from({ length: ix.count }, (_, i) => ix.getX(i));
  g.userData.wygladzenie2118 = wygladzKoszulke(P, T, { P: SP, N: SN });
  let cialo4k = false; scena.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Przedramie") cialo4k = true; });
  if (cialo4k) g.userData.dekolt2118 = wyprostujDekolt(P, T, SP, SN, sk.geometry.getIndex()?.array); // tylko ciało 4K (sesja 5): stary model ma szeroki dekolt MakeHuman — tam kołnierz z wypełnieniem jak dotąd
  if (cialo4k) try { rownyDekolt(P, T, { P: SP, N: SN }, Object.entries(ko.morphTargetDictionary ?? {}).filter(([k]) => /^(c_|kobieta|tusza|stary|afryka|azja|szyja)/.test(k)).map(([, i]) => g.morphAttributes.position?.[i])); } catch { /* uskok przy dekolcie jak dotąd */ }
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
  (g.userData.hdGeo as THREE.BufferGeometry).userData.dekolt2118 = g.userData.dekolt2118; (g.userData.hdGeo as THREE.BufferGeometry).userData.udaOddane = g.userData.udaOddane; /* wagi ud dla kurtek: odziez4k.wagiUd */ // kołnierz 3D czyta krzywą dekoltu z siatki, na której stoi
}
/** przygotujKoszulke w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function przygotujKoszulkeKroki(scena: THREE.Object3D): Promise<void> {
  let ko: THREE.SkinnedMesh | undefined, sk: THREE.SkinnedMesh | undefined;
  if (pora()) await oddechKroku(); scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isMesh) return; const nm = (Array.isArray(m.material) ? m.material[0] : m.material)?.name; if (nm === "Koszulka") ko ??= m; if (nm === "Skora") sk ??= m; });
  if (pora()) await oddechKroku(); if (!ko || !sk || ko.geometry.userData.wygladzona2118) return;
  if (pora()) await oddechKroku(); const g = ko.geometry, pa = g.getAttribute("position") as THREE.BufferAttribute, ix = g.getIndex(); if (pora()) await oddechKroku(); if (!ix) return;
  if (pora()) await oddechKroku(); const P = new Float32Array(pa.count * 3); if (pora()) await oddechKroku(); for (let i = 0; i < pa.count; i++) { if (poraP(kL2_)) await oddechKroku();  P[i * 3] = pa.getX(i); if (poraP(kL0_)) await oddechKroku(); P[i * 3 + 1] = pa.getY(i); if (poraP(kL1_)) await oddechKroku(); P[i * 3 + 2] = pa.getZ(i); }
  if (pora()) await oddechKroku(); const sp = sk.geometry.getAttribute("position"), sn = sk.geometry.getAttribute("normal");
  if (pora()) await oddechKroku(); const SP = new Float32Array(sp.count * 3), SN = new Float32Array(sp.count * 3); if (pora()) await oddechKroku(); for (let i = 0; i < sp.count; i++) { if (poraP(kL8_)) await oddechKroku();  SP[i * 3] = sp.getX(i); if (poraP(kL3_)) await oddechKroku(); SP[i * 3 + 1] = sp.getY(i); if (poraP(kL4_)) await oddechKroku(); SP[i * 3 + 2] = sp.getZ(i); if (poraP(kL5_)) await oddechKroku(); SN[i * 3] = sn.getX(i); if (poraP(kL6_)) await oddechKroku(); SN[i * 3 + 1] = sn.getY(i); if (poraP(kL7_)) await oddechKroku(); SN[i * 3 + 2] = sn.getZ(i); }
  if (pora()) await oddechKroku(); const P0 = Float32Array.from(P);
  if (pora()) await oddechKroku(); { // rękawy przy ramieniu (siatka bazowa — wszystkie LOD i wersja HD z niej): skóra ramienia = część „Przedramie” (pod rękawem jej nie ma)
    if (pora()) await oddechKroku(); let pr: THREE.SkinnedMesh | undefined; if (pora()) await oddechKroku(); scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isMesh && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Przedramie") pr ??= m; });
    if (pora()) await oddechKroku(); const bi = (nm: string) => ko!.skeleton.bones.findIndex((b) => b.name === nm), poz = (i: number): [number, number, number] => { const v = new THREE.Vector3().setFromMatrixPosition(ko!.skeleton.boneInverses[i].clone().invert()); return [v.x, v.y, v.z]; };
    if (pora()) await oddechKroku(); const kosci = (["l", "r"] as const).map((st) => [bi(`upperarm_${st}`), bi(`lowerarm_${st}`)]);
    if (pora()) await oddechKroku(); if (pr && kosci.every(([a, b]) => a >= 0 && b >= 0)) {
      if (pora()) await oddechKroku(); const pp = pr.geometry.getAttribute("position"), SR = new Float32Array(pp.count * 3); if (pora()) await oddechKroku(); for (let i = 0; i < pp.count; i++) { if (poraP(kL11_)) await oddechKroku();  SR[i * 3] = pp.getX(i); if (poraP(kL9_)) await oddechKroku(); SR[i * 3 + 1] = pp.getY(i); if (poraP(kL10_)) await oddechKroku(); SR[i * 3 + 2] = pp.getZ(i); }
      if (pora()) await oddechKroku(); const ki = g.getAttribute("skinIndex"), kw = g.getAttribute("skinWeight");
      if (pora()) await oddechKroku(); const wynR = dopasujRekawy(P, (v, st) => { let w = 0; for (let c = 0; c < 4; c++) { const b = ki.getComponent(v, c); if (b === kosci[st][0] || b === kosci[st][1]) w += kw.getComponent(v, c); } return w; },
        [{ O: poz(kosci[0][0]), E: poz(kosci[0][1]) }, { O: poz(kosci[1][0]), E: poz(kosci[1][1]) }], SR);
      if (pora()) await oddechKroku(); g.userData.rekawy2118 = { maksMm: wynR.maksMm, zmienione: wynR.zmienione, bark: obnizBarki(P) };
      // czasza rękawa idzie z ramieniem (waga kości ramiennej → 1 od barku w dół): w pozie z opuszczonymi rękami (bind modelu = poza A)
      // mieszane wagi barku zostawiały górę rękawa w miejscu ramienia z pozy A — „bańka” nad stawem; pacha bez zmian
      if (pora()) await oddechKroku(); for (let v = 0; v < ki.count; v++) { if (poraP(kL15_)) await oddechKroku();  const sz = wynR.sztyw[v]; if (sz <= 0) continue; let cU = -1;
        if (poraP(kL12_)) await oddechKroku(); for (let c = 0; c < 4; c++) { const b = ki.getComponent(v, c); if (b === kosci[0][0] || b === kosci[1][0]) cU = c; } if (cU < 0) continue;
        if (poraP(kL13_)) await oddechKroku(); const wu = kw.getComponent(v, cU), wn = wu + (1 - wu) * sz, k = wu < 1 ? (1 - wn) / (1 - wu) : 0;
        if (poraP(kL14_)) await oddechKroku(); for (let c = 0; c < 4; c++) kw.setComponent(v, c, c === cU ? wn : kw.getComponent(v, c) * k); }
      if (pora()) await oddechKroku(); kw.needsUpdate = true;
      // morfy budowy (mięśnie, tusza) na barku i rękawie słabiej: tkanina leży na naramiennym, nie odwzorowuje jego objętości
      // (pod rękawem nie ma skóry — bez ryzyka przenikania; przy brzegu, nad skórą ramienia, morfy pełne)
      if (pora()) await oddechKroku(); const dict = ko!.morphTargetDictionary ?? {}, ma = g.morphAttributes.position ?? [];
      if (pora()) await oddechKroku(); for (const nm of ["c_miesnie", "tusza"]) { if (poraP(kL18_)) await oddechKroku();  const a = ma[dict[nm]] as THREE.BufferAttribute | undefined; if (!a) continue;
        if (poraP(kL17_)) await oddechKroku(); for (let v = 0; v < a.count; v++) if (wynR.maska[v] > 0) { const k = 1 - KROJ_REKAWA.morfy * wynR.maska[v]; if (poraP(kL16_)) await oddechKroku(); a.setXYZ(v, a.getX(v) * k, a.getY(v) * k, a.getZ(v) * k); } a.needsUpdate = true; }
    }
  }
  if (pora()) await oddechKroku(); const T = Uint32Array.from({ length: ix.count }, (_, i) => ix.getX(i));
  if (pora()) await oddechKroku(); g.userData.wygladzenie2118 = (await wygladzKoszulkeKroki(P, T, { P: SP, N: SN }));
  if (pora()) await oddechKroku(); let cialo4k = false; if (pora()) await oddechKroku(); scena.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh && (Array.isArray(m.material) ? m.material[0] : m.material)?.name === "Przedramie") cialo4k = true; });
  if (pora()) await oddechKroku(); if (cialo4k) g.userData.dekolt2118 = (await wyprostujDekoltKroki(P, T, SP, SN, sk.geometry.getIndex()?.array)); // tylko ciało 4K (sesja 5): stary model ma szeroki dekolt MakeHuman — tam kołnierz z wypełnieniem jak dotąd
  if (pora()) await oddechKroku(); if (cialo4k) try { if (pora()) await oddechKroku(); rownyDekolt(P, T, { P: SP, N: SN }, Object.entries(ko.morphTargetDictionary ?? {}).filter(([k]) => /^(c_|kobieta|tusza|stary|afryka|azja|szyja)/.test(k)).map(([, i]) => g.morphAttributes.position?.[i])); } catch { /* uskok przy dekolcie jak dotąd */ }
  if (pora()) await oddechKroku(); for (let i = 0; i < pa.count; i++) { if (poraP(kL19_)) await oddechKroku(); pa.setXYZ(i, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); }
  // wagi skóry w indeksach szkieletu koszulki (szwy kości przy podziale)
  if (pora()) await oddechKroku(); const ksi = sk.geometry.getAttribute("skinIndex"), ksw = sk.geometry.getAttribute("skinWeight");
  if (pora()) await oddechKroku(); const mapa = sk.skeleton.bones.map((b) => ko!.skeleton.bones.indexOf(b));
  if (pora()) await oddechKroku(); const SJ = new Float32Array(sp.count * 4), SW = new Float32Array(sp.count * 4);
  if (pora()) await oddechKroku(); for (let i = 0; i < sp.count; i++) { if (poraP(kL21_)) await oddechKroku(); for (let c = 0; c < 4; c++) { SJ[i * 4 + c] = Math.max(0, mapa[ksi.getComponent(i, c)] ?? 0); if (poraP(kL20_)) await oddechKroku(); SW[i * 4 + c] = ksw.getComponent(i, c); } }
  if (pora()) await oddechKroku(); const skoraHD = { P: SP, J: SJ, W: SW };
  if (pora()) await oddechKroku(); void P0; if (pora()) await oddechKroku(); pa.needsUpdate = true;
  if (pora()) await oddechKroku(); { // normalne gładkie przez szwy UV (spawane położenia) — computeVertexNormals rozcina je na szwach
    if (pora()) await oddechKroku(); const n = pa.count, id = new Int32Array(n), mp = new Map<string, number>(), A = new Float32Array(n * 3);
    if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL24_)) await oddechKroku();  const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; if (poraP(kL22_)) await oddechKroku(); const v = mp.get(k); id[i] = v ?? i; if (poraP(kL23_)) await oddechKroku(); if (v === undefined) mp.set(k, i); }
    if (pora()) await oddechKroku(); for (let t = 0; t < ix.count; t += 3) { if (poraP(kL26_)) await oddechKroku();  const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2);
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (poraP(kL25_)) await oddechKroku(); for (const v of [a, b, c]) { A[id[v] * 3] += nx; A[id[v] * 3 + 1] += ny; A[id[v] * 3 + 2] += nz; } }
    if (pora()) await oddechKroku(); const na = g.getAttribute("normal") as THREE.BufferAttribute;
    if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL28_)) await oddechKroku();  const j = id[i], l = Math.hypot(A[j * 3], A[j * 3 + 1], A[j * 3 + 2]) || 1; if (poraP(kL27_)) await oddechKroku(); na.setXYZ(i, A[j * 3] / l, A[j * 3 + 1] / l, A[j * 3 + 2] / l); }
    if (pora()) await oddechKroku(); na.needsUpdate = true;
  } if (pora()) await oddechKroku(); g.computeBoundingBox(); if (pora()) await oddechKroku(); g.computeBoundingSphere(); if (pora()) await oddechKroku(); g.userData.wygladzona2118 = true;
  if (pora()) await oddechKroku(); g.userData.hdGeo = (await koszulkaHDKroki(g, skoraHD)); // LOD0 blisko kamery (pilkarzModel)
  if (pora()) await oddechKroku(); (g.userData.hdGeo as THREE.BufferGeometry).userData.dekolt2118 = g.userData.dekolt2118; if (pora()) await oddechKroku(); (g.userData.hdGeo as THREE.BufferGeometry).userData.udaOddane = g.userData.udaOddane; /* wagi ud dla kurtek: odziez4k.wagiUd */ // kołnierz 3D czyta krzywą dekoltu z siatki, na której stoi
}

