// Kucyk i warkocz upiętych włosów na głowie 4K (karty.ts): droga kosmyków, ich szerokość i światło.
// WZÓR (zdjęcia piłkarek i sędzi z kucykiem i warkoczem, z boku i z tyłu): kitka wychodzi z gumki od głowy, robi mały łuk i dopiero pod własnym ciężarem opada na kark; przy gumce ma 2,5–3 cm grubości,
// 3–5 cm dalej 5–7 cm szerokości i 3,5–4,5 cm głębokości, potem zwęża się w kilkanaście osobnych końców różnej długości. Warkocz zaczyna się we włosach na głowie (bez „sznurka” u góry),
// ma u góry ok. 4 cm, na dole 2 cm, leży na karku i plecach; oczka splotu co ok. 2 cm. Wcześniej oba zaczynały się cienko w jednym punkcie i odstawały od głowy prosto jak kij.
// Czysty TypeScript (bez three.js), liczone z ziarna osoby.

type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mi = (a: number, b: number, t: number) => a + (b - a) * t;

/** Jedna karta: droga, normalne (od osi kitki, nie od środka głowy), szerokość [m], jasność pasma 0…1, głębokość 0 (środek) … 1 (wierzch), początek w atlasie. */
export interface Kosmyk { p: V[]; n: V[]; w: number; j: number; g: number; v0: number }
/** Skóra i ubranie, na których kładą się włosy: punkt odsunięty na co najmniej `od` [m]. */
export type Odpychanie = (p: V, od: number) => V;
/** Oś zwisu z układem poprzecznym: `b` — w bok, `g` — od głowy. Punkty co stały odcinek. */
export interface Os { p: V[]; b: V[]; g: V[]; dl: number }

/** Oś kitki: z punktu `T` w kierunku `d0`, zaginana w dół ciężarem (`ciezar` — 1/m), odpychana od głowy, karku i pleców na `odstep(s)`. */
export function osZwisu(T: V, d0: V, dl: number, ciezar: number, odstep: (s: number) => number, odpychaj: Odpychanie): Os {
  const n = Math.max(12, Math.round(dl / 0.006)), k = dl / n, P: V[] = [T]; let d = norm(d0), p = T;
  for (let i = 1; i <= n; i++) { d = norm(add(d, [0, -1, 0], ciezar * k)); const q = odpychaj(add(p, d, k), odstep(i * k)), e = sub(q, p), l = Math.hypot(...e) || 1; p = add(p, e, k / l); d = norm(add(norm(e), d, 0.6)); P.push(p); }
  const b: V[] = [], g: V[] = []; for (let i = 0; i <= n; i++) { const t = norm(sub(P[Math.min(n, i + 1)], P[Math.max(0, i - 1)])), bb = norm(sub([1, 0, 0], [t[0] * t[0], t[1] * t[0], t[2] * t[0]])); b.push(bb); g.push(norm(cross(t, bb))); } // w bok, potem od głowy
  if (g[n >> 1][2] > 0) for (let i = 0; i <= n; i++) g[i] = [-g[i][0], -g[i][1], -g[i][2]];
  return { p: P, b, g, dl };
}
const naOsi = (o: Os, s: number): [V, V, V] => { const n = o.p.length - 1, f = Math.max(0, Math.min(n - 1e-6, (s / o.dl) * n)), i = Math.floor(f), t = f - i, l = (A: V[]): V => [mi(A[i][0], A[i + 1][0], t), mi(A[i][1], A[i + 1][1], t), mi(A[i][2], A[i + 1][2], t)]; return [l(o.p), norm(l(o.b)), norm(l(o.g))]; };
/** Pierścień włosów albo gumki wokół osi w miejscu `s`: `ile` kart na wysokości `h` [m]. */
export function obrecz(o: Os, s: number, rb: number, rg: number, h: number, ile: number, m: number, r: () => number, jas: number): Kosmyk[] {
  const W: Kosmyk[] = []; for (let k = 0; k < ile; k++) { const sk = s + ((k + 0.5) / ile - 0.5) * h, [c, b, g] = naOsi(o, sk), f1 = r() * 6.283, p: V[] = [], n: V[] = [], od = 1 + 0.10 * Math.sin(((k + 0.5) / ile) * 3.1416); for (let i = 0; i <= m; i++) { const f = f1 + (i / m) * 6.6, cf = Math.cos(f), sf = Math.sin(f); p.push(add(add(c, b, cf * rb * od), g, sf * rg * od)); n.push(norm(add(add([0, 0, 0], b, cf / rb), g, sf / rg))); } W.push({ p, n, w: (h / ile) * 1.5, j: jas, g: 0.35, v0: 0.1 }); } return W;
}

