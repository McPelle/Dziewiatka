// Bryła prawdziwego stadionu na obrysie budynku z mapy: dach z membrany na dźwigarach, otwarta promenada, nasyp ze schodami,
// budynek z zachowaną fasadą, napis z krzesełek. Wszystko w układzie ścieżki trybuny (t — wzdłuż, u — od boiska, y — w górę),
// więc boki i narożniki łączą się bez szczelin. Opisy i źródła: src/data/brylyStadionow.ts.
import * as THREE from "three";
import type { BrylaStadionu } from "../../data/brylyStadionow";
import type { BokTrybuny } from "../../data/ksztaltyStadionow";
import type { ObrysStadionu } from "../../data/obrysyStadionow";
import { belka, type Geo } from "./trybuny3d";

type V3 = [number, number, number];
type P2 = [number, number];
export interface SciezkaBryly { map: (t: number, u: number, y: number) => V3; luk: boolean; r0: number; t0: number; t1: number }
const kolor = (k: string) => new THREE.Color(k);

/** Owal o zaokrąglonych rogach z wymiarów budynku (gdy mapa nie ma obrysu). */
export const owalObrysu = (dl: number, szer: number, n = 3.4): P2[] => Array.from({ length: 72 }, (_, k) => { const a = (k / 72) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), w = 2 / n; return [(Math.sign(c) * Math.pow(Math.abs(c), w) * dl) / 2, (Math.sign(s) * Math.pow(Math.abs(s), w) * szer) / 2]; });
/** Obrys budynku stadionu: wielokąt obejmujący środek boiska (misa) — brak, gdy mapa ma tylko osobne trybuny. */
export function obrysMisy(o: ObrysStadionu | undefined): P2[] | null {
  for (const w of o?.t ?? []) {
    let w0 = false; const p = w.p;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > 0) !== (p[j][1] > 0) && 0 < ((p[j][0] - p[i][0]) * -p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) w0 = !w0;
    if (w0) return p;
  }
  // osobne dachy i trybuny dookoła boiska (np. Cracovia, Radom): obwiednia — najdalszy punkt w 72 kierunkach, gdy zasłaniają prawie cały obwód
  const R: number[] = []; const N = 72;
  for (let k = 0; k < N; k++) {
    const dx = Math.cos((k / N) * 2 * Math.PI), dz = Math.sin((k / N) * 2 * Math.PI); let naj = 0;
    for (const w of o?.t ?? []) for (let i = 0, j = w.p.length - 1; i < w.p.length; j = i++) {
      const ex = w.p[i][0] - w.p[j][0], ez = w.p[i][1] - w.p[j][1], m = dx * ez - dz * ex; if (Math.abs(m) < 1e-9) continue;
      const u = (w.p[j][0] * ez - w.p[j][1] * ex) / m, v = (w.p[j][0] * dz - w.p[j][1] * dx) / m; if (v >= 0 && v <= 1 && u > naj && u < 160) naj = u;
    }
    R.push(naj);
  }
  if (R.filter((x) => x > 40).length < N * 0.92) return null;
  return R.map((x, k) => { const q = x > 40 ? x : Math.max(R[(k + 1) % N], R[(k + N - 1) % N]); return [q * Math.cos((k / N) * 2 * Math.PI), q * Math.sin((k / N) * 2 * Math.PI)] as P2; });
}
/** Obrys pod napiętą membranę: uskoki i wnęki z mapy (wejścia, klatki schodowe przy ziemi) wygładzone średnią ruchomą ±`okno` m — tkanina ich nie powtarza. */
export function gladkiObrys(p: P2[], okno = 16): P2[] {
  const q: P2[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / 1.5)); if (d < 1e-6) continue; for (let k = 0; k < m; k++) q.push([a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]); }
  const n = q.length, w = Math.min(Math.floor(n / 6), Math.round(okno / 1.5)); if (n < 24 || w < 1) return p;
  return q.map((_, i) => { let x = 0, z = 0, s = 0; for (let k = -w; k <= w; k++) { const c = 1 + Math.cos((Math.PI * k) / (w + 1)), v = q[(i + k + n) % n]; x += v[0] * c; z += v[1] * c; s += c; } return [x / s, z / s] as P2; }).filter((_, i) => i % 2 === 0);
}
/** Odległość u obrysu od frontu trybuny w punkcie t (najdalsze przecięcie prostopadłej z wielokątem), co najmniej `min`. */
export function uObrysu(s: SciezkaBryly, p: P2[], t: number, min: number): number {
  const a = s.map(t, 0, 0), b = s.map(t, 1, 0), dx = b[0] - a[0], dz = b[2] - a[2]; let naj = min;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const ex = p[i][0] - p[j][0], ez = p[i][1] - p[j][1], m = dx * ez - dz * ex; if (Math.abs(m) < 1e-9) continue;
    const qx = p[j][0] - a[0], qz = p[j][1] - a[2], u = (qx * ez - qz * ex) / m, w = (qx * dz - qz * dx) / m;
    if (w >= -1e-6 && w <= 1 + 1e-6 && u > naj) naj = u;
  }
  return naj;
}
/** Odległość elewacji od frontu trybuny w punkcie t: obrys budynku w granicach zapas…maks; na narożniku końce dociągnięte do elewacji sąsiednich
 *  boków (`konce`: elewacja i tył trybuny boku na początku i końcu łuku) — bok głębszy od narożnika nie zostawia szczeliny.
 *  `tyl` — najbliższe dopuszczalne położenie krawędzi dachu (tuż za ostatnim rzędem). */
export type KoniecElewacji = [elewacja: number, tyl: number] | null;
export function zasiegElewacji(s: SciezkaBryly, obrys: P2[], uT: number, zapas: number, maks: number, konce?: [KoniecElewacji, KoniecElewacji]): { ob: (t: number) => number; tyl: (t: number) => number } {
  const ob = (t: number) => Math.min(uT + maks, uObrysu(s, obrys, t, uT + zapas)); if (!konce) return { ob, tyl: () => uT + 1 };
  const r = (i: 0 | 1, t: number, k: 0 | 1) => { const q = konce[i]; return q ? q[k] - (k ? uT + 1 : ob(t)) : 0; }, d = [0, 1].map((k) => [r(0, s.t0, k as 0 | 1), r(1, s.t1, k as 0 | 1)]), gl = (x: number) => { const q = Math.max(0, Math.min(1, x)); return q * q * (3 - 2 * q); };
  const dod = (t: number, k: number) => { const f = (t - s.t0) / (s.t1 - s.t0); return d[k][0] * gl(1 - f / 0.5) + d[k][1] * gl(1 - (1 - f) / 0.5); };
  return { ob: (t) => ob(t) + dod(t, 0), tyl: (t) => uT + 1 + dod(t, 1) };
}
/** podział ścieżki: co `krok` metrów na prostej i co `kat` rad na łuku */
const podzial = (s: SciezkaBryly, krok: number, kat = 0.1) => { const n = Math.max(2, Math.ceil((s.t1 - s.t0) / (s.luk ? kat : krok))); return Array.from({ length: n + 1 }, (_, i) => s.t0 + ((s.t1 - s.t0) * i) / n); };

/** Wektor prostopadły do dwóch stycznych (długość 1). */
const normalna = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): V3 => { const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, d = Math.hypot(x, y, z) || 1; return [x / d, y / d, z / d]; };
/** Czworokąt z własnymi kierunkami światła w wierzchołkach. */
const quadN = (g: Geo, a: V3, b: V3, c: V3, d: V3, na: V3, nb: V3, nc: V3, nd: V3, k: THREE.Color) => { g.nw = [na, nb, nc]; g.tri(a, b, c, k); g.nw = [na, nc, nd]; g.tri(a, c, d, k); g.nw = null; };

/** Dach z membrany: n przęseł; w środku przęsła grzbiet nad dźwigarem, na granicach doliny (liny dolinowe) schodzące do korony trybuny.
 *  gP — siatka przezroczysta poliwęglanu (brak: tryb lekki — pas pełny, jaśniejszy). */
