// MALOWANIE PIŁEK (PL1, 2.2.0) — wzory z przejściami barw, fakturą i szwami, odtworzone ze zdjęć prawdziwych piłek sezonu 2026/27
// (układ paneli, kształty i barwy; bez znaków producentów). Czysta matematyka, bez three.js i DOM. Dla kierunku d na sferze:
// barwa = mieszanka dwóch barw palety × jasność, do tego głębokość szwu (mapa wypukłości). Wzory bez wpisu tutaj (wzory.ts) dostają
// tylko wykończenie: rastr, cieniowanie barw i szwy 32 paneli. Paleta: 0 baza, 1 p1, 2 p2, 3 p3, 4 linia, 5 p4, 6 p5.
import { genyPilki, type DnaPilki, type GenyPilki } from "./dna";
import type { BarwyPilki, WzorPilki } from "./katalog";
import { OBROTY } from "./obroty";

type V = readonly [number, number, number];
const N = (x: number, y: number, z: number): V => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; };
const PHI = (1 + Math.sqrt(5)) / 2;
const IKO: V[] = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(([a, b, c]) => N(a, b, c));
const SZESC: V[] = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => N(a, b, c))));
const DODE: V[] = [...SZESC, ...[-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [N(0, a * PHI, b / PHI), N(a / PHI, 0, b * PHI), N(a * PHI, b / PHI, 0)]))];
const OKTA: V[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CZW: V[] = [N(1, 1, 1), N(1, -1, -1), N(-1, 1, -1), N(-1, -1, 1)], PRZ: V[] = CZW.map(([a, b, c]) => [-a, -b, -c] as const);

/** Środki z bazą styczną; oś odniesienia — ku najbliższemu punktowi `ku` (ramiona gwiazd i trójkątów trafiają w sąsiadów). */
type Srodek = { c: V; e1: V; e2: V };
const srodki = (c: V[], ku: V[], obrot: (i: number) => number = () => 0): Srodek[] => c.map((s, i) => {
  let b = ku[0], m = -2; for (const k of ku) { const q = s[0] * k[0] + s[1] * k[1] + s[2] * k[2]; if (q < 0.999 && q > -0.999 && q > m + 1e-9) { m = q; b = k; } }
  const q = s[0] * b[0] + s[1] * b[1] + s[2] * b[2], x = N(b[0] - q * s[0], b[1] - q * s[1], b[2] - q * s[2]), y: V = [s[1] * x[2] - s[2] * x[1], s[2] * x[0] - s[0] * x[2], s[0] * x[1] - s[1] * x[0]], a = obrot(i), ca = Math.cos(a), sa = Math.sin(a);
  return { c: s, e1: [x[0] * ca + y[0] * sa, x[1] * ca + y[1] * sa, x[2] * ca + y[2] * sa], e2: [y[0] * ca - x[0] * sa, y[1] * ca - x[1] * sa, y[2] * ca - x[2] * sa] };
});
const S_IKO = srodki(IKO, IKO), S_OKTA = srodki(OKTA, OKTA, (i) => i * 1.9 + 0.6), S_SZESC = srodki(SZESC, SZESC), S_CZW = srodki(CZW, CZW), S_PRZ = srodki(PRZ, PRZ), S_OKTA2 = srodki(OKTA, SZESC);

const smooth = (a: number, b: number, x: number) => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const haszK = (x: number, y: number, z: number) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Szum gładki 0..1 (siatka, interpolacja) — „pędzel”, mgła, warstwice. */
function szum(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w);
  const l = (p: number, q: number, t: number) => p + (q - p) * t;
  return l(l(l(haszK(i, j, k), haszK(i + 1, j, k), a), l(haszK(i, j + 1, k), haszK(i + 1, j + 1, k), a), b), l(l(haszK(i, j, k + 1), haszK(i + 1, j, k + 1), a), l(haszK(i, j + 1, k + 1), haszK(i + 1, j + 1, k + 1), a), b), c);
}
/** Raster kropek (sześciokątny) w płaszczyźnie stycznej: 0..1 — odległość od środka oczka. */
const raster = (x: number, y: number, g: number) => { const v = y * g / 0.866, r = Math.round(v), u = x * g + (r & 1) * 0.5; return Math.hypot(u - Math.round(u), (v - r) * 0.866) * 2; };

/** Wynik punktu: barwa A, barwa B, udział B, jasność, szew (0..1). Jeden obiekt — bez przydzielania pamięci na piksel. */
const O = { a: 0, b: 0, m: 0, s: 1, szew: 0 };
const ust = (a: number, b = a, m = 0, s = 1) => { O.a = a; O.b = b; O.m = m; O.s = s; };

// 32 panele ściętego dwudziestościanu (dokładne płaszczyzny ścian: pięciokąty dalej od środka niż sześciokąty)
const P = { pent: false, i: 0, d12: 0, d13: 0, drugiPent: false };
function panele(x: number, y: number, z: number) {
  let a = -9, b = -9, c = -9, ia = 0, ib = 0;
  for (let i = 0; i < 32; i++) { const s = i < 12 ? IKO[i] : DODE[i - 12], q = (x * s[0] + y * s[1] + z * s[2]) / (i < 12 ? 2.327 : 2.267); if (q > a) { c = b; b = a; ib = ia; a = q; ia = i; } else if (q > b) { c = b; b = q; ib = i; } else if (q > c) c = q; }
  P.pent = ia < 12; P.i = ia; P.d12 = a - b; P.d13 = a - c; P.drugiPent = ib < 12;
}
const L = { i: 0, a: 0, x: 0, y: 0 };
/** Najbliższy środek i współrzędne styczne (radiany). */
function blisko(sr: Srodek[], x: number, y: number, z: number) {
  let m = -2, k = 0; for (let i = 0; i < sr.length; i++) { const c = sr[i].c, q = x * c[0] + y * c[1] + z * c[2]; if (q > m) { m = q; k = i; } }
  const s = sr[k], a = Math.acos(m > 1 ? 1 : m), n = a > 1e-6 ? a / Math.sin(a) : 1;
  L.i = k; L.a = a; L.x = (x * s.e1[0] + y * s.e1[1] + z * s.e1[2]) * n; L.y = (x * s.e2[0] + y * s.e2[1] + z * s.e2[2]) * n;
}
const szew32 = () => { O.szew = 1 - smooth(0.0025, 0.009, P.d12); };

/** Pociągnięcia pędzla: 0 — tło, 1 / 2 — barwa; `a` wzdłuż, `b` w poprzek (radiany), `g` — pasm na radian, `m` — gęstość. */
function pociag(a: number, b: number, g: number, m: number, z: number): number {
  for (let w = 0; w < 2; w++) {
    const bb = b * g * (w ? 1.7 : 1) + w * 0.37, r = Math.floor(bb), h0 = haszK(r, w, z), aa = a * (w ? 2.1 : 1.5) + h0 * 13, c = Math.floor(aa), h = haszK(r, c, z + 5 + w); if (h > m) continue;
    const u = aa - c, dl = 0.35 + 0.6 * haszK(c, r, z + 9), sr = 0.5, t = Math.abs(bb - r - sr) * 2, kon = smooth(0, 0.12, u) * (1 - smooth(dl - 0.25, dl, u)), n = szum(a * 5 + r, b * 150, z + c), gr = (0.35 + 0.65 * haszK(r, c, z + 2)) * kon + 0.35 * (n - 0.5);
    if (t < gr && n > 0.22 + 0.4 * smooth(dl - 0.45, dl, u)) return haszK(r, c, z + 21) < 0.5 ? 1 : 2;
  }
  return 0;
}

/** Szew między dwoma najbliższymi panelami: `s` — odległość ze znakiem (panel o niższym numerze dodatni), `t` — położenie wzdłuż szwu
 *  (−1..1 między narożami), `n` — numer pary, `i`/`j` — panele, `w3` — odległość od trzeciego panelu (naroże). */
const E = { s: 0, t: 0, n: 0, i: 0, j: 0, w3: 0 };
type Siatka = { c: V[]; pol: number };
const G6: Siatka = { c: OKTA, pol: 0.577 }, G8: Siatka = { c: SZESC, pol: 0.707 * 0.816 }, G12: Siatka = { c: IKO, pol: 0.357 }, G4: Siatka = { c: CZW, pol: 0.816 };
function krawedz(g: Siatka, x: number, y: number, z: number) {
  let a = -9, b = -9, c = -9, ia = 0, ib = 0; const C = g.c;
  for (let i = 0; i < C.length; i++) { const s = C[i], q = x * s[0] + y * s[1] + z * s[2]; if (q > a) { c = b; b = a; ib = ia; a = q; ia = i; } else if (q > b) { c = b; b = q; ib = i; } else if (q > c) c = q; }
  const i = Math.min(ia, ib), j = Math.max(ia, ib), p = C[i], r = C[j], dx = p[0] - r[0], dy = p[1] - r[1], dz = p[2] - r[2], l = Math.hypot(dx, dy, dz), kx = p[1] * r[2] - p[2] * r[1], ky = p[2] * r[0] - p[0] * r[2], kz = p[0] * r[1] - p[1] * r[0], m = Math.hypot(kx, ky, kz) || 1;
  E.i = ia; E.j = ib; E.n = i * 31 + j; E.s = (x * dx + y * dy + z * dz) / l; E.t = (x * kx + y * ky + z * kz) / m / g.pol; E.w3 = (b - c) / l;
}
const tri = (x: number) => Math.abs((((x % 1) + 1) % 1) - 0.5) * 4 - 1; // fala trójkątna −1..1, szczyt w całkowitych
const zeb = (x: number) => ((x % 1) + 1) % 1;
/** Rastr zanikający: 1 — kropka, gdy pokrycie `m` (0..1) przekracza jej wielkość. */
const kropka = (x: number, y: number, g: number, m: number) => (m >= 1 ? 1 : m <= 0 ? 0 : raster(x, y, g) < 1.18 * Math.sqrt(m) ? 1 : 0);
const szewE = (d: number) => { O.szew = 1 - smooth(0.0025, 0.0095, Math.abs(d)); };

