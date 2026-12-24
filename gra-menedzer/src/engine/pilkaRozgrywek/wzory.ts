// WZORY PANELI PIŁEK (łatka 1.11.2) — czysta geometria na sferze, bez three.js i bez DOM: dla kierunku d (wektor jednostkowy)
// zwraca indeks barwy: 0 baza, 1 p1, 2 p2, 3 p3, 4 linia (szwy/obwódki). Każdy wzór odwzorowuje układ prawdziwej piłki sezonu
// (katalog.ts): 32 panele (12 pięciokątów + 20 sześciokątów), 4 panele czworościanu, 8 gwiazd na wierzchołkach sześcianu,
// pasy „drogi do finału”, łuki, romby, mozaika. Tekstura (ui/three/pilkaTekstura.ts) i tester (scripts/latka1112) używają
// tych samych funkcji — wzór jest jeden dla meczu 3D, postumentu, zdjęć i podglądu.
import type { WzorPilki } from "./katalog";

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

const SRODKI32: V[] = [...IKO, ...DODE];
/** Klasyczne 32 panele: pięciokąty (12) i sześciokąty (20) — Voronoi na środkach ściętego dwudziestościanu. */
function panele32(d: V): { pent: boolean; i: number; szew: boolean } {
  const [i, d1, d2] = dwaNajblizsze(d, SRODKI32);
  return { pent: i < 12, i, szew: d1 - d2 < SZEW };
}

export function indeksWzoru(w: WzorPilki, d: V): number {
  switch (w) {
    case "klasyczny": { const p = panele32(d); return p.szew ? 4 : p.pent ? 1 : 0; }
    case "szlif": { // Brillant: ciemne pięciokąty z obwódką w barwie ligi, sześciokąty z pasem ligi wokół „równika” piłki
      const p = panele32(d); if (p.szew) return 4;
      if (p.pent) { const [a] = lokalne(d, IKO[p.i]); return a < 0.2 ? 3 : 1; }
      const c = DODE[p.i - 12]; return Math.abs(c[1]) < 0.36 ? (Math.abs(d[1]) < 0.12 ? 2 : 1) : 0;
    }
    case "gwiazdy": { // 8 gwiazd na wierzchołkach sześcianu, wypełnienie z „mgłą” (p1↔p2), obwódka p3
      const [i, d1] = dwaNajblizsze(d, SZESC); const [a, f] = lokalne(d, SZESC[i]);
      const r = gwiazda(5, 0.62, 0.3, f + i); if (a > r + 0.03 || d1 < 0) return 0; if (a > r - 0.025) return 3;
      return Math.sin(d[0] * 9 + d[1] * 5 + d[2] * 7) + Math.sin(a * 14 + i) > 0.25 ? 2 : 1;
    }
    case "trojfala": { // 4 panele czworościanu: fala barwy gospodarza w każdym, złote obrzeże fali, szwy paneli
      const [i, d1, d2] = dwaNajblizsze(d, CZWORO); if (d1 - d2 < 0.02) return 4;
      const [a, f] = lokalne(d, CZWORO[i]); const r = 0.72 + 0.16 * Math.sin(3 * f + i * 1.7);
      if (Math.abs(a - r) < 0.035) return 4; return a < r ? [1, 2, 3, 1][i] : 0;
    }
    case "kanciasta": case "lukowa": { // czarne pasy „drogi do finału” + fale energii (zygzak — LE, łuk — LK)
      for (let k = 0; k < 2; k++) { const n = OSIE_PASOW[k]; const f = Math.atan2(d[2], d[0]) * (k ? 1 : -1);
        const mod = w === "kanciasta" ? 0.12 * (2 * Math.abs(((f * 3 / Math.PI) % 2 + 2) % 2 - 1) - 1) : 0.12 * Math.sin(f * 3);
        const s = dot(d, n) + mod; if (Math.abs(s) < 0.07) return 1; if (Math.abs(s) < 0.2) return s > 0 ? 2 : 3; }
      return 0;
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
    case "odlamki": { // ostre odłamki przy 12 środkach: trójkątne „szkło” w barwach rozgrywek
      const [i] = dwaNajblizsze(d, IKO); const [a, f] = lokalne(d, IKO[i]); const sek = Math.floor(((f + Math.PI) / (2 * Math.PI)) * 3 + i) % 3;
      return a < wielokat(3, 0.36, f, i) && a > 0.08 ? 1 + sek : 0;
    }
    case "jubileusz": { // zachodzące płaty w odcieniach niebieskiego przy 6 osiach (bezszwowa), jasne wnętrza
      const [i] = dwaNajblizsze(d, OKTA); const [a, f] = lokalne(d, OKTA[i]); const r = 0.62 + 0.22 * Math.sin(2 * f + i);
      if (a < r * 0.45) return 3; if (a < r) return i % 2 ? 1 : 2; return 0;
    }
  }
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