export function dachMembrany(g: Geo, gP: Geo | null, s: SciezkaBryly, n: number, uF: number, uB: number, yF: number, korona: number, m: NonNullable<BrylaStadionu["membrana"]>, snieg: boolean, lekka: boolean) {
  const K = kolor(snieg ? "#f1f4f7" : m.kol), D = kolor(m.dzwigar), P = kolor(snieg ? "#eef2f5" : "#cfd9de"), metal = kolor("#aeb4b6");
  const uM = uF + (uB - uF) * m.poliweglan, dl = (s.t1 - s.t0) / n, yM = yF + 0.6, SZCZYT = 5.2, WYSUN = 5;
  const pol = lekka ? 2 : 4, wgl = lekka ? 3 : 6;
  /** w: 0 — grzbiet, 1 — dolina; v: 0 — poliwęglan, 1 — tylna krawędź */
  const pkt = (t: number, w: number, v: number): V3 => {
    const kr = Math.pow(w, 0.8), y = yM + v * SZCZYT * (1 - kr) - kr * v * (yM - korona - 1.4);
    return s.map(t, uM + v * (uB + (1 - w) * WYSUN - uM), y);
  };
  // światło z krzywizny powłoki, nie z płaskich trójkątów (o zmierzchu niskie słońce robiło na połaci duże trójkątne łaty); załamanie zostaje tylko na grzbiecie i w dolinie
  const nor = (tS: number, z: number, w: number, v: number): V3 => {
    const w0 = Math.max(0.03, Math.min(0.97, w)), q = (e: number, f: number) => pkt(tS + (z * dl * (w0 + e)) / 2, w0 + e, v + f), a = q(-0.03, 0), b = q(0.03, 0), c = q(0, -0.03), d = q(0, 0.03);
    return normalna(b[0] - a[0], b[1] - a[1], b[2] - a[2], d[0] - c[0], d[1] - c[1], d[2] - c[2]);
  };
  for (let i = 0; i < n; i++) {
    const tS = s.t0 + dl * (i + 0.5);
    for (const z of [-1, 1]) for (let a = 0; a < pol; a++) for (let b = 0; b < wgl; b++) {
      const w0 = a / pol, w1 = (a + 1) / pol, ta = tS + (z * dl * w0) / 2, tb = tS + (z * dl * w1) / 2, v0 = b / wgl, v1 = (b + 1) / wgl;
      const A = pkt(ta, w0, v0), B = pkt(tb, w1, v0), C = pkt(tb, w1, v1), E = pkt(ta, w0, v1);
      const nA = nor(tS, z, w0, v0), nB = nor(tS, z, w1, v0), nC = nor(tS, z, w1, v1), nE = nor(tS, z, w0, v1);
      g.rodzaj = 4; if (z > 0) quadN(g, A, B, C, E, nA, nB, nC, nE, K); else quadN(g, B, A, E, C, nB, nA, nE, nC, K); // jedna warstwa, materiał dwustronny
    }
    // pas poliwęglanu z żebrami i metalową krawędzią od boiska
    const ts = s.luk ? 4 : 1;
    for (let k = 0; k < ts; k++) {
      const a = s.t0 + dl * (i + k / ts), b = s.t0 + dl * (i + (k + 1) / ts), q: [V3, V3, V3, V3] = [s.map(a, uF, yF), s.map(b, uF, yF), s.map(b, uM, yM), s.map(a, uM, yM)];
      (gP ?? g).quad(...q, P);
      belka(g, q[0], q[1], 0.35, metal); belka(g, q[3], q[2], 0.3, D);
      if (!lekka) belka(g, s.map(a, (uF + uM) / 2, (yF + yM) / 2 - 0.15), s.map(b, (uF + uM) / 2, (yF + yM) / 2 - 0.15), 0.2, D);
    }
    if (!lekka) { const zb = s.luk ? 6 : Math.max(3, Math.round(dl / 2.4)); for (let k = 0; k < zb; k++) { const t = s.t0 + dl * (i + k / zb); belka(g, s.map(t, uF, yF + 0.05), s.map(t, uM, yM + 0.05), 0.1, metal); } }
    // dźwigar trójpasowy: pas górny pod grzbietem, dwa dolne rozchylone ku tyłowi, skratowanie; nogi stają na koronie trybuny
    const uP = uB + WYSUN * 0.7, uN = uB - 4, yN = korona + 2.6, seg = lekka ? 3 : 8, m1 = (u: number) => (s.luk ? 1 / Math.max(6, s.r0 + u) : 1);
    const gor = (f: number): V3 => { const u = uF + 0.6 + (uP - uF - 0.6) * f, v = Math.max(0, (u - uM) / (uB + WYSUN - uM)); return s.map(tS, u, (u < uM ? yF + (0.6 * (u - uF)) / (uM - uF) : yM + v * SZCZYT) - 0.3); };
    const dolny = (f: number, z: number): V3 => { const u = uF + 0.6 + (uN - uF - 0.6) * f; return s.map(tS + z * 2 * f * m1(u), u, yF - 0.5 + (yN - yF + 0.5) * f); };
    g.rodzaj = 1;
    belka(g, gor(0), gor(1), 0.4, D);
    for (const z of [-1, 1]) {
      belka(g, dolny(0, z), dolny(1, z), 0.36, D);
      for (let k = 1; k <= seg; k++) { const f = k / seg, f0 = (k - 1) / seg; belka(g, gor(f * 0.82), dolny(f, z), 0.16, D); belka(g, gor(f0 * 0.82), dolny(f, z), 0.14, D); if (z > 0) belka(g, dolny(f, -1), dolny(f, 1), 0.14, D); }
      const st = s.map(tS + z * 3.4 * m1(uB), uB - 0.4, korona);
      belka(g, dolny(1, z), st, 0.34, D); belka(g, gor(1), s.map(tS + z * 1.6 * m1(uB), uB, korona), 0.3, D); belka(g, gor(1), dolny(1, z), 0.26, D);
    }
    g.rodzaj = 0;
    // odciąg doliny do korony
    const td = s.t0 + dl * i; belka(g, pkt(td, 1, 1), s.map(td, uB - 0.2, korona), 0.3, metal);
    if (m.nogi) { const st = s.map(tS, uB + WYSUN * 0.55, 0.3), N = kolor(m.nogi); for (const z of [-1, 1]) belka(g, st, pkt(tS + z * dl * 0.42, 0.7, 1), 0.55, N); } // V: jedna stopa, dwa ramiona do krawędzi dachu
  }
}