/** Cechy kitki jednej osoby. */
export interface CechyKitki { /** połowa szerokości i głębokości w najgrubszym miejscu [m] */ rb: number; rg: number; /** promień przy gumce [m] */ r0: number; /** fala: wychylenie [m] i długość [m] */ fala: number; skok: number }
export const cechyKitki = (l: () => number): CechyKitki => { const grub = l(), f = l(); return { rb: mi(0.024, 0.033, grub), rg: mi(0.0165, 0.0215, grub), r0: mi(0.0125, 0.0150, grub), fala: f < 0.55 ? mi(0.0006, 0.0018, f / 0.55) : mi(0.0022, 0.0042, (f - 0.55) / 0.45), skok: mi(0.085, 0.125, l()) }; };
const obwod = (c: CechyKitki, s: number, dl: number): [number, number] => { const a = ss(-0.004, 0.050, s), z = 1 - 0.42 * ss(0.45, 1.0, s / dl); return [mi(c.r0, c.rb, a) * z, mi(c.r0, c.rg, a) * z]; };
/** Odstęp osi kitki od skóry i ubrania [m]. */
export const odstepKitki = (c: CechyKitki, dl: number) => (s: number): number => obwod(c, s, dl)[1] * 0.8 + 0.0015;
/** Kitka: kosmyki na obwodzie i w środku, zebrane w kilkanaście pasm, które rozchodzą się na końcach. `lod` — 1 zbliżenie, 0,6 średni plan, 0,35 plan ogólny. */
export function kitka(o: Os, c: CechyKitki, lod: number, r: () => number): Kosmyk[] {
  const bl = lod > 0.9, sr = lod > 0.5, W: Kosmyk[] = [], dl = o.dl, K = 15 + Math.floor(r() * 5), pas = Array.from({ length: K }, (_, k) => ({ f: ((k + 0.35 + 0.3 * r()) / K) * 6.283, ro: k % 4 === 3 ? 0.45 : 0.86, dl: 0.80 + 0.24 * r(), j: r(), w: (r() - 0.5) * 0.9, faza: r() * 2.2 }));
  const nW = bl ? 132 : sr ? 74 : 24, nS = bl ? 46 : sr ? 26 : 9, seg = bl ? (c.fala > 0.002 ? 26 : 21) : sr ? 14 : 7;
  for (let i = 0; i < nW + nS + (bl ? 18 : sr ? 6 : 0); i++) { const luzny = i >= nW + nS, srodek = !luzny && i >= nW, k = pas[i % K], f0 = luzny ? r() * 6.283 : k.f + (r() - 0.5) * (6.283 / K) * 2.0 /* sąsiednie pasma zachodzą na siebie: bez ciemnej szczeliny przez środek kitki */, ro = luzny ? 1.08 + 0.10 * r() : srodek ? 0.62 * Math.sqrt(r()) : Math.min(1, Math.max(0.55, k.ro + 0.24 * (r() - 0.35))), L = dl * Math.min(1, k.dl * (0.90 + 0.14 * r()) * (luzny ? 0.8 : 1)), p: V[] = [], n: V[] = [], fz = k.faza + r() * 0.5, zb = srodek ? 0.2 : 0.62, dr = (r() - 0.5) * 0.25;
    for (let q = 0; q <= seg; q++) { const t = q / seg, s = L * t * (0.38 + 0.62 * t) /* gęściej przy gumce: łuk kitki bez załamań */, [C, b, g] = naOsi(o, s), [rb, rg] = obwod(c, s, dl), zbieg = zb * ss(0.25, 1, t), f = luzny ? f0 + k.w * 0.3 * t : mi(f0, k.f + k.w * t, zbieg) + dr * t, R = mi(ro, k.ro, zbieg * 0.8) * (luzny ? 1 + 0.16 * Math.sin(3.1416 * t) : 1), cf = Math.cos(f), sf = Math.sin(f), am = c.fala * ss(0.02, 0.09, s), fa = (s / c.skok) * 6.283 + fz;
      p.push(add(add(C, b, cf * R * rb + Math.sin(fa) * am), g, sf * R * rg + Math.cos(fa * 0.9) * am * 0.5)); n.push(norm(add(add(add([0, 0, 0], b, cf * 0.9), g, sf), [0, 1, 0], 0.10))); }
    W.push({ p, n, w: (luzny ? 0.0012 : srodek ? (bl ? 0.0110 : sr ? 0.0140 : 0.0200) : bl ? 0.0062 : sr ? 0.0092 : 0.0175) * (0.85 + 0.3 * r()), j: luzny ? 0.5 : 0.36 + 0.20 * k.j + 0.10 * r(), g: luzny ? 1 : srodek ? 0.34 + 0.3 * r() : 0.72 + 0.28 * Math.min(1, ro), v0: luzny ? 0.3 : 0.06 }); }
  return W;
}

