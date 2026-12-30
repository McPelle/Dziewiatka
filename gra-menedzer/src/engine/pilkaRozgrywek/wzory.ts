// WZORY PANELI PIŁEK (łatka 1.11.2) — czysta geometria na sferze, bez three.js i bez DOM: dla kierunku d (wektor jednostkowy)
// zwraca indeks barwy: 0 baza, 1 p1, 2 p2, 3 p3, 4 linia (szwy/obwódki). Każdy wzór odwzorowuje układ prawdziwej piłki sezonu
// (katalog.ts): 32 panele (12 pięciokątów + 20 sześciokątów), 4 panele czworościanu, 8 gwiazd na wierzchołkach sześcianu,
// pasy „drogi do finału”, łuki, romby, mozaika. Tekstura (ui/three/pilkaTekstura.ts) i tester (scripts/latka1112) używają
// tych samych funkcji — wzór jest jeden dla meczu 3D, postumentu, zdjęć i podglądu.
import type { WzorPilki } from "./katalog";
import { indeksMalarza } from "./malowanie";

type V = [number, number, number];
const norm = (v: V): V => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const PHI = (1 + Math.sqrt(5)) / 2;

// wierzchołki brył foremnych (środki paneli)
const IKO: V[] = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map((v) => norm(v as V));
const DODE: V[] = (() => { const o: V[] = []; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) o.push(norm([a, b, c])); for (const a of [-1, 1]) for (const b of [-1, 1]) { o.push(norm([0, a / PHI, b * PHI]), norm([a / PHI, b * PHI, 0]), norm([a * PHI, 0, b / PHI])); } return o; })();
const SZESC: V[] = DODE.slice(0, 8); // wierzchołki sześcianu (8 gwiazd)
const CZWORO: V[] = [norm([1, 1, 1]), norm([1, -1, -1]), norm([-1, 1, -1]), norm([-1, -1, 1])];
const OKTA: V[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OSIE_PASOW: V[] = [norm([0.3, 1, 0.2]), norm([1, -0.2, 0.6]), norm([-0.5, 0.3, 1])];
const LINIE16: V[] = Array.from({ length: 16 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 16, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return norm([Math.cos(a) * r, y, Math.sin(a) * r]); });

/** Najbliższe środki (indeks, cos kąta) — dwa najbliższe do szwów. */
function dwaNajblizsze(d: V, c: V[]): [number, number, number] { let i1 = 0, d1 = -2, d2 = -2; for (let i = 0; i < c.length; i++) { const x = dot(d, c[i]); if (x > d1) { d2 = d1; d1 = x; i1 = i; } else if (x > d2) d2 = x; } return [i1, d1, d2]; }
/** Kąt od środka i azymut w płaszczyźnie stycznej (oś odniesienia stała dla środka). */
function lokalne(d: V, c: V): [number, number] {
  const a = Math.acos(Math.max(-1, Math.min(1, dot(d, c))));
  const ref: V = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const e1 = norm(cross(ref, c)), e2 = cross(c, e1);
  return [a, Math.atan2(dot(d, e2), dot(d, e1))];
}
/** Promień wielokąta foremnego o n bokach (kątowy R do wierzchołka) w kierunku φ. */
const wielokat = (n: number, R: number, phi: number, obrot = 0) => { const s = (2 * Math.PI) / n; const x = ((((phi - obrot) % s) + s) % s) - s / 2; return (R * Math.cos(Math.PI / n)) / Math.cos(x); };
const gwiazda = (n: number, R: number, r: number, phi: number) => { const s = (2 * Math.PI) / n; const x = Math.abs(((((phi) % s) + s) % s) - s / 2) / (s / 2); return r + (R - r) * x; };
const SZEW = 0.018;
const WSTEGA_A: V = norm([0.45, 1, 0.25]), WSTEGA_B: V = norm([-0.45, 1, -0.25]);

const SRODKI32: V[] = [...IKO, ...DODE];
/** Klasyczne 32 panele: pięciokąty (12) i sześciokąty (20) — Voronoi na środkach ściętego dwudziestościanu. */
function panele32(d: V): { pent: boolean; i: number; szew: boolean } {
  const [i, d1, d2] = dwaNajblizsze(d, SRODKI32);
  return { pent: i < 12, i, szew: d1 - d2 < SZEW };
}

export function indeksWzoru(w: WzorPilki, d: V): number {
  const m = indeksMalarza(w, d[0], d[1], d[2]); if (m !== undefined) return m; // wzory odtworzone ze zdjęć (2.2.0)
  switch (w) {
    case "klasyczny": { const p = panele32(d); return p.szew ? 4 : p.pent ? 1 : 0; }
    case "trojfala": { // 4 panele czworościanu: fala barwy gospodarza w każdym, złote obrzeże fali, szwy paneli
      const [i, d1, d2] = dwaNajblizsze(d, CZWORO); if (d1 - d2 < 0.02) return 4;
      const [a, f] = lokalne(d, CZWORO[i]); const r = 0.72 + 0.16 * Math.sin(3 * f + i * 1.7);
      if (Math.abs(a - r) < 0.035) return 4; return a < r ? [1, 2, 3, 1][i] : 0;
    }
    case "szprychy": { // grube ciemne łuki, srebrne kształty prędkości, cytrynowe linie
      for (let k = 0; k < 3; k++) { const s = dot(d, OSIE_PASOW[k]) + 0.18 * Math.sin(Math.atan2(d[2], d[0]) * 2 + k); if (Math.abs(s) < 0.09) return 1; if (Math.abs(s - 0.16) < 0.018) return 3; }
      const [i] = dwaNajblizsze(d, IKO); const [a, f] = lokalne(d, IKO[i]); return a < wielokat(3, 0.22, f, i) ? 2 : 0;
    }
    case "skrzydla": { // „skrzydła”: półksiężyce przy 6 osiach, czarny łuk + barwne wnętrze
      const [i] = dwaNajblizsze(d, OKTA); const [a, f] = lokalne(d, OKTA[i]); const r = 0.55 + 0.25 * Math.cos(f);
      if (a < r && a > r - 0.12) return 1; if (a < r - 0.12 && Math.cos(f) > 0.2) return i % 2 ? 2 : 3; return 0;
    }
    case "romby": { // symetryczne romby: siatka ukośna, drobne romby w węzłach
      const lon = Math.atan2(d[2], d[0]), lat = Math.asin(Math.max(-1, Math.min(1, d[1]))); const s = 8 / Math.PI;
      const u = lon * s + lat * s, v = lon * s - lat * s; const fu = u - Math.floor(u), fv = v - Math.floor(v);
      if (Math.min(fu, 1 - fu) < 0.05 || Math.min(fv, 1 - fv) < 0.05) return 1; return Math.abs(fu - 0.5) + Math.abs(fv - 0.5) < 0.16 ? 2 : 0;
    }
    case "geometria": { // trójkąty ścian dwudziestościanu (fiolet/zieleń) połączone falistymi liniami
      const [i] = dwaNajblizsze(d, DODE); const [a, f] = lokalne(d, DODE[i]);
      if (Math.abs(d[1] - 0.25 * Math.sin(Math.atan2(d[2], d[0]) * 4)) < 0.03) return 3;
      return a < wielokat(3, 0.3, f, i * 0.7) ? (i % 2 ? 1 : 2) : 0;
    }
    case "linie": { for (let k = 0; k < 16; k++) if (Math.abs(dot(d, LINIE16[k])) < 0.022) return 1 + (k % 3); return 0; }
    case "zellij": { // ośmioramienne gwiazdy mozaiki na 6 osiach + mniejsze na wierzchołkach sześcianu
      const [i] = dwaNajblizsze(d, OKTA); const [a, f] = lokalne(d, OKTA[i]); const r = gwiazda(8, 0.5, 0.33, f);
      if (Math.abs(a - r) < 0.03) return 4; if (a < r) return i % 2 ? 1 : 2;
      const [j] = dwaNajblizsze(d, SZESC); const [b, g] = lokalne(d, SZESC[j]); return b < gwiazda(4, 0.22, 0.12, g) ? 3 : 0;
    }
    // ——— projekty gry dla polskich rozgrywek (zwiazki.ts) ———
    case "fale": { // trzy pasma fal wokół piłki: szeroka, wąska i linia
      const lon = Math.atan2(d[2], d[0]), y = d[1] - 0.13 * Math.sin(lon * 5), m = Math.abs(y);
      if (m < 0.1) return 1; if (m > 0.17 && m < 0.235) return y > 0 ? 2 : 3; return m > 0.62 && m < 0.7 ? 1 : 0;
    }
    case "wiry": { // sześć skręconych łopat od bieguna do bieguna
      const lon = Math.atan2(d[2], d[0]), k = (((lon + d[1] * 1.9) / (Math.PI / 3)) % 1 + 1) % 1; if (Math.abs(d[1]) > 0.95) return 1;
      return k < 0.3 ? 1 : k < 0.42 ? 2 : k > 0.52 && k < 0.56 ? 3 : 0;
    }
    case "pierscienie": { // osiem tarcz ze współśrodkowych pierścieni (na wierzchołkach sześcianu)
      const [, d1] = dwaNajblizsze(d, SZESC), a = Math.acos(Math.min(1, d1)); return a < 0.12 ? 1 : a < 0.2 ? 0 : a < 0.3 ? 2 : a < 0.38 ? 0 : a < 0.45 ? 1 : a > 0.5 && a < 0.525 ? 3 : 0;
    }
    case "smigla": { // dwanaście trójłopatowych śmigieł
      const [i] = dwaNajblizsze(d, IKO), [a, f] = lokalne(d, IKO[i]), k = (((f + a * 1.5 + i) / (2 * Math.PI / 3)) % 1 + 1) % 1;
      return a < 0.09 ? 3 : a < 0.5 && k < 0.42 * (1 - a / 0.62) + 0.06 ? (i % 2 ? 1 : 2) : 0;
    }
    case "szewrony": { // rzędy strzał biegnących wokół piłki
      const lon = Math.atan2(d[2], d[0]), k = ((lon * 4 / Math.PI + Math.abs(d[1]) * 1.6) % 1 + 1) % 1; if (Math.abs(d[1]) > 0.78) return 0;
      return k < 0.32 ? 1 : k > 0.42 && k < 0.56 ? 2 : k > 0.66 && k < 0.7 ? 3 : 0;
    }
    case "platki": { // sześć kwiatów po sześć płatków
      const [i] = dwaNajblizsze(d, OKTA), [a, f] = lokalne(d, OKTA[i]), r = 0.68 * Math.sqrt(Math.abs(Math.cos(3 * f)));
      return a < 0.13 ? 2 : a < r - 0.05 ? (a < r * 0.55 ? 3 : 1) : 0;
    }
    case "luski": { // łuski: zachodzące łuki w rzędach
      const n = 7, w0 = Math.asin(Math.max(-1, Math.min(1, d[1]))) * n / Math.PI * 2 + n, rz = Math.floor(w0), lon = (Math.atan2(d[2], d[0]) / Math.PI + 1) * 9 + (rz % 2) * 0.5, u = lon - Math.floor(lon) - 0.5, v = w0 - rz;
      const q = Math.hypot(u * 1.7, v); return Math.abs(d[1]) > 0.93 ? 1 : Math.abs(q - 0.82) < 0.075 ? 1 : q < 0.34 ? 2 : q > 0.9 && rz % 3 === 0 ? 3 : 0;
    }
    case "blyskawice": { // cztery błyskawice południkowe
      const lon = Math.atan2(d[2], d[0]), z = 0.34 * (2 * Math.abs((((d[1] * 2.4) % 2) + 2) % 2 - 1) - 1), k = (((lon + z) / (Math.PI / 2)) % 1 + 1) % 1; if (Math.abs(d[1]) > 0.9) return 1;
      return k < 0.2 ? 1 : k < 0.29 ? 2 : k > 0.62 && k < 0.655 ? 3 : 0;
    }
    case "splot": { // przeplatające się wstęgi (tkanina)
      const lon = Math.atan2(d[2], d[0]), lat = Math.asin(Math.max(-1, Math.min(1, d[1]))), a = (lon + lat) * 4 / Math.PI, b = (lon - lat) * 4 / Math.PI, fa = Math.abs(a - Math.floor(a) - 0.5), fb = Math.abs(b - Math.floor(b) - 0.5), g = (Math.floor(a) + Math.floor(b)) % 2 === 0;
      const x = fa < 0.17, y = fb < 0.17; if (Math.abs(lat) > 1.2) return 0; return x && (g || !y) ? (fa < 0.03 ? 3 : 1) : y ? (fb < 0.03 ? 3 : 2) : 0;
    }
    case "arlekin": { // 32 panele w trzech barwach i bieli
      const p = panele32(d); return p.szew ? 4 : p.pent ? 1 : [0, 2, 0, 3, 0][(p.i * 7) % 5];
    }
    case "plaster": { // plaster miodu: sześciokąty z ramką
      const p = panele32(d); if (p.szew) return 4; if (p.pent) { const [a] = lokalne(d, IKO[p.i]); return a < 0.17 ? 2 : 0; }
      const [a, f] = lokalne(d, DODE[p.i - 12]), r = wielokat(6, 0.34, f, p.i); return a < r * 0.45 ? 3 : a < r * 0.6 ? 0 : a < r * 0.88 ? 1 : 0;
    }
    case "wstegi": { // dwie skrzyżowane wstęgi z obszyciem i korona z trójkątów przy biegunach
      for (let k = 0; k < 2; k++) { const s = Math.abs(dot(d, k ? WSTEGA_B : WSTEGA_A)); if (s < 0.13) return k ? 3 : 1; if (s > 0.17 && s < 0.2) return 2; }
      const lon = Math.atan2(d[2], d[0]); return Math.abs(d[1]) > 0.8 + 0.09 * Math.abs(Math.sin(lon * 4)) ? 2 : 0;
    }
  }
  return 0;
}

/** Kierunek dla tekstury equirectangular (układ uv kuli three.js: SphereGeometry). */
export function kierunekUV(u: number, v: number): V {
  const fi = u * Math.PI * 2, th = v * Math.PI;
  return [-Math.cos(fi) * Math.sin(th), Math.cos(th), Math.sin(fi) * Math.sin(th)];
}

/** 2.1.24 (sesja 2): indeksy barw całej tekstury w×h (u = (i+0.5)/w, v = (j+0.5)/h) — to samo co indeksWzoru(w, kierunekUV(u, v))
 *  dla każdego piksela, bit w bit (te same wyrażenia), ale cos/sin kąta liczone raz na kolumnę i wiersz, nie na piksel. */
export function indeksyTekstury(wzor: WzorPilki, w: number, h: number): Uint8Array {
  const out = new Uint8Array(w * h), cf = new Float64Array(w), sf = new Float64Array(w);
  for (let i = 0; i < w; i++) { const fi = ((i + 0.5) / w) * Math.PI * 2; cf[i] = Math.cos(fi); sf[i] = Math.sin(fi); }
  const d: V = [0, 0, 0];
  for (let j = 0; j < h; j++) { const th = ((j + 0.5) / h) * Math.PI, st = Math.sin(th), ct = Math.cos(th);
    for (let i = 0; i < w; i++) { d[0] = -cf[i] * st; d[1] = ct; d[2] = sf[i] * st; out[j * w + i] = indeksWzoru(wzor, d); } }
  return out;
}

/** Podpis wzoru (udziały barw na siatce kierunków) — tester: każdy wzór inny, żaden nie jest jednolity. */
export function podpisWzoru(w: WzorPilki, n = 48): number[] {
  const h = [0, 0, 0, 0, 0];
  for (let j = 0; j < n; j++) for (let i = 0; i < n * 2; i++) h[indeksWzoru(w, kierunekUV((i + 0.5) / (n * 2), (j + 0.5) / n))]++;
  const s = h.reduce((a, b) => a + b, 0); return h.map((x) => x / s);
}