/** Dach płaski od krawędzi trybuny do elewacji: poliwęglan przy boisku, dalej blacha; pod spodem wsporniki kratowe. */
export function dachPlaski(g: Geo, gP: Geo | null, s: SciezkaBryly, obrys: P2[], uF: number, uT: number, zapas: number, maks: number, wych: number, yF: number, maszty: boolean, d: NonNullable<BrylaStadionu["dachPlaski"]>, snieg: boolean, lekka: boolean, konce?: [KoniecElewacji, KoniecElewacji]) {
  const K = kolor(snieg ? "#f1f4f7" : d.kol), S = kolor(d.kol).multiplyScalar(0.86), D = kolor(d.dzwigar), P = kolor(snieg ? "#eef2f5" : "#cfd9de"), ts = podzial(s, 6), zas = zasiegElewacji(s, obrys, uT, zapas, maks, konce), ob = (t: number) => Math.max(zas.tyl(t), zas.ob(t) + wych), uZ = ts.map(ob);
  const y = (u: number, z: number) => yF + (d.wznos * (u - uF)) / Math.max(1, z - uF);
  /** granica poliwęglanu i blachy: w narożniku przechodzi płynnie między głębokościami sąsiednich boków (dawniej schodek na styku) */
  const uMt = ts.map((t) => uF + (zas.tyl(t) - 1 - uF) * d.poliweglan);
  // światło połaci ze spadku dachu i kierunku obrysu (jak na powłoce), nie z płaskich trójkątów — na łuku narożnika niskie słońce robiło duże trójkątne łaty
  const nor = ts.map((t, i): V3 => { const m = s.map(t, uT, 0), [x, z] = kierunekObrysu(obrys, m[0], m[2]), sp = d.wznos / Math.max(1, uZ[i] - uF), l = Math.hypot(sp, 1); return [(-sp * x) / l, 1 / l, (-sp * z) / l]; });
  for (let i = 0; i < ts.length - 1; i++) {
    const nA = nor[i], nB = nor[i + 1], uMa = uMt[i], uMb = uMt[i + 1];
    const a = ts[i], b = ts[i + 1], za = uZ[i], zb = uZ[i + 1], p = (t: number, u: number, z: number, o = 0) => s.map(t, u, y(u, z) + o);
    if (Math.max(uMa, uMb) > uF + 0.1) quadN(gP ?? g, p(a, uF, za), p(b, uF, zb), p(b, uMb, zb), p(a, uMa, za), nA, nB, nB, nA, P);
    // połać z płyt: pasy w poprzek o lekko różnych odcieniach, rynna przy elewacji i przy pasie przezroczystym; zaplecze — osobny, niższy dach
    const gz = d.zaplecze ? uT + d.zaplecze.od : Infinity, ka = Math.min(za, gz), kb = Math.min(zb, gz), PAS = lekka ? 2 : 4; g.rodzaj = 1;
    for (let q = 0; q < PAS; q++) { const f0 = q / PAS, f1 = (q + 1) / PAS, ton = K.clone().multiplyScalar(0.93 + 0.07 * (((i * 7 + q * 3) % 5) / 4)); quadN(g, p(a, uMa + (ka - uMa) * f0, za), p(b, uMb + (kb - uMb) * f0, zb), p(b, uMb + (kb - uMb) * f1, zb), p(a, uMa + (ka - uMa) * f1, za), nA, nB, nB, nA, ton); }
    if (za > gz || zb > gz) {
      const Z = kolor(snieg ? "#eef1f4" : d.zaplecze!.kol), n = d.zaplecze!.nizej; quadN(g, p(a, ka, za, -n), p(b, kb, zb, -n), p(b, zb, zb, -n), p(a, za, za, -n), nA, nB, nB, nA, Z); g.rodzaj = 0; g.quad(p(a, ka, za, -n), p(b, kb, zb, -n), p(b, kb, zb), p(a, ka, za), K);
    } else if (!lekka) { g.rodzaj = 0; const R = K.clone().multiplyScalar(0.55); g.quad(p(a, za - 1, za, 0.03), p(b, zb - 1, zb, 0.03), p(b, zb - 0.4, zb, 0.03), p(a, za - 0.4, za, 0.03), R); }
    if (!lekka) { g.rodzaj = 0; belka(g, p(a, uMa, za, 0.05), p(a, ka, za, 0.05), 0.14, K.clone().multiplyScalar(0.72)); }
    g.rodzaj = 1; quadN(g, p(a, za, za, -0.5), p(b, zb, zb, -0.5), p(b, uMb, zb, -0.5), p(a, uMa, za, -0.5), nA, nB, nB, nA, S); g.rodzaj = 0;
    g.quad(p(a, uF, za, -0.55), p(b, uF, zb, -0.55), p(b, uF, zb, 0.15), p(a, uF, za, 0.15), K); g.quad(p(a, za, za, -0.55), p(b, zb, zb, -0.55), p(b, zb, zb, 0.3), p(a, za, za, 0.3), K);
    belka(g, p(a, uMa, za, -0.3), p(b, uMb, zb, -0.3), 0.3, D);
    if (!lekka) for (const f of [0.3, 0.6]) { const u = uF + (uT - uF) * f; belka(g, p(a, u, za, -0.65), p(b, u, zb, -0.65), 0.2, D); }
  }
  // wsporniki: pas dolny schodzi ku słupowi za ostatnim rzędem
  const krok = s.luk ? Math.max(0.2, d.krok / Math.max(12, s.r0 + uT)) : d.krok; g.rodzaj = 1;
  for (let t = s.t0 + krok / 2; t < s.t1; t += krok) {
    const z = Math.min(ob(t), d.zaplecze ? uT + d.zaplecze.od : Infinity), seg = lekka ? 3 : 7, u = (f: number) => uF + 0.4 + (uT - uF) * f, go = (f: number) => s.map(t, u(f), y(u(f), z) - 0.55), dol = (f: number) => s.map(t, u(f), y(u(f), z) - 0.9 - 2.6 * f);
    belka(g, go(0), go(1), 0.26, D); belka(g, dol(0), dol(1), 0.28, D);
    for (let k = 1; k <= seg; k++) { belka(g, go(k / seg), dol(k / seg), 0.13, D); belka(g, go((k - 1) / seg), dol(k / seg), 0.13, D); }
    if (d.nadDachem) { // trójnóg nad dachem: szczyt nad ostatnim rzędem, zastrzały do krawędzi, ku elewacji i na boki
      const W = s.map(t, uT - 1, y(uT, z) + 4.6), b1 = 3 / (s.luk ? Math.max(6, s.r0 + uT) : 1); g.rodzaj = 0;
      belka(g, W, s.map(t, uF + 1.5, y(uF, z) + 0.3), 0.26, D); belka(g, W, s.map(t, z, y(z, z)), 0.3, D); for (const q of [-1, 1]) belka(g, W, s.map(t + q * b1, uT - 3, y(uT, z) + 0.2), 0.24, D); g.rodzaj = 1;
    }
    belka(g, s.map(t, uT + 0.4, 0), s.map(t, uT + 0.4, y(uT, z) - 0.6), 0.5, D); belka(g, dol(1), s.map(t, z - 0.3, y(z, z) - 0.8), 0.2, D);
  }
  g.rodzaj = 0;
  if (maszty && d.maszty) for (let i = 0; i < d.maszty.n; i++) { // słupek pochylony ku boisku, na nim dwa rzędy lamp
    const t = s.t0 + ((s.t1 - s.t0) * (i + 0.5)) / d.maszty.n, u = uF + 3, h = d.maszty.h, A = s.map(t, u, yF), B = s.map(t, u - h * 0.25, yF + h); belka(g, A, B, 0.45, D);
    for (const [f, w] of [[0.62, 1.1], [0.78, 1.1], [0.94, 1.1]]) for (const q of [-1, 1]) { const c = s.map(t + (q * w) / (s.luk ? Math.max(6, s.r0 + u) : 1), u - h * 0.25 * f - 0.35, yF + h * f); g.box(c[0], c[1], c[2], 0.9, 0.7, 0.9, kolor("#e9edf0")); }
  }
}
/** Kierunek „na zewnątrz” w punkcie przy obrysie: średnia ścian obrysu w pobliżu (waga maleje z odległością). Zależy tylko od miejsca, więc sąsiednie
 *  odcinki i narożniki mają w szwie ten sam kierunek — światło niskiego słońca przechodzi po łuku płynnie, bez pasów z odcinka na odcinek. */