/** Cechy warkocza jednej osoby: szerokość u góry i na dole [m], skok splotu u góry [m]. */
export interface CechyWarkocza { w0: number; w1: number; skok: number }
export const cechyWarkocza = (l: () => number): CechyWarkocza => { const g = l(); return { w0: mi(0.036, 0.045, g), w1: mi(0.019, 0.025, g), skok: mi(0.058, 0.070, l()) }; };
const KON = 0.88; // gumka na końcu
const szerW = (c: CechyWarkocza, t: number): number => mi(c.w0, c.w1, Math.pow(Math.min(1, t / KON), 0.85));
export const odstepWarkocza = (c: CechyWarkocza, dl: number) => (s: number): number => szerW(c, s / dl) * 0.30 + 0.001;
/** Warkocz: trzy pasma przeplatane jak naprawdę (środek pasma: w bok sinus, w głąb podwójny sinus), każde z kilkunastu kart na obwodzie, na końcu gumka i pędzelek. */
export function warkocz(o: Os, c: CechyWarkocza, lod: number, r: () => number): Kosmyk[] {
  const bl = lod > 0.9, sr = lod > 0.5, W: Kosmyk[] = [], dl = o.dl, n = bl ? 76 : sr ? 46 : 28, ile = bl ? 11 : sr ? 6 : 3; // gęściej wzdłuż, mniej kart dookoła (tyle samo trójkątów): przy kilku punktach na oczko splot był kanciasty jak zygzak
  // faza splotu rośnie szybciej na cieńszym końcu: oczka są proporcjonalne do szerokości
  const F: number[] = [0]; for (let i = 1; i <= n; i++) F.push(F[i - 1] + ((dl / n) * 6.283) / (c.skok * mi(1, 0.66, Math.min(1, i / n / KON))));
  for (let s = 0; s < 3; s++) for (let w = 0; w < ile; w++) { const p: V[] = [], nn: V[] = [], f0 = (w / ile) * 6.283 + r() * 0.3, dr = 0.92 + 0.14 * r(), skr = (r() - 0.5) * 0.9, kon = 0.955 + 0.045 * r();
    for (let i = 0; i <= n; i++) { const t = (i / n) * kon, [C, b, g] = naOsi(o, t * dl), ob = t * n, i0 = Math.min(n - 1, Math.floor(ob)), a = (s * 6.283) / 3 + mi(F[i0], F[i0 + 1], ob - i0), sz = szerW(c, t) * mi(0.72, 1, ss(0, 0.10, t)) * (1 - 0.60 * Math.exp(-(((t - KON) / 0.016) ** 2))) * (t > KON ? 1 + 0.25 * ss(KON, KON + 0.06, t) - 0.45 * ss(0.95, 1, t) : 1), pl = 1 - ss(KON - 0.05, KON - 0.005, t), f = f0 + skr * t, cf = Math.cos(f), sf = Math.sin(f), x = Math.sin(a) * 0.245 * sz * pl, z = Math.sin(2 * a) * 0.105 * sz * pl, rb = (0.245 + 0.08 * (1 - pl)) * sz * dr, rg = (0.190 + 0.085 * (1 - pl)) * sz * dr; /* grubsze pasma z mniejszym wychyleniem: brzeg warkocza faluje łagodnie */
      p.push(add(add(C, b, x + cf * rb), g, z + sf * rg)); nn.push(norm(add(add(add([0, 0, 0], b, cf * 0.85 + Math.sin(a) * 0.35 * pl), g, sf), [0, 1, 0], 0.06))); }
    W.push({ p, n: nn, w: (bl ? 0.0060 : sr ? 0.0108 : 0.0190) * (0.9 + 0.25 * r()), j: 0.36 + 0.26 * r(), g: 0.80 + 0.20 * r(), v0: 0.05 }); }
  W.push(...obrecz(o, KON * dl, szerW(c, KON) * 0.30, szerW(c, KON) * 0.26, 0.007, bl ? 5 : 2, bl ? 14 : 8, r, 0.3));
  // krótkie włosy, które wyszły ze splotu
  if (sr) for (let k = 0; k < (bl ? 26 : 8); k++) { const t = 0.05 + 0.78 * r(), [C, b, g] = naOsi(o, t * dl), [C2] = naOsi(o, Math.min(dl, t * dl + 0.02)), d = norm(sub(C2, C)), st = r() < 0.5 ? -1 : 1, sz = szerW(c, t), L = 0.010 + 0.016 * r(), p0 = add(add(C, b, st * sz * 0.44), g, (r() - 0.3) * sz * 0.3), k2 = norm(add(add([0, 0, 0], b, st * (0.5 + 0.5 * r())), d, 0.9)); W.push({ p: [0, 0.35, 0.7, 1].map((u) => add(add(p0, k2, L * u), d, L * 0.5 * u * u)), n: [0, 1, 2, 3].map(() => norm(add(add([0, 0, 0], b, st), g, 0.5))), w: 0.0010, j: 0.5, g: 1, v0: 0.35 }); }
  return W;
}