type Malarz = (x: number, y: number, z: number) => void;
const OSIE7: V[] = Array.from({ length: 7 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 7, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return N(Math.cos(a) * r, y + 0.13, Math.sin(a) * r); });
const OSIE7B: V[] = OSIE7.map((o) => (Math.abs(o[1]) < 0.9 ? N(o[2], 0, -o[0]) : N(0, -o[2], o[1]))), OSIE7C: V[] = OSIE7.map((o, i) => { const b = OSIE7B[i]; return [o[1] * b[2] - o[2] * b[1], o[2] * b[0] - o[0] * b[2], o[0] * b[1] - o[1] * b[0]] as const; });
const S_DODE = srodki(DODE, DODE);
const MALARZE: Partial<Record<WzorPilki, Malarz>> = {
  // ——— wzory turniejów kadr (PL4): przejścia barw, rastr, obwódki i szwy jak na piłkach ze zdjęć ———
  // trzy barwy gospodarza: cztery skręcone płaty z falującymi warstwami, złota obwódka, jasny trójkąt w środku
  trojfala(x, y, z) {
    krawedz(G4, x, y, z); szewE(E.s + 0.1 * Math.sin(E.t * 3) * (1 - E.t * E.t)); blisko(S_CZW, x, y, z); const a = L.a, f = Math.atan2(L.y, L.x) + 0.95 * a, fala = 0.15 * Math.sin(3 * f), r = 0.7 + fala, wew = 0.2 + 0.05 * Math.sin(3 * f + 2.1), c = [1, 2, 3, 5][L.i], d = [2, 3, 1, 3][L.i];
    if (a > r + 0.03) { ust(0, c, kropka(L.x, L.y, 50, 0.62 * (1 - smooth(r + 0.03, r + 0.24, a)))); return; } if (a > r) { ust(4, 4, 0, 1.08); return; } if (a > r - 0.016) { ust(0); return; } if (a < wew) { if (a > wew - 0.02) { ust(4); return; } ust(0, c, 0.1 * smooth(0, wew, a)); return; }
    const q = (a - wew) / (r - wew), w = zeb(q * 5 + 0.22 * Math.sin(3 * f + q * 4)), k = Math.floor(q * 5 + 0.22 * Math.sin(3 * f + q * 4)); if (w < 0.07) { ust(0, c, 0.35); return; } ust(c, d, k === 3 ? 0.55 * smooth(0.1, 1, w) : 0, (0.8 + 0.34 * w) * (raster(L.x, L.y, 66) < 0.5 ? 0.93 : 1));
  },
  // skrzydła: czarny półksiężyc przechodzący rastrem w biel, w środku barwny klin z nacięciami
  skrzydla(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s + 0.07 * Math.sin(E.t * 2.6)); blisko(S_OKTA, x, y, z); const X = L.x, Y = L.y, r1 = Math.hypot(X + 0.05, Y), r2 = Math.hypot(X - 0.13, Y - 0.05), f = Math.atan2(Y, X), k = L.i % 2 ? 2 : 3, zew = 0.6;
    if (r1 < zew && r2 > 0.46) { const s = smooth(zew - 0.13, zew, r1); ust(1, 0, kropka(X, Y, 46, 1.15 - 1.1 * s) ? 0 : 1, 1 + 0.5 * smooth(0.46, 0.6, r2)); return; }
    // trzy zakrzywione pióra różnej długości wychodzące z półksiężyca (bez środka i symetrii — nie może przypominać znaku ostrzegawczego)
    for (let n = 0; n < 3; n++) { const d = 0.1 + n * 0.125, W = 0.046 - n * 0.008, w = Y + X * 0.35 - 0.24 + d * 1.35 - 0.55 * (X - 0.1) * (X - 0.1), kon = 0.36 - n * 0.09, u = (X + 0.3) / (kon + 0.3); if (u > 0 && u < 1 && r2 < 0.44) { const g = W * Math.sin(Math.PI * Math.min(1, u * 0.62 + 0.36)); if (Math.abs(w) < g) { ust([k, 3, k === 2 ? 3 : 2][n], 1, 0.5 * (1 - smooth(0, 0.45, u)), 0.92 + 0.3 * ((w / g) * 0.5 + 0.5)); return; } if (Math.abs(w) < g + 0.007) { ust(0, 1, 0.3); return; } } }
    ust(0, 1, kropka(X, Y, 46, 0.3 * (1 - smooth(zew, zew + 0.12, r1))));
  },
  // trzy ciemne łuki wokół piłki z rastrową krawędzią, srebrne kształty prędkości i neonowa linia
  szprychy(x, y, z) {
    panele(x, y, z); szew32(); O.szew *= 0.7; const OS: V[] = [N(0.3, 1, 0.2), N(1, -0.2, 0.6), N(-0.5, 0.3, 1)];
    for (let k = 0; k < 3; k++) {
      const o = OS[k], n = OS[(k + 1) % 3], b = N(n[1] * o[2] - n[2] * o[1], n[2] * o[0] - n[0] * o[2], n[0] * o[1] - n[1] * o[0]), c: V = [o[1] * b[2] - o[2] * b[1], o[2] * b[0] - o[0] * b[2], o[0] * b[1] - o[1] * b[0]], l = Math.atan2(x * c[0] + y * c[1] + z * c[2], x * b[0] + y * b[1] + z * b[2]);
      const s = x * o[0] + y * o[1] + z * o[2] + 0.13 * Math.sin(2 * l + k), W = 0.06 + 0.055 * (0.5 + 0.5 * Math.sin(l + k * 2)), v = Math.abs(s);
      if (v < W) { const e = s > 0 ? smooth(W * 0.35, W, v) : 0; if (e > 0 && !kropka(l * 0.9, s, 44, 1.1 - e)) { ust(0, 1, 0.12); return; } const pr = zeb(l * 5 + v * 9); ust(1, 2, v < 0.007 ? 0.75 : pr < 0.09 && v > 0.02 ? 0.3 : 0, 1 + 0.5 * (v / W)); return; }
      if (s < 0 && v > W + 0.022 && v < W + 0.043) { ust(3); return; } if (s < 0 && v > W + 0.065 && v < W + 0.115) { const u = zeb(l * 2.6 + v * 5); if (u < 0.42) { ust(2, 0, 0.6 * smooth(0, 0.42, u), 0.95 + 0.15 * u); return; } }
    }
    ust(0, 2, 0.05);
  },
  // zagnieżdżone romby na krawędziach dwudziestościanu, metaliczne przejście barwy, drobne romby w narożach
  romby(x, y, z) {
    krawedz(G12, x, y, z); const u = Math.abs(E.s) / 0.33, v = Math.abs(E.t) * 0.357 / 0.35, r = u + v; panele(x, y, z); O.szew = 0.75 * (1 - smooth(0.0025, 0.009, P.d12)); const st = (E.s > 0 ? 1 : 0) + (E.t > 0 ? 2 : 0), sw = [1.14, 0.84, 0.94, 1.24][st];
    if (r < 0.15) { ust(2, 2, 0, sw); return; } if (r < 0.21) { ust(0); return; } if (r < 0.5) { ust(1, 3, 0.5 * smooth(0.2, 0.5, r), sw * (zeb(r * 34) < 0.16 ? 0.85 : 1)); return; } if (r < 0.545) { ust(0); return; } if (r < 0.6) { ust(3, 1, 0.3); return; } if (r < 0.64) { ust(0); return; }
    if (r < 0.86) { ust(0, 1, kropka(E.s, E.t * 0.357, 52, 0.75 * (1 - smooth(0.64, 0.86, r)))); return; } blisko(S_IKO, x, y, z); const q = Math.abs(L.x) + Math.abs(L.y); if (q < 0.055) { ust(2, 1, 0.3); return; } if (q > 0.07 && q < 0.085) { ust(1); return; } ust(0);
  },
  // szlifowane trójkąty na ścianach dwudziestościanu, trzy odcienie na trójkąt, falista linia między nimi
  geometria(x, y, z) {
    krawedz(G12, x, y, z); szewE(E.s + 0.05 * Math.sin(E.t * 4)); const fw = Math.abs(E.s - 0.03 * Math.sin(E.t * 9)); blisko(S_DODE, x, y, z); const a = L.a, f = Math.atan2(L.y, L.x) + Math.PI / 3, s = 2 * Math.PI / 3, k = Math.round(f / s), g = f - k * s, h = a * Math.cos(g), w = a * Math.sin(g), kol = L.i % 2 ? 1 : 2, H = 0.205;
    if (h < H) { if (h > H - 0.012) { ust(kol, kol, 0, 0.72); return; } if (h > H - 0.022) { ust(0); return; } if (h < 0.06) { ust(((k % 3) + 3) % 3 === 0 ? 3 : 0, kol, 0.15); return; } if (h < 0.07) { ust(0); return; } const j = ((k % 3) + 3) % 3; ust(kol, j === 1 ? 3 : 0, (j === 1 ? 0.6 : 0.28) * smooth(0.06, H, h), [1.12, 0.92, 0.76][j] * (zeb((h + w) * 26) < 0.1 ? 1.2 : 1)); return; }
    if (fw < 0.0075) { ust(3); return; } if (fw > 0.017 && fw < 0.0215) { ust(3, 0, 0.45); return; } ust(0, kol, kropka(L.x, L.y, 52, 0.5 * (1 - smooth(H, H + 0.1, h))));
  },
  // siedem wstęg o zmiennej szerokości, barwa przechodzi wzdłuż wstęgi, cienkie linie towarzyszące
  linie(x, y, z) {
    panele(x, y, z); szew32(); O.szew *= 0.7;
    for (let k = 0; k < 7; k++) { const o = OSIE7[k], b = OSIE7B[k], c = OSIE7C[k], s = x * o[0] + y * o[1] + z * o[2], l = Math.atan2(x * c[0] + y * c[1] + z * c[2], x * b[0] + y * b[1] + z * b[2]), W = 0.012 + 0.036 * Math.pow(0.5 + 0.5 * Math.cos(l - k), 2), v = Math.abs(s), kol = 1 + (k % 3), nas = 1 + ((k + 1) % 3);
      if (v < W + 0.007) { if (v > W) { ust(0); return; } ust(kol, nas, smooth(-0.5, 0.9, Math.sin(l + k)), 0.9 + 0.28 * (s / W * 0.5 + 0.5)); return; } if (W > 0.03 && v > W + 0.016 && v < W + 0.0205) { ust(kol, 0, 0.2); return; } if (W > 0.036 && s > 0 && v > W + 0.022 && v < W + 0.07 && kropka(l * 0.97, s, 50, 0.6 * (1 - (v - W - 0.022) / 0.048))) { ust(kol, 0, 0.15); return; } }
    ust(0, 4, 0.04);
  },
  // mozaika zellij: ośmioramienne gwiazdy z przeplotem, krzyże między nimi, białe fugi
  zellij(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA2, x, y, z); const a = L.a, f = Math.atan2(L.y, L.x), s = Math.PI / 4, g = Math.abs(zeb(f / s) - 0.5) * s, kw = (R: number) => R * Math.SQRT1_2 / Math.cos(Math.PI / 8 - g), kol = L.i % 2 ? 1 : 2, dr = kol === 1 ? 2 : 1, R = kw(0.62), R2 = kw(0.42), R3 = kw(0.26), fu = 0.007, sek = Math.floor(f / s + 40), pol = zeb(f / s) > 0.5;
    if (a < 0.07) { ust(3); return; } if (a < 0.082) { ust(0); return; } if (a < R3) { ust(kol, 3, 0.12, pol ? 1.12 : 0.86); return; } if (a < R3 + 2 * fu) { ust(0); return; } if (a < R2) { const p = zeb(f / s) * s - s / 2; if (Math.abs(Math.abs(p) * a - 0.045) < 0.005) { ust(0); return; } ust(sek & 1 ? 3 : dr, 0, 0.04, pol ? 1.08 : 0.9); return; } if (a < R2 + 2 * fu) { ust(0); return; } if (a < R) { ust(kol, dr, 0, zeb((a - R2) * 30) < 0.14 ? 1.45 : 0.98); return; } if (a < R + 2 * fu) { ust(0); return; } if (a < R + 0.035) { ust(3); return; }
    blisko(S_SZESC, x, y, z); const b = L.a, q = Math.atan2(L.y, L.x), g6 = Math.abs(zeb(q / (Math.PI / 3)) - 0.5) * 2, R6 = 0.075 + 0.075 * g6; if (b < 0.035) { ust(3); return; } if (b < R6) { ust(dr, 3, 0.1, zeb(q / (Math.PI / 3)) > 0.5 ? 1.1 : 0.85); return; } if (b < R6 + 0.012) { ust(0); return; } if (b < R6 + 0.019) { ust(kol); return; } ust(0);
  },
  // 32 panele: barwny pięciokąt z połyskiem i jasną ramką, w sześciokątach cienka linia i rastr od pięciokąta
  klasyczny(x, y, z) {
    panele(x, y, z); szew32(); if (P.pent) { blisko(S_IKO, x, y, z); if (P.d12 > 0.014 && P.d12 < 0.02) { ust(0); return; } ust(1, 2, P.d12 < 0.014 ? 0 : 0.75 * smooth(-0.16, 0.24, L.x * 0.6 - L.y * 0.8), 1.12 - 0.5 * L.a); return; }
    if (P.d12 > 0.026 && P.d12 < 0.031) { ust(P.drugiPent ? 1 : 4, 0, P.drugiPent ? 0 : 0.3); return; } const c = P.drugiPent ? kropka(x * 1.3 + z, y * 1.2, 44, 0.5 * (1 - smooth(0.03, 0.09, P.d12))) : 0; ust(0, 3, c * 0.8);
  },
  // Betclic 1./2./3. Liga: 32 panele, pięciokąty z „odciskiem” z łuków (pomarańcz ↔ ciemna czerwień), ciemne groty między sześciokątami,
  // jasne pierścienie i krótkie akcenty w narożach — zdjęcia pgsport.pl (piłka 1. i 2. ligi jest ta sama, różni je znak ligi)
  szlif(x, y, z) {
    panele(x, y, z);
    if (P.pent) { blisko(S_IKO, x, y, z); const r = Math.hypot(L.x + 0.05, L.y - 0.06), pas = Math.abs((r * 34) % 1 - 0.5) * 2, zab = Math.abs((r * 34) % 1 - 0.5) * 0.09, ciemno = smooth(-0.012, 0.012, L.y * 0.9 + L.x * 0.45 + zab - 0.03); ust(1, 2, ciemno > 0.5 ? 1 - 0.55 * smooth(0.86, 1, pas) : 0.75 * smooth(0.72, 0.9, pas), 1 - 0.1 * r); }
    else {
      const ai = (() => { let m = -2; for (const c of IKO) { const q = x * c[0] + y * c[1] + z * c[2]; if (q > m) m = q; } return Math.acos(m > 1 ? 1 : m); })(), c = DODE[P.i - 12], a = Math.acos(Math.min(1, x * c[0] + y * c[1] + z * c[2]));
      if (a > 0.348 && ai < 0.475) ust(2, 1, 0.25 * smooth(0.4, 0.475, ai)); else if (a > 0.328) ust(4, 0, 0.35);
      else if (P.d12 > 0.03 && P.d12 < 0.0355 && P.d13 < 0.07) { const h = haszK(P.i, Math.round((x + y * 2 + z * 3) * 2.2), 7); ust(h < 0.4 ? 5 : h < 0.7 ? 3 : 4); }
      else ust(0, 4, 0.1 * smooth(0.2, 0.33, a));
    }
    szew32();
  },
  // Futsal Ekstraklasa: 32 panele, rozpryski błękitu, czerni i czerwieni w pięciokątach, podwójny neonowy pas, gwiazda z cienkich obwódek — sportano.pl
  mimas(x, y, z) {
    panele(x, y, z); blisko(S_IKO, x, y, z); const s = 2 * Math.PI / 5, f = Math.atan2(L.y, L.x), k5 = Math.round(f / s), g = f - k5 * s, u = L.a * Math.cos(g), w = Math.abs(L.a * Math.sin(g)); szew32();
    const ob = L.i * 2.4, px = L.x * Math.cos(s * (L.i % 5)) + L.y * Math.sin(s * (L.i % 5)), py = L.y * Math.cos(s * (L.i % 5)) - L.x * Math.sin(s * (L.i % 5)); // px — ku narożu, w które celuje neonowy pas
    const pas = (q: number, k: number, d: number) => Math.abs(py - q) < 0.021 && px > k - py * 0.8 && px < d; if (pas(-0.032, -0.03, 0.5) || pas(0.034, -0.13, 0.5)) { const ci = zeb((px + py * 0.8) * 10.5); if (!(px > 0.2 && ci < 0.1)) { if (P.pent || px < 0.47) { ust(3); return; } } else { ust(2); return; } }
    if (P.pent) {
      if (P.d12 < 0.01) { ust(5); return; } if (P.d12 > 0.017 && P.d12 < 0.0245) { ust(0); return; } const prz = Math.abs(px * 0.55 + py * 0.84 + 0.05) < 0.0045; if (prz) { ust(0); return; }
      const n = szum(px * 7 + ob, py * 46, 3), n2 = szum(px * 16 + ob, py * 90, 5), pole = px * 0.6 - py * 0.8 + 0.22 * (n - 0.5); if (Math.abs(zeb(px * 9 + 0.05 * n) - 0.5) < 0.018) { ust(2); return; }
      ust(pole > 0.13 ? (n2 > 0.66 ? 2 : 5) : pole > -0.02 ? (n > 0.54 ? 2 : n2 > 0.5 ? 1 : 5) : n > 0.47 ? (n2 > 0.7 ? 2 : 1) : n2 > 0.62 ? 5 : 2); return;
    }
    const R = 0.548, sz = 0.172 * Math.pow(Math.max(0, (R - u) / 0.26), 1.12), d = sz - w; if (u > 0.2 && u < R && d > 0) { const c = d * 1; ust(c < 0.0075 ? 2 : c < 0.0165 ? 5 : c < 0.0235 ? 0 : c < 0.032 ? 5 : 1, c < 0.032 ? 0 : 2, c < 0.032 ? 0 : 0.35 * szum(u * 40, w * 12, L.i)); return; }
    ust(0, 4, raster(L.x, L.y, 46) > 0.86 ? 0.16 : 0);
  },
  // Piłka o czterech panelach ze skręconymi szwami: sześć ciemnych, zagiętych płatów z rastrem, barwne pasy na końcach, strzałki i kreski —
  // Ekstraklasa PRO 26/27 i Conext 26 Pro Sala (sportano.pl, unisportstore.com), Superpuchar UEFA 2026 (footyheadlines.com)
  jubileusz(x, y, z) {
    blisko(S_OKTA, x, y, z); const X = L.x + 0.5, r = Math.hypot(X, L.y), t = Math.atan2(L.y, X), at = Math.abs(t), lx = L.x, ly = L.y, zal = 0.045 * tri(t * 1.55 + 0.2), wew = 0.31 + zal * 0.8 + 0.09 * at, zew = 0.79 - 0.13 * at * at + zal; let m = 9, q = -9;
    for (const c of CZW) { const k = x * c[0] + y * c[1] + z * c[2]; if (k > q) { m = q; q = k; } else if (k > m) m = k; } O.szew = 1 - smooth(0.006, 0.02, q - m + 0.09 * (szum(x * 1.7 + 5, y * 1.7, z * 1.7) - 0.5));
    if (at < 1.2 && r > wew && r < zew) {
      const v = (r - wew) / (zew - wew), sk = t + (v - 0.5) * (t > 0 ? -0.34 : 0.3), as = Math.abs(sk), k = raster(lx, ly, 27), kr = raster(lx, ly, 70), klin = v > 0.52 && Math.abs(sk + 0.16) < 0.17 * smooth(0.42, 1, v); // ku końcom: błękit → lazur → srebro z rastrem
      if (as > 1.0) { ust(4, 0, kr < 0.9 * smooth(1.0, 1.2, as) ? 0.85 : 0, 1.02 - 0.12 * v); return; } if (as > 0.78) { ust(2, 3, smooth(0.8, 0.98, as + 0.12 * (v - 0.5)), 1.08); return; } if (klin) { ust(3, 2, smooth(-0.24, 0.02, sk), 1.06); return; }
      const sr = Math.hypot(r - 0.52, (t - 0.34) * 0.5), zn = Math.abs(sr - 0.032) < 0.0032 || Math.abs(sr - 0.016) < 0.0026 || sr < 0.006; if (zn) { ust(4, 1, 0.15); return; } O.szew = Math.max(O.szew, 0.8 * (1 - smooth(0.004, 0.013, Math.abs(r - 0.56 + 0.05 * at)))); if (k < 0.8) ust(2, 1, 0.12 + 0.3 * smooth(0.35, 0.8, k)); else ust(1, 1, 0, 0.62); return;
    }
    const cx = lx - 0.38, cy = Math.abs(ly + 0.05), f = cx + cy * 0.8, st = cy < 0.05 && ((f > 0 && f < 0.014) || (f > 0.028 && f < 0.042)), kre = Math.abs(r - 0.86) < 0.0045 && t > 0.42 && t < 0.62 && zeb(t * 22) < 0.55, bl = at > 1.24 && at < 1.31 && r > 0.42 && r < 0.62; // strzałki, kreski, szare zakończenie
    if (st) ust(3); else if (kre) ust(1); else if (bl) ust(4, 1, 0.12); else if (at > 1.2 && at < 1.24 && r > wew && r < zew && zeb(r * 26) > (at - 1.2) * 24) ust(4, 1, 0.2); else ust(0, 4, 0.1 * O.szew);
  },
  // Liga Mistrzów 26/27: 12 gwiazd stykających się ramionami, ciemna obwódka z opalizującym brzegiem, mgła w gwiazdach i na bieli — zdjęcia
  // prasowe (insideworldfootball.com, goal.com)
  gwiazdy(x, y, z) {
    blisko(S_IKO, x, y, z); const f = Math.atan2(L.y, L.x), s = 2 * Math.PI / 5, g = Math.abs((((f + s / 2) % s) + s) % s - s / 2), ta = Math.tan(Math.min(1.2, L.a)), T = 0.617, v = 0.31, px = ta * Math.cos(g), py = ta * Math.sin(g), vx = v * Math.cos(s / 2), vy = v * Math.sin(s / 2), dx = vx - T, dy = vy, dl = Math.hypot(dx, dy), sd = ((px - T) * dy - py * dx) / dl; // < 0 wnętrze gwiazdy
    const n = szum(x * 3 + 7, y * 3, z * 3), n2 = szum(x * 5, y * 5 + 3, z * 5);
    if (Math.abs(sd) < 0.02) ust(3, 2, n2 > 0.62 ? 0.4 : 0); else if (sd < 0) { const br = smooth(-0.062, -0.02, sd), h = ((f / (2 * Math.PI) + n * 0.7 + L.i * 0.37) % 1 + 1) % 1 * 4, j = Math.floor(h), kol = [1, 2, 5, 6]; if (sd > -0.045) ust(kol[j % 4], kol[(j + 1) % 4], h - j); else { const k = raster(L.x, L.y, 60); ust(kol[j % 4], 0, 0.42 + 0.4 * n2 - 0.25 * br + (k > 0.75 ? 0.12 : 0), 0.96); } }
    else ust(0, n > 0.5 ? 1 : 2, 0.5 * smooth(0.45, 0.85, n2) * (0.4 + 0.6 * szum(x * 24, y * 6, z * 6)));
    O.szew = 0.55 * (1 - smooth(0.004, 0.014, Math.abs(sd)));
  },
  kanciasta(x, y, z) { energia(x, y, z, false); },
  lukowa(x, y, z) { energia(x, y, z, true); },
  // Odłamek (IV ligi z tym dostawcą): grafitowe trójkąty z rozmazanymi narożami i czerwone łuki pędzla wokół jasnych pól — zdjęcie K-PZPN (kpzpn.pl)
  odlamki(x, y, z) {
    panele(x, y, z); szew32(); O.szew *= 0.8; blisko(S_CZW, x, y, z); const s = 2 * Math.PI / 3, f = Math.atan2(L.y, L.x), f0 = f - Math.round(f / s) * s, g = Math.abs(f0), a = L.a, u = a * Math.cos(f0), w = a * Math.sin(f0), aw = Math.abs(w), n = szum(u * 26, w * 60, L.i), n2 = szum(u * 9 + 4, w * 9, L.i + 5), ty = raster(L.x, L.y, 40) > 0.74;
    const R = 0.285 / Math.cos(s / 2 - g), ram = u > 0.3 && aw < 0.135 - 0.06 * (u - 0.3) + 0.03 * (n2 - 0.5), sm = smooth(0.5, 0.74, u + 0.16 * (n - 0.5)), oko = (u - 0.56) ** 2 / 0.0042 + (aw - 0.012) ** 2 / 0.0012 < 0.8 + 0.5 * n; // naroża rozmazane, z jasnym okiem pędzla
    if ((a < R || ram) && u < 0.76) { if (oko) { ust(0, 1, 0.12 * n); return; } if (n * 0.75 + n2 * 0.35 > 1.02 - 0.95 * sm) { ust(0, 1, 0.3 * (1 - sm)); return; } const cz = smooth(0.38, 0.56, u + 0.12 * (n2 - 0.5)); ust(1, 1, 0, (ty ? 1.16 : 1) * (1 - 0.5 * cz * (0.4 + 0.6 * n))); return; }
    if (a < R + 0.09 && u > 0.4 && n2 * n > 0.33 + 1.6 * (a - R)) { ust(0, 1, 0.4); return; }
    blisko(S_PRZ, x, y, z); const f2 = Math.atan2(L.y, L.x) + 0.35, h = f2 - Math.round(f2 / s) * s, r = L.a, T = h / (s / 2), n3 = szum(h * 7, r * 70, L.i), W = 0.135 * Math.pow(Math.max(0, 1 - T * T), 0.35) + 0.02, sr = 0.44 + 0.05 * T, kon = smooth(0.78, 1.04, Math.abs(T) + 0.22 * (n3 - 0.5));
    if (Math.abs(r - sr) < W && n3 > kon * 0.95) { const cm = szum(h * 5 + 2, r * 14, L.i + 9), c = smooth(0.62, 0.8, cm) * (T > 0.1 ? 1 : 0.25); ust(2, c > 0.3 ? 1 : 3, c > 0.3 ? 0.35 * c : 0.5 * smooth(0.2, 1, -T), ty ? 0.93 : 1.03); return; } ust(0, 4, 0.05);
  },
  // Cyklon (Zachodniopomorski ZPN od IV ligi do klasy B): białe wklęsłe trójkąty w granatowej ramie i skręcone przejścia koral → granat → turkus → żółć —
  // zdjęcia sklepu producenta i butyzakupy.pl; związek zobowiązuje kluby do gry tą piłką (zzpn.pl)
  cyklon(x, y, z) {
    blisko(S_CZW, x, y, z); const s = 2 * Math.PI / 3, f = Math.atan2(L.y, L.x), g = Math.abs((((f + s / 2) % s) + s) % s - s / 2), r = 0.4 + 0.2 * Math.pow(1 - g / (s / 2), 1.5), a = L.a; O.szew = 1 - smooth(0.004, 0.014, Math.min(Math.abs(a - r), Math.abs(a - r - 0.075)));
    if (a < r) { ust(0, 4, raster(L.x, L.y, 50) > 0.8 ? 0.12 : 0); return; }
    if (a < r + 0.075) { const k = a - r; ust(k > 0.022 && k < 0.036 && g > 0.16 ? 5 : 1, 5, g < 0.13 && k > 0.02 && k < 0.055 ? 0.9 : 0); return; }
    const f2 = f + a * 1.6, t = ((f2 / s) % 1 + 1) % 1, k = raster(L.x, L.y, 58) * 0.16 - 0.08, q = t + k;
    if (t < 0.2) ust(0); else if (t < 0.42) ust(0, 2, smooth(0.2, 0.4, q)); else if (t < 0.55) ust(2, 1, smooth(0.42, 0.5, q)); else if (t < 0.74) ust(1, 5, smooth(0.55, 0.74, q)); else if (t < 0.88) ust(5, 3, smooth(0.74, 0.84, q)); else ust(3, 2, smooth(0.86, 0.95, q)); if (t > 0.965) ust(2, 0, smooth(0.965, 1, t));
  },
  // Plaża — rozgrywki międzynarodowe: sześć wyprofilowanych paneli, granatowe obszycie, różowe pola z warstwicami — piłka 2026 organizatora (store.beachsoccer.com)
  topografia(x, y, z) {
    const w = 0.34, qx = Math.abs(x + w * y * z), qy = Math.abs(y + w * z * x), qz = Math.abs(z + w * x * y), m1 = Math.max(qx, qy, qz), m2 = qx + qy + qz - m1 - Math.min(qx, qy, qz), e = m1 - m2; O.szew = 1 - smooth(0.012, 0.04, e);
    const os = m1 === qx ? 0 : m1 === qy ? 1 : 2, u = os === 0 ? y : os === 1 ? z : x, v = os === 0 ? z : os === 1 ? x : y, n = szum(x * 2.6 + 3, y * 2.6 + 1, z * 2.6), poz = smooth(-0.05, 0.3, Math.abs(v) - 0.28 + 0.2 * (n - 0.5));
    if (e < 0.045) { ust(3); return; } const luk = Math.hypot(u - 0.1, v); if (poz < 0.35 && ((luk > 0.36 && luk < 0.375) || (luk > 0.395 && luk < 0.402)) && u < 0.1) { ust(luk < 0.38 ? 3 : 4); return; }
    const w2 = (n * 13 + szum(x * 6, y * 6, z * 6) * 1.6) % 1, linia = poz > 0.22 && Math.abs(w2 - 0.5) < 0.085; if (linia) ust(4, 1, 0.12); else ust(1, 2, poz);
  },
  // Gwiazda (IV i V liga oraz finał pucharu w Małopolsce): sześć czteroramiennych gwiazd z cienkich pasków, dwie połówki ramienia w przeciwnym
  // tonie, dwanaście białych rombów z turkusową obwódką i czarnymi narożnikami — zdjęcia sportano.pl, umowa malopolskizpn.pl
  wiatrak(x, y, z) {
    blisko(S_OKTA2, x, y, z); const f = Math.atan2(L.y, L.x), s = Math.PI / 2, f0 = (((f + s / 2) % s) + s) % s - s / 2, g = Math.abs(f0), ta = Math.tan(Math.min(1.3, L.a)), px = ta * Math.cos(g), py = ta * Math.sin(g);
    const T = 1.4142, vx = 0.222, dl = Math.hypot(T - vx, vx), wy = 0.075 * Math.sin(Math.PI * Math.min(1, Math.max(0, (px - vx) / (T - vx)))), sd = ((px - vx) * vx + (py - vx) * (T - vx)) / dl - wy, dk = 1 / (1 + ta * ta) * 1.35 + 0.12, e = sd * dk; // < 0 wnętrze gwiazdy
    const gr = 0.008 + 0.022 * (1 - smooth(vx, 1.15, px)), wn = Math.abs(px - vx) * dk; O.szew = 1 - smooth(0.003, 0.012, Math.abs(e - 0.004));
    if (e < 0) {
      if (px < vx + 0.4 && wn < 0.007) { ust(0, 4, 0.3); O.szew = 1; return; } if (e > -0.008) { ust(0); return; }
      const pas = px > vx ? px - vx : px * 0.92, ile = px > vx ? 30 : 46, k = Math.abs(((pas * ile * (0.65 + 0.35 * dk)) % 1 + 1) % 1 - 0.5) * 2, luk = px > vx ? py > 0.125 * (1 - (px - vx) / (T - vx)) + 0.02 : py > 0.42 * px, bok = f0 > 0, ciem = luk !== bok, gb = 0.12 + 0.4 * smooth(0, 0.28, px > vx ? py : py * 1.3);
      if (ciem) ust(1, 2, k < gb * 0.62 ? 0.95 : 0.02); else ust(2, 1, k < gb * 0.85 ? 1 : 0.05, 1.04 - 0.1 * smooth(0, 1, px)); return;
    }
    if (e > 0.009 && e < 0.009 + gr) { ust(3); return; }
    const c = e - 0.085, d2 = Math.hypot(px - vx, py - vx) * dk; if (c > 0 && c < 0.0085 * (1 - smooth(0.12, 0.3, d2)) && d2 < 0.32) { ust(1); return; } ust(0, 4, 0.03);
  },
  // Kula ognia (1. i 2. Liga Futsalu, puchary, kobiety, młodzież — piłka federacji do 2030): biały pas równikowy między dwoma szwami, pociągnięcia
  // pędzla w czerwieni i żółci, czarne kreski wzdłuż szwów, trójkątne pola ku biegunom — zdjęcia magic-sport.com, desportivo.pl (pzpn.pl)
  pedzel(x, y, z) {
    const lon0 = Math.atan2(z, -x), kw = Math.round(lon0 / (Math.PI / 2)), lon = lon0, lp = lon0 - kw * Math.PI / 2, ay = Math.abs(y), B0 = 0.37; let e = Math.abs(ay - B0);
    if (ay < B0) { // cztery panele pasa: znak pośrodku każdego, pędzel gęstnieje ku szwom
      e = Math.min(e, Math.PI / 4 - Math.abs(lp)); O.szew = 1 - smooth(0.003, 0.012, e); const wol = (1 - smooth(0.34, 0.62, Math.abs(lp + y * 0.35))) * (1 - smooth(0.2, 0.36, ay)), nr = ((kw % 4) + 4) % 4;
      ust(pociag(lp * 0.74 + y * 0.67, y * 0.74 - lp * 0.67, 13, 0.66 * (1 - wol) + 0.03, 3 + nr * 40)); return; }
    const n = 5, s = 2 * Math.PI / n, st = y > 0 ? 0 : s / 2, q = (((lon + st) % s) + s) % s - s / 2, r = Math.acos(Math.min(1, ay)), w = q * Math.sin(r), do2 = Math.abs(Math.abs(w) - (s / 2) * Math.sin(r)), rS = Math.acos(B0); e = Math.min(e, do2); O.szew = 1 - smooth(0.003, 0.012, e);
    const u = (rS - r), kr = szum(lon * 26, r * 5, 3), kr2 = szum(r * 26, lon * 4, 8); // czarne kreski: przy szwie równika i po obu stronach szwów ku biegunowi
    if (u > 0.018 && u < 0.018 + 0.03 * smooth(0, 0.1, s / 2 - 0.08 - Math.abs(q)) * smooth(0.1, 0.22, Math.abs(q)) * (0.55 + 0.7 * kr)) { ust(4); return; }
    if (do2 > 0.018 && do2 < 0.018 + 0.03 * smooth(0.12, 0.3, r) * (1 - smooth(rS - 0.4, rS - 0.12, r)) * (0.6 + 0.7 * kr2)) { ust(4); return; }
    const tr = Math.abs(w) - 0.52 * (u + 0.02) + 0.0; // białe trójkątne pole pośrodku panelu, dookoła pędzel
    if (Math.abs(tr) < 0.006 && u < 0.62) { ust(2); return; } const m = tr < 0 ? 0 : 0.7, zn = w > 0 ? 1 : -1; if (!m) { ust(0, 4, 0.02); return; }
    ust(pociag(r * 0.86 + w * zn * 0.5, w * 0.86 - r * zn * 0.5, 13, m, y > 0 ? 11 : 17) || 0);
  },
  // Kręgi (MŚ w beach soccerze 2025): nachodzące na siebie koła — fiolet, granat i koral, wspólne pola w cienką linię — zdjęcie z turnieju
  kola(x, y, z) {
    let n1 = 0, r1 = 9, n2 = 0, r2 = 9; for (let i = 0; i < 12; i++) { const c = IKO[i], a = Math.acos(Math.min(1, Math.max(-1, x * c[0] + y * c[1] + z * c[2]))); if (a < 0.62) { n1++; } if (a < r1) r1 = a; }
    for (let i = 0; i < 20; i++) { const c = DODE[i], a = Math.acos(Math.min(1, Math.max(-1, x * c[0] + y * c[1] + z * c[2]))); if (a < 0.42) n2++; if (a < r2) r2 = a; }
    panele(x, y, z); szew32(); O.szew *= 0.55; blisko(S_IKO, x, y, z); const par = L.i % 3, q = S_IKO[L.i], k1 = Math.abs(((Math.acos((x * q.e1[0] + y * q.e1[1] + z * q.e1[2]) * 0.999) * 50 + 6 * L.y * L.y) % 1) - 0.5) * 2, k = k1;
    const ciemny = par !== 1; // co trzecie koło koralowe, reszta fiolet i granat
    if (n1 >= 2) { if (n2) ust(par === 1 ? 0 : 3, 0, par === 1 ? 0 : k > 0.55 ? 0.7 : 0); else ust(2, 1, k > 0.6 ? 0.5 : 0); return; }
    if (n2) { ust(ciemny ? 0 : 3, 2, ciemny && par === 2 && k > 0.42 ? 0.8 : 0); return; }
    if (r1 < 0.2 && par === 0) ust(2); else if (par === 1) ust(3, 0, r1 < 0.3 ? 0 : k > 0.55 ? 0.4 : 0); else ust(1, 2, k > 0.55 ? 0.6 : 0);
  },
  // ——— PROJEKTY GRY (rozgrywki bez znanej piłki): ta sama technika co wzory ze zdjęć — wygięte szwy paneli, przejścia barw, rastr, cienkie linie,
  // jasne pole pod znak. Motyw z regionu związku.
  // Pomorze: grzywacze wzdłuż falującego szwu, piana z rastra
  fale(x, y, z) {
    krawedz(G6, x, y, z); const k = Math.max(0, 1 - E.t * E.t), s = E.s + 0.15 * Math.sin(E.t * 3.6) * k, v = Math.abs(s), g = s > 0 ? 1 : -1, gr = 0.045 + 0.1 * k * (0.6 + 0.4 * Math.sin(E.t * 5 + g)), pi = 0.028 * Math.abs(Math.sin(E.t * 11 + g * 0.8)) * k; szewE(s);
    if (v < 0.006) { ust(3); return; } if (v < gr) { const n = Math.abs(zeb(v * 34 + E.t * 0.6) - 0.5) * 2; ust(3, 1, smooth(0, gr, v) * 0.95, n > 0.86 ? 1.25 : 1); return; }
    if (v < gr + 0.012 + pi * 0.4) { ust(0); return; } if (v < gr + 0.066 + pi * 1.4) { ust(1, 2, smooth(0.1, 0.75, (v - gr) / 0.09)); return; } if (v < gr + 0.076 + pi * 1.4) { ust(0); return; }
    const m = 0.62 * (1 - smooth(gr + 0.05, gr + 0.2, v)) * (0.4 + 0.6 * k); ust(0, 2, kropka(E.t * 0.577, s, 58, m));
  },
  // Podlasie: trójramienne gałązki świerku — igły po obu stronach osi, jaśniejsza i ciemniejsza połać, czerwony czubek
  smigla(x, y, z) {
    krawedz(G8, x, y, z); szewE(E.s); blisko(S_SZESC, x, y, z); const f = Math.atan2(L.y, L.x) + 0.75 * L.a, q = 2 * Math.PI / 3, k = Math.round(f / q), g = f - k * q, u = L.a * Math.cos(g), w = L.a * Math.sin(g), aw = Math.abs(w);
    if (L.a < 0.05) { ust(L.a < 0.03 ? 2 : 0); return; } const ig = zeb(u * 17 - aw * 9), sz = 0.2 * smooth(0.02, 0.2, u) * (1 - smooth(0.42, 0.66, u)) + 0.004, kr = sz * (0.55 + 0.45 * ig);
    if (aw < 0.0055 && u < 0.6) { ust(0); return; } if (aw < kr) { const cz = smooth(0.46, 0.6, u), pr = ig < 0.13; if (pr && aw > 0.02) { ust(0, 1, 0.25); return; } ust(1, cz > 0.02 ? 2 : 3, cz > 0.02 ? cz : w > 0 ? 0 : 0.32 * ig, (w > 0 ? 1.12 : 0.74) + 0.2 * ig); return; }
    const m = 0.34 * (1 - smooth(sz, sz + 0.09, aw)) * smooth(0.1, 0.24, u); ust(0, 1, kropka(u, w, 60, m));
  },
  // Warmia i Mazury: kręgi na wodzie — pierścienie grubieją ku jednej stronie i przechodzą z błękitu w zieleń, sąsiednie nachodzą na siebie
  pierscienie(x, y, z) {
    krawedz(G12, x, y, z); szewE(E.s); blisko(S_IKO, x, y, z); const f = Math.atan2(L.y, L.x) + L.i * 1.3, r = Math.hypot(L.x + 0.05 * Math.cos(L.i * 1.3), L.y - 0.05 * Math.sin(L.i * 1.3)), st = 0.5 + 0.5 * Math.cos(f), d = Math.abs(E.s);
    if (L.i % 3 === 0) { const m = 0.5 * (1 - smooth(0, 0.15, d)); ust(0, 5, kropka(L.x, L.y, 62, m)); return; } // jasne panele pod znak
    const n = r * 17, k = zeb(n), gr = 0.12 + 0.7 * st * smooth(0.05, 0.3, r); if (d < 0.012) { ust(0); return; }
    if (k < gr) ust(1, 2, smooth(0.15, 0.85, 0.5 + 0.5 * Math.sin(f * 1 + 0.9 + r * 3)), 0.78 + 0.34 * k / gr); else ust(0, 3, k > 0.9 ? 0.8 : 0.1);
  },
  // Wielkopolska: składane płatki — ciemny środek, jasny czubek, żyłki; pod spodem drugi, piaskowy kwiat
  platki(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA, x, y, z); const f = Math.atan2(L.y, L.x), kw = (o: number, n: number) => { const s = 2 * Math.PI / n, g = f + o; return g - Math.round(g / s) * s; }, a = L.a, g1 = kw(0, 6), g2 = kw(Math.PI / 6, 6);
    const pl = (g: number, R: number, sz: number) => { const u = a * Math.cos(g), w = a * Math.sin(g); return [u, w, sz * Math.sin(Math.PI * Math.min(1, Math.max(0, u / R)) ** 0.8)] as const; }, [u, w, b] = pl(g1, 0.6, 0.13), [u2, w2, b2] = pl(g2, 0.74, 0.1);
    if (a < 0.055) { ust(2, 3, a < 0.03 ? 1 : 0); return; }
    if (Math.abs(w) < b) { const br = b - Math.abs(w); if (br < 0.007) { ust(0); return; } const zy = Math.abs(zeb((Math.abs(w) * 1.3 + u) * 26) - 0.5) < 0.09; if (Math.abs(w) < 0.004) { ust(0, 1, 0.3); return; } ust(3, 1, smooth(0.08, 0.5, u), (w > 0 ? 1.12 : 0.86) * (zy ? 1.22 : 1)); return; }
    if (Math.abs(w2) < b2) { const br = b2 - Math.abs(w2); if (br < 0.006) { ust(0); return; } ust(2, 0, 0.5 * smooth(0.35, 0.74, u2), w2 > 0 ? 1.03 : 0.86); return; } ust(0, 1, kropka(L.x, L.y, 60, 0.4 * (1 - smooth(0.62, 0.78, a)) * smooth(0.4, 0.6, a)));
  },
  // Kujawy i Pomorze (puchary): groty jeden w drugim wzdłuż szwów, cieńsze ku brzegowi
  szewrony(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); const v = Math.abs(E.s), T = Math.abs(E.t), kr = 0.27 * (1 - smooth(0.35, 1, T)) + 0.02; if (v > kr) { ust(v < kr + 0.012 ? 1 : 0, 4, 0.05 * (v >= kr + 0.012 ? 1 : 0)); return; } if (v > kr - 0.012) { ust(0); return; }
    const c = (E.t * 0.577 * (E.n % 2 ? 1 : -1) + v * 0.95) * 15, k = zeb(c), n = ((Math.floor(c) % 3) + 3) % 3, gr = 0.86 - 0.62 * (v / kr); if (k > gr) { ust(0); return; } ust(n === 0 ? 1 : n === 1 ? 2 : 1, n === 2 ? 3 : 1, n === 2 ? 0.75 : 0.25 * v / kr, 0.82 + 0.3 * k / gr);
  },
  // wydma: zmarszczki piasku — łagodny stok i ostry grzbiet
  wiry(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA, x, y, z); const f = Math.atan2(L.y, L.x), n = szum(x * 2.2 + 4, y * 2.2, z * 2.2) - 0.5, ph = f * 5 / (2 * Math.PI) + L.a * 2.3 + n * 0.35, k = zeb(ph), e = smooth(0.1, 0.3, L.a);
    if (L.a < 0.16) { ust(L.a > 0.145 ? 1 : 0); return; } if (k > 0.965) { ust(2); return; } if (k > 0.9) { ust(0); return; } const zm = Math.abs(zeb(k * 7 + n) - 0.5) * 2;
    if (k > 0.42) ust(1, 3, 0.55 * smooth(0.8, 0.9, k), (0.78 + 0.3 * smooth(0.42, 0.9, 1.32 - k)) * (zm > 0.88 ? 1.14 : 1)); else ust(0, 1, kropka(L.x, L.y, 60, 0.75 * e * smooth(0.05, 0.42, k)));
  },
  // Lubuskie: winne grono — łuski z jasnym rantem, gęste przy szwie, znikają ku środkowi panelu
  luski(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA, x, y, z); const d = Math.abs(E.s), g = 11.5, yy = L.y * g / 0.62; let bd = 9, bx = 0, by = 0, br = 0;
    for (let r = Math.floor(yy) - 1; r <= Math.floor(yy) + 1; r++) { const xx = L.x * g + (r & 1) * 0.5, c = Math.round(xx), dx = xx - c, dy = (yy - r) * 0.62, q = Math.hypot(dx, dy); if (dy >= -0.02 && q < 0.6 && r > br - 99) { bd = q; bx = dx; by = dy; br = r; break; } }
    const m = 1 - smooth(0.1, 0.36, d + 0.05 * szum(L.x * 7, L.y * 7, L.i)); if (m <= 0.02 || bd > 0.6) { ust(0, 4, 0.03); return; } const h = haszK(br, Math.round(L.x * g + (br & 1) * 0.5), L.i), rant = 0.6 - 0.44 * m;
    if (bd > 0.54) { ust(0, 1, 0.12); return; } if (bd > rant) ust(h > 0.8 ? 2 : 1, h > 0.8 ? 3 : 3, h > 0.8 ? 0.45 : 0.05, 0.68 + 0.75 * smooth(0, 0.5, bd) * (0.7 + 0.5 * by)); else ust(0, 1, 0.1 * m);
    if (bx > 9) ust(0);
  },
  // Dolny Śląsk: grzbiety Karkonoszy — pięć planów szczytów, słoneczna i cienista ściana, złota poświata
  arlekin(x, y, z) {
    krawedz(G4, x, y, z); szewE(E.s); const v = Math.abs(E.s), g = E.s > 0 ? 3 : 11, k = 1 - smooth(0.72, 1, Math.abs(E.t)), t = E.t * 0.816;
    for (let p = 0; p < 5; p++) { const wz = (q: number) => 0.055 + p * 0.058 + (0.075 + 0.012 * p) * k * (0.62 * (tri(q * (2.3 + p * 0.35) + p * 0.37 + g) * 0.5 + 0.5) + 0.38 * (tri(q * (6.1 + p) + p * 0.71 + g) * 0.5 + 0.5)), h = wz(t), st = wz(t + 0.004) - h;
      if (v < h) { const nad = (h - v) / 0.07; if (v > h - 0.0045) { ust(p === 4 ? 2 : 0, 0, p === 4 ? 0.2 : 0); return; } const sw = (st > 0 ? 1.16 : 0.8) + 0.05 * tri(t * 40 + v * 30);
        if (p === 0) ust(3, 1, 0.12 * nad, sw); else if (p === 1) ust(1, 3, 0.45, sw); else if (p === 2) ust(1, 3, 0.08, sw); else if (p === 3) ust(1, 0, 0.35, sw); else ust(2, 0, 0.35 + 0.3 * smooth(0, 1, nad), sw); return; } }
    ust(0, 2, kropka(t, E.s, 58, 0.55 * (1 - smooth(0.34, 0.52, v)) * k));
  },
  // Mazowsze: łamany szew — czerwony grom z czarnym fazowaniem i echem cienkich linii
  blyskawice(x, y, z) {
    krawedz(G6, x, y, z); const k = Math.max(0, 1 - Math.abs(E.t) ** 3), z1 = tri(E.t * 1.5 + 0.25), s = E.s + 0.12 * z1 * k, v = Math.abs(s), st = zeb(E.t * 1.5 + 0.25) > 0.5, g = s > 0, gr = 0.1 * k + 0.02; szewE(s);
    if (v < gr) { if (v < 0.005) { ust(2); return; } ust(g === st ? 1 : 2, g === st ? 2 : 1, g === st ? 0.35 * v / gr : 0.12, g === st ? 1.05 : 1 + 0.5 * v / gr); return; } if (v < gr + 0.012) { ust(0); return; }
    const e = v - gr - 0.012; for (let i = 0; i < 5; i++) { const o = i * 0.027, w = 0.014 - i * 0.0026; if (e > o && e < o + w) { ust(i % 2 ? 2 : 1, 0, i * 0.12); return; } } ust(0, 3, kropka(E.t * 0.577, s, 58, 0.5 * k * smooth(0.12, 0.16, e) * (1 - smooth(0.17, 0.27, e))));
  },
  // Łódź: tkanina — wątek i osnowa na przemian na wierzchu, widać nitki; tkanina ustępuje bieli wokół znaku
  splot(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA2, x, y, z); const d = Math.abs(E.s), g = 9.5, X = (L.x + L.y) * 0.7071 * g, Y = (L.y - L.x) * 0.7071 * g, i = Math.floor(X), j = Math.floor(Y), fx = X - i - 0.5, fy = Y - j - 0.5, pion = ((i + j) & 1) === 0, pol = 0.385 - 0.02;
    const zas = 0.3 + 0.05 * Math.sin(L.x * 9) * Math.sin(L.y * 9), m = 1 - smooth(zas - 0.17, zas, d); if (d > zas) { ust(d < zas + 0.01 ? 3 : 0); return; } if (d > zas - 0.012) { ust(0); return; }
    const wIn = Math.abs(fx) < pol, wOs = Math.abs(fy) < pol, gora = pion ? wIn : wOs, os = pion ? fx : fy, wz = pion ? fy : fx; if (!gora && !(pion ? wOs : wIn)) { ust(3, 0, 0.1); return; } const osn = gora === pion, w = gora ? os : pion ? fy : fx, dl = gora ? wz : pion ? fx : fy;
    const nit = 0.9 + 0.16 * Math.abs(zeb(w * 9) - 0.5) * 2, luk = gora ? 1.12 - 0.9 * dl * dl : 0.62 + 0.5 * Math.min(0.5, Math.abs(dl)); if (Math.abs(w) > pol - 0.05) { ust(osn ? 1 : 2, 3, 0.55); return; } if (Math.abs(w) < 0.05) { ust(0, osn ? 1 : 2, 0.2, luk); return; } ust(osn ? 1 : 2, 0, 0.12 * (1 - m), nit * luk);
  },
  // Podkarpacie: ule — sześciany z trzech rombów, przy szwie pełne, ku środkowi coraz mniejsze
  plaster(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA, x, y, z); const d = Math.abs(E.s), g = 9, v = L.y * g / 0.866; let bq = 9, bx = 0, by = 0, bc = 0, bw = 0;
    for (let r = Math.floor(v); r <= Math.floor(v) + 1; r++) { const xx = L.x * g + (r & 1) * 0.5, c = Math.round(xx), dx = xx - c, dy = (v - r) * 0.866, q = dx * dx + dy * dy; if (q < bq) { bq = q; bx = dx; by = dy; bc = c; bw = r; } }
    const hx = Math.max(Math.abs(bx), Math.abs(bx * 0.5 + by * 0.866), Math.abs(bx * 0.5 - by * 0.866)), h = haszK(bc, bw, L.i), m = 1.12 - smooth(0.1, 0.4, d + 0.09 * (h - 0.5)) * 1.15, R = 0.47 * Math.min(1, m); if (R < 0.05 || hx > R) { ust(0, 4, hx < R + 0.03 && R > 0.05 ? 0.6 : 0.02); return; }
    const f = Math.atan2(by, bx), c = f > Math.PI / 6 && f < 5 * Math.PI / 6 ? 0 : f <= Math.PI / 6 && f > -Math.PI / 2 ? 1 : 2, cz = h > 0.84; ust(cz ? 2 : c === 0 ? 3 : 1, cz ? 1 : c === 0 ? 0 : 3, cz ? (c === 1 ? 0.45 : 0) : c === 0 ? 0.25 : c === 1 ? 0 : 0.42, cz && c === 0 ? 1.25 : 1);
  },
  // Puchar Polski: biało-czerwona szarfa z fałdami, srebrna lamówka
  wstegi(x, y, z) {
    krawedz(G4, x, y, z); const k = Math.max(0, 1 - E.t * E.t), s = E.s + 0.2 * Math.sin(E.t * 3.3) * k, v = Math.abs(s), W = 0.085 + 0.09 * k, fal = 0.5 + 0.5 * Math.sin(E.t * 9 + s * 7), ni = Math.abs(zeb((s + 0.02 * Math.sin(E.t * 9)) * 46) - 0.5) * 2; szewE(v - W - 0.03);
    if (v < 0.005) { ust(2, 0, 0.4); return; } if (v < W) { if (s > 0) ust(1, 3, 0.75 * (1 - fal), (0.92 + 0.22 * fal) * (ni > 0.9 ? 1.1 : 1)); else ust(0, 2, 0.5 * (1 - fal), ni > 0.9 ? 0.95 : 1); return; } if (v < W + 0.012) { ust(2, 0, 0.5 * fal); return; } if (v < W + 0.022) { ust(0); return; } if (v < W + 0.034) { ust(1, 3, 1 - fal); return; }
    ust(0, 1, kropka(E.t * 0.816, s, 58, 0.55 * k * (1 - smooth(W + 0.03, W + 0.17, v))));
  },
  // Lubelszczyzna: oszlifowany kamień — fasety w złocie, czarne żyły, białe pola
  fasety(x, y, z) {
    panele(x, y, z); szew32(); if (P.pent) { blisko(S_IKO, x, y, z); const f = Math.atan2(L.y, L.x), q = Math.PI / 5, k = Math.floor(f / q + 40), g = zeb(f / q), a = L.a; if (P.d12 < 0.012) { ust(3); return; } if (P.d12 < 0.019) { ust(0); return; } if (a < 0.14 && a > 0.13) { ust(0); return; } const h = haszK(k, L.i, a < 0.135 ? 5 : 6); ust(1, 2, h, (a < 0.135 ? 1.15 : 0.9) + 0.18 * (g - 0.5) + 0.18 * (k & 1)); return; }
    blisko(S_IKO, x, y, z); const f = Math.atan2(L.y, L.x) + Math.PI / 10, q = Math.PI / 5, g = Math.abs(f / q - Math.round(f / q)), a = L.a, k = Math.round(f / q); if (P.d12 < 0.008) { ust(3); return; } const R = 0.5 - 0.16 * g * 2; if (a < R) { if (a > R - 0.006) { ust(3); return; } ust(2, 1, haszK(k, L.i, f / q > k ? 2 : 3) * 0.8, f / q > k ? 1.1 : 0.84); return; } ust(0, 2, kropka(L.x, L.y, 60, 0.5 * (1 - smooth(R, R + 0.1, a))));
  },
  // Świętokrzyskie: łupki skalne — wiązki warstw wygięte wzdłuż szwu, od czerwieni po złoto
  warstwy(x, y, z) {
    krawedz(G4, x, y, z); const k = Math.max(0, 1 - E.t * E.t), n = szum(x * 1.8 + 3, y * 1.8, z * 1.8) - 0.5, s = E.s + 0.16 * Math.sin(E.t * 2.6 + 0.4) * k + 0.13 * n * k, v = Math.abs(s), W = 0.07 + 0.42 * Math.sqrt(k) * (0.75 + 0.25 * Math.sin(E.t * 4 + (s > 0 ? 1 : 3))); szewE(s); if (v > W) { ust(0, 1, v < W + 0.007 ? 0.9 : 0); return; }
    const q = Math.sqrt(v / W), w = q * 9 + (s > 0 ? 0 : 0.4), i = Math.floor(w), fz = w - i, h = haszK(i, s > 0 ? 1 : 2, 7), usk = haszK(Math.floor(E.t * 4 + h * 5), i, 3), gr = 0.94 - 0.42 * q * (0.6 + 0.6 * usk); if (fz > gr) { ust(0); return; } const zl = smooth(-0.7, 0.8, E.t + 0.6 * (h - 0.5)); ust(i % 3 === 1 ? 3 : 1, 2, i % 3 === 1 ? zl * 0.4 : zl, 0.8 + 0.34 * fz / gr);
  },
  // Opolszczyzna: kroszonka — biały wydrapywany kwiat i listki na barwnym polu
  koronka(x, y, z) {
    panele(x, y, z); szew32(); if (!P.pent) { const i = P.i - 12, c = DODE[i], a = Math.acos(Math.min(1, x * c[0] + y * c[1] + z * c[2])), m = 1 - smooth(0, 0.06, P.d12); ust(0, a < 0.012 ? 1 : 2, a < 0.012 || Math.abs(a - 0.2) < 0.004 ? 1 : a > 0.2 && a < 0.235 && Math.abs(zeb(P.d13 * 40)) < 0.5 ? 0.9 : m > 0.9 && P.d12 > 0.012 ? 0 : 0); return; }
    blisko(S_IKO, x, y, z); const zol = L.i % 4 === 1, f = Math.atan2(L.y, L.x), a = L.a, tlo = zol ? 2 : 1, wz = zol ? 1 : 0, li = 0.0052, R = (n: number, r: number, amp: number, o: number) => r + amp * Math.abs(Math.cos(f * n / 2 + o)); if (P.d12 < 0.012) { ust(wz); return; }
    const r1 = R(10, 0.11, 0.05, 0), r2 = R(10, 0.2, 0.045, Math.PI / 2), r3 = R(20, 0.055, 0.02, 0), g = f * 10 / (2 * Math.PI), gg = (g - Math.round(g)) / 10 * 2 * Math.PI, u = a * Math.cos(gg), w = Math.abs(a * Math.sin(gg));
    if (a < 0.022 || Math.abs(a - 0.035) < 0.003) { ust(wz); return; } if (Math.abs(a - r1) < li || Math.abs(a - r2) < li || Math.abs(a - r3) < li * 0.8) { ust(wz); return; } if (u > 0.075 && u < 0.145 && w < 0.013 * Math.sin((u - 0.075) / 0.07 * Math.PI)) { ust(wz, tlo, zeb(u * 130) < 0.3 ? 1 : 0); return; }
    if (a > r1 + 0.01 && a < r2 - 0.01 && zeb((a + w * 1.2) * 48) < 0.22) { ust(wz, tlo, 0.25); return; } if (Math.hypot(u - 0.272, w) < 0.009) { ust(wz); return; } ust(tlo, zol ? 0 : 3, zol ? 0.1 : 0.75 * smooth(0.05, 0.3, a), zol ? 1.02 - 0.12 * smooth(0.1, 0.3, a) : 1.08);
  },
  // Śląsk: wieża szybu — kratownica między dwiema szynami wzdłuż szwów, złote nity, niebieska poświata
  szyb(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); const v = Math.abs(E.s), t = E.t * 0.577, k = 1 - smooth(0.6, 1, Math.abs(E.t)), W = 0.07 + 0.09 * k, n = E.t * 5.5, q = tri(n) * 0.5 + 0.5, xx = Math.abs(v / W - q), li = 0.13;
    if (v < 0.012) { ust(0); return; } if (v < 0.026) { ust(3); return; } if (v < W) { const e = Math.abs(zeb(n) - 0.5) < 0.045 || zeb(n) < 0.045 || zeb(n) > 0.955; if (Math.hypot((v - W * 0.93), (zeb(n + 0.5) - 0.5) * 0.105) < 0.0125) { ust(2); return; } if (xx < li) { ust(3, 1, 0.35 + 0.5 * xx / li); return; } if (Math.abs(v / W - 1 + q) < li * 0.6) { ust(1, 3, 0.2); return; } if (e) { ust(1); return; } ust(0, 1, 0.16); return; }
    if (v < W + 0.02) { ust(3, 1, 0.3); return; } if (v < W + 0.03) { ust(0); return; } if (v < W + 0.038) { ust(2); return; } ust(0, 1, kropka(t, E.s, 58, 0.72 * k * (1 - smooth(W + 0.03, W + 0.2, v))));
  },
  // Małopolska: parzenica — serca z pętlą, haftowane równoległymi ściegami, w poprzek szwu
  parzenica(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); const X = Math.abs(E.t) * 0.577 * 1.02, Y = Math.abs(E.s) * 1.0, hx = X / 0.3, hy = (Y - 0.13) / 0.2, r = Math.hypot(hx, hy - 0.62 * Math.sqrt(hx)) ; // serce: czubek przy szwie, płaty w panelu
    const sc = zeb((X * 0.8 + Y) * 62) < 0.72; if (r < 0.92) { const p = r / 0.92; if (p > 0.95) { ust(2); return; } if (p > 0.9) { ust(0); return; } if (p > 0.62) { ust(1, 3, 0.35 * smooth(0.62, 0.9, p), sc ? 1.06 : 0.86); return; } if (p > 0.56) { ust(0); return; } if (p > 0.4) { ust(2, 1, 0.12, sc ? 1.5 : 1); return; } if (p > 0.34) { ust(0); return; } ust(p < 0.12 ? 0 : 1, 3, p < 0.12 ? 0 : 0.6, sc ? 1.08 : 0.9); return; }
    const kr = Math.abs(r - 1.02); if (kr < 0.028) { ust(1, 0, sc ? 0 : 0.7); return; } if (Math.hypot(X - 0.45, Y) < 0.03) { ust(2); return; } ust(0, 1, kropka(X, Y, 58, 0.45 * (1 - smooth(1.05, 1.4, r))));
  },
  // korona (superpuchary): wieniec płomieni z dwóch tonów wokół jasnego pola
  korona(x, y, z) {
    krawedz(G6, x, y, z); szewE(E.s); blisko(S_OKTA, x, y, z); const f = Math.atan2(L.y, L.x), a = L.a, n = 12, s = 2 * Math.PI / n, g = f + 0.5 * (a - 0.3), k = Math.round(g / s), w = (g - k * s) / s, c1 = 0.36 + 0.36 * Math.max(0, 1 - Math.abs(w) * 2.4) * (k & 1 ? 1 : 0.62), c2 = 0.33 + 0.2 * Math.max(0, 1 - Math.abs(Math.abs(w) - 0.5) * 3.2);
    if (a < 0.27) { ust(0, 4, a > 0.258 ? 1 : 0.02); return; } if (a < 0.283) { ust(3); return; } if (a < 0.292) { ust(0); return; } if (a < 0.31) { ust(1); return; } if (a < 0.318) { ust(0); return; } if (a < c2) { ust(2, 3, 0.45 * smooth(0.32, 0.5, a), w > 0 ? 1.08 : 0.85); return; }
    if (a < c1) { if (a > c1 - 0.01) { ust(0); return; } ust(1, 0, 0.45 * smooth(0.36, 0.7, a), w > 0 ? 1.14 : 0.8); return; } ust(0, 1, kropka(L.x, L.y, 58, 0.5 * (1 - smooth(c1, c1 + 0.12, a))));
  },
  // MŚ w futsalu 2024: 32 panele, czarno-amarantowe rozlane fale z różową obwódką i pomarańczowymi iskrami na bieli — zdjęcie futsalall.com
  polewa(x, y, z) {
    panele(x, y, z); szew32(); O.szew *= 0.7; const n = szum(x * 2.1 + 11, y * 2.1 + 4, z * 2.1) + 0.22 * Math.sin(3 * x + 4 * z + 5 * y), t = n - 0.5;
    if (t > 0.02) ust(1, 2, 1 - smooth(0.05, 0.2, t + 0.05 * (raster(x + z, y, 40) - 0.5))); else if (t > -0.012) ust(5); else if (t > -0.028) ust(0); else if (t > -0.04) ust(3, 0, smooth(-0.04, -0.028, t)); else ust(0);
    if (t > 0.1 && Math.abs(szum(x * 4, y * 9, z * 4) - 0.5) < 0.02) ust(3);
  },
};
/** Liga Europy (proste, kanciaste pasy) i Liga Konferencji (łukowe): osiem „rozstajów” z czarnych pasów, dwa ramiona przechodzą pędzlem w barwę —
 *  zdjęcia footyheadlines.com, opis uefa.com. */