export function kierunekObrysu(obrys: P2[], x: number, z: number, promien = 9): P2 {
  let nx = 0, nz = 0;
  for (let i = 0, j = obrys.length - 1; i < obrys.length; j = i++) {
    const [ax, az] = obrys[j], ex = obrys[i][0] - ax, ez = obrys[i][1] - az, dl = Math.hypot(ex, ez); if (dl < 1e-6) continue;
    const m = Math.max(1, Math.ceil(dl / 2)); let px = ez / dl, pz = -ex / dl; if (px * (ax + ex / 2) + pz * (az + ez / 2) < 0) { px = -px; pz = -pz; }
    for (let k = 0; k < m; k++) { const f = (k + 0.5) / m, w = (dl / m) * Math.exp(-((ax + ex * f - x) ** 2 + (az + ez * f - z) ** 2) / (2 * promien * promien)); nx += px * w; nz += pz * w; }
  }
  const d = Math.hypot(nx, nz); if (d > 1e-9) return [nx / d, nz / d];
  const r = Math.hypot(x, z) || 1; return [x / r, z / r];
}
/** Elewacja wzdłuż obrysu: lamele, siatka z membrany, panele albo szkło; pod nią słupy, gdy zaczyna się nad ziemią. */
export function powloka(g: Geo, s: SciezkaBryly, obrys: P2[], uT: number, zapas: number, maks: number, yG: number, w: NonNullable<BrylaStadionu["powloka"]>, lekka: boolean, konce?: [KoniecElewacji, KoniecElewacji]) {
  const K = kolor(w.kol), ciemny = K.clone().multiplyScalar(0.7), beton = kolor("#9b9c98"), SZKLO = kolor("#2f4250"), ts = podzial(s, 5, 0.08), zas = zasiegElewacji(s, obrys, uT, zapas, maks, konce), ob = zas.ob, uZ = ts.map(ob), uTyl = ts.map(zas.tyl);
  const pr = w.profil ?? [[0, 0], [1, 0]], wych = (f: number) => { let i = 0; while (i < pr.length - 2 && f > pr[i + 1][0]) i++; const [a, x] = pr[i], [b, y] = pr[i + 1]; return x + ((y - x) * (f - a)) / (b - a); };
  const na = (z: number, tyl: number, f: number) => Math.max(z + wych(f), Math.min(z, tyl)); // powłoka nie wchodzi pod dach: u góry kończy się na jego krawędzi
  const oX = Math.max(1, ...obrys.map((q) => Math.abs(q[0]))), oZ = Math.max(1, ...obrys.map((q) => Math.abs(q[1])));
  const dolK = (t: number) => { if (!w.luk) return w.od; const q = s.map(t, ob(t), 0), m = Math.min(1, Math.abs(q[0]) / oX, Math.abs(q[2]) / oZ); return w.od + w.luk * (1 - m * m); }; // dolna krawędź: prosta albo łuk od narożnika do narożnika
  const uD = ts.map(dolK), H = yG - w.od, p = (i: number, f: number, o = 0) => s.map(ts[i], na(uZ[i], uTyl[i], f) + o, uD[i] + (yG - uD[i]) * f), pal = w.typ === "luski" ? (w.kolory ?? [w.kol]).map(kolor) : [];
  const n = w.typ === "luski" ? Math.round(H / (lekka ? 3.2 : 1.7)) : w.typ === "lamele" ? Math.round(H / (lekka ? 1.8 : 0.9)) : Math.max(pr.length - 1, w.profil ? 10 : 1);
  // droga wzdłuż obrysu: szwy powłoki w równych odstępach także na łukach; całkowita liczba brytów na odcinku
  const dr = [0]; for (let i = 1; i < ts.length; i++) { const a = s.map(ts[i - 1], uZ[i - 1], 0), b = s.map(ts[i], uZ[i], 0); dr.push(dr[i - 1] + Math.hypot(b[0] - a[0], b[2] - a[2])); }
  { const L = dr[dr.length - 1], n0 = Math.max(1, Math.round(L / 2.6)); if (L > 0) for (let i = 0; i < dr.length; i++) dr[i] *= (n0 * 2.6) / L; }
  const gladka = w.typ === "siatka", kier = gladka ? ts.map((t, i) => { const q = s.map(t, uZ[i], 0); return kierunekObrysu(obrys, q[0], q[2]); }) : [];
  const nor = (i: number, f: number): V3 => { const a = Math.max(0, f - 0.06), b = Math.min(1, f + 0.06), dy = Math.max(0.1, (yG - uD[i]) * (b - a)), m = -(na(uZ[i], uTyl[i], b) - na(uZ[i], uTyl[i], a)) / dy, d = Math.hypot(1, m); return [kier[i][0] / d, m / d, kier[i][1] / d]; };
  for (let i = 0; i < ts.length - 1; i++) {
    g.rodzaj = 2; g.quad(s.map(ts[i], uT, 0.04), s.map(ts[i + 1], uT, 0.04), s.map(ts[i + 1], uZ[i + 1] + 3, 0.04), s.map(ts[i], uZ[i] + 3, 0.04), beton);
    if (w.typ !== "stelaz") for (let k = 0; k < n; k++) {
      const f0 = k / n, f1 = (k + (w.typ === "lamele" ? 0.6 : 1)) / n;
      if (w.typ === "luski") { // płytki 2,5 × 1,7 m: barwa z palety, czasem dwie obok siebie takie same
        g.rodzaj = 5; const cz = lekka ? 1 : 2; for (let q = 0; q < cz; q++) { const x = Math.sin((i * cz + q) * 91.7 + k * 47.3 + (s.luk ? 5 : 0) + s.map(ts[i], 0, 0)[0] * 0.13) * 43758.5453, lo = x - Math.floor(x), A = p(i, f0), B = p(i + 1, f0), C = p(i + 1, f1), E = p(i, f1), mx = (a: V3, b: V3, v: number): V3 => [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v];
          g.quad(mx(A, B, q / cz), mx(A, B, (q + 1) / cz), mx(E, C, (q + 1) / cz), mx(E, C, q / cz), (k / n) ** 3 * 1.1 > (lo * 7) % 1 ? K : pal[Math.floor(lo * pal.length)]); }
        continue;
      }
      g.rodzaj = w.typ === "siatka" ? 5 : w.typ === "panele" ? 3 : 0;
      if (w.typ === "siatka") { const A = p(i, f0), B = p(i + 1, f0), C = p(i + 1, f1), E = p(i, f1), a = -10 - dr[i], b = -10 - dr[i + 1]; const nA = nor(i, f0), nB = nor(i + 1, f0), nC = nor(i + 1, f1), nE = nor(i, f1); g.rw = [a, b, b]; g.nw = [nA, nB, nC]; g.tri(A, B, C, K); g.rw = [a, b, a]; g.nw = [nA, nC, nE]; g.tri(A, C, E, K); g.rw = null; g.nw = null; continue; }
      g.quad(p(i, f0), p(i + 1, f0), p(i + 1, f1), p(i, f1), K);
    }
    g.rodzaj = 0;
    for (let k = 0; k <= (w.pierscienie ?? 0); k++) if (w.pierscienie) belka(g, p(i, k / w.pierscienie, 0.1), p(i + 1, k / w.pierscienie, 0.1), 0.28, w.typ === "siatka" || w.typ === "stelaz" ? K : ciemny);
  }
  const dl = Math.abs(s.t1 - s.t0) * (s.luk ? Math.max(12, s.r0 + uT) : 1), m = Math.max(1, Math.round(dl / (w.podzial ?? 8)));
  for (let q = 0; q < m; q++) {
    const t = s.t0 + ((s.t1 - s.t0) * (q + 0.5)) / m, z = ob(t), ty = zas.tyl(t), dk = dolK(t), P = (f: number, o: number) => s.map(t, na(z, ty, f) + o, dk + (yG - dk) * f);
    const hb = ((s.t1 - s.t0) / m) * 0.5, sc = (k: number, f: number, y: number, o: number) => s.map(t + k * hb, na(z, ty, f) + o, y); // przęsło elewacji: k −1…1
    const rP = g.rodzaj, szyby = (...q: Parameters<typeof g.quad>) => { g.rodzaj = q[4] === SZKLO ? 6 : rP; g.quad(...q); g.rodzaj = rP; }; // szyby świecą po zmroku
    if (dk > 2) { // cofnięty przeszklony parter z drzwiami
      szyby(sc(-1, 0, 0, -3), sc(1, 0, 0, -3), sc(1, 0, dk, -3), sc(-1, 0, dk, -3), q % 3 === 1 && !w.luk ? kolor("#d9b45a").multiplyScalar(0.55) : SZKLO);
      if (!lekka) { belka(g, sc(0, 0, 0, -2.95), sc(0, 0, dk, -2.95), 0.14, ciemny); belka(g, sc(-1, 0, 2.6, -2.95), sc(1, 0, 2.6, -2.95), 0.16, ciemny); }
    } else if (w.typ === "panele" && q % 4 === 2) { // wejście: portal z daszkiem
      szyby(sc(-0.6, 0, 0, 0.12), sc(0.6, 0, 0, 0.12), sc(0.6, 0, 3.4, 0.12), sc(-0.6, 0, 3.4, 0.12), SZKLO); g.quad(sc(-0.75, 0, 3.6, 0), sc(0.75, 0, 3.6, 0), sc(0.75, 0, 3.6, 2.4), sc(-0.75, 0, 3.6, 2.4), ciemny); belka(g, sc(-0.75, 0, 3.5, 2.4), sc(0.75, 0, 3.5, 2.4), 0.25, ciemny);
    }
    if (w.typ === "panele") for (let y = Math.max(w.od, 3.2) + 1.2, n = 0; y + 1.7 < yG - 1; y += 3.6, n++) if ((q + n) % 5) { // pasy okien na piętrach
      const f = (y - w.od) / H; szyby(sc(-0.86, f, y, 0.06), sc(0.86, f, y, 0.06), sc(0.86, f, y + 1.7, 0.06), sc(-0.86, f, y + 1.7, 0.06), SZKLO); if (!lekka) for (const k of [-0.43, 0, 0.43]) belka(g, sc(k, f, y, 0.09), sc(k, f, y + 1.7, 0.09), 0.1, K);
    }
    if (dk > 0.5) belka(g, s.map(t, z - 0.6, 0), s.map(t, z - 0.6, dk), 0.6, beton);
    if (w.podzial && !(lekka && w.typ === "lamele")) for (let k = 0, c = w.profil ? 8 : 1; k < c; k++) belka(g, P(k / c, w.typ === "lamele" ? -0.25 : 0.06), P((k + 1) / c, w.typ === "lamele" ? -0.25 : 0.06), w.typ === "stelaz" ? 0.35 : 0.16, w.typ === "siatka" || w.typ === "stelaz" ? K : ciemny);
  }
}