/** Warkocz z daleka: jedna zamknięta bryła o obrysie trzech przeplatanych pasm (obwiednia tych samych przekrojów co w `warkocz`), z ciemniejszymi rowkami między nimi. Z kilku szerokich kart robił się z planu meczu kanciasty zygzak.
 *  Pierścienie od góry do dołu: punkt, normalna, kierunek włosa, głębokość 0…1 (rowek … wierzch), jasność pasma. */
export interface Pierscien { p: V[]; n: V[]; d: V[]; g: number[]; j: number[]; t: number; /** ile oczek splotu od góry (trzy na okres) */ oczka: number }
export function brylaWarkocza(o: Os, c: CechyWarkocza, n: number, m: number, r: () => number): Pierscien[] {
  const dl = o.dl, F: number[] = [0], R: Pierscien[] = [], jp = [0, 1, 2].map(() => 0.40 + 0.20 * r()); for (let i = 1; i <= n; i++) F.push(F[i - 1] + ((dl / n) * 6.283) / (c.skok * mi(1, 0.66, Math.min(1, i / n / KON))));
  for (let i = 0; i <= n; i++) { const t = i / n, [C, b, g] = naOsi(o, t * dl * 0.985), [C2] = naOsi(o, Math.min(dl, t * dl * 0.985 + 0.004)), os = norm(sub(C2, C)), sz = szerW(c, t) * mi(0.80, 1, ss(0, 0.10, t)) * (1 - 0.45 * Math.exp(-(((t - KON) / 0.022) ** 2))) * (t > KON ? 1 + 0.15 * ss(KON, KON + 0.05, t) - 0.85 * ss(0.93, 1, t) : 1), pl = 1 - ss(KON - 0.05, KON - 0.005, t), S = [0, 1, 2].map((s) => { const a = (s * 6.283) / 3 + F[i], k = 6.283 / c.skok; return { x: Math.sin(a) * 0.225 * sz * pl, z: Math.sin(2 * a) * 0.095 * sz * pl, dx: Math.cos(a) * 0.225 * sz * pl * k, dz: 2 * Math.cos(2 * a) * 0.095 * sz * pl * k }; }), rb = 0.255 * sz, rg = 0.205 * sz, P: Pierscien = { p: [], n: [], d: [], g: [], j: [], t, oczka: (3 * F[i]) / 6.283 };
    for (let q = 0; q < m; q++) { const f = (q / m) * 6.28318, cf = Math.cos(f), sf = Math.sin(f); let naj = 0.16 * sz, drugi = 0, kt = 0;
      for (let s = 0; s < 3; s++) { const A = (cf / rb) ** 2 + (sf / rg) ** 2, B = (cf * S[s].x) / (rb * rb) + (sf * S[s].z) / (rg * rg), D = (S[s].x / rb) ** 2 + (S[s].z / rg) ** 2 - 1, del = B * B - A * D; if (del < 0) continue; const w = (B + Math.sqrt(del)) / A; if (w > naj) { drugi = naj; naj = w; kt = s; } else if (w > drugi) drugi = w; } // najdalszy punkt trzech elips na tym kierunku
      const X = cf * naj, Z = sf * naj, nx = (X - S[kt].x) / (rb * rb), nz = (Z - S[kt].z) / (rg * rg), nl = Math.hypot(nx, nz) || 1; P.p.push(add(add(C, b, X), g, Z)); P.n.push(norm(add(add([0, 0, 0], b, mi(cf, nx / nl, 0.65)), g, mi(sf, nz / nl, 0.65)))); P.d.push(norm(add(add(os, b, S[kt].dx), g, S[kt].dz))); P.g.push(mi(0.42, 1, ss(0.02, 0.30, (naj - drugi) / sz))); P.j.push(jp[kt]); }
    R.push(P); }
  return R;
}