function energia(x: number, y: number, z: number, luk: boolean) {
  panele(x, y, z); O.szew = 0.8 * (1 - smooth(0.003, 0.01, P.d12)); blisko(S_SZESC, x, y, z);
  const a = L.a, f = Math.atan2(L.y, L.x) + (luk ? a * 1.15 : a > 0.3 ? 0.35 * (a - 0.3) * 3 : 0) + L.i * 0.9, s = 2 * Math.PI / 3, k = ((Math.round(f / s) % 3) + 3) % 3, g = f - Math.round(f / s) * s, w = a * Math.sin(g), u = a * Math.cos(g), sz = luk ? 0.088 : 0.078;
  const p = szum(w * 90 + k * 5, u * 3, L.i), kon = k === 0 ? (luk ? 0.44 + 0.07 * p : 0.46) : 0.5 + 0.16 * p; if (Math.abs(w) > sz || u > kon || u < -0.02) { ust(0, 4, 0.04); return; }
  if (k === 0) { const wst = Math.abs(w) < 0.012 && u > 0.26 && u < 0.36; ust(wst ? (luk ? 3 : 4) : 1, 0, luk && u > 0.3 && p > 0.72 ? 0.85 : raster(w, u, 50) > 0.75 ? 0.06 : 0); }
  else { const t = smooth(0.2, 0.42, u + 0.16 * (p - 0.5)); if (luk) ust(1, 2, t); else ust(t < 0.5 ? 1 : 3, t < 0.5 ? 3 : 2, t < 0.5 ? t * 2 : t * 2 - 1); }
}
/** Obrót wzoru wyliczony raz (scripts/pilki-rozgrywek/obroty.ts): jasne pola trafiają pod znak marki (u = 0,25; 0,75) i rozgrywek (u = 0,5; 0). */
export const maMalarza = (w: WzorPilki): boolean => !!MALARZE[w];