/** Promenada pod górnym poziomem (posadzka od `uD` do krawędzi nasypu), słupy, ukośne belki i nasyp z trawy ze schodami aż do obrysu. */
export function podstawaOtwarta(g: Geo, s: SciezkaBryly, obrys: P2[], uD: number, uSl: number, ySl: number, yBel: number, podest: number, tarasy: number, snieg: boolean, lekka: boolean) {
  const beton = kolor("#9b9c98"), ciemny = kolor("#6f716e"), trawa = kolor(snieg ? "#e8eef2" : "#4f8a35"), trawaP = kolor(snieg ? "#dfe7ec" : "#477d30"), stal = kolor("#c9ced1");
  const pasek = 1.6 * tarasy + 1.2, ts = podzial(s, 6), gran = ts.map((t) => { const z = uObrysu(s, obrys, t, uSl + pasek + 2.5); return { t, z, k: z - pasek }; });
  // tarasy: skarpa i półka na przemian (wysokości równe)
  const prof: P2[] = [[0, podest]]; for (let i = 0; i < tarasy; i++) { const y = podest - (podest * i) / tarasy, y1 = podest - (podest * (i + 1)) / tarasy; prof.push([(pasek * (i + 0.12)) / tarasy + 0.25, y], [(pasek * (i + 1)) / tarasy, y1]); }
  for (let i = 0; i < gran.length - 1; i++) {
    const a = gran[i], b = gran[i + 1];
    g.rodzaj = 2; g.quad(s.map(a.t, uD, podest), s.map(b.t, uD, podest), s.map(b.t, b.k, podest), s.map(a.t, a.k, podest), beton); g.rodzaj = 0;
    for (let j = 0; j < prof.length - 1; j++) { const [p0, y0] = prof[j], [p1, y1] = prof[j + 1]; g.quad(s.map(a.t, a.k + p0, y0), s.map(b.t, b.k + p0, y0), s.map(b.t, b.k + p1, y1), s.map(a.t, a.k + p1, y1), j % 2 ? trawaP : trawa); }
    belka(g, s.map(a.t, a.k, podest + 1.05), s.map(b.t, b.k, podest + 1.05), 0.07, stal);
    belka(g, s.map(a.t, a.k, podest), s.map(a.t, a.k, podest + 1.05), 0.06, stal);
  }
  const m1 = (u: number) => (s.luk ? 1 / Math.max(6, s.r0 + u) : 1);
  // słupy z ukośnymi belkami pod górnym poziomem
  const krok = s.luk ? 0.26 : 8;
  for (let t = s.t0 + krok / 2; t < s.t1; t += krok) {
    belka(g, s.map(t, uSl, podest), s.map(t, uSl, ySl), 0.8, beton); belka(g, s.map(t, uD + 0.2, yBel), s.map(t, uSl + 0.3, ySl - 0.3), 0.7, ciemny);
    belka(g, s.map(t, uD + 1.5, podest), s.map(t, uSl - 1, ySl - 0.8), 0.6, beton);
  }
  // schody w nasypie: bieg na taras, policzki z betonu
  const kS = s.luk ? 0.52 : 27;
  for (let t = s.t0 + kS / 2; t < s.t1; t += kS) {
    const z = uObrysu(s, obrys, t, uSl + pasek + 2.5), k = z - pasek, st = lekka ? 8 : 24, pol = 2.2;
    for (let i = 0; i < st; i++) {
      const u0 = k + (pasek * i) / st, u1 = k + (pasek * (i + 1)) / st + 0.02, y0 = podest * (1 - i / st) + 0.12, y1 = podest * (1 - (i + 1) / st) + 0.12, L = -pol * m1(u0), P = pol * m1(u0);
      g.quad(s.map(t + L, u0, y0), s.map(t + P, u0, y0), s.map(t + P, u1, y0), s.map(t + L, u1, y0), beton); g.quad(s.map(t + L, u1, y0), s.map(t + P, u1, y0), s.map(t + P, u1, y1), s.map(t + L, u1, y1), ciemny);
      for (const q of [L, P]) g.quad(s.map(t + q, u0, y0), s.map(t + q, u1, y0), s.map(t + q, u1, 0), s.map(t + q, u0, 0), beton);
    }
    for (const q of [-pol, pol]) belka(g, s.map(t + q * m1(k), k, podest + 1.05), s.map(t + q * m1(z), z, 1.05), 0.07, stal);
  }
}

/** Budynek między tyłem trybuny a obrysem: ściany z pasami okien, płaski dach; w środku zachowana jasna fasada z oknami w trójkach i ryzalitem. */
export function budynekTrybuny(g: Geo, s: SciezkaBryly, obrys: P2[], uT: number, b: NonNullable<BrylaStadionu["budynek"]>, xT: (x: number) => number, lekka: boolean) {
  const K = kolor(b.kol), S = kolor(b.szklo), dach = kolor("#8b8d8b"), ts = podzial(s, 5);
  const f = s.luk ? undefined : b.fasada, u = ts.map((t) => uObrysu(s, obrys, t, uT + 1));
  const wFas = (t: number) => { if (!f) return false; const x = s.map(t, 0, 0)[0]; return x > f.x0 && x < f.x1; };
  for (let i = 0; i < ts.length - 1; i++) {
    const a = ts[i], c = ts[i + 1], P = (t: number, uu: number, y: number) => s.map(t, uu, y), sr = wFas((a + c) / 2);
    const u0 = sr ? Math.min(u[i], u[i + 1]) - 0.2 : u[i], u1 = sr ? u0 : u[i + 1];
    g.rodzaj = 2; g.quad(P(a, uT, b.h), P(c, uT, b.h), P(c, u1, b.h), P(a, u0, b.h), dach);
    for (let y = 0; y < b.h; y += 3) { // kondygnacja 3 m: pas ściany i pas okien (dolne — za fasadą — bez okien)
      const y1 = Math.min(b.h, y + 1.1), y2 = Math.min(b.h, y + 3), kO = b.okna || (sr && y < (f?.h ?? 0)) ? K : S;
      g.rodzaj = 3; g.quad(P(a, u0, y), P(c, u1, y), P(c, u1, y1), P(a, u0, y1), K); g.rodzaj = kO === K ? 3 : 6;
      g.quad(P(a, u0 - 0.12, y1), P(c, u1 - 0.12, y1), P(c, u1 - 0.12, y2), P(a, u0 - 0.12, y2), kO);
      g.rodzaj = 0;
      if (b.okna) { // jasny pas co drugie piętro, w każdym przęśle jedno wysokie okno
        const o = kolor(b.okna), q = (k: number, yy: number, w: number) => P(a + (c - a) * k, u0 + (u1 - u0) * k + w, yy);
        if (y > 0 && y % 6 === 3) g.quad(q(0, y + 0.2, 0.06), q(1, y + 0.2, 0.06), q(1, y + 0.8, 0.06), q(0, y + 0.8, 0.06), o);
        if (y >= 3 && y2 - y1 > 1.5) { g.quad(q(0.27, y1 - 0.15, 0.04), q(0.73, y1 - 0.15, 0.04), q(0.73, y2 - 0.1, 0.04), q(0.27, y2 - 0.1, 0.04), o); g.rodzaj = 6; g.quad(q(0.31, y1, 0.08), q(0.69, y1, 0.08), q(0.69, y2 - 0.25, 0.08), q(0.31, y2 - 0.25, 0.08), S); g.rodzaj = 0; }
      }
      if (kO === S && !lekka) for (let k = 0; k < 4; k++) { const t = a + ((c - a) * k) / 4, uu = u0 + ((u1 - u0) * k) / 4; belka(g, P(t, uu - 0.05, y1), P(t, uu - 0.05, y2), 0.12, K); }
    }
  }
  for (const [t, k] of [[ts[0], 0], [ts[ts.length - 1], ts.length - 1]] as const) { g.rodzaj = 3; g.quad(s.map(t, uT, 0), s.map(t, u[k], 0), s.map(t, u[k], b.h), s.map(t, uT, b.h), K); }
  g.rodzaj = 0;
  if (!f) return;
  const F = kolor(f.kol), cok = F.clone().multiplyScalar(0.72), gzyms = F.clone().multiplyScalar(1.05), szyba = kolor("#2b3338"), xs = (x: number, uu: number, y: number) => s.map(xT(x), uu, y);
  const uF = uObrysu(s, obrys, xT((f.x0 + f.x1) / 2 + 20), uT + 1), pl = (x0: number, x1: number, y0: number, y1: number, uu: number, k: THREE.Color) => { g.rodzaj = k === szyba ? 6 : 0; g.quad(xs(x0, uu, y0), xs(x1, uu, y0), xs(x1, uu, y1), xs(x0, uu, y1), k); g.rodzaj = 0; };
  /** ściana x0–x1 z oknami: trójki wąskich okien na dwóch kondygnacjach, ościeża cofnięte o 25 cm */
  const sciana = (x0: number, x1: number, h: number, uu: number) => {
    pl(x0, x1, 0, 1, uu + 0.08, cok); g.quad(xs(x0, uu, h), xs(x1, uu, h), xs(x1, uu - 2, h), xs(x0, uu - 2, h), F);
    for (const x of [x0, x1]) g.quad(xs(x, uu, 0), xs(x, uu - 2, 0), xs(x, uu - 2, h), xs(x, uu, h), F);
    const osie = Math.max(1, Math.round((x1 - x0) / 7.6)), sz = (x1 - x0) / osie, okna: P2[] = []; for (let i = 0; i < osie; i++) for (const d of [-1.9, 0, 1.9]) { const c = x0 + sz * (i + 0.5) + d; okna.push([c - 0.55, c + 0.55]); }
    const pasy: P2[] = [[2.2, 5], [7, 10]]; let y = 1;
    for (const [a, c] of pasy) {
      pl(x0, x1, y, a, uu, F); let x = x0;
      for (const [o0, o1] of okna) {
        pl(x, o0, a, c, uu, F); pl(o0, o1, a, c, uu - 0.25, szyba); x = o1;
        for (const q of [o0, o1]) g.quad(xs(q, uu, a), xs(q, uu - 0.25, a), xs(q, uu - 0.25, c), xs(q, uu, c), cok);
        g.quad(xs(o0, uu, a), xs(o1, uu, a), xs(o1, uu - 0.25, a), xs(o0, uu - 0.25, a), gzyms);
        if (!lekka) { const s0 = xs((o0 + o1) / 2, uu - 0.22, a), s1 = xs((o0 + o1) / 2, uu - 0.22, c); belka(g, s0, s1, 0.06, F); belka(g, xs(o0, uu - 0.22, (a + c) / 2), xs(o1, uu - 0.22, (a + c) / 2), 0.06, F); }
      }
      pl(x, x1, a, c, uu, F); y = c;
    }
    pl(x0, x1, y, h, uu, F); belka(g, xs(x0, uu + 0.1, h - 0.25), xs(x1, uu + 0.1, h - 0.25), 0.5, gzyms);
  };
  const [w0, w1] = f.wejscie, uW = uF + 1.6;
  sciana(f.x0, w0, f.h, uF); sciana(w1, f.x1, f.h, uF);
  // ryzalit wejścia: wyższy, wysunięty; troje drzwi z wysokimi oknami nad nimi
  const hW = f.h + 1.6, n = 3, sz = (w1 - w0) / n; pl(w0, w1, 9.8, hW, uW, F);
  for (let i = 0; i < n; i++) { const c = w0 + sz * (i + 0.5), h0 = c - 1.1, h1 = c + 1.1; pl(w0 + sz * i, h0, 0, 9.8, uW, F); pl(h1, w0 + sz * (i + 1), 0, 9.8, uW, F); pl(h0, h1, 0, 3, uW - 0.35, szyba); pl(h0, h1, 3, 4, uW, F); pl(h0, h1, 4, 9.8, uW - 0.35, szyba);
    for (const q of [h0, h1]) g.quad(xs(q, uW, 0), xs(q, uW - 0.35, 0), xs(q, uW - 0.35, 9.8), xs(q, uW, 9.8), cok); }
  for (const x of [w0, w1]) g.quad(xs(x, uW, 0), xs(x, uF - 2, 0), xs(x, uF - 2, hW), xs(x, uW, hW), F);
  g.quad(xs(w0, uW, hW), xs(w1, uW, hW), xs(w1, uF - 2, hW), xs(w0, uF - 2, hW), F); belka(g, xs(w0, uW + 0.1, hW - 0.25), xs(w1, uW + 0.1, hW - 0.25), 0.5, gzyms);
}