/** Ustawienie wzoru: pole na znak marki (u = 0,25) i na znak rozgrywek (u = 0,5) trafia w jasne miejsce, tak jak na zdjęciach. */
const UKOS = new Set<WzorPilki>(["jubileusz", "gwiazdy", "odlamki", "cyklon"]);
const K1: V[] = [N(1, -1, 0), N(1, 1, -2), N(1, 1, 1)], K2: V[] = [N(-1, 1, 0), [0, 0, 1], N(1, 1, 0)]; // K2 — romb gwiazdy na wprost, czubkami w pionie
const obrotWzoru = (w: WzorPilki): V[] | null => OBROTY[w] ?? (w === "wiatrak" ? K2 : UKOS.has(w) ? K1 : null);

/** Indeks barwy (0–4) w kierunku — dla testów i podpisu wzoru; undefined, gdy wzór jest tylko w wzory.ts. */
/** Jasność miejsca (0 — barwa, 1 — tło) dla dowolnego obrotu — do doboru OBROTY. */
export function tloMalarza(w: WzorPilki, k: readonly V[], x: number, y: number, z: number): number { const m = MALARZE[w]; if (!m) return 0; maluj(m, k as V[], x, y, z); return O.a === 0 ? 1 - O.m : O.b === 0 ? O.m : 0; }
export function indeksMalarza(w: WzorPilki, x: number, y: number, z: number): number | undefined {
  const m = MALARZE[w]; if (!m) return undefined; maluj(m, obrotWzoru(w), x, y, z); const k = O.m > 0.5 ? O.b : O.a; return k === 5 ? 1 : k === 6 ? 2 : k;
}
function maluj(m: Malarz, ukos: V[] | null, x: number, y: number, z: number) { O.szew = 0; if (ukos) { const [KX, KY, KZ] = ukos; m(KX[0] * x + KY[0] * y + KZ[0] * z, KX[1] * x + KY[1] * y + KZ[1] * z, KX[2] * x + KY[2] * y + KZ[2] * z); } else m(x, y, z); }