/** litery 5 × 7 (wiersze od góry) do napisów z krzesełek */
const LITERY: Record<string, string> = {
  A: "01110100011000111111100011000110001", E: "11111100001000011110100001000011111", G: "01110100011000010111100011000101110", I: "00100001000010000100001000010000100",
  C: "01110100011000010000100001000101110", O: "01110100011000110001100011000101110", P: "11110100011000111110100001000010000", W: "10001100011000110101101011010101010", Z: "11111000010001000100010001000011111",
  a: "00000000000111000001011111000101111", n: "00000000001011011001100011000110001", "*": "00100101010111010101001000000000000",
  B: "11110100011000111110100011000111110", K: "10001100101010011000101001001010001", S: "01111100001000001110000010000111110", T: "11111001000010000100001000010000100",
  "Ł": "01000010000101001100110000100001111", "Ś": "00010001000111110000011100000111110", "Ą": "01110100011000111111100011000100010", "Ę": "11111100001111010000100001111100010",
  0: "01110100011001110101110011000101110", 1: "00100011000010000100001000010001110", 6: "00110010001000011110100011000101110", 9: "01110100011000101111000010001001100",
  R: "11110100011000111110101001001010001", "Ó": "00010011101000110001100011000101110",
  L: "10000100001000010000100001000011111", N: "10001110011100110101100111001110001", D: "11110100011000110001100011000111110", J: "00111000100001000010000101001001100", "=": "00000000001111100000111110000000000",
};
/** Kolor krzesełka: napis na dolnym poziomie, mieszany gradient na górnym — brak: paleta stadionu. lewo = t rosnące (patrząc z boiska). */
export function barwyBryly(b: BrylaStadionu, bok: BokTrybuny | null, n1: number, n2: number, sektor: number, sektory: number, zaBramka?: "W" | "E"): ((p: 0 | 1, nr: number, t: number) => THREE.Color | undefined) | undefined {
  const np = b.napis && b.napis.bok === bok ? b.napis : undefined, mapa = (q?: [number, string][]) => q?.map(([f, k]) => [f, kolor(k)] as const), grG = mapa(b.gradientGora), grD = mapa(b.gradientDol), wz = b.gradientWzdluz?.map(kolor), dlB = sektor * sektory;
  if (!np && !grG && !grD && !wz) return undefined;
  const K = np && kolor(np.kol), T = np?.tlo && [np.tlo].flat().map(kolor), w = Math.max(7, Math.round(n1 * 0.62)), od = Math.round((n1 - w) / 2);
  const los = (a: number, c: number) => { const x = Math.sin(a * 127.1 + c * 311.7) * 43758.5453; return x - Math.floor(x); };
  const wg = Math.max(7, Math.round(n2 * 0.7)), od2 = Math.round((n2 - wg) / 2);
  return (p, nr, t) => {
    const tekst = np && (p ? np.gora : np.tekst);
    if (np && tekst) {
      const sek = tekst.length > sektory ? (sektor * sektory) / tekst.length : sektor, ile = Math.max(sektory, tekst.length), w1 = p ? wg : w, od1 = p ? od2 : od;
      const x = -t / sek + tekst.length / 2 + ((ile - tekst.length) % 2) / 2, i = Math.floor(x), tl = T ? T[((i % 2) + 2) % 2] ?? T[0] : undefined, lit = LITERY[tekst[i] ?? ""]; if (!lit) return tl;
      const kx = Math.floor((x - i - 0.5) / 0.12 + 2.5), ky = 6 - Math.floor(((nr - od1) / w1) * 7);
      if (kx >= 0 && kx < 5 && ky >= 0 && ky < 7 && lit[ky * 5 + kx] === "1") return K; if (tl) return tl;
    }
    if (wz) { // barwy wzdłuż trybuny: x rośnie od bramki W do E (N: t maleje, S: t rośnie), sąsiednie barwy wymieszane
      const kon = bok === "W" || bok === "E" ? bok : zaBramka, f = kon === "W" ? 0 : kon === "E" ? 1 : Math.min(1, Math.max(0, 0.5 + ((bok === "N" ? -t : t) / Math.max(1, dlB)))), x = f * (wz.length - 1), i = Math.min(wz.length - 2, Math.floor(x));
      return los(Math.round(t * 200), nr + p * 60) < x - i ? wz[i + 1] : wz[i];
    }
    const gr = p ? grG : grD; if (!gr) return undefined;
    const f = nr / Math.max(1, (p ? n2 : n1) - 1); let i = 0; while (i < gr.length - 2 && f > gr[i + 1][0]) i++;
    return los(Math.round(t * 200), nr) < (f - gr[i][0]) / (gr[i + 1][0] - gr[i][0]) ? gr[i + 1][1] : gr[i][1];
  };
}

/** Muszla z pikowanej membrany nad trzema trybunami (Lech): jedna łukowa połać od krawędzi otworu nad murawą aż po promenadę, od strony `otwarty` ucięta pionową płaszczyzną
 *  x = `koniec`; tam nad starszą trybuną osobny, niższy dach na belkach wystających nad poszycie. Kształt z przekroju: y = H·(1 − ρᵖ)^(1/p), ρ — zaokrąglony prostokąt obrysu. */
type Muszla = NonNullable<BrylaStadionu["muszla"]>;
const P_MUSZLI = 4;
export const roMuszli = (m: Muszla, x: number, z: number): number => { const a = Math.abs(z) / m.polSzer, b = Math.max(0, -x) / m.tyl; return Math.pow(a ** 4 + b ** 4, 0.25); };
export const yMuszli = (m: Muszla, H: number, x: number, z: number): number => H * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, roMuszli(m, x, z)), P_MUSZLI)), 1 / P_MUSZLI);
/** Wysokość szczytu: muszla przechodzi co najmniej 3 m nad ostatnim rzędem każdej trybuny, którą nakrywa (`pkt`: x, z, wysokość). */
export const szczytMuszli = (m: Muszla, pkt: readonly V3[]): number => { let H = 30; for (const [x, y, z] of pkt) if (x < m.koniec) H = Math.max(H, (y + 3) / Math.max(0.3, yMuszli(m, 1, x, z))); return H; };

export function dachMuszla(g: Geo, s: SciezkaBryly, uF: number, uT: number, gora: number, H: number, m: Muszla, bokOtwarty: boolean, snieg: boolean, lekka: boolean) {
  const K = kolor(snieg ? "#f4f6f8" : m.kol).multiplyScalar(1.35), /* przeświecająca membrana jaśniejsza od matowej bieli (na zdjęciach prawie świeci) — MODEL */ D = kolor(m.dzwigar), beton = kolor("#a4a5a1"), szklo = kolor("#33424c"), N = lekka ? 2 : 4, OD = m.od;
  const poz = (t: number, u: number): [number, number] => { const q = s.map(t, u, 0); return [q[0], q[2]]; };
  const roKon = Math.pow(1 - Math.pow(OD / H, P_MUSZLI), 1 / P_MUSZLI);
  /** odległość od frontu, w której promień t dochodzi do brzegu muszli (ρ = ro) albo do płaszczyzny ucięcia */
  const doRo = (t: number, ro: number) => { let a = 0, b = 160; for (let i = 0; i < 26; i++) { const c = (a + b) / 2, [x, z] = poz(t, c); if (roMuszli(m, x, z) < ro) a = c; else b = c; } return a; };
  const doKonca = (t: number) => { const [x0] = poz(t, 0), [x1] = poz(t, 1); return x1 - x0 > 1e-4 ? (m.koniec - x0) / (x1 - x0) : Infinity; };
  const ts = podzial(s, lekka ? 11 : 7, 0.16), kon = ts.map(doKonca), ucieta = (t: number) => doKonca(t) < doRo(t, roKon);
  const ro0 = (t: number) => { const [x, z] = poz(t, uF); return roMuszli(m, x, z); };
  // ——— pikowana połać: poduszki ok. 7 × 7 m, każda lekko wypukła, szwy w zagłębieniach ———
  const RZ = Math.max(3, Math.round((uT + 18 - uF) / (lekka ? 11 : 7)));
  const pkt = (t: number, f: number, wyp: number): V3 => { // f: 0 — otwór, 1 — brzeg; gęściej przy brzegu, bo tam połać staje pionowo
    const uk = doKonca(t), ur = doRo(t, roKon); let u: number;
    if (uk < ur) u = uF + (uk - uF) * f; else { const r0 = ro0(t); u = f >= 1 ? ur : doRo(t, r0 + (roKon - r0) * (1 - (1 - f) ** 1.9)); if (f <= 0) u = uF; }
    const [x, z] = poz(t, u), e = 0.4, h = (a: number, b: number) => yMuszli(m, H, a, b), nx = -(h(x + e, z) - h(x - e, z)) / (2 * e), nz = -(h(x, z + e) - h(x, z - e)) / (2 * e), d = Math.hypot(nx, 1, nz);
    return [x + (nx / d) * wyp, h(x, z) + wyp / d, z + (nz / d) * wyp];
  };
  g.rodzaj = 4;
  for (let i = 0; i < ts.length - 1; i++) {
    if (Math.max(Math.min(kon[i], 999), Math.min(kon[i + 1], 999)) < uF + 0.5) continue;
    const rz = s.luk && Math.min(kon[i], kon[i + 1]) < 30 ? Math.max(1, Math.round(RZ / 3)) : bokOtwarty ? 1 : RZ, dt = ts[i + 1] - ts[i];
    for (let k = 0; k < rz; k++) {
      const W = (a: number, b: number): V3 => pkt(ts[i] + dt * a, (k + b) / rz, 0.32 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b));
      const nor = (a0: number, b0: number): V3 => { const a = Math.max(0.05, Math.min(0.95, a0)), b = Math.max(0.05, Math.min(0.95, b0)), p = W(a - 0.05, b), q = W(a + 0.05, b), r = W(a, b - 0.05), w = W(a, b + 0.05); return normalna(q[0] - p[0], q[1] - p[1], q[2] - p[2], w[0] - r[0], w[1] - r[1], w[2] - r[2]); };
      const V: V3[][] = [], NO: V3[][] = []; for (let a = 0; a <= N; a++) { V.push([]); NO.push([]); for (let b = 0; b <= N; b++) { V[a].push(W(a / N, b / N)); NO[a].push(nor(a / N, b / N)); } }
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) quadN(g, V[a][b], V[a + 1][b], V[a + 1][b + 1], V[a][b + 1], NO[a][b], NO[a + 1][b], NO[a + 1][b + 1], NO[a][b + 1], K);
    }
  }
  // ——— kratownica wokół otworu i wzdłuż uciętego brzegu ———
  const krata = (A: (t: number) => V3, t0: number, t1: number, n: number, h: number) => { g.rodzaj = 1; for (let i = 0; i < n; i++) { const a = A(t0 + ((t1 - t0) * i) / n), b = A(t0 + ((t1 - t0) * (i + 1)) / n), a1: V3 = [a[0], a[1] - h, a[2]], b1: V3 = [b[0], b[1] - h, b[2]]; belka(g, a, b, 0.55, D); belka(g, a1, b1, 0.5, D); belka(g, a, a1, 0.3, D); belka(g, i % 2 ? a : a1, i % 2 ? b1 : b, 0.3, D); } };
  const dl = Math.abs(s.t1 - s.t0) * (s.luk ? Math.max(3, s.r0 + uF) : 1), nk = Math.max(2, Math.round(dl / (lekka ? 9 : 5)));
  krata((t) => { const [x, z] = poz(t, uF); return [x, yMuszli(m, H, x, z) - 0.3, z]; }, s.t0, s.t1, nk, 4);
  { const kr = ts.filter(ucieta); if (kr.length > 1) for (let i = 0; i < kr.length - 1; i++) krata((t) => { const [x, z] = poz(t, doKonca(t)); return [x, yMuszli(m, H, x, z) - 0.3, z]; }, kr[i], kr[i + 1], lekka ? 1 : 2, 3); }
  // ——— pod brzegiem muszli: słupy i cofnięty przeszklony parter przy promenadzie ———
  for (let i = 0; i < ts.length - 1; i++) {
    if (ucieta(ts[i]) || ucieta(ts[i + 1])) continue; const a = doRo(ts[i], roKon), b = doRo(ts[i + 1], roKon);
    g.rodzaj = 2; g.quad(s.map(ts[i], uT, 0.04), s.map(ts[i + 1], uT, 0.04), s.map(ts[i + 1], b + 4, 0.04), s.map(ts[i], a + 4, 0.04), beton);
    g.rodzaj = 6; g.quad(s.map(ts[i], a - 5, 0), s.map(ts[i + 1], b - 5, 0), s.map(ts[i + 1], b - 5, OD + 4), s.map(ts[i], a - 5, OD + 4), szklo); g.rodzaj = 0;
    belka(g, s.map(ts[i], a - 0.8, 0), s.map(ts[i], a - 0.8, OD + 0.5), 0.7, beton); belka(g, s.map(ts[i], a - 0.5, OD), s.map(ts[i + 1], b - 0.5, OD), 0.5, beton);
  }
  // ——— starsza trybuna: osobny dach, belki nad poszyciem, za nią piętra z betonu ———
  const xT = m.koniec + 0.5, yT = gora + 3, xB = m.tylStarej, yP = yT + 6, yE = (x: number) => yP + ((yT - yP) * (x - xT)) / (xB - xT);
  const uA = (t: number) => { const [x0] = poz(t, 0), [x1] = poz(t, 1); return (xT - x0) / (x1 - x0); }, uZ = (t: number) => { const [x0] = poz(t, 0), [x1] = poz(t, 1); return Math.min((xB - x0) / (x1 - x0), uT + 5); };
  const E = ts.filter((t) => { const [x0] = poz(t, 0), [x1] = poz(t, 1); return x1 - x0 > 0.05 && uZ(t) > uA(t) + 1; }); if (E.length < 2) return;
  for (let i = 0; i < E.length - 1; i++) {
    const a = E[i], b = E[i + 1], n = lekka ? 2 : 4, WZ = 0.9, p = (q: number, f: number): V3 => { const t = a + (b - a) * q, u = uA(t) + (uZ(t) - uA(t)) * f, r = s.map(t, u, 0); return [r[0], yE(r[0]) + WZ * Math.sin(Math.PI * q) * (0.4 + 0.6 * f), r[2]]; };
    const nor = (q: number, f: number): V3 => { const c = Math.max(0.05, Math.min(0.95, q)), l = p(c - 0.05, f), r = p(c + 0.05, f), d = p(c, Math.max(0, f - 0.05)), e = p(c, Math.min(1, f + 0.05)); return normalna(r[0] - l[0], r[1] - l[1], r[2] - l[2], e[0] - d[0], e[1] - d[1], e[2] - d[2]); };
    g.rodzaj = 4; for (let q = 0; q < n; q++) for (let f = 0; f < 3; f++) { const x = q / n, x1 = (q + 1) / n, y = f / 3, y1 = (f + 1) / 3; quadN(g, p(x, y), p(x1, y), p(x1, y1), p(x, y1), nor(x, y), nor(x1, y), nor(x1, y1), nor(x, y1), K); }
    g.rodzaj = 1; for (const q of i === E.length - 2 ? [0, 1] : [0]) { const A = p(q, 0), B = p(q, 1); belka(g, [A[0], A[1] + 0.35, A[2]], [B[0], B[1] + 0.35, B[2]], 0.6, D); g.rodzaj = 0; belka(g, [B[0] - 1, 0, B[2]], [B[0] - 1, B[1] - 0.3, B[2]], 0.8, beton); g.rodzaj = 1; }
    g.rodzaj = 0; const A = s.map(a, uZ(a) - 0.5, 0), B = s.map(b, uZ(b) - 0.5, 0), A1 = s.map(a, uZ(a) - 4, 0), B1 = s.map(b, uZ(b) - 4, 0);
    for (let y = 3.6; y < yT - 2; y += 3.6) { g.quad([A1[0], y, A1[2]], [B1[0], y, B1[2]], [B[0], y, B[2]], [A[0], y, A[2]], beton); belka(g, [A[0], y, A[2]], [B[0], y, B[2]], 0.5, beton); if (!lekka) belka(g, [A[0], y + 1.1, A[2]], [B[0], y + 1.1, B[2]], 0.1, D); }
    g.rodzaj = 6; if (i % 2) g.quad([A1[0], 0, A1[2]], [B1[0], 0, B1[2]], [B1[0], yT - 2, B1[2]], [A1[0], yT - 2, A1[2]], szklo);
    g.rodzaj = 0;
  }
}