/** Skręt i fala wzoru: obrót wokół osi zależny od wysokości na tej osi — przekształca kulę w kulę bez pęknięć i szwów. */
const Q: [number, number, number] = [0, 0, 0];
function obroc(o: V, k: number) { const c = Math.cos(k), s = Math.sin(k), [x, y, z] = Q, d = (o[0] * x + o[1] * y + o[2] * z) * (1 - c); Q[0] = x * c + (o[1] * z - o[2] * y) * s + o[0] * d; Q[1] = y * c + (o[2] * x - o[0] * z) * s + o[1] * d; Q[2] = z * c + (o[0] * y - o[1] * x) * s + o[2] * d; }
/** Drugi motyw — tylko na wolnym tle wzoru, płatami (nie wszędzie), w jednej z barw piłki. */
function motyw(g: GenyPilki, x: number, y: number, z: number) {
  const pl = smooth(0.4, 0.62, szum(x * 1.5 + g.prz[0], y * 1.5 + g.prz[1], z * 1.5 + g.prz[2]) + 0.12 * (g.gest - 0.5)); if (pl <= 0.02) return;
  const o = g.os1, q = g.os2, u = x * o[0] + y * o[1] + z * o[2], v = x * q[0] + y * q[1] + z * q[2], G = 0.75 + 0.6 * g.gest, m = g.moc * pl, c = g.kol; let w = 0;
  switch (g.motyw) {
    case 0: blisko(S_IKO, x, y, z); w = kropka(L.x, L.y, 40 * G, 0.6 * pl); break; // rastr kropek
    case 1: w = Math.abs(zeb(szum(x * 2.4 + g.prz[1], y * 2.4 + g.prz[2], z * 2.4) * 11 * G) - 0.5) < 0.08 ? 1 : 0; break; // warstwice
    case 2: w = Math.abs(zeb(u * 17 * G) - 0.5) < 0.085 ? 1 : 0; break; // cienkie równoległe linie
    case 3: { const k = 8 * G, i = Math.floor(x * k), j = Math.floor(y * k), l = Math.floor(z * k), h = haszK(i, j, l), dx = x * k - i - 0.5, dy = y * k - j - 0.5, dz = z * k - l - 0.5; w = h > 0.35 && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 0.2 + 0.28 * h ? 1 : 0; break; } // konfetti
    case 4: { blisko(S_DODE, x, y, z); const f = Math.atan2(L.y, L.x), r = 0.055 + 0.085 * Math.pow(Math.abs(Math.cos(f * 2.5)), 3); w = L.a < r * (0.8 + 0.5 * g.gest) ? 1 : 0; break; } // małe gwiazdy
    case 5: blisko(S_DODE, x, y, z); w = Math.abs(zeb(L.a * 15 * G) - 0.5) < 0.11 ? 1 : 0; break; // kręgi
    case 6: w = zeb(u * 9 * G + 0.45 * Math.abs(tri(v * 4))) < 0.2 ? 1 : 0; break; // jodełka
    case 7: { panele(x, y, z); w = Math.abs(P.d12 - 0.035 - 0.02 * g.gest) < 0.006 || Math.abs(P.d12 - 0.09) < 0.004 ? 1 : 0; break; } // ramki paneli
    case 8: w = Math.abs(zeb(u * 8 * G + 0.32 * Math.sin(v * 9 + g.faza)) - 0.5) < 0.1 ? 1 : 0; break; // fale
    case 9: w = smooth(0.58, 0.72, szum(u * 3.2 + g.prz[0], v * 26 * G, (x + z) * 3 + g.prz[1])); break; // pociągnięcia pędzla
    case 10: { const a = Math.atan2(x * q[1] - y * q[0] + z * 0.31, v), h = zeb((a * 14 * Math.round(1 + g.gest)) / Math.PI); w = h < 0.17 ? 1 : 0; break; } // promienie
    case 11: w = Math.abs(zeb(u * 11 * G) - 0.5) < 0.055 || Math.abs(zeb(v * 11 * G) - 0.5) < 0.055 ? 1 : 0; break; // krata
    default: w = 0.75 * smooth(-0.2, 0.9, u) + 0.25 * szum(x * 7, y * 7, z * 7); // mgła barwy
  }
  if (w > 0) { O.a = 0; O.b = c; O.m = m * w; }
}
const odcien = (c: number[], o: number): [number, number, number] => { const k = 1 + 0.2 * o; return [Math.min(255, c[0] * k), Math.min(255, c[1] * (k + 0.05 * o)), Math.min(255, c[2] * (k - 0.05 * o))]; };

const rgb = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** Tekstura całej piłki (equirectangular w×h): RGBA oraz mapa szwów (0..255, 255 = dno szwu). `indeks` — wzór z wzory.ts. */
export function malujPilke(wzor: WzorPilki, b: BarwyPilki, w: number, h: number, D: Uint8ClampedArray, indeks: Uint8Array | null, szwy?: Uint8Array, dna?: DnaPilki): void {
  const g = dna ? genyPilki(dna) : null, K = [b.baza, b.p1, b.p2, b.p3, b.linia, b.p4 ?? b.p1, b.p5 ?? b.p2].map(rgb), m = MALARZE[wzor], ukos = obrotWzoru(wzor), cf = new Float64Array(w), sf = new Float64Array(w);
  if (g) { const B = [K[1], K[2], K[3]]; for (let i = 0; i < 3; i++) K[i + 1] = odcien(B[g.perm[i] - 1], g.odcien[i]); }
  for (let i = 0; i < w; i++) { const fi = ((i + 0.5) / w) * Math.PI * 2; cf[i] = Math.cos(fi); sf[i] = Math.sin(fi); }
  for (let j = 0; j < h; j++) { const th = ((j + 0.5) / h) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let i = 0; i < w; i++) { const x = -cf[i] * st, y = ct, z = sf[i] * st, q = j * w + i, o = q * 4;
      if (m) {
        if (g && g.skret) { Q[0] = x; Q[1] = y; Q[2] = z; obroc(g.os1, g.faza + g.skret * (x * g.os1[0] + y * g.os1[1] + z * g.os1[2])); obroc(g.os2, g.ampl * Math.sin(g.czest * (Q[0] * g.os2[0] + Q[1] * g.os2[1] + Q[2] * g.os2[2]) + g.faza)); maluj(m, ukos, Q[0], Q[1], Q[2]); } else maluj(m, ukos, x, y, z);
        if (g && O.a === 0 && O.m < 0.06) motyw(g, x, y, z);
      }
      else { const k = indeks![q]; panele(x, y, z); szew32(); O.szew *= 0.75; if (k === 0) ust(0, 4, 0.05); else { const lon = i / w * 150 * Math.round(st * 6) / 6, n = szum(x * 2.3 + 9, y * 2.3, z * 2.3), r = raster(lon, j / h * 75, 1); ust(k, k === 4 ? 0 : 0, k === 4 ? 0 : r < 0.75 * smooth(0.52, 0.85, n) ? 0.34 : 0, 1.05 - 0.26 * smooth(0.2, 0.75, 1 - n)); } }
      const A = K[O.a], B = K[O.b], t = O.m, s = O.s * (1 - 0.2 * O.szew); D[o] = (A[0] + (B[0] - A[0]) * t) * s; D[o + 1] = (A[1] + (B[1] - A[1]) * t) * s; D[o + 2] = (A[2] + (B[2] - A[2]) * t) * s; D[o + 3] = 255; if (szwy) szwy[q] = O.szew * 255;
    } }
}
/** Mapa wypukłości (RGBA): szwy w dół, drobna faktura powłoki jak na prawdziwych piłkach, zmniejszona do szerokości `W`. */
export function mapaSzwow(sz: Uint8Array, w: number, h: number, szer: number): Uint8ClampedArray<ArrayBuffer> {
  const W = Math.min(w, szer), H = W / 2, k = w / W, D = new Uint8ClampedArray(W * H * 4);
  for (let j = 0; j < H; j++) { const st = Math.max(0.05, Math.sin(((j + 0.5) / H) * Math.PI)), g = Math.max(8, Math.round(230 * st)); for (let i = 0; i < W; i++) { const q = sz[Math.floor(j * k) * w + Math.floor(i * k)], a = (i / W) * g * Math.PI * 2 / 3, c = Math.sin(a) * Math.sin((j / H) * 230 * Math.PI / 3), v = Math.max(0, 214 + 22 * c - q * 0.78), e = (j * W + i) * 4; D[e] = D[e + 1] = D[e + 2] = v; D[e + 3] = 255; } }
  return D;
}
