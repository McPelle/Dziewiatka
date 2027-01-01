// Trybuny 3D budowane z przekrojów „ciągniętych" po prostej (trybuna) albo po łuku (narożnik, łuk za bramką przy bieżni).
// Cała konstrukcja trybuny to JEDNA geometria z kolorami wierzchołków (krzesełka, beton, elewacja, dach) → mało wywołań
// rysowania: na trybunę 2 siatki (dolna część + górny poziom z dachem — chowany, gdy kamera TV „siedzi" na trybunie).
import type { DrogiTrybuny } from "../../engine/generatorKibicow/drogaWyjscia";
import { poleNapisu, type NapisKrzesel } from "../../data/napisyKrzesel";
import * as THREE from "three";
import type { BrylaStadionu } from "../../data/brylyStadionow";
import { barwyBryly, budynekTrybuny, dachMembrany, dachPlaski, podstawaOtwarta, powloka } from "./brylaStadionu";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BokTrybuny, KsztaltStadionu, TrybunaKsztalt } from "../../data/ksztaltyStadionow";
import { R_ROGU, dlugoscBoku, frontTrybuny } from "../../engine/ukladTrybun";

// wymiary boiska (m): domyślnie 105 × 68 (Ekstraklasa/I liga); mecz 3D ustawia wymiary z oprawy szczebla (realizmMeczu.oprawaSzczebla:
// Przepis 1 IFAB 90–120 × 45–90 m, niższe ligi mniejsze boiska) na czas budowy i trwania sceny, potem przywraca domyślne.
export let DL = 105, SZ = 68;
/** Ustawia wymiary boiska dla budowanej sceny (żywe wiązanie eksportu — czytają je stadion, trybuny, detale i Mecz3D). */
export function ustawWymiaryBoiska(dl = 105, sz = 68) { DL = Math.max(90, Math.min(120, dl)); SZ = Math.max(45, Math.min(90, sz)); }
export type Strona = BokTrybuny;
/** Front trybuny (pierwszy rząd) od środka boiska dla BIEŻĄCYCH wymiarów boiska: poza pasem bezpieczeństwa 6 m / 7,5 m
 *  (engine/ukladTrybun.ts) — dotąd 6 m także za bramkami i łuk narożnika wcinał się w pas. Bieżnia: za torami. */
export const frontBoku = (st: Strona, bieznia = false) => (bieznia ? BIEZ_R + BIEZ_W + 1.6 : frontTrybuny(st, DL, SZ));
/** Pełna długość boku (bez bieżni) dla bieżących wymiarów boiska. */
export const pelnyBok = (st: Strona) => dlugoscBoku(st, DL, SZ);
type V3 = [number, number, number];
type P2 = [number, number];
const GL = 0.8, R1 = 0.4, R2 = 0.56, R3 = 0.62; // głębokość rzędu, przewyższenie rzędu: dolny / środkowy / górny poziom
/** Odstęp miejsc w rzędzie (m) — ten sam w planie pojemności i w punktach miejsc kibiców. */
export const MIEJSCE = 0.55;
// sesja 7: przejścia promieniste (co BLOK_MIEJSC miejsc) i vomitoria zabierają miejsca z rzędów — plan pojemności liczy
// rząd z udziałem miejsc rzeczywiście zajętych (inaczej 3D = dane −10%; kontrola: scripts/stadiony-dane/pojemnosc3d.ts)
const BLOK_MIEJSC = 28, PRZEJSCIE = 1.2, VOM_SZ = 2.4, ZAPAS_PRZEJSCIA = 0.2;
/** liczba bloków (przejścia między nimi) w rzędzie długości L — ta sama reguła w planie i w wyposaz() */
const blokiRzedu = (L: number) => Math.max(1, Math.round(L / (BLOK_MIEJSC * MIEJSCE + PRZEJSCIE)));
/** miejsca w rzędzie długości L (m) wg planu: bez pasów przejść; ~1,5% na vomitoria przy dłuższych trybunach */
const miejscPlan = (L: number) => { const nb = blokiRzedu(L); return nb < 2 ? L / MIEJSCE : ((L - (nb - 1) * (PRZEJSCIE + 2 * ZAPAS_PRZEJSCIA)) / MIEJSCE) * 0.985; };
// bieżnia lekkoatletyczna 400 m: proste 84,39 m, łuki o promieniu 36,5 m (wewnętrzny), 8 torów × 1,22 m
const BIEZ_A = 42.195, BIEZ_R = 36.5, BIEZ_W = 9.76;

const KOLORY = new Map<string, THREE.Color>();
export const kolor = (hex: string | number): THREE.Color => {
  const k = String(hex); let c = KOLORY.get(k);
  if (!c) { c = new THREE.Color(hex as THREE.ColorRepresentation); KOLORY.set(k, c); }
  return c;
};
const CIEMNE = new Map<THREE.Color, THREE.Color>();
const ciemniej = (c: THREE.Color): THREE.Color => { let d = CIEMNE.get(c); if (!d) { d = c.clone().multiplyScalar(0.72); CIEMNE.set(c, d); } return d; };

/** Zbieracz trójkątów z kolorami wierzchołków (niezindeksowana geometria → płaskie cieniowanie). */
export class Geo {
  p: number[] = []; c: number[] = []; r: number[] = [];
  /** rodzaj powierzchni dla shadera (atrybut „rodzaj”): 0 — reszta, 1 — dach (blacha), 2 — stopień trybuny (beton z góry), 3 — okładzina z paneli, 4 — membrana dachu, 5 — powłoka elewacji */
  rodzaj = 0;
  /** rodzaj w wierzchołkach trójkąta (zamiast stałego `rodzaj`) — dach: 1000 + położenie wzdłuż trybuny [m] (fale blachy od spodu) */
  rw: [number, number, number] | null = null;
  /** drobne pręty (do 20 cm): osobna siatka rysowana tylko z bliska */ det?: Geo;
  tri(a: V3, b: V3, d: V3, k: THREE.Color) {
    // trójkąt o zerowym polu (zbiegające się krawędzie schodów/dachów) daje normalną 0 — czarna plama w świetle (audyt 3D)
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = d[0] - a[0], e2y = d[1] - a[1], e2z = d[2] - a[2];
    if ((e1y * e2z - e1z * e2y) ** 2 + (e1z * e2x - e1x * e2z) ** 2 + (e1x * e2y - e1y * e2x) ** 2 < 1e-14) return;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]);
    for (let i = 0; i < 3; i++) { this.c.push(k.r, k.g, k.b); this.r.push(this.rw ? this.rw[i] : this.rodzaj); }
  }
  quad(a: V3, b: V3, c: V3, d: V3, k: THREE.Color) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  /** czworokąt z jasnością w wierzchołkach (fa…fd × kolor) — zacienienie kontaktowe (AO) wypalone w kolorach wierzchołków */
  quadF(a: V3, b: V3, c: V3, d: V3, k: THREE.Color, fa: number, fb: number, fc: number, fd: number) {
    const n0 = this.c.length; this.tri(a, b, c, k); this.tri(a, c, d, k);
    if (this.c.length === n0) return;
    const f = this.c.length - n0 === 18 ? [fa, fb, fc, fa, fc, fd] : null; // oba trójkąty niezdegenerowane — inaczej bez AO
    if (f) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) this.c[n0 + i * 3 + j] *= f[i];
  }
  /** prostopadłościan wyrównany do osi świata */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, k: THREE.Color, rotY = 0) {
    const cs = Math.cos(rotY), sn = Math.sin(rotY);
    const v = (dx: number, dy: number, dz: number): V3 => [x + dx * cs + dz * sn, y + dy, z - dx * sn + dz * cs];
    const a = sx / 2, b = sy / 2, c = sz / 2;
    const p = [v(-a, -b, -c), v(a, -b, -c), v(a, b, -c), v(-a, b, -c), v(-a, -b, c), v(a, -b, c), v(a, b, c), v(-a, b, c)];
    this.quad(p[0], p[1], p[2], p[3], k); this.quad(p[5], p[4], p[7], p[6], k);
    this.quad(p[4], p[0], p[3], p[7], k); this.quad(p[1], p[5], p[6], p[2], k);
    this.quad(p[3], p[2], p[6], p[7], k);
  }
  get pusta() { return this.p.length === 0; }
  zbuduj(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    if (this.r.some((x) => x)) g.setAttribute("rodzaj", new THREE.Float32BufferAttribute(this.r, 1));
    g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}

/** Próg atrybutu „rodzaj” dachu z drogą wzdłuż trybuny (shader stadion3d: vRodzaj > 500 → dach, droga = vRodzaj − 1000). */
export const DACH_FALE = 1000;

/** Ścieżka, wzdłuż której ciągniemy przekrój: t = x wzdłuż trybuny (prosta) albo kąt (łuk). u — odległość od frontu, y — wysokość. */
interface Sciezka { ts: number[]; map: (t: number, u: number, y: number) => V3; luk: boolean; r0: number; t0: number; t1: number }
function prosta(st: Strona, front: number, L: number, krok = 6): Sciezka {
  const n = Math.max(2, Math.ceil(L / krok)), ts: number[] = [];
  for (let i = 0; i <= n; i++) ts.push(-L / 2 + (L * i) / n);
  const map = st === "S" ? (t: number, u: number, y: number): V3 => [t, y, front + u]
    : st === "N" ? (t: number, u: number, y: number): V3 => [-t, y, -(front + u)]
    : st === "E" ? (t: number, u: number, y: number): V3 => [front + u, y, -t]
    : (t: number, u: number, y: number): V3 => [-(front + u), y, t];
  return { ts, map, luk: false, r0: 0, t0: -L / 2, t1: L / 2 };
}
function luk(px: number, pz: number, r0: number, f0: number, f1: number, krok = 0.14): Sciezka {
  const n = Math.max(2, Math.ceil(Math.abs(f1 - f0) / krok)), ts: number[] = [];
  for (let i = 0; i <= n; i++) ts.push(f0 + ((f1 - f0) * i) / n);
  return { ts, map: (t, u, y) => [px + (r0 + u) * Math.sin(t), y, pz + (r0 + u) * Math.cos(t)], luk: true, r0, t0: f0, t1: f1 };
}

interface Seg { a: P2; b: P2; kol: (k: number) => THREE.Color; dach?: boolean; stopien?: boolean; /** okładzina z paneli (shader: fugi, odcienie) */ okl?: boolean; /** zacienienie kontaktowe na końcach a, b (1 = brak) */ ao?: [number, number] }
const seg = (a: P2, b: P2, kol: THREE.Color | ((k: number) => THREE.Color), dach = false): Seg => ({ a, b, kol: typeof kol === "function" ? kol : () => kol, dach });

/** zac(u) — zacienienie miejsca przekroju (pod dachem, pod nawisem górnego poziomu): mnożnik jasności 0…1 */
function ciagnij(g: Geo, s: Sciezka, segs: Seg[], yOff?: (t: number) => number, zac?: (u: number) => number) {
  for (let k = 0; k < s.ts.length - 1; k++) {
    const t0 = s.ts[k], t1 = s.ts[k + 1];
    for (const z of segs) {
      const o0 = z.dach && yOff ? yOff(t0) : 0, o1 = z.dach && yOff ? yOff(t1) : 0;
      g.rodzaj = z.dach ? 1 : z.stopien ? 2 : z.okl ? 3 : 0;
      const A0 = s.map(t0, z.a[0], z.a[1] + o0), A1 = s.map(t1, z.a[0], z.a[1] + o1), B1 = s.map(t1, z.b[0], z.b[1] + o1), B0 = s.map(t0, z.b[0], z.b[1] + o0);
      if ((z.ao || zac) && !z.dach) {
        const fa = (z.ao?.[0] ?? 1) * (zac ? zac(z.a[0]) : 1), fb = (z.ao?.[1] ?? 1) * (zac ? zac(z.b[0]) : 1);
        g.quadF(A0, A1, B1, B0, z.kol(k), fa, fa, fb, fb);
      } else if (z.dach) { // sesja 7: rodzaj w wierzchołkach = 1000 + droga wzdłuż trybuny (prosta: t, łuk: promień × kąt) — fale blachy od spodu (shader)
        // łuk (dach narożnika): droga po promieniu środka pasa dla obu krawędzi — fale promieniście. Dawniej (r0 + u) × kąt osobno
        // na krawędzi wewnętrznej i zewnętrznej: każdy czworokąt dzielony na dwa trójkąty miał inną pochodną drogi w każdym
        // trójkącie — fale łamały się na przekątnej (zygzaki pod dachem narożników nocą, uwaga koordynatora ze zrzutów sesji 3)
        const rm = s.luk ? s.r0 + (z.a[0] + z.b[0]) / 2 : 1, w = (t: number) => DACH_FALE + rm * t;
        const a0 = w(t0), a1 = w(t1), b1 = a1, b0 = a0;
        g.rw = [a0, a1, b1]; g.tri(A0, A1, B1, z.kol(k)); g.rw = [a0, b1, b0]; g.tri(A0, B1, B0, z.kol(k)); g.rw = null;
      } else g.quad(A0, A1, B1, B0, z.kol(k));
    }
  }
  g.rodzaj = 0;
}
/** numer odcinka ścieżki (jak k w ciagnij) dla położenia t — kolor krzesełka zgodny z wzorem sektorów */
const odcinek = (s: Sciezka, t: number) => Math.max(0, Math.min(s.ts.length - 2, Math.floor(((t - s.t0) / (s.t1 - s.t0)) * (s.ts.length - 1))));
/** Prostopadłościan osadzony na ścieżce: wzdłuż t (szerokość w metrach), w poprzek u0..u1, w pionie y0..y1.
 *  kolory ścian: [przód (od boiska), reszta, góra]. */
function bryla(g: Geo, s: Sciezka, t: number, w: number, u0: number, u1: number, y0: number, y1: number, k: THREE.Color, przod = k, gora = k) {
  const d0 = s.luk ? w / 2 / Math.max(1, s.r0 + u0) : w / 2, d1 = s.luk ? w / 2 / Math.max(1, s.r0 + u1) : w / 2;
  const a = (y: number) => s.map(t - d0, u0, y), b = (y: number) => s.map(t + d0, u0, y), c = (y: number) => s.map(t + d1, u1, y), d = (y: number) => s.map(t - d1, u1, y);
  g.quad(a(y0), b(y0), b(y1), a(y1), przod); g.quad(b(y0), c(y0), c(y1), b(y1), k); g.quad(c(y0), d(y0), d(y1), c(y1), k); g.quad(d(y0), a(y0), a(y1), d(y1), k);
  g.quad(a(y1), b(y1), c(y1), d(y1), gora);
}
/** belka między dwoma punktami (kratownice dachu, poręcze) — przekrój kwadratowy w × w, bez denek */
export function belka(g0: Geo, A: V3, B: V3, w: number, k: THREE.Color) {
  const g = g0.det && w <= 0.21 ? g0.det : g0; if (g !== g0) g.rodzaj = g0.rodzaj;
  const d = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize();
  const bok = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(w / 2);
  const gora = new THREE.Vector3().crossVectors(bok, d).normalize().multiplyScalar(w / 2);
  const rog = (P: V3, sx: number, sy: number): V3 => [P[0] + bok.x * sx + gora.x * sy, P[1] + bok.y * sx + gora.y * sy, P[2] + bok.z * sx + gora.z * sy];
  const R: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let i = 0; i < 4; i++) { const [x0, y0] = R[i], [x1, y1] = R[(i + 1) % 4]; g.quad(rog(A, x0, y0), rog(A, x1, y1), rog(B, x1, y1), rog(B, x0, y0), k); }
}
/** pionowy słup na ścieżce */
function slup(g: Geo, s: Sciezka, t: number, u: number, y0: number, y1: number, w: number, k: THREE.Color) {
  const dt = s.luk ? w / 2 / Math.max(1, s.r0 + u) : w / 2;
  const a = s.map(t - dt, u - w / 2, 0), b = s.map(t + dt, u - w / 2, 0), c = s.map(t + dt, u + w / 2, 0), d = s.map(t - dt, u + w / 2, 0);
  const up = (p: V3, y: number): V3 => [p[0], y, p[2]];
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]] as [V3, V3][]) g.quad(up(p, y0), up(q, y0), up(q, y1), up(p, y1), k);
}
/** zaślepka końca trybuny (wielokąt przekroju) */
function zaslepka(g: Geo, s: Sciezka, t: number, zarys: P2[], k: THREE.Color) {
  const pts: THREE.Vector2[] = [];
  for (const [u, y] of zarys) { const l = pts[pts.length - 1]; if (!l || Math.abs(l.x - u) > 1e-3 || Math.abs(l.y - y) > 1e-3) pts.push(new THREE.Vector2(u, y)); }
  if (pts.length > 2 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-3) pts.pop();
  if (pts.length < 3) return;
  const tr = THREE.ShapeUtils.triangulateShape(pts, []);
  for (const [a, b, c] of tr) g.tri(s.map(t, pts[a].x, pts[a].y), s.map(t, pts[b].x, pts[b].y), s.map(t, pts[c].x, pts[c].y), k);
}

/** `i` — numer krzesełka w rzędzie (mozaika: kolor każdego krzesełka osobno) */
export type KolorMiejsca = (k: number, nr: number, poziom: 0 | 1, i?: number) => THREE.Color;
/** Funkcja koloru krzesełek wg palety i wzoru (deterministyczna). */
export function paletaMiejsc(paleta: string[], gorne: string[] | undefined, wzor: KsztaltStadionu["wzor"], ziarno: number, drobna = false): KolorMiejsca {
  const p0 = paleta.map(kolor), p1 = (gorne ?? paleta).map(kolor);
  const hash = (a: number, b: number) => { let h = Math.imul(a * 73856093 ^ b * 19349663 ^ ziarno, 2654435761); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  return (k, nr, poziom, i) => {
    const p = poziom ? p1 : p0;
    if (p.length === 1 || wzor === "jednolity") return p[0];
    if (wzor === "sektory") return p[Math.floor(k / 2) % p.length];
    if (wzor === "pasy") return p[Math.floor(nr / 6) % p.length];
    // mozaika: jak w prawdziwych obiektach — każde krzesełko osobno (losowo z palety, proporcje kolorów z palety); bez numeru
    // krzesełka (stopnie, podgląd) — bloki 1 sektor × 3 rzędy jak dotąd. Bloki dawały na ekranie prostokątne łaty (kanciastość).
    // drobna mozaika (profil obiektu, np. Gdynia — Astra test-7): jednobarwne plamki 6 krzesełek × 3 rzędy (bez numeru krzesełka — sektor × 6 rzędów) — z bliska mozaika,
    // z daleka czyste plamy kolorów palety (pojedyncze krzesełka zlewały się od połowy trybuny w brudny brąz i fiolet — uwaga 24.12)
    if (drobna) return p[Math.floor(hash((i != null ? Math.floor(i / 6) : 0) * 31 + k * 7919 + poziom * 1000, Math.floor(nr / (i != null ? 3 : 6))) * p.length)];
    if (i != null) return p[Math.floor(hash(i * 31 + k * 7919 + poziom * 1000, nr) * p.length)];
    return p[Math.floor(hash(k + poziom * 1000, Math.floor(nr / 3)) * p.length)];
  };
}

interface Kolory { stopien: THREE.Color; stopien2: THREE.Color; stal: THREE.Color; wnetrze: THREE.Color; beton: THREE.Color; betonC: THREE.Color; elew: THREE.Color; szklo: THREE.Color; dachG: THREE.Color; dachD: THREE.Color; listwa: THREE.Color; szkloDach: THREE.Color }
interface Rzad { u0: number; u1: number; y: number; dy: number; p: 0 | 1; nr: number; kol: (k: number, i?: number) => THREE.Color }
interface Przekroj { dolne: Seg[]; gorne: Seg[]; zarys: P2[]; miejsca: { u: number; y: number; p: 0 | 1; kol: (k: number, i?: number) => THREE.Color; rz: number }[]; rzedy: Rzad[]; n1: number; uTyl: number; gora: number;
  /** kolor krzesełka z opisu prawdziwej bryły (napis, gradient) przed paletą */ barwa?: (p: 0 | 1, nr: number, t: number) => THREE.Color | undefined;
  /** dolny poziom bez wyjść w środku sektorów (napis z krzesełek) */ bezVom?: boolean;
  /** otwarty tył: u ściany za dolnym poziomem i wysokość końca ukośnego spodu górnego poziomu */ tylDolny?: P2;
  /** front poziomów górnych (pas lóż): u, y od–do — szprosy przeszkleń */ loze: { u: number; y0: number; y1: number }[] }

/** Przekrój trybuny: n1 rzędów dolnego poziomu, n2 górnego (0 = jednopoziomowa), n3 — trzeci poziom (wielkie stadiony),
 *  y0 — wysokość muru przy boisku. Poziomy górne cofnięte nad niższy (wspornik), między nimi pas lóż/korytarza. */
function przekroj(n1: number, n2: number, y0: number, kmWe: (nr: number, p: 0 | 1) => (k: number, i?: number) => THREE.Color, c: Kolory, stara: boolean, n3 = 0, krzesla = false, otwartyTyl = false): Przekroj {
  const dolne: Seg[] = [], gorne: Seg[] = [], zarys: P2[] = [[0, 0], [0, y0]], miejsca: Przekroj["miejsca"] = [], rzedy: Rzad[] = [], loze: Przekroj["loze"] = [];
  // sesja 7: krzesełka jako osobne modele (InstancedMesh) — stopnie i podstopnice z betonu; kolor krzesełka zostaje w miejscach
  const stopien = (k: number) => (k % 2 ? c.stopien : c.stopien2);
  const km = krzesla ? (() => stopien) as typeof kmWe : kmWe;
  // AO: tył stopnia przy podstopnicy i dół podstopnicy ciemniejsze (cień kontaktowy rzędu — wzorzec: kontrastowe rzędy)
  const st = (sg: Seg) => { sg.stopien = true; sg.ao = [1, 0.58]; return sg; };
  const pod = (sg: Seg) => { sg.ao = [0.55, 0.92]; return sg; };
  const okl = (sg: Seg) => { sg.okl = true; return sg; };
  const rzad = (u0: number, y: number, p: 0 | 1, nr: number, dy: number) => { const kol = kmWe(nr, p); rzedy.push({ u0, u1: u0 + GL, y, dy, p, nr, kol }); miejsca.push({ u: u0 + GL * 0.6, y, p, kol, rz: rzedy.length - 1 }); };
  dolne.push(seg([0, 0], [0, y0], c.beton));
  const r1 = stara ? 0.34 : R1;
  let y = y0;
  for (let i = 0; i < n1; i++) {
    const u0 = i * GL, u1 = u0 + GL, kk = km(i, 0);
    dolne.push(st(seg([u0, y], [u1, y], kk))); zarys.push([u1, y]); rzad(u0, y, 0, i, i < n1 - 1 ? r1 : 0);
    if (i < n1 - 1) { const kn = km(i + 1, 0); dolne.push(pod(seg([u1, y], [u1, y + r1], (k) => ciemniej(kn(k))))); y += r1; zarys.push([u1, y]); }
  }
  const uL = n1 * GL, yL = y;
  if (n2 > 0) {
    const yG = yL + 4.2, uG = uL - 3;
    gorne.push(seg([uL, yL], [uL, yG], c.szklo)); zarys.push([uL, yG]); loze.push({ u: uL, y0: yL, y1: yG });
    gorne.push(seg([uL, yG], [uG, yG], c.betonC)); zarys.push([uG, yG]);
    gorne.push(okl(seg([uG, yG], [uG, yG + 1.1], c.listwa))); zarys.push([uG, yG + 1.1]);
    y = yG + 1.1;
    for (let j = 0; j < n2; j++) {
      const u0 = uG + j * GL, u1 = u0 + GL, kk = km(j, 1);
      gorne.push(st(seg([u0, y], [u1, y], kk))); zarys.push([u1, y]); rzad(u0, y, 1, j, j < n2 - 1 ? R2 : 0);
      if (j < n2 - 1) { const kn = km(j + 1, 1); gorne.push(pod(seg([u1, y], [u1, y + R2], (k) => ciemniej(kn(k))))); y += R2; zarys.push([u1, y]); }
    }
    let uU = uG + n2 * GL;
    if (n3 > 0) { // trzeci poziom: pas lóż (szkło) nad drugim, cofnięty o 3 m
      const y3 = y + 4.6, u3 = uU - 3;
      gorne.push(seg([uU, y], [uU, y3], c.szklo)); zarys.push([uU, y3]); loze.push({ u: uU, y0: y, y1: y3 });
      gorne.push(seg([uU, y3], [u3, y3], c.betonC)); zarys.push([u3, y3]);
      gorne.push(okl(seg([u3, y3], [u3, y3 + 1.1], c.listwa))); zarys.push([u3, y3 + 1.1]);
      y = y3 + 1.1;
      for (let j = 0; j < n3; j++) {
        const u0 = u3 + j * GL, u1 = u0 + GL, kk = km(n2 + j, 1);
        gorne.push(st(seg([u0, y], [u1, y], kk))); zarys.push([u1, y]); rzad(u0, y, 1, n2 + j, j < n3 - 1 ? R3 : 0);
        if (j < n3 - 1) { const kn = km(n2 + j + 1, 1); gorne.push(pod(seg([u1, y], [u1, y + R3], (k) => ciemniej(kn(k))))); y += R3; zarys.push([u1, y]); }
      }
      uU = u3 + n3 * GL;
    }
    const gora = y + 1.1;
    if (otwartyTyl) { // prawdziwa bryła z promenadą: spód górnego poziomu ukośny, pod nim ściana dolnego poziomu (brylaStadionu.ts)
      const uT = uU + 0.4, uW = uL + 2.5, yW = yG - 0.6;
      gorne.push(okl(seg([uU, y], [uU, gora], c.beton)), seg([uU, gora], [uT, gora], c.beton), seg([uT, gora], [uT, y - 1.4], c.beton), seg([uT, y - 1.4], [uW, yW], c.betonC), okl(seg([uW, yW], [uW, 0], c.beton)));
      zarys.push([uU, gora], [uT, gora], [uT, y - 1.4], [uW, yW], [uW, 0]);
      return { dolne, gorne, zarys, miejsca, rzedy, n1, loze, uTyl: uT, gora, tylDolny: [uW, yW] };
    }
    gorne.push(okl(seg([uU, y], [uU, gora], c.beton)), seg([uU, gora], [uU + 0.4, gora], c.beton), okl(seg([uU + 0.4, gora], [uU + 0.4, 0], c.elew)));
    zarys.push([uU, gora], [uU + 0.4, gora], [uU + 0.4, 0]);
    return { dolne, gorne, zarys, miejsca, rzedy, n1, loze, uTyl: uU + 0.4, gora };
  }
  const gora = yL + 1.1;
  dolne.push(okl(seg([uL, yL], [uL, gora], c.beton)), seg([uL, gora], [uL + 0.4, gora], c.beton), okl(seg([uL + 0.4, gora], [uL + 0.4, 0], c.elew)));
  zarys.push([uL, gora], [uL + 0.4, gora], [uL + 0.4, 0]);
  return { dolne, gorne, zarys, miejsca, rzedy, n1, loze, uTyl: uL + 0.4, gora };
}

// Zaokrąglona obudowa Letnicy. Wspólny promień na stykach prostych i łuków.
// Przekrój przybliżony, panele współdzielą materiał i geometrię trybuny.
function bursztyn(g: Geo, s: Sciezka, tyl: number, h: number, lekka: boolean) {
  const panel = ["#ae5716", "#cb7116", "#dd881f", "#e79a29", "#edac39", "#f7be55", "#ffd475"].map(kolor);
  const pasy: Seg[] = [];
  const n = lekka ? 10 : 24;
  const punkt = (i: number): P2 => {
    const t = i / n;
    return [tyl + 0.6 + Math.sin(Math.PI * t) * Math.min(7, h * 0.24), 0.04 + (h - 1.04) * (1 - Math.cos(t * Math.PI / 2))];
  };
  for (let i = 0; i < n; i++) {
    const ton = Math.floor(i * 5 / n);
    const p = seg(punkt(i), punkt(i + 1), k => panel[ton + ((k * 17 + i * 7 + k * i) % 13) % 3]);
    p.okl = true;
    pasy.push(p);
  }
  const ts = lekka ? s.ts : Array.from({length: 3 * (s.ts.length - 1) + 1}, (_, i) =>
    s.t0 + (s.t1 - s.t0) * i / (3 * (s.ts.length - 1)));
  ciagnij(g, { ...s, ts }, pasy);
}

/** Wypukła górna powierzchnia. Ten sam przekrój na narożach oraz prostych.
 * Śnieg przykrywa panele, pas przy otworze przepuszcza więcej światła. */
function sklepienie(ds: Seg[], uF: number, uB: number, y: number, o: OpcjeTrybun) {
  const n = o.lekka ? 6 : 16;
  const kolory = (o.snieg ? ["#f3f5f7", "#e7ebf0", "#fbfcff"] :
    ["#df9435", "#e9ab52", "#f3bb64", "#fec968", "#ffd889", "#ffe4a6"]).map(kolor);
  const a = kolor(o.snieg ? "#f8fcff" : "#f8edd6");
  // Spód i kratownice pozostają na swoich wysokościach.
  const p = (i: number): P2 => {
    const t = i / n;
    return [uF + (uB - uF) * t, y - t + 3.4 * Math.sin(Math.PI * t)];
  };
  const pasy = ds.slice(1);
  for (let i = 0; i < n; i++) {
    const ton = Math.floor((1 - i/n) * (kolory.length - 3));
    pasy.push(seg(p(i), p(i+1), k => i === 0 ? a : kolory[ton + ((k*13 + i*7 + i*k) % 17) % 3], true));
  }
  return pasy;
}

function dachSeg(uF: number, uB: number, yF: number, c: Kolory): Seg[] {
  const yB = yF - 1.0;
  return [seg([uF, yF], [uB, yB], c.dachG, true), seg([uB, yB - 0.5], [uF, yF - 0.5], c.dachD, true), seg([uF, yF - 0.5], [uF, yF], c.listwa, true), seg([uB, yB], [uB, yB - 0.5], c.dachD, true)];
}

/** Dach z pasem przezroczystym od boiska: [uF, uMid] → geometria przezroczysta (poliwęglan/ETFE/membrana), [uMid, uB] — kryty.
 *  Listwa krawędzi zostaje krycie (rama), więc z kamery TV widać obrys otworu. Bez pasa (pr = 0) — jak dachSeg. */
function dachSegi(uF: number, uB: number, yF: number, c: Kolory, pr: number, lekka = false): { kryte: Seg[]; przezr: Seg[] } {
  if (!(pr > 0)) return { kryte: dachSeg(uF, uB, yF, c), przezr: [] };
  // tryb lekki (telefony): bez półprzezroczystej siatki (dodatkowe wywołania rysowania, sortowanie) — dach krótszy o pas
  // przezroczysty, murawa z góry widoczna tak samo, liczba siatek jak przed dachami przezroczystymi
  if (lekka) return { kryte: dachSeg(uF + (uB - uF) * pr, uB, yF - pr, c), przezr: [] };
  const yB = yF - 1.0, uM = uF + (uB - uF) * pr, yM = yF - pr;
  return {
    kryte: [seg([uM, yM], [uB, yB], c.dachG, true), seg([uB, yB - 0.5], [uM, yM - 0.5], c.dachD, true), seg([uF, yF - 0.5], [uF, yF], c.listwa, true),
      seg([uB, yB], [uB, yB - 0.5], c.dachD, true), seg([uM, yM - 0.5], [uM, yM], c.listwa, true)],
    przezr: [seg([uF, yF], [uM, yM], c.szkloDach, true)],
  };
}

/** Zacienienie przekroju (wypalone, działa też w nocy i przy zachmurzeniu): pod dachem głębsze rzędy ciemniejsze,
 *  końcówka dolnego poziomu pod nawisem górnego (3 m) wyraźnie ciemniejsza. Mnożnik jasności dla u i poziomu. */
/** Sesja 7 (pkt 14): „wypiekane” światło nieba przekroju trybuny. Dla trybuny o stałym przekroju (wyciągniętej wzdłuż ścieżki)
 *  współczynnik widzenia nieba z poziomej powierzchni rzędu to suma (sin φ₂ − sin φ₁)/2 po nieprzesłoniętych kątach φ
 *  przekroju (od pionu). Przesłaniają: dach (przezroczysty pas w połowie), poziom górny nad dolnym, rzędy z tyłu,
 *  od strony boiska horyzont ~10° (trybuna naprzeciw). Jasność: 0,4 + 0,6·V/V₀, gdzie V₀ to pierwszy rząd bez dachu.
 *  Wzorzec obliczenia: wypiek Blender Cycles (scripts/generatory/lightmapyTrybun — porównanie w RAPORT_SESJA7). */
export interface DachPrzekroju { uF: number; uB: number; yF: number; przezr: number }
export function widocznoscNieba(prz: Przekroj, dach: DachPrzekroju | null): (u: number, p: 0 | 1) => number {
  type O = [number, number, number, number, number]; // u1, y1, u2, y2, krycie
  const oc: O[] = [...prz.dolne, ...prz.gorne].map((z) => [z.a[0], z.a[1], z.b[0], z.b[1], 1] as O);
  if (dach) { const uM = dach.uF + (dach.uB - dach.uF) * dach.przezr;
    oc.push([uM, dach.yF - dach.przezr, dach.uB, dach.yF - 1, 1]); if (dach.przezr > 0) oc.push([dach.uF, dach.yF, uM, dach.yF - dach.przezr, 0.5]); }
  const N = 48, HOR = (80 * Math.PI) / 180;
  const V = (u: number, y: number, zDachem: boolean) => {
    let v = 0;
    for (let i = 0; i < N; i++) {
      const f0 = -Math.PI / 2 + (Math.PI * i) / N, f1 = f0 + Math.PI / N, f = (f0 + f1) / 2;
      if (f < -HOR) continue; // horyzont od strony boiska
      const du = Math.sin(f), dy = Math.cos(f); let prz = 1;
      for (const o of zDachem ? oc : oc.slice(0, oc.length - (dach ? (dach.przezr > 0 ? 2 : 1) : 0))) {
        const ex = o[2] - o[0], ey = o[3] - o[1], den = du * ey - dy * ex; if (Math.abs(den) < 1e-9) continue;
        const wx = o[0] - u, wy = o[1] - y, t = (wx * ey - wy * ex) / den, sP = (wx * dy - wy * du) / den;
        if (t > 0.05 && sP >= 0 && sP <= 1) prz *= 1 - o[4];
        if (prz <= 0) break;
      }
      v += prz * (Math.sin(f1) - Math.sin(f0)) / 2;
    }
    return v;
  };
  const rz = prz.rzedy, wys = (u: number, p: 0 | 1) => { let b: Rzad | null = null, d = 1e9;
    for (const x of rz) { if (x.p !== p) continue; const dd = u < x.u0 ? x.u0 - u : u > x.u1 ? u - x.u1 : 0; if (dd < d) { d = dd; b = x; } } return b ? b.y : 0; };
  const r0 = rz[0]; const V0 = Math.max(1e-3, r0 ? V(r0.u0 + GL / 2, r0.y + 0.45, false) : 1);
  const pam = new Map<string, number>();
  const zac = (u: number, p: 0 | 1) => {
    const k = `${p}|${Math.round(u * 2.5)}`; let f = pam.get(k);
    if (f === undefined) { const uu = Math.round(u * 2.5) / 2.5; f = 0.4 + 0.6 * Math.min(1, V(uu, wys(uu, p) + 0.45, true) / V0); pam.set(k, f); }
    return f;
  };
  // narzędzia (scripts/generatory/lightmapyTrybun): przekrój, rzędy i wynik do porównania z wypiekiem Blendera
  const hak = (globalThis as { __przekrojeTrybun?: unknown[] }).__przekrojeTrybun;
  if (hak) hak.push({ okluzja: oc, nDach: dach ? (dach.przezr > 0 ? 2 : 1) : 0, rzedy: rz.map((x) => ({ u: x.u0 + GL / 2, y: x.y, p: x.p, V: V(x.u0 + GL / 2, x.y + 0.45, true) / V0, f: zac(x.u0 + GL / 2, x.p), stara: zacienienie(prz, !!dach)(x.u0 + GL / 2, x.p) })) });
  return zac;
}

/** Dawna krzywa ręczna (przed pkt 14) — zostaje do porównań A/B (RAPORT_SESJA7). */
export function zacienienie(prz: Przekroj, dach: boolean): (u: number, p: 0 | 1) => number {
  const uL = prz.n1 * GL, gorny = prz.rzedy.some((x) => x.p === 1), uT = Math.max(1, prz.uTyl);
  return (u, p) => {
    // wzorzec (Gra B N2/N4/N7): misa pod dachem wyraźnie w cieniu — tylne rzędy ~połowa jasności pierwszych
    let f = dach ? 1 - 0.5 * Math.pow(Math.min(1, Math.max(0, u / uT)), 0.8) : 1;
    if (!p && gorny && u > uL - 3) f *= 0.45 + 0.55 * Math.min(1, Math.max(0, (uL - u) / 3));
    return f;
  };
}

// ——— wyposażenie trybuny (sesja 7): przejścia ze stopniami pośrednimi, poręcze, vomitoria, krzesełka, szprosy lóż ———
// Wymiary wg Guide to Safety at Sports Grounds („Green Guide”, SGSA, wyd. 6, 2018): w rzędzie z przejściami po obu stronach
// najwyżej 28 miejsc; szerokość miejsca ≥ 460 mm (zalecane 500), głębokość rzędu ≥ 700 mm; przejście promieniste ~1,1–1,2 m
// ze stopniami pośrednimi (podstopnica rzędu dzielona na pół). Rząd w grze: 0,8 m, miejsce 0,55 m.
/** krzesełka: [x, y, z, rotY, r, g, b, kawałek] × n — kawałek ~30 m trybuny (LOD liczony od jego środka) */
interface Wyposazenie { dolne: number[]; gorne: number[]; krzD: number[]; krzG: number[]; /** świecące elementy (oprawy w tunelach vomitoriów) */ swiatla: Geo; /** EM1: schody i wyjścia dolnego poziomu — drogi widzów po meczu */ drogi: DrogiTrybuny }
const KAWALEK = 30, KRZ_POLA = 8;
/** Krzesełko w obrazie TV: białe i bardzo jasne plastikowe siedziska nie świecą (puste krzesła górnego pierścienia dawały
 *  w zbliżeniu i powtórce jasne kropki — uwaga sesji 4): luminancja liniowa najwyżej 0,32 (jasna szarość plastiku w cieniu); górny poziom (pod dachem, w cieniu
 *  konstrukcji) dodatkowo ×0,8. Ciemne i nasycone kolory bez zmian. */
function jasnoscKrzesla(k: THREE.Color, gorny: 0 | 1): number {
  const L = 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b, MAX = 0.32;
  return (L > MAX ? MAX / L : 1) * (gorny ? 0.8 : 1);
}
/** G46: litery z krzesełek (data/napisyKrzesel): kierunek czytania z boiska, wysokość liter z proporcji, żeby nie były ściśnięte. */
function malarzNapisu(l: NapisKrzesel[], s: Sciezka, L: number, st: Strona) {
  if (!l.length) return undefined; const [a, b] = [s.map(s.t0, 0, 0), s.map(s.t1, 0, 0)], odwr = st === "N" ? a[0] > b[0] : st === "S" ? a[0] < b[0] : st === "E" ? a[2] > b[2] : a[2] < b[2], nb = blokiRzedu(L), K = l.map((n) => ({ n, kol: kolor(n.kol), mix: n.mix ? kolor(n.mix) : null, ramka: n.ramka ?? n.cien ? kolor((n.ramka ?? n.cien)!) : null, sek: n.sektory?.map((l) => l.map(kolor)), lit: [...n.wiersze[0]].map((z) => ({ ...n, wiersze: [z] })), tlo: (n.tlo ?? []).map(kolor) }));
  return (u0: number, v: number, vC: number, p: 0 | 1, k: THREE.Color, i: number): [THREE.Color, 0 | 1 | 2] => { const u = odwr ? 1 - u0 : u0; let w = k; for (const q of K) { if (q.n.p !== 2 && q.n.p !== p) continue; if (q.sek) { const s = Math.min(nb - 1, Math.floor(u * nb)), j = s - Math.floor((nb - q.lit.length) / 2), b = q.sek[s % 2]; w = b[(Math.imul(i, 2654435761) >>> 16) % b.length]; const pole = q.lit[j] ? poleNapisu(q.lit[j], (u * nb - s - 0.5) / 0.6 + 0.5, (v - 0.06) / 0.88) : 0; if (pole === 1) return [q.kol, 1]; if (pole === 2 && q.ramka) return [q.ramka, 2]; continue; } if (q.tlo.length) w = q.tlo[(Math.imul(i, 2654435761) >>> 16) % q.tlo.length]; const pole = poleNapisu(q.n, (u - 0.5 - (q.n.sr ?? 0)) / q.n.szer + 0.5, ((q.n.p === 2 ? vC : v) - 0.08) / 0.84); if (pole === 1) return q.mix && (Math.imul(i, 40503) >>> 5) % 9 < 2 ? [q.mix, 1] : [q.kol, 1]; if (pole === 2 && q.ramka) return [q.ramka, 2]; } return [w, 0]; };
}
function wyposaz(s: Sciezka, prz: Przekroj, c: Kolory, gD: Geo, gG: Geo, krzesla: boolean, poreczeLoz: boolean, kawBaza = 0, zac: (u: number, p: 0 | 1) => number = () => 1, drobna = false, /** G46: barwa krzesełka z napisu — x od lewej 0…1 (z boiska), v od góry 0…1 w poziomie i w całej trybunie */ napis?: (u: number, v: number, vCale: number, p: 0 | 1, k: THREE.Color, i: number) => [THREE.Color, 0 | 1 | 2]): Wyposazenie {
  const w: Wyposazenie = { dolne: [], gorne: [], krzD: [], krzG: [], swiatla: new Geo(), drogi: { przejscia: [], wyjscia: [] } };
  const m = (u: number) => (s.luk ? s.r0 + u : 1); // metry na jednostkę t przy odległości u od frontu
  const uSr = prz.rzedy.length ? (prz.rzedy[0].u0 + prz.rzedy[prz.rzedy.length - 1].u1) / 2 : 0;
  const Lsr = (s.t1 - s.t0) * m(uSr);
  const nb = blokiRzedu(Lsr), przejscia: number[] = [];
  for (let i = 1; i < nb; i++) przejscia.push(s.t0 + ((s.t1 - s.t0) * i) / nb);
  // vomitoria: dolny poziom ≥ 12 rzędów, co drugi blok, rzędy rA..rA+4 (otwór ~2 m)
  const vom: number[] = [], rA = Math.round(prz.n1 * 0.4);
  if (prz.n1 >= 12 && nb >= 2 && !prz.bezVom) for (let i = 0; i < nb; i += 2) vom.push(s.t0 + ((s.t1 - s.t0) * (i + 0.5)) / nb);
  const wPrzejsciu = (t: number, u: number) => przejscia.some((ta) => Math.abs(t - ta) * m(u) < PRZEJSCIE / 2 + ZAPAS_PRZEJSCIA);
  /** 2.2.0: także dwa rzędy przed otworem — wyjście jest wolne, nikt nie stoi w przejściu */
  const wVom = (t: number, u: number, rz: number) => rz >= rA - 2 && rz <= rA + 4 && vom.some((tv) => Math.abs(t - tv) * m(u) < VOM_SZ / 2 + 0.35);
  // nosek stopnia w przejściu oznaczony kontrastowym pasem (Green Guide: krawędzie stopni w przejściach wyraźnie widoczne)
  const kPrz = kolor(0xbebfba), kNos = kolor(0xe2bf2e), nKaw = Math.max(1, Math.round(Lsr / KAWALEK));
  // przejścia: stopień pośredni w tylnej połowie każdego rzędu + poręcz środkowa (rura na słupkach co 3 rzędy)
  for (const ta of przejscia) for (const p of [0, 1] as const) {
    const rz = prz.rzedy.filter((x) => x.p === p);
    if (rz.length < 2) continue;
    const g = p ? gG : gD;
    for (const x of rz) {
      if (s.luk && m(x.u0) < 6) continue; // wierzchołek narożnika (promień < 6 m): przejście jako prosta bryła przecinałoby łuk
      // od 10 cm za krawędzią stopnia: cięciwa bryły na łuku narożnika nie wchodzi w pas bezpieczeństwa (audyt 3D, przenikanie)
      bryla(g, s, ta, PRZEJSCIE, x.u0 + 0.1, x.u1, x.y, x.y + 0.012, kPrz, kPrz, kPrz);
      bryla(g, s, ta, PRZEJSCIE, x.u0 + 0.1, x.u0 + 0.16, x.y + 0.012, x.y + 0.016, kNos, kNos, kNos); // pas na nosku stopnia
      if (x.dy > 0) { bryla(g, s, ta, PRZEJSCIE, x.u0 + GL / 2, x.u1, x.y, x.y + x.dy / 2, kPrz, kPrz, kPrz);
        bryla(g, s, ta, PRZEJSCIE, x.u0 + GL / 2 - 0.004, x.u0 + GL / 2 + 0.06, x.y + x.dy / 2 - 0.05, x.y + x.dy / 2 + 0.004, kNos, kNos, kNos); }
    }
    const pierw = rz[0], ost = rz[rz.length - 1], uR = (x: Rzad) => x.u0 + GL * 0.25;
    if (!s.luk || m(0) > 20) {
      belka(g, s.map(ta, uR(pierw), pierw.y + 0.95), s.map(ta, uR(ost), ost.y + 0.95), 0.06, c.stal);
      for (let i = 0; i < rz.length; i += 3) belka(g, s.map(ta, uR(rz[i]), rz[i].y), s.map(ta, uR(rz[i]), rz[i].y + 0.95), 0.05, c.stal);
    }
  }
  { const rz = prz.rzedy.filter((x) => !x.p); if (rz.length > 1 && (!s.luk || m(0) > 6)) { for (const ta of przejscia) w.drogi.przejscia.push(rz.map((x) => { const q = s.map(ta, x.u0 + 0.42, x.y); return [q[0], q[1], q[2]] as [number, number, number]; })); /* oś schodów (poręcz; na swoją stronę odsuwa drogaWidza); u góry schodów wyjście na galerię za ostatnim rzędem */ const og = rz[rz.length - 1]; for (const ta of przejscia) { const P = (u: number) => { const q = s.map(ta, u, og.y); return [q[0], q[1], q[2]] as [number, number, number]; }; w.drogi.wyjscia.push({ przed: P(og.u0 + 0.5), w: P(og.u1 + 0.9), rzad: rz.length - 1 }); } if (vom.length) { const a = prz.rzedy[rA]; for (const tv of vom) { const P = (u: number, y: number) => { const q = s.map(tv, u, y); return [q[0], q[1], q[2]] as [number, number, number]; }; w.drogi.wyjscia.push({ przed: P(a.u0 - GL * 0.55, prz.rzedy[rA - 1].y), w: P(a.u0 + 0.62, a.y), rzad: rA - 1 }); } } } }
  // vomitoria: blok z ciemnym otworem od boiska, płyta na wysokości rzędu rA+5, barierki na krawędziach
  if (vom.length) {
    const a = prz.rzedy[rA], b = prz.rzedy[rA + 4], gor = prz.rzedy[rA + 5];
    // tunel z głębią: obramowanie z betonu wokół otworu, wnętrze (podłoga, ściany, strop) ciemniejące w głąb,
    // oprawa świetlna w stropie, skrzydła otwartej bramy przy ścianach; płyta na górze na wysokości rzędu rA+5
    const g = gD, hw = VOM_SZ / 2, ram = 0.25, uA = a.u0, uB2 = b.u1, yA = a.y, yT = gor.y, yO = yT - 0.35;
    const P = (tv: number, dx: number, u: number, y: number) => s.map(tv + dx / m(u), u, y);
    for (const tv of vom) {
      const zew = hw + ram, kB = c.beton, kW = c.wnetrze, kS = kolor(0x5b5f63);
      // płyta i boki bloku
      const zp = zac(uA, 0), zk = zac(uB2, 0); // płyta: beton zacieniony jak stopnie wokół (z kamery TV nie świeci jasną plamą)
      g.quadF(P(tv, -zew, uA, yT), P(tv, zew, uA, yT), P(tv, zew, uB2, yT), P(tv, -zew, uB2, yT), kolor(0x8c8d88), zp, zp, zk, zk);
      for (const sx of [-1, 1]) g.quad(P(tv, sx * zew, uA, yA - 0.01), P(tv, sx * zew, uB2, yA - 0.01), P(tv, sx * zew, uB2, yT), P(tv, sx * zew, uA, yT), c.betonC);
      // obramowanie otworu (front)
      for (const sx of [-1, 1]) g.quad(P(tv, sx * hw, uA, yA), P(tv, sx * zew, uA, yA), P(tv, sx * zew, uA, yT), P(tv, sx * hw, uA, yT), kB);
      g.quad(P(tv, -hw, uA, yO), P(tv, hw, uA, yO), P(tv, hw, uA, yT), P(tv, -hw, uA, yT), kB);
      // wnętrze: podłoga, ściany, strop, ściana końcowa — ciemniejące w głąb (AO wypalone)
      const uK = uA + 0.75; // wnęka w obrębie rzędu rA (dalsze stopnie bloku nie przecinają wnętrza); ciemna ściana końcowa daje głębię
      g.quadF(P(tv, -hw, uA, yA + 0.005), P(tv, hw, uA, yA + 0.005), P(tv, hw, uK, yA + 0.005), P(tv, -hw, uK, yA + 0.005), kS, 0.9, 0.9, 0.35, 0.35);
      for (const sx of [-1, 1]) g.quadF(P(tv, sx * hw, uA, yA), P(tv, sx * hw, uA, yO), P(tv, sx * hw, uK, yO), P(tv, sx * hw, uK, yA), kS, 0.85, 0.75, 0.3, 0.3);
      g.quadF(P(tv, -hw, uA, yO), P(tv, -hw, uK, yO), P(tv, hw, uK, yO), P(tv, hw, uA, yO), kS, 0.7, 0.3, 0.3, 0.7);
      g.quad(P(tv, -hw, uK, yA), P(tv, hw, uK, yA), P(tv, hw, uK, yO), P(tv, -hw, uK, yO), kW);
      // oprawa w stropie (świeci) i skrzydła bramy otwarte do ścian
      bryla(w.swiatla, s, tv, 1.4, uA + 0.15, uK - 0.12, yO - 0.05, yO - 0.01, kolor(0xfff2d8));
      for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) { const u = uA + 0.08 + i * 0.13; belka(g, P(tv, sx * (hw - 0.06), u, yA), P(tv, sx * (hw - 0.06), u, yO - 0.15), 0.03, c.stal); }
      const d = (VOM_SZ / 2 + 0.2) / m(a.u0), yB = gor.y + 1.0;
      // balustrada nad wylotem (1 m nad rzędem) wystaje ponad profil dolnego poziomu — w siatce górnej części (gG), która chowa się
      // przed kamerą TV za trybuną (ukryjGorne/zaslania, jak dach) — latka116: inaczej zahaczała promień kamery do bliższej linii
      for (const sx of [-1, 1]) belka(gG, s.map(tv + sx * d, a.u0 + 0.1, yB), s.map(tv + sx * d, b.u1, yB), 0.06, c.stal);
      belka(gG, s.map(tv - d, a.u0 + 0.1, yB), s.map(tv + d, a.u0 + 0.1, yB), 0.06, c.stal);
      for (const sx of [-1, 0, 1]) belka(gG, s.map(tv + sx * d, a.u0 + 0.1, gor.y), s.map(tv + sx * d, a.u0 + 0.1, yB), 0.05, c.stal);
    }
  }
  // szprosy przeszkleń lóż (co 2,5 m) i poręcz na balustradzie poziomu górnego
  for (const l of prz.loze) {
    const krok = 2.5 / m(l.u);
    for (let t = s.t0 + krok / 2; t < s.t1; t += krok) bryla(gG, s, t, 0.12, l.u - 0.1, l.u + 0.02, l.y0, l.y1, c.listwa);
  }
  if (poreczeLoz) for (const p of [1] as const) {
    const x = prz.rzedy.find((r) => r.p === p);
    if (x) { const y = x.y - 0.02 + 0.05; const n = Math.max(2, Math.ceil(((s.t1 - s.t0) * m(x.u0)) / 6));
      for (let i = 0; i < n; i++) { const t0 = s.t0 + ((s.t1 - s.t0) * i) / n, t1 = s.t0 + ((s.t1 - s.t0) * (i + 1)) / n; belka(gG, s.map(t0, x.u0 - 1.0, y), s.map(t1, x.u0 - 1.0, y), 0.07, c.stal); } }
  }
  // miejsca kibiców i krzesełka (bez przejść i otworów vomitoriów)
  const nrP = [prz.rzedy.filter((r) => !r.p).length, prz.rzedy.filter((r) => r.p).length];
  for (const mj of prz.miejsca) {
    const krok = MIEJSCE / m(mj.u), x = prz.rzedy[mj.rz], vP = 1 - ((mj.p ? mj.rz - nrP[0] : mj.rz) + 0.5) / Math.max(1, nrP[mj.p]), vC = 1 - (mj.rz + 0.5) / prz.rzedy.length;
    let iMj = 0; const cof = mj.rz === 0 && mj.y >= 0.45 ? COFNIECIE_RZEDU : 0;
    for (let t = s.t0 + krok / 2; t < s.t1; t += krok, iMj++) {
      if (wPrzejsciu(t, mj.u) || (!mj.p && wVom(t, mj.u, mj.rz))) continue;
      const v = s.map(t, mj.u + cof, mj.y + 0.5); (mj.p ? w.gorne : w.dolne).push(v[0], v[1], v[2]);
      if (!krzesla) continue;
      const uk = x.u0 + 0.45 + cof, q = s.map(t, uk, x.y), f = s.map(t, uk - 1, x.y), k0 = prz.barwa?.(mj.p, x.nr, t) ?? mj.kol(odcinek(s, t), iMj), [k, lit] = napis ? napis((t - s.t0) / (s.t1 - s.t0), vP, vC, mj.p, k0, iMj + mj.rz * 977) : [k0, 0 as const], z = zac(uk, mj.p);
      const zj = z * (lit ? Math.min(1, 0.7 / Math.max(0.01, 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b)) * (mj.p ? 0.9 : 1) /* litery mają się odcinać */ : jasnoscKrzesla(k, mj.p));
      (mj.p ? w.krzG : w.krzD).push(q[0], q[1], q[2], Math.atan2(f[0] - q[0], f[2] - q[2]), k.r * zj, k.g * zj, k.b * zj, kawBaza + Math.min(nKaw - 1, Math.floor(((t - s.t0) / (s.t1 - s.t0)) * nKaw)) + lit * 0.25);
    }
  }
  return w;
}

/** Krzesełko stadionowe w trzech poziomach szczegółów (przód w +Z, podstawa na stopniu y = 0):
 *  0 — kubełek: siedzisko z wywiniętą krawędzią, oparcie odchylone, boczki, noga i stopa ze stali (~70 trójkątów),
 *  1 — siedzisko + oparcie jako płaszczyzny (4), 2 — samo oparcie (2; z kamery TV siedzisko i tak zasłania rząd niżej). */
function geometrieKrzesla(): THREE.BufferGeometry[] {
  // kolor wierzchołków × kolor instancji: plastik w barwie sektora, stal ciemna
  const czesc = (sx: number, sy: number, sz: number, mx: THREE.Matrix4, k = kolor(0xffffff)) => { const g = new Geo(); g.box(0, 0, 0, sx, sy, sz, k); const b = g.zbuduj(); b.applyMatrix4(mx); return b; };
  const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z), OP = T(0, 0.66, -0.16).multiply(new THREE.Matrix4().makeRotationX(-0.16));
  const stal = kolor(0x2b2d30);
  const l0 = mergeGeometries([czesc(0.44, 0.05, 0.3, T(0, 0.43, 0.01)), czesc(0.44, 0.07, 0.035, T(0, 0.45, 0.148)) /* siedzisko 37 cm od tyłu oparcia, jak w krzesełkach stadionowych: stojący mieści się przed nim */, czesc(0.44, 0.38, 0.045, OP),
    ...[-1, 1].map((sx) => czesc(0.035, 0.16, 0.26, T(sx * 0.205, 0.5, -0.02))), czesc(0.04, 0.42, 0.04, T(0, 0.21, -0.02), stal), czesc(0.05, 0.03, 0.26, T(0, 0.015, -0.04), stal)])!;
  const plaszczyzna = (w: number, h: number, mx: THREE.Matrix4) => { const g = new Geo(), b = kolor(0xffffff); g.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], b); const x = g.zbuduj(); x.applyMatrix4(mx); return x; };
  const siedz = () => plaszczyzna(0.44, 0.32, T(0, 0.455, 0.005).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)));
  const l1 = mergeGeometries([siedz(), plaszczyzna(0.44, 0.4, OP)])!;
  const l2 = plaszczyzna(0.54, 0.5, T(0, 0.62, -0.12).multiply(new THREE.Matrix4().makeRotationX(-0.5))); // pełna szerokość miejsca: z daleka rząd bez przerw
  for (const g of [l0, l1, l2]) g.computeBoundingSphere();
  return [l0, l1, l2];
}
/** Balustrada na krawędzi muru przed pierwszym rzędem. WZÓR (ogląd zdjęć: kibice.net, galerie 1451 Górnik – Śląsk i 1475 GKS Katowice – Lech): na betonowym murze stalowe słupki, rura
 *  u góry i pionowe pręty. Wysokość 1,1 m od podłogi — jak balustrady w budynkach użyteczności publicznej (§ 298 warunków technicznych, omówienie: inzynierbudownictwa.pl);
 *  osobnego wymiaru dla trybun ani zdjęcia całego obwodu stadionu w Poznaniu nie znaleziono, więc przebieg, przęsło 2 m i rozstaw prętów — MODEL. Jedno przęsło = jedna instancja. */
/** Pierwszy rząd krzesełek i ludzi cofnięty od balustrady [m] (MODEL; szerszy stopień za barierką): stojący nie wchodzi w rurę ani pręty */ export const COFNIECIE_RZEDU = 0.11;
const PRZESLO = 2;
function geometriaBalustrady(lekka: boolean): THREE.BufferGeometry {
  const g = new Geo(), k = kolor(0xa9afb4), k2 = kolor(0x8d9499); g.box(0, 1.08, 0, PRZESLO, 0.045, 0.045, k); g.box(0, 0.12, 0, PRZESLO, 0.03, 0.03, k); for (const x of [-PRZESLO / 2, 0]) g.box(x, 0.54, 0, 0.05, 1.08, 0.05, k);
  const ile = lekka ? 7 : 15; for (let i = 0; i < ile; i++) { const x = -PRZESLO / 2 + ((i + 0.5) * PRZESLO) / ile; if (Math.abs(x) < 0.04) continue; g.quad([x - 0.009, 0.12, 0], [x + 0.009, 0.12, 0], [x + 0.009, 1.06, 0], [x - 0.009, 1.06, 0], k2); } return g.zbuduj();
}
/** przęsła wzdłuż pierwszego rzędu; `nazwa` „trybuna:balustrada…” — płot młyna i klatki gości (plotnaMlyna) chowa przęsła na swoim odcinku */
function balustrada(l: { s: Sciezka; prz: Przekroj }[], lekka: boolean, geo: THREE.BufferGeometry, mat: THREE.Material, nazwa: string): THREE.InstancedMesh | null {
  const M: THREE.Matrix4[] = [], A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  for (const { s, prz } of l) { const r = prz.rzedy[0]; if (!r || r.y < 0.45) continue; const P: THREE.Vector3[] = [], n0 = 64; for (let i = 0; i <= n0; i++) P.push(new THREE.Vector3(...s.map(s.t0 + ((s.t1 - s.t0) * i) / n0, r.u0 + (s.luk || nazwa.endsWith("rogi") ? 0.1 : 0.04), r.y))); const D = [0]; for (let i = 1; i <= n0; i++) D.push(D[i - 1] + P[i].distanceTo(P[i - 1])); const L = D[n0], kat = P[1].clone().sub(P[0]).angleTo(P[n0].clone().sub(P[n0 - 1])) /* narożnik: krótsze przęsła, żeby cięciwa nie ścinała łuku */, n = Math.max(1, Math.round(L / PRZESLO), Math.ceil(kat / 0.22)), pkt = (d: number, w: THREE.Vector3) => { let i = 1; while (i < n0 && D[i] < d) i++; return w.lerpVectors(P[i - 1], P[i], (d - D[i - 1]) / Math.max(1e-6, D[i] - D[i - 1])); };
    for (let i = 0; i < n; i++) { pkt((L * i) / n, A); pkt((L * (i + 1)) / n, B); X.subVectors(B, A); const d = X.length(); if (d < 0.2) continue; X.divideScalar(d); Z.crossVectors(X, Y); M.push(new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(d / PRZESLO), Y, Z).setPosition(A.add(B).multiplyScalar(0.5))); } }
  if (!M.length) return null; const im = new THREE.InstancedMesh(geo, mat, M.length); M.forEach((m, i) => im.setMatrixAt(i, m)); im.name = nazwa; im.castShadow = false; im.receiveShadow = false; im.computeBoundingSphere(); return im;
}
/** Sesja 7: „mipmapa” mozaiki krzesełek. Kolor każdego krzesełka to geometria (kolor instancji), a nie tekstura, więc z daleka
 *  (krzesełko poniżej kilku pikseli) losowa mozaika daje „pikselowe kafle” i migotanie. W shaderze, wg wielkości piksela w metrach
 *  (fwidth pozycji w widoku), kolor przechodzi w średnią z otoczenia ~2–6 m (komórki 2 m z sąsiadami, atrybut aKolSr): blisko pełna mozaika,
 *  z kamery TV spokojna barwa sektora, ale krzesełka i rzędy dalej widać. Wzory sektorów, pasów i napisów (skala > 2 m) zostają. Łańcuch z innymi onBeforeCompile. */
export function mipMozaikiKrzesel(m: THREE.Material): void {
  if (m.userData.mipKrz) return; m.userData.mipKrz = true;
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aKolSr; varying vec3 vKolSr; varying float vKrzJ;")
      .replace("#include <color_vertex>", "#include <color_vertex>\nvKolSr = aKolSr; vKrzJ = mix(0.7, 1.08, smoothstep(0.42, 0.84, position.y));\n#ifdef USE_INSTANCING\nvKrzJ *= 0.89 + 0.22 * fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.72))) * 4375.85);\n#endif");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vKolSr; varying float vKrzJ;")
      .replace("#include <color_fragment>", "#include <color_fragment>\n{ float mpp = length(fwidth(vViewPosition)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * vKolSr, 0.6 * smoothstep(0.025, 0.1, mpp) + 0.3 * smoothstep(0.12, 0.35, mpp)) * mix(1.0, vKrzJ, smoothstep(0.02, 0.06, mpp) * (1.0 - 0.6 * smoothstep(0.12, 0.35, mpp))); } // krzesełko 0,5 m: ≥20 px mozaika, dalej w większości średnia; zostaje część własnej barwy, cień u dołu oparcia i różnica między krzesełkami — sama średnia dawała na pustych sektorach gładkie plamy bez krzesełek (2.2.0, uwaga do arkusza 52)");
  };
  m.customProgramCacheKey = () => prevKey() + "|mipKrz"; m.needsUpdate = true;
}

/** Średni kolor krzesełek w komórkach ~2 m (dla mipMozaikiKrzesel): dane KRZ_POLA na miejsce, wynik RGB na miejsce. */
function srednieMozaiki(dane: number[], n: number): Float32Array {
  const K = 2, kom = new Map<string, number[]>(), klucz = (o: number) => `${Math.floor(dane[o] / K)},${Math.floor(dane[o + 1] / K)},${Math.floor(dane[o + 2] / K)},${dane[o + 7] % 1}`; // G46: litery, ich ramka i tło uśredniane osobno — z daleka napis się nie rozmywa
  for (let i = 0; i < n; i++) { const o = i * KRZ_POLA, k = klucz(o); let c = kom.get(k); if (!c) kom.set(k, (c = [0, 0, 0, 0])); c[0] += dane[o + 4]; c[1] += dane[o + 5]; c[2] += dane[o + 6]; c[3]++; }
  // średnia z komórki i sąsiadów (3×3×3, wagi 1 / 0,5) — bez widocznych granic komórek 2 m
  const w = new Float32Array(n * 3), wyn = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const o = i * KRZ_POLA, k = klucz(o); let r = wyn.get(k);
    if (!r) { const [x, y, z, kl] = k.split(",").map(Number); const a = [0, 0, 0, 0];
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) { const c = kom.get(`${x + dx},${y + dy},${z + dz},${kl}`); if (!c) continue;
        const wg = dx || dy || dz ? 0.5 : 1; a[0] += c[0] * wg; a[1] += c[1] * wg; a[2] += c[2] * wg; a[3] += c[3] * wg; }
      wyn.set(k, (r = [a[0] / a[3], a[1] / a[3], a[2] / a[3]])); }
    w[i * 3] = r[0]; w[i * 3 + 1] = r[1]; w[i * 3 + 2] = r[2];
  }
  return w;
}
/** Widok geometrii: te same bufory (GPU dostaje je raz), własny zakres rysowania i atrybut aKolSr kawałka. */
function widokGeometrii(g: THREE.BufferGeometry, sr: THREE.InstancedBufferAttribute): THREE.BufferGeometry {
  const v = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) v.setAttribute(k, g.attributes[k]);
  v.setIndex(g.index); v.boundingBox = g.boundingBox; v.boundingSphere = g.boundingSphere; v.setAttribute("aKolSr", sr); return v;
}

/** Krzesełka trybuny: kawałki ~30 m jako THREE.LOD (InstancedMesh na poziom), progi 22 / 50 m od środka kawałka. */
function krzeslaGrupa(dane: number[], mat: THREE.Material[], geo: THREE.BufferGeometry[], ukryj?: (cam: THREE.Camera) => boolean, lekka = false, ostre = false): THREE.Group | null {
  const n = dane.length / KRZ_POLA;
  if (!n) return null;
  const kaw = new Map<number, number[]>();
  for (let i = 0; i < n; i++) { const c = Math.floor(dane[i * KRZ_POLA + 7]); let l = kaw.get(c); if (!l) kaw.set(c, (l = [])); l.push(i); }
  const grupa = new THREE.Group(); grupa.name = "trybuna:krzesla";
  const srM = ostre ? Float32Array.from({ length: n * 3 }, (_, i) => dane[Math.floor(i / 3) * KRZ_POLA + 4 + (i % 3)]) : srednieMozaiki(dane, n); // ostre: napis z krzesełek bez uśredniania z daleka
  for (const m of mat) mipMozaikiKrzesel(m);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), K = new THREE.Color();
  for (const idx of kaw.values()) {
    const sr = new THREE.Vector3();
    for (const i of idx) sr.x += dane[i * KRZ_POLA], sr.y += dane[i * KRZ_POLA + 1], sr.z += dane[i * KRZ_POLA + 2];
    sr.divideScalar(idx.length);
    const lod = new THREE.LOD(); lod.position.copy(sr);
    // jedne bufory instancji (macierze, kolory) dla wszystkich poziomów — GPU dostaje je raz (pamięć: słabe telefony)
    const mac = new THREE.InstancedBufferAttribute(new Float32Array(idx.length * 16), 16), kol = new THREE.InstancedBufferAttribute(new Float32Array(idx.length * 3), 3);
    const kolSr = new THREE.InstancedBufferAttribute(new Float32Array(idx.length * 3), 3);
    idx.forEach((i, j) => { kolSr.array[j * 3] = srM[i * 3]; kolSr.array[j * 3 + 1] = srM[i * 3 + 1]; kolSr.array[j * 3 + 2] = srM[i * 3 + 2]; });
    idx.forEach((i, j) => { const o = i * KRZ_POLA;
      M.compose(P.set(dane[o] - sr.x, dane[o + 1] - sr.y, dane[o + 2] - sr.z), Q.setFromAxisAngle(Y, dane[o + 3]), S); M.toArray(mac.array, j * 16);
      K.setRGB(dane[o + 4], dane[o + 5], dane[o + 6]).toArray(kol.array, j * 3); });
    // tryb lekki (iPhone domyślnie, słabe telefony): jeden poziom — samo oparcie (2 trójkąty na miejsce; pomiar plynnosc.mjs)
    (lekka ? [[2, 0]] : [[0, 0], [1, 22], [2, 50]]).forEach(([poz, odl]) => {
      const im = new THREE.InstancedMesh(widokGeometrii(geo[poz], kolSr), mat[poz], idx.length);
      im.instanceMatrix = mac; im.instanceColor = kol;
      im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = false;
      im.onBeforeRender = (_r, _s, cam, g) => { g.setDrawRange(0, ukryj?.(cam) ? 0 : Infinity); }; // geometria wspólna — zakres przed każdym rysowaniem
      lod.addLevel(im, odl);
    });
    grupa.add(lod);
  }
  return grupa;
}

/** Kratownica wspornikowa pod dachem (w miejscu słupa): pas górny pod poszyciem, dolny wznosi się ku krawędzi, krzyżulce co ~3 m. */
function kratownica(g: Geo, s: Sciezka, t: number, uF: number, uB: number, yF: number, off: number, k: THREE.Color) {
  g.rodzaj = 1; // jak dach: światło odbite od dołu (shader)
  const yG = (u: number) => yF - 0.5 - (u - uF) / (uB - uF) + off, h = (u: number) => 0.35 + 2.4 * ((u - uF) / (uB - uF));
  const n = Math.max(3, Math.round((uB - uF) / 3));
  const P = (i: number, dol: boolean): V3 => { const u = uF + 0.3 + ((uB - uF - 0.3) * i) / n; return s.map(t, u, yG(u) - (dol ? h(u) : 0.12)); };
  belka(g, P(0, false), P(n, false), 0.28, k); belka(g, P(0, true), P(n, true), 0.32, k);
  for (let i = 0; i <= n; i++) { belka(g, P(i, false), P(i, true), 0.14, k); if (i < n) belka(g, P(i, i % 2 === 0), P(i + 1, i % 2 !== 0), 0.14, k); }
  g.rodzaj = 0;
}
/** płatwie: belki wzdłuż trybuny pod poszyciem co ~4 m */
function platwie(uF: number, uB: number, yF: number, k: THREE.Color): Seg[] {
  const out: Seg[] = [], n = Math.max(2, Math.round((uB - uF) / 4));
  for (let i = 1; i < n; i++) { const u = uF + ((uB - uF) * i) / n, y = yF - 0.5 - (u - uF) / (uB - uF); out.push(seg([u, y], [u, y - 0.32], k, true), seg([u + 0.18, y - 0.32], [u + 0.18, y], k, true), seg([u, y - 0.32], [u + 0.18, y - 0.32], k, true)); }
  return out;
}

// ——— cały zestaw trybun ———
export interface OpcjeTrybun { lekka: boolean; snieg: boolean; kol1: string; kol2: string; y0: number;
  /** dach rozsuwany (ks.dachRozsuwany) zasunięty nad murawą — deszcz, śnieg, mróz; domyślnie otwarty */ dachZamkniety?: boolean }
export interface MiejscaKibicow { klucz: string; dolne: number[]; gorne: number[]; drogi?: DrogiTrybuny; ukryj?: (cam: THREE.Camera) => 0 | 1 | 2 }
export interface Trybuny3D {
  grupa: THREE.Group;
  strony: Partial<Record<Strona, number>>; // boki z trybuną → głębokość (m)
  miejsca: MiejscaKibicow[];
  zasieg: number; // promień najdalszej konstrukcji od środka
  maszty: { x: number; z: number; h: number }[]; // proponowane maszty (puste → światła na dachu)
  /** telebimy w narożnikach (prawdziwa bryła) zamiast tablicy za bramką */ telebimy?: { x: number; y: number; z: number; rotY: number; szer: number; wys: number }[];
  swiatlaDach?: THREE.Mesh; // listwa reflektorów pod dachem (misa) — pierwsza siatka; materiał wspólny dla wszystkich boków
  /** sesja 7: siatki naświetlaczy wszystkich zadaszonych boków i znaczniki głowic (położenia dla oswietlenieTV) */
  swiatlaDachWsz?: THREE.Mesh[]; glowiceDachu?: THREE.Object3D[];
  tablica: { x: number; y: number; z: number; rotY: number; zawieszona: boolean };
  bieznia?: "lekkoatletyczna" | "zuzlowa";
  gora: number; // najwyższy punkt konstrukcji
}

// ——— dopasowanie kształtu do pojemności ———
// Dane z OSM (scripts/stadiony → src/data/stadionyOsm.ts) znają tylko te trybuny, które ktoś narysował na mapie — często
// jedną krótką trybunę główną, a pojemność klubu (prawdziwa albo po rozbudowie w grze) bywa wielokrotnie większa.
// Bez dopasowania całe np. 7 500 miejsc lądowało na 46-metrowym odcinku: 40 rzędów, 17-metrowy „klocek" z gołą ścianą.
// Zasada: najpierw wydłużamy trybuny, które są (do pełnego boku), potem dokładamy brakujące boki (naprzeciw, za bramkami),
// a dopiero przy bardzo dużych pojemnościach — drugi poziom. Liczba rzędów nie przekracza limitu realnego dla obiektu.
/** Rozsądny limit rzędów jednego poziomu dla obiektu o danej pojemności. */
export const limitRzedow = (poj: number) => (poj < 1500 ? 12 : poj < 5000 ? 18 : poj < 12000 ? 24 : poj < 25000 ? 30 : 36);
const STRONY_KOLEJNOSC: Strona[] = ["S", "N", "W", "E"];
const PRZECIWNA: Record<Strona, Strona> = { S: "N", N: "S", W: "E", E: "W" };
/** Długość (m) rzędu trybuny na danym boku — ta sama geometria co w zbudujTrybuny. */
export function dlugoscRzedu(ks: KsztaltStadionu, st: Strona, d: number): number {
  const bieznia = !!ks.bieznia, front = frontBoku(st, bieznia);
  if (bieznia && (st === "W" || st === "E")) return Math.PI * d * (front + 8);
  return (st === "S" || st === "N" ? (bieznia ? 2 * BIEZ_A : pelnyBok("S")) : pelnyBok("W")) * d;
}
export interface PlanBoku { st: Strona; d: number; miejsca: number; rzedy: number; n1: number; n2: number; n3: number } // n2 — wszystkie rzędy nad dolnym poziomem (w tym n3)
/** Rzędy na poziomy: 1 poziom do 40 rzędów (ustalony typ wielkiego obiektu, np. owalna misa z bieżnią — do 64), 2 poziomy
 *  do 34 + 44 (dawniej 26 + 24: duże dwupierścieniowe stadiony — Narodowy, Signal Iduna Park — dostawały sztucznie trzeci
 *  pierścień albo były za małe), 3 poziomy (wielkie stadiony) 32 + 28 + 42. `typ` — kształt z ustalonym typem obiektu
 *  (data/ksztaltyDuzychStadionow): trzy pierścienie także przy mniejszej liczbie rzędów. */
const MAKS_P1 = 40, MAKS_P1_TYP = 88 /* latka116: przejścia co 28 miejsc (sesja 7) — jednopoziomowe trybuny za bramką dużych aren (Südtribüne, Virages) do ±5% pojemności */, MAKS_P2: [number, number] = [34, 44], MAKS_P2_TYP: [number, number] = [38, 54], MAKS_P3: [number, number, number] = [32, 28, 42];
function poziomy(p: number, rzedy: number, typ = false): { n1: number; n2: number; n3: number } {
  if (p === 3 && rzedy >= (typ ? 24 : 40)) { const n1 = Math.min(32, Math.round(rzedy * 0.36)), n2 = Math.min(28, Math.round(rzedy * 0.3)), n3 = Math.min(42, Math.max(8, rzedy - n1 - n2)); return { n1, n2: n2 + n3, n3 }; } // 3. pierścień do 42 rzędów (Camp Nou ~99 tys.)
  const m2 = typ ? MAKS_P2_TYP : MAKS_P2;
  if (p >= 2 && rzedy >= 14) { const n1 = Math.min(m2[0], Math.round(rzedy * (rzedy > 50 ? 0.42 : 0.55))); return { n1, n2: Math.min(m2[1], Math.max(6, rzedy - n1)), n3: 0 }; }
  if (p >= 2) return { n1: Math.min(m2[0], Math.max(8, Math.round(rzedy * 0.6))), n2: 6, n3: 0 };
  return { n1: Math.min(typ ? MAKS_P1_TYP : MAKS_P1, rzedy), n2: 0, n3: 0 };
}
/** Rzędy narożnika (łuk między dwoma pełnymi bokami) — ta sama reguła w planie i w budowie. */
function rzedyRogu(a: PlanBoku, b: PlanBoku): { n1: number; n2: number; n3: number } {
  if (a.n2 > 0 && b.n2 > 0) return { n1: Math.min(a.n1, b.n1), n2: Math.min(a.n2 - a.n3, b.n2 - b.n3), n3: Math.min(a.n3, b.n3) };
  return { n1: Math.min(a.n1 + a.n2, b.n1 + b.n2, 40), n2: 0, n3: 0 };
}
/** Miejsca w narożniku (ćwierć łuku o promieniu R_ROGU + odległość rzędu) — jak punkty miejsc w zbudujTrybuny. */
function miejscaRogu(r: { n1: number; n2: number; n3: number }): number {
  const rz = (u: number) => Math.round(miejscPlan((Math.PI / 2) * (R_ROGU + u)));
  let s = 0; for (let i = 0; i < r.n1; i++) s += rz(i * GL + GL * 0.6);
  const uG = r.n1 * GL - 3; for (let j = 0; j < r.n2; j++) s += rz(uG + j * GL + GL * 0.6);
  const u3 = uG + r.n2 * GL - 3; for (let j = 0; j < r.n3; j++) s += rz(u3 + j * GL + GL * 0.6);
  return s;
}
const ROGI: [Strona, Strona][] = [["S", "E"], ["N", "E"], ["N", "W"], ["S", "W"]];
/** Rozkład pojemności na boki (rzędy dolne/górne) — wspólny dla budowy 3D i audytu (scripts/stadiony/audyt_widoku.ts).
 *  Narożniki (misa) liczone dokładnie: ich miejsca odejmujemy od boków (kilka przybliżeń, bo rzędy rogu zależą od boków). */
export function planTrybun(ks: KsztaltStadionu, poj: number): PlanBoku[] {
  const boki = (Object.keys(ks.trybuny) as Strona[]).filter((b) => (ks.trybuny[b]?.u ?? 0) > 0);
  const sumaU = boki.reduce((a, b) => a + ks.trybuny[b]!.u, 0) || 1;
  const zRogami = !!ks.narozniki && !ks.bieznia;
  // ustalony typ obiektu: miejsca ponad limit rzędów boku przelewają się na pozostałe boki (bez dokładania pierścieni)
  const limTyp = (p: number) => (p === 3 ? MAKS_P3[0] + MAKS_P3[1] + MAKS_P3[2] : p === 2 ? MAKS_P2_TYP[0] + MAKS_P2_TYP[1] : MAKS_P1_TYP);
  const pojBoku = (st: Strona, d: number, n: number) => !!ks.bieznia && (st === "W" || st === "E")
    ? ((Math.PI * d) / MIEJSCE) * (n * (frontBoku(st, true) + GL * 0.6) + (GL / 2) * n * n) * (miejscPlan(Math.PI * d * (frontBoku(st, true) + (GL * n) / 2)) / ((Math.PI * d * (frontBoku(st, true) + (GL * n) / 2)) / MIEJSCE))
    : n * miejscPlan(dlugoscRzedu(ks, st, d));
  const przydzial = (naBoki: number): Partial<Record<Strona, number>> => {
    const a: Partial<Record<Strona, number>> = {}; for (const st of boki) a[st] = (naBoki * ks.trybuny[st]!.u) / sumaU;
    if (!ks.typ) return a;
    for (let it = 0; it < 6; it++) {
      let nadmiar = 0; const wolne: Strona[] = [];
      for (const st of boki) { const t = ks.trybuny[st]!, cap = pojBoku(st, Math.max(0.1, Math.min(1, t.d ?? 1)), limTyp(t.p ?? 1)); if (a[st]! > cap) { nadmiar += a[st]! - cap; a[st] = cap; } else if (a[st]! < cap * 0.999) wolne.push(st); }
      if (nadmiar < 1 || !wolne.length) break;
      const su = wolne.reduce((x, st) => x + ks.trybuny[st]!.u, 0) || 1; for (const st of wolne) a[st]! += (nadmiar * ks.trybuny[st]!.u) / su;
    }
    return a;
  };
  const rozklad = (naBoki: number): PlanBoku[] => { const prz = przydzial(naBoki); return boki.map((st) => {
    const t = ks.trybuny[st]!, d = Math.max(0.1, Math.min(1, t.d ?? 1));
    const m = prz[st]!;
    // łuk za bramką przy bieżni: każdy kolejny rząd dłuższy (promień front + u) — liczba rzędów z równania kwadratowego
    // (dawniej średni promień front + 8 m: owalne misy z bieżnią — Olimpico, Kijów, Śląski — miały w 3D 110–123% miejsc)
    const lukB = !!ks.bieznia && (st === "W" || st === "E"), F = frontBoku(st, true) + GL * 0.6, Lf = Math.PI * d * F, X = (m * MIEJSCE * (Lf / MIEJSCE / miejscPlan(Lf))) / (Math.PI * d);
    const rzedy = Math.max(2, Math.round(lukB ? (-F + Math.sqrt(F * F + 4 * (GL / 2) * X)) / GL : m / miejscPlan(dlugoscRzedu(ks, st, d))));
    return { st, d, miejsca: Math.round(m), rzedy, ...poziomy(t.p ?? 1, rzedy, !!ks.typ) };
  }); };
  const naRogach = (pl: PlanBoku[]) => {
    let s = 0;
    for (const [x, y] of ROGI) { const a = pl.find((p) => p.st === x), b = pl.find((p) => p.st === y); if (a && b && a.d >= 0.95 && b.d >= 0.95) s += miejscaRogu(rzedyRogu(a, b)); }
    return s;
  };
  let rogi = zRogami ? poj * 0.1 : 0, plan = rozklad(poj - rogi);
  for (let it = 0; zRogami && it < 5; it++) {
    const r = Math.min(poj * 0.45, naRogach(plan));
    if (Math.abs(r - rogi) < poj * 0.005) break;
    rogi = (rogi + r) / 2; plan = rozklad(poj - rogi);
  }
  return plan;
}
/** Kształt dopasowany do pojemności (nie zmienia wejścia; gdy wszystko się mieści — zwraca to samo). */
export function dopasujDoPojemnosci(ks: KsztaltStadionu, poj: number): KsztaltStadionu {
  if (poj < 150) return ks;
  const lim = ks.typ ? MAKS_P1_TYP : ks.reczny ? MAKS_P1 : limitRzedow(poj); // ręczne kształty prawdziwych stadionów: tylko gdy pojemność się nie mieści
  const m2 = ks.typ ? MAKS_P2_TYP : MAKS_P2;
  const limBoku = (t: TrybunaKsztalt) => ((t.p ?? 1) === 3 ? MAKS_P3[0] + MAKS_P3[1] + MAKS_P3[2] : (t.p ?? 1) === 2 ? m2[0] + m2[1] : lim);
  const przekracza = (k: KsztaltStadionu) => planTrybun(k, poj).some((b) => b.rzedy > limBoku(k.trybuny[b.st]!) + 0.5);
  if (!przekracza(ks)) return ks;
  const tryb: Partial<Record<Strona, TrybunaKsztalt>> = {};
  for (const st of Object.keys(ks.trybuny) as Strona[]) if ((ks.trybuny[st]?.u ?? 0) > 0) tryb[st] = { ...ks.trybuny[st]! };
  const k: KsztaltStadionu = { ...ks, trybuny: tryb };
  const naRogi = ks.narozniki && !ks.bieznia ? 0.1 : 0, pojB = poj * (1 - naRogi);
  const pojemnoscBoku = (st: Strona, t: TrybunaKsztalt) => miejscPlan(dlugoscRzedu(k, st, Math.min(1, t.d ?? 1))) * limBoku(t);
  // 1) istniejące trybuny na pełną długość boku (OSM często łapie tylko środkowy fragment)
  for (const b of planTrybun(k, poj)) { const t = tryb[b.st]!; if (b.rzedy > limBoku(t)) t.d = Math.min(1, (t.d ?? 1) * (b.rzedy / limBoku(t)) * 1.05); }
  const pojemnoscWszystkich = () => (Object.keys(tryb) as Strona[]).reduce((a, st) => a + pojemnoscBoku(st, tryb[st]!), 0);
  if (pojemnoscWszystkich() < pojB) for (const st of Object.keys(tryb) as Strona[]) tryb[st]!.d = 1; // razem i tak za mało → wszystkie na pełny bok
  if (ks.typ) return k; // ustalony typ obiektu (pierścienie, narożniki, boki) — bez dokładania trybun i poziomów
  // 2) brakujące boki: naprzeciw istniejących, potem za bramkami
  const kolejne = (): Strona | undefined => {
    for (const st of STRONY_KOLEJNOSC) if (tryb[st] && !tryb[PRZECIWNA[st]]) return PRZECIWNA[st];
    return STRONY_KOLEJNOSC.find((st) => !tryb[st]);
  };
  const rozdziel = () => {
    // istniejące (z danych) — zapełnione do limitu, w proporcji do pierwotnych wag; reszta na dołożone, wg długości
    const zDanych = (Object.keys(tryb) as Strona[]).filter((st) => ks.trybuny[st]);
    const nowe = (Object.keys(tryb) as Strona[]).filter((st) => !ks.trybuny[st]);
    const capD = zDanych.reduce((a, st) => a + pojemnoscBoku(st, tryb[st]!), 0);
    const naDane = Math.min(pojB, capD), reszta = pojB - naDane;
    const sumaU = zDanych.reduce((a, st) => a + ks.trybuny[st]!.u, 0) || 1;
    // wagi danych: proporcjonalnie do pierwotnych, ale nie ponad pojemność boku (nadmiar przelewa się na inne)
    let pula = naDane; const przydz: Partial<Record<Strona, number>> = {}; let wolne = [...zDanych];
    for (let it = 0; it < 4 && wolne.length && pula > 1; it++) {
      const su = wolne.reduce((a, st) => a + ks.trybuny[st]!.u, 0) || sumaU; const dalej: Strona[] = []; let rozd = 0;
      for (const st of wolne) { const chce = (pula * ks.trybuny[st]!.u) / su, cap = pojemnoscBoku(st, tryb[st]!) - (przydz[st] ?? 0); const da = Math.min(chce, cap); przydz[st] = (przydz[st] ?? 0) + da; rozd += da; if (chce < cap) dalej.push(st); }
      pula -= rozd; wolne = dalej;
    }
    const capN = nowe.reduce((a, st) => a + pojemnoscBoku(st, tryb[st]!), 0) || 1;
    for (const st of nowe) przydz[st] = (reszta * pojemnoscBoku(st, tryb[st]!)) / capN;
    for (const st of Object.keys(tryb) as Strona[]) tryb[st]!.u = Math.max(1, przydz[st] ?? 1) / pojB;
  };
  rozdziel();
  for (let i = 0; i < 4 && przekracza(k); i++) {
    const st = kolejne(); if (!st) break;
    const zaBramka = st === "W" || st === "E";
    tryb[st] = { u: 0.1, d: zaBramka ? (ks.bieznia ? 0.55 : 0.85) : 1, dach: false };
    rozdziel();
  }
  // 3) bardzo duże pojemności: drugi poziom na długich bokach
  if (przekracza(k)) { for (const st of ["S", "N"] as Strona[]) if (tryb[st]) tryb[st]!.p = 2; for (const st of ["W", "E"] as Strona[]) if (tryb[st] && przekracza(k)) tryb[st]!.p = 2; }
  // 4) największe stadiony (≈ 45 tys. i więcej): zamknięta misa (bez bieżni) i trzeci poziom — jak Bernabéu, Signal Iduna Park
  if (przekracza(k)) {
    if (!ks.bieznia && !k.narozniki) { k.narozniki = true; for (const st of STRONY_KOLEJNOSC) if (tryb[st] && (tryb[st]!.d ?? 1) < 1) tryb[st]!.d = 1; }
    for (const st of ["S", "N", "W", "E"] as Strona[]) if (tryb[st] && przekracza(k)) tryb[st]!.p = 3;
  }
  return k;
}

/** Ukrywanie części siatki zależnie od kamery (bez przebudowy sceny): drawRange w onBeforeRender. */
function ukrywana(m: THREE.Mesh, warunek: (cam: THREE.Camera) => boolean) {
  m.onBeforeRender = (_r, _s, cam, geom) => { geom.setDrawRange(0, warunek(cam) ? 0 : Infinity); };
  m.onBeforeShadow = (_r, _o, _c, _sc, geom) => { geom.setDrawRange(0, Infinity); }; // cień dachu zostaje na murawie
}

export function zbudujTrybuny(ksWe: KsztaltStadionu, poj: number, mat: THREE.Material, o: OpcjeTrybun, ziarno: number): Trybuny3D {
  const g = budujTrybuny(ksWe, poj, mat, o, ziarno); let r = g.next(); while (!r.done) r = g.next(); return r.value;
}
/** Budowa trybun w krokach (generator): po każdej trybunie i po narożnikach przerwa — stadion3d (wKrokach) dzieli ją między klatki. */
export function* budujTrybuny(ksWe: KsztaltStadionu, poj: number, mat: THREE.Material, o: OpcjeTrybun, ziarno: number): Generator<string, Trybuny3D, unknown> {
  const profil = ksWe as KsztaltStadionu & { bursztyn?: boolean; detaleSiedzen?: boolean; bryla?: BrylaStadionu; obrysMisy?: [number, number][] };
  const ks = dopasujDoPojemnosci(ksWe, poj); // trybuny z mapy często mieszczą ułamek pojemności klubu — patrz wyżej
  const grupa = new THREE.Group();
  const bieznia = ks.bieznia;
  const strony: Partial<Record<Strona, number>> = {};
  const miejsca: MiejscaKibicow[] = [];
  const paleta = ks.krzeselka?.length ? ks.krzeselka : [o.kol1, o.kol2];
  const kolBazowy = paletaMiejsc(paleta, ks.krzeselkaGorne, ks.wzor ?? "sektory", ziarno, profil.detaleSiedzen);
  const c: Kolory = {
    stopien: kolor(0xa9aaa5), stopien2: kolor(0xa4a5a0), stal: kolor(0xd5d9dc), wnetrze: kolor(0x16191b),
    beton: kolor(0x9a9b96), betonC: kolor(0x5d5f60), elew: kolor(profil.bryla?.sciany ?? ks.elewacja ?? "#8d8f8a"), szklo: kolor(0x2a3d52),
    dachG: kolor(o.snieg ? "#f1f4f7" : ks.dachKolor ?? "#dfe5e8"), dachD: kolor(0xb4babe), listwa: kolor(ks.elewacja ?? "#c9cdd0"), szkloDach: kolor(o.snieg ? "#eef2f5" : "#dfe9ef"),
  };
  // pas przezroczysty dachu (duże areny: poliwęglan/ETFE/membrana) — osobny materiał półprzezroczysty, 1 siatka na bok
  const prDach = Math.max(0, Math.min(0.9, ks.dachPrzezr ?? 0));
  // krzesełka (plastik): materiał pełny i dwustronny dla płaskich LOD; geometrie wspólne dla stadionu (zwalniane z siatkami)
  // także tryb lekki (iPhone domyślnie): poziomy 1 i 2 (płaszczyzny), bez pełnego modelu — patrz krzeslaGrupa
  const matKrz = (() => {
    const plaski = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, name: "krzeslaTrybunLod" });
    return [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, name: "krzeslaTrybun" }), plaski, plaski];
  })();
  const geoKrz = geometrieKrzesla(), lekkaKrz = !!o.lekka;
  const geoBal = geometriaBalustrady(!!o.lekka), matBal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const gSwiatla = new Geo(), dolaczSwiatla = (x: Geo) => { for (const v of x.p) gSwiatla.p.push(v); for (const v of x.c) gSwiatla.c.push(v); };
  const matPrzezr = (prDach > 0 || (profil.bryla?.membrana && profil.obrysMisy) || profil.bryla?.dachPlaski) && !o.lekka ? new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: o.snieg ? 0.75 : 0.3, depthWrite: false, side: THREE.DoubleSide, roughness: 0.35 }) : null;
  // geometria boków: front (odległość od środka), długość
  const L_SN = bieznia ? 2 * BIEZ_A : pelnyBok("S"), L_WE = pelnyBok("W");
  const F_SN = frontBoku("S", !!bieznia), F_WE = frontBoku("W", !!bieznia);
  const boki = (Object.keys(ks.trybuny) as Strona[]).filter((b) => (ks.trybuny[b]?.u ?? 0) > 0);
  const narozniki = !!ks.narozniki && !bieznia;
  interface Bok { st: Strona; t: TrybunaKsztalt; n1: number; n2: number; prz: Przekroj; s: Sciezka; L: number; front: number; yDach: number }
  const lista: Bok[] = [];
  const kmDla = (t: TrybunaKsztalt) => {
    const kw = t.k ? paletaMiejsc(t.k, t.k, ks.wzor ?? "sektory", ziarno + 7) : kolBazowy;
    return (nr: number, p: 0 | 1) => (k: number, i?: number) => kw(k, nr, p, i);
  };
  // narożnik: jeden kolor sektora na całym łuku (odcinki ścieżki mają tu 8° — barwy na przemian dawały wąskie smugi z wierzchołka)
  const kmRogu = (t: TrybunaKsztalt) => (ks.wzor ?? "sektory") === "sektory" ? (nr: number, p: 0 | 1) => (_k: number, i?: number) => kmDla(t)(nr, p)(0, i) : kmDla(t);
  // jednobarwne sektory i pasy bez uśredniania z sąsiadami (rozmywało granice sektorów); mozaika i przejścia barw — jak dotąd
  const ostreKrz = (ks.wzor ?? "sektory") !== "mozaika";
  const plan = planTrybun(ks, poj);
  const br = profil.bryla, obrys = br && narozniki ? profil.obrysMisy ?? (br.powloka || br.dachPlaski ? [] : undefined) : undefined; // prawdziwa bryła na obrysie z mapy (brylaStadionu.ts)
  for (const st of boki) {
    const t = ks.trybuny[st]!;
    const { d, n1, n2, n3 } = plan.find((p) => p.st === st)!;
    const lukowa = !!bieznia && (st === "W" || st === "E");
    const front = st === "S" || st === "N" ? F_SN : F_WE;
    const L = lukowa ? Math.PI * d : (st === "S" || st === "N" ? L_SN : L_WE) * d;
    const prz = przekroj(n1, n2 - n3, t.stara ? 0.6 : o.y0, kmDla(t), c, !!t.stara, n3, true, !!obrys && !!br?.otwartyTyl?.boki.includes(st));
    if (br) {
      // litery na środkach sektorów (jedna na sektor): szerokość sektora jak w wyposaz
      prz.bezVom = br.napis?.bok === st; prz.barwa = barwyBryly(br, st, n1, n2, L / blokiRzedu(L), blokiRzedu(L));
    }
    let s: Sciezka;
    if (lukowa) { const srodek = st === "E" ? Math.PI / 2 : Math.PI * 1.5; s = luk(st === "E" ? BIEZ_A : -BIEZ_A, 0, front, srodek - L / 2, srodek + L / 2); }
    else s = prosta(st, front, L);
    lista.push({ st, t, n1, n2, prz, s, L, front, yDach: prz.gora + 4.5 });
    strony[st] = prz.uTyl;
  }
  // narożniki (misa): łuk między sąsiednimi pełnymi trybunami
  interface Rog { sx: number; sz: number; prz: Przekroj; s: Sciezka; dach: boolean }
  const rogi: Rog[] = [];
  const bok = (st: Strona) => lista.find((b) => b.st === st);
  if (narozniki) for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as [number, number][]) {
    const a = bok(sz > 0 ? "S" : "N"), b = bok(sx > 0 ? "E" : "W");
    if (!a || !b || (a.t.d ?? 1) < 0.95 || (b.t.d ?? 1) < 0.95) continue;
    const r = rzedyRogu(plan.find((p) => p.st === a.st)!, plan.find((p) => p.st === b.st)!);
    const f0 = sx > 0 ? (sz > 0 ? 0 : Math.PI / 2) : (sz < 0 ? Math.PI : Math.PI * 1.5);
    const otw = !!obrys && !!br?.otwartyTyl?.boki.some((x) => x === a.st || x === b.st); // narożnik przy trybunie z promenadą: promenada idzie dookoła
    const prz = przekroj(r.n1, r.n2, o.y0, kmRogu(a.t), c, false, r.n3, true, otw);
    if (br) prz.barwa = barwyBryly(br, null, r.n1, r.n2 + r.n3, 0, 0);
    rogi.push({ sx, sz, prz, s: luk(sx * (L_SN / 2), sz * (L_WE / 2), R_ROGU, f0, f0 + Math.PI / 2), dach: !!(a.t.dach && b.t.dach) });
  }
  // wspólna wysokość dachu w zamkniętej misie (ciągły pierścień)
  const zadaszone = lista.filter((b) => b.t.dach);
  const misa = narozniki && zadaszone.length === 4 && rogi.length === 4;
  if (misa) { const yMax = Math.max(...lista.map((b) => b.yDach), ...rogi.map((r) => r.prz.gora + 4.5)); for (const b of lista) b.yDach = yMax; }
  const yMisa = misa ? lista[0].yDach : 0;
  const zamknieta = misa && !!ks.elewacja; // elewacja domyka przestrzeń pod dachem (np. „bursztyn" w Gdańsku)
  const otok = misa && !!profil.bursztyn;
  const mem = misa && obrys ? br?.membrana ?? br?.dachPlaski : undefined; // własny dach bryły zamiast dachu typowego
  let zasiegObrysu = 0; if (misa && obrys) for (const [x, z] of obrys) zasiegObrysu = Math.max(zasiegObrysu, Math.hypot(x, z));
  /** podstawa i dach prawdziwej bryły na ścieżce boku albo narożnika */
  const bryla = (g: Geo, gP: Geo, s: Sciezka, prz: Przekroj, n: number, st?: Strona) => {
    if (!br || !obrys || !misa) return;
    if (!o.lekka) g.det = gDet; try { brylaNa(g, gP, s, prz, n, st); } finally { g.det = undefined; }
  };
  const gDet = new Geo();
  const brylaNa = (g: Geo, gP: Geo, s: Sciezka, prz: Przekroj, n: number, st?: Strona) => {
    if (!br || !obrys) return;
    const uF = prz.uTyl > 20 ? 2 : 0.2, zapas = br.zapas ?? 4, maks = br.maks ?? Infinity;
    if (br.membrana) dachMembrany(g, matPrzezr ? gP : null, s, n, uF, prz.uTyl + 0.6, yMisa, prz.gora, br.membrana, o.snieg, o.lekka);
    if (br.dachPlaski) dachPlaski(g, matPrzezr ? gP : null, s, obrys, uF, prz.uTyl, zapas, maks, br.powloka?.profil?.at(-1)?.[1] ?? 0, yMisa, !!st && !!br.dachPlaski.maszty?.boki.includes(st), br.dachPlaski, o.snieg, o.lekka);
    const bud = !!br.budynek && br.budynek.bok === st;
    if (br.powloka && !bud) powloka(g, s, obrys, prz.uTyl, zapas, maks, yMisa + (br.dachPlaski?.wznos ?? 0) + 0.3, br.powloka, o.lekka);
    if (prz.tylDolny) { const ost = prz.rzedy[prz.rzedy.length - 1]; podstawaOtwarta(g, s, obrys, prz.tylDolny[0], prz.uTyl - 0.8, ost.y - 1.5, prz.tylDolny[1], br.otwartyTyl!.podest, br.nasyp?.tarasy ?? 0, o.snieg, o.lekka); }
    else if (br.budynek && bud) budynekTrybuny(g, s, obrys, prz.uTyl, br.budynek, (x) => (br.budynek!.bok === "N" ? -x : x), o.lekka);
  };
  const tylOtoku = otok ? Math.max(...lista.map(b => b.prz.uTyl), ...rogi.map(r => r.prz.uTyl)) : 0;
  const yOffLuk = (b: Bok) => ks.dachTyp === "luk" && !b.s.luk ? (t: number) => 5.5 * Math.cos((Math.PI * t) / (b.L * 1.15)) - 1.5 : undefined;
  let gora = 0;
  const ukryjDachBoku = new Map<Strona, (cam: THREE.Camera) => boolean>(); // 1.16: listwa reflektorów chowa się razem z dachem swojej trybuny
  // ——— budowa siatek ———
  for (const b of lista) {
    const gD = new Geo(), gG = new Geo(), gP = new Geo();
    const zacB = widocznoscNieba(b.prz, b.t.dach ? { uF: b.t.stara ? 0 : b.prz.uTyl > 20 ? 2 : 0.2, uB: b.prz.uTyl + 0.6, yF: b.yDach, przezr: b.t.stara ? 0 : prDach } : null);
    ciagnij(gD, b.s, b.prz.dolne, undefined, (u) => zacB(u, 0)); ciagnij(gG, b.s, b.prz.gorne, undefined, (u) => zacB(u, 1));
    const otwarteKonce = !b.s.luk && !(narozniki && rogi.some((r) => (b.st === "S" && r.sz > 0) || (b.st === "N" && r.sz < 0) || (b.st === "E" && r.sx > 0) || (b.st === "W" && r.sx < 0)));
    if (otwarteKonce || b.s.luk) { zaslepka(gD, b.s, b.s.t0, b.prz.zarys, c.beton); zaslepka(gD, b.s, b.s.t1, b.prz.zarys, c.beton); }
    if (!b.s.luk) for (const r of rogi) { // narożnik ma tyle rzędów, co płytsza z sąsiednich trybun
      const wz = b.st === "S" || b.st === "N", przy = b.st === "S" ? r.sz > 0 : b.st === "N" ? r.sz < 0 : b.st === "E" ? r.sx > 0 : r.sx < 0; if (!przy || b.prz.uTyl < r.prz.uTyl + 0.4) continue;
      const q = b.s.map(b.s.t1, 0, 0), t = Math.sign(wz ? q[0] : q[2]) === (wz ? r.sx : r.sz) ? b.s.t1 : b.s.t0; zaslepka(gD, b.s, t, b.prz.zarys, c.beton); if (zamknieta && !mem) zaslepka(gG, b.s, t, [[r.prz.uTyl - 0.1, 0], [b.prz.uTyl + 0.6, 0], [b.prz.uTyl + 0.6, b.yDach - 1.2], [r.prz.uTyl - 0.1, b.yDach - 1.2]], c.elew);
    }
    let yDachF = 0;
    if (b.t.dach) {
      const uF = b.t.stara ? 0 : b.prz.uTyl > 20 ? 2 : 0.2, uB = (otok ? tylOtoku : b.prz.uTyl) + 0.6; // krawędź dachu nie wystaje nad pas bezpieczeństwa
      yDachF = b.yDach;
      const yOff = yOffLuk(b);
      const ds = dachSegi(uF, uB, yDachF, c, b.t.stara ? 0 : prDach, o.lekka);
      if (!mem) { ciagnij(gG, b.s, otok && !prDach ? sklepienie(ds.kryte, uF, uB, yDachF, o) : ds.kryte, yOff); if (ds.przezr.length) ciagnij(gP, b.s, ds.przezr, yOff); }
      if (!mem && !o.lekka && !b.t.stara && uB - uF > 6) ciagnij(gG, b.s, platwie(uF, uB, yDachF, c.stal), yOff);
      // podpory: z tyłu (nowoczesne) albo słupy od boiska (stare trybuny)
      const krok = b.s.luk ? 14 / (b.front + b.prz.uTyl) : 14;
      if (!mem) for (let t = b.s.t0 + krok / 2; t < b.s.t1; t += krok) {
        const off = yOff ? yOff(t) : 0;
        if (!o.lekka && !b.t.stara && uB - uF > 6) kratownica(gG, b.s, t, uF, uB, yDachF, off, c.stal);
        if (zamknieta) continue;
        slup(gG, b.s, t, b.prz.uTyl + 0.3, 0, yDachF - 1.4 + off, 0.5, c.beton);
        if (b.t.stara) slup(gG, b.s, t, 0.15, 0.6, yDachF - 0.5 + off, 0.3, c.betonC);
      }
      if (otok) bursztyn(gG, b.s, tylOtoku, yDachF, o.lekka);
      bryla(gG, gP, b.s, b.prz, br?.membrana?.n[b.st] ?? 1, b.st);
      if (zamknieta && !mem) { const z = seg([b.prz.uTyl, b.prz.gora], [b.prz.uTyl + 0.6, yDachF - 1.5], c.elew); z.okl = true; ciagnij(gG, b.s, [z]); }
      gora = Math.max(gora, yDachF + (yOff || otok ? 4 : 0));
    }
    gora = Math.max(gora, b.prz.gora);
    const front = b.front, uTyl = b.prz.uTyl, L = b.L, st = b.st, gb = b.prz.gora, luk2 = b.s.luk;
    // położenie kamery względem trybuny: n — odległość od środka w kierunku trybuny, s — wzdłuż
    const wspol = (cam: THREE.Camera): [number, number] => {
      const p = cam.position;
      if (luk2) { const px = st === "E" ? BIEZ_A : -BIEZ_A; const dx = p.x - px; if ((st === "E" && dx < 0) || (st === "W" && dx > 0)) return [0, 0]; return [Math.hypot(dx, p.z), 0]; }
      return st === "S" ? [p.z, p.x] : st === "N" ? [-p.z, p.x] : st === "E" ? [p.x, p.z] : [-p.x, p.z];
    };
    const ukryjWszystko = (cam: THREE.Camera) => { const [n, s] = wspol(cam); return n > front - 1 && n < front + uTyl + 1.5 && Math.abs(s) < (luk2 ? 1e9 : L / 2 + 1.5) && cam.position.y < gb + 1.5; };
    // 1.16: także kamera daleko ZA niską trybuną (TV 52 m za linią przy małym obiekcie): chowa górę, gdy jej tylna krawędź
    // (z dachem) zasłania promień kamery do linii bocznej — inaczej dach przy kamerze zakrywał dół kadru i bliższy aut
    const hTyl = b.t.dach ? b.yDach : gb, nTyl = front + uTyl, nLinii = front - 6;
    const zaslania = (n: number, y: number) => n > nTyl && y < 80 && (y * (nTyl - nLinii)) / (n - nLinii) < hTyl + 0.5;
    // prawdziwa bryła: kamera za obrysem budynku i nisko (z ulicy) widzi elewację, nie wnętrze
    const zaObrysem = obrys && misa ? Math.max(front + uTyl + 3, ...obrys.map(([x, z]) => (st === "S" ? z : st === "N" ? -z : st === "E" ? x : -x))) : Infinity;
    const ukryjGorne = (cam: THREE.Camera) => { const [n, s] = wspol(cam); if (n > zaObrysem && cam.position.y < 12) return false; return (n > front - 2 && (n < front + uTyl + 35 || zaslania(n, cam.position.y))) && Math.abs(s) < (luk2 ? 1e9 : L / 2 + 25) && cam.position.y < 80; };
    // miejsca kibiców, krzesełka i wyposażenie (przejścia, vomitoria, szprosy) — siatki gD/gG budowane poniżej
    const wy = wyposaz(b.s, b.prz, c, gD, gG, true, !b.t.stara, 0, zacB, profil.detaleSiedzen, b.s.luk ? undefined : malarzNapisu((ks.napis ?? []).filter((n) => n.st === b.st), b.s, b.L, b.st));
    const { dolne, gorne } = wy;
    { const ba = balustrada([b], !!o.lekka, geoBal, matBal, "trybuna:balustrada:" + b.st); if (ba) { ukrywana(ba, ukryjWszystko); grupa.add(ba); } }
    dolaczSwiatla(wy.swiatla);
    if (matKrz) for (const [dane, gorny] of [[wy.krzD, false], [wy.krzG, true]] as const) {
      const gk = krzeslaGrupa(dane, matKrz, geoKrz, gorny ? (cam) => ukryjGorne(cam) || ukryjWszystko(cam) : ukryjWszystko, lekkaKrz, (!gorny && br?.napis?.bok === b.st) || (ostreKrz && !(gorny ? br?.gradientGora : br?.gradientDol))); if (!gk) continue;
      gk.name += ":" + b.st + (gorny ? ":gora" : ":dol"); grupa.add(gk);
    }
    const cien = !o.lekka;
    if (!gD.pusta) { const m = new THREE.Mesh(gD.zbuduj(), mat); m.name = "trybuna:" + b.st + ":dol"; m.castShadow = cien; m.receiveShadow = cien; ukrywana(m, ukryjWszystko); grupa.add(m); }
    ukryjDachBoku.set(b.st, (cam) => ukryjGorne(cam) || ukryjWszystko(cam));
    if (!gG.pusta) { const m = new THREE.Mesh(gG.zbuduj(), mat); m.name = "trybuna:" + b.st + ":gora"; m.castShadow = cien; m.receiveShadow = cien; ukrywana(m, (cam) => ukryjGorne(cam) || ukryjWszystko(cam)); grupa.add(m); }
    if (!gP.pusta && matPrzezr) { const m = new THREE.Mesh(gP.zbuduj(), matPrzezr); m.name = "trybuna:" + b.st + ":dachPrzezr"; m.renderOrder = 2; ukrywana(m, (cam) => ukryjGorne(cam) || ukryjWszystko(cam)); grupa.add(m); }
    miejsca.push({ klucz: st, dolne, gorne, drogi: wy.drogi, ukryj: (cam) => ukryjWszystko(cam) ? 2 : ukryjGorne(cam) ? 1 : 0 });
    yield `trybuny:${b.st}`; // krok budowy na trybunę (scena meczu: stadion3d wKrokach)
  }
  if (rogi.length) {
    { const ba = balustrada(rogi, !!o.lekka, geoBal, matBal, "trybuna:balustrada:rogi"); if (ba) grupa.add(ba); }
    const g = new Geo(), gPR = new Geo(), dolne: number[] = [], gorne: number[] = [], krzR: number[] = [];
    const drogiX: DrogiTrybuny = { przejscia: [], wyjscia: [] };
    for (const r of rogi) {
      const zacR = widocznoscNieba(r.prz, r.dach ? { uF: r.prz.uTyl > 20 ? 2 : 0.2, uB: r.prz.uTyl + 0.6, yF: misa ? yMisa : r.prz.gora + 4.5, przezr: prDach } : null);
      ciagnij(g, r.s, r.prz.dolne, undefined, (u) => zacR(u, 0)); ciagnij(g, r.s, r.prz.gorne, undefined, (u) => zacR(u, 1));
      if (r.dach) {
        const yF = misa ? yMisa : r.prz.gora + 4.5;
        const ds = dachSegi((otok ? tylOtoku : r.prz.uTyl) > 20 ? 2 : 0.2, (otok ? tylOtoku : r.prz.uTyl) + 0.6, yF, c, prDach, o.lekka);
        if (!mem) ciagnij(g, r.s, otok && !prDach ? sklepienie(ds.kryte, tylOtoku > 20 ? 2 : 0.2, tylOtoku + 0.6, yF, o) : ds.kryte); if (!mem && ds.przezr.length) ciagnij(gPR, r.s, ds.przezr);
        bryla(g, gPR, r.s, r.prz, 1);
        if (otok) bursztyn(g, r.s, tylOtoku, yF, o.lekka);
        if (mem) { /* dźwigar narożny stoi na koronie (dachMembrany) */ }
        else if (zamknieta) { const z = seg([r.prz.uTyl, r.prz.gora], [r.prz.uTyl + 0.6, yF - 1.5], c.elew); z.okl = true; ciagnij(g, r.s, [z]); }
        else slup(g, r.s, (r.s.t0 + r.s.t1) / 2, r.prz.uTyl + 0.3, 0, yF - 1.4, 0.5, c.beton);
      }
      const wy = wyposaz(r.s, r.prz, c, g, g, true, true, rogi.indexOf(r) * 1000, zacR, profil.detaleSiedzen); // osobne kawałki LOD dla każdego narożnika
      for (const [z, d] of [[wy.dolne, dolne], [wy.gorne, gorne], [wy.krzD, krzR], [wy.krzG, krzR]]) for (const x of z) d.push(x); // bez push(...): duże tablice
      drogiX.przejscia.push(...wy.drogi.przejscia); drogiX.wyjscia.push(...wy.drogi.wyjscia);
      dolaczSwiatla(wy.swiatla);
    }
    const gk = krzeslaGrupa(krzR, matKrz, geoKrz, undefined, lekkaKrz, ostreKrz && !br?.gradientGora && !br?.gradientDol); if (gk) { gk.name += ":rogi"; grupa.add(gk); }
    const m = new THREE.Mesh(g.zbuduj(), mat); m.name = "trybuna:rogi"; m.castShadow = !o.lekka; m.receiveShadow = !o.lekka; grupa.add(m);
    if (!gPR.pusta && matPrzezr) { const mp = new THREE.Mesh(gPR.zbuduj(), matPrzezr); mp.name = "trybuna:rogi:dachPrzezr"; mp.renderOrder = 2; grupa.add(mp); }
    miejsca.push({ klucz: "X", dolne, gorne, drogi: drogiX });
    yield "trybuny:X";
  }
  if (!gDet.pusta) { // skratowanie, poręcze i szprosy: z ponad 130 m są cieńsze niż piksel
    const m = new THREE.Mesh(gDet.zbuduj(), mat); m.name = "trybuny:drobne"; m.castShadow = false; m.receiveShadow = false;
    const R2 = (Math.max(110, zasiegObrysu) + 25) ** 2; ukrywana(m, (cam) => { const q = cam.position, dol = q.y < 13 ? 0 : 1; return q.x * q.x + q.y * q.y + q.z * q.z > R2 && !!dol; }); grupa.add(m);
  }
  // ——— dach rozsuwany nad murawą (Narodowy, Bernabéu, Amsterdam…): zasunięty tylko przy deszczu/śniegu/mrozie ———
  // Membrana na szynach od krawędzi dachu do krawędzi (prostokąt otworu = fronty trybun + okap), lekko półprzezroczysta.
  if (ks.dachRozsuwany && o.dachZamkniety && misa && !bieznia) {
    const okap = (st: Strona) => { const b = bok(st)!; return b.front + (b.prz.uTyl > 20 ? 2 : 0.2); };
    const hx = Math.min(okap("W"), okap("E")), hz = Math.min(okap("S"), okap("N")), y = yMisa - 0.4, gM = new Geo(), gS = new Geo();
    const N = 8, szyny = kolor(0x7d858b), membrana = kolor(o.snieg ? "#f4f6f8" : "#e9eef1");
    for (let i = 0; i < N; i++) { // pasy membrany w poprzek (zasuwane wzdłuż boiska), w środku lekko wyniesione
      const x0 = -hx + (2 * hx * i) / N, x1 = -hx + (2 * hx * (i + 1)) / N, yy = y + 1.2 * Math.sin((Math.PI * (i + 0.5)) / N);
      gM.quad([x0, yy, -hz], [x1, yy, -hz], [x1, yy, hz], [x0, yy, hz], membrana);
      gS.quad([x0 - 0.35, yy + 0.05, -hz], [x0 + 0.35, yy + 0.05, -hz], [x0 + 0.35, yy + 0.05, hz], [x0 - 0.35, yy + 0.05, hz], szyny);
    }
    const mM = new THREE.Mesh(gM.zbuduj(), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, roughness: 0.6 }));
    mM.name = "dach-rozsuwany"; mM.userData.wyposazenie = "dach-rozsuwany"; mM.renderOrder = 2; grupa.add(mM);
    const mS = new THREE.Mesh(gS.zbuduj(), mat); mS.name = "dach-rozsuwany:szyny"; mS.userData.wyposazenie = "dach-rozsuwany"; grupa.add(mS);
  }
  // oprawy świetlne w tunelach vomitoriów (świecą: materiał bez oświetlenia)
  if (!gSwiatla.pusta) { const m = new THREE.Mesh(gSwiatla.zbuduj(), new THREE.MeshBasicMaterial({ vertexColors: true, name: "swiatlaTuneli" })); m.name = "trybuny:swiatlaTuneli"; grupa.add(m); }
  // ——— bieżnia ———
  if (bieznia) grupa.add(biezniaMesh(bieznia, o.snieg));
  // ——— zasięg, maszty, tablica, światła dachowe ———
  let zasieg = Math.max(70, zasiegObrysu);
  if (otok) zasieg = Math.hypot(L_SN / 2, L_WE / 2) + R_ROGU + tylOtoku + 8;
  for (const b of lista) zasieg = Math.max(zasieg, b.s.luk ? b.front + b.prz.uTyl + BIEZ_A : Math.hypot(b.front + b.prz.uTyl, b.L / 2));
  for (const r of rogi) zasieg = Math.max(zasieg, Math.hypot(L_SN / 2, L_WE / 2) + R_ROGU + r.prz.uTyl);
  const maszty: Trybuny3D["maszty"] = [];
  let swiatlaDach: THREE.Mesh | undefined;
  const swiatlaDachWsz: THREE.Mesh[] = [], glowiceDachu: THREE.Object3D[] = [];
  const hMaszt = Math.max(26, gora + 14);
  if (misa || zadaszone.length >= 4) {
    // sesja 7: rząd pojedynczych naświetlaczy pod krawędzią dachu na każdym zadaszonym boku (co ~3,4 m), osobna siatka na bok
    // (chowa się razem z dachem swojej trybuny), wspólny materiał (stadion3d ustawia jarzenie); znaczniki głowic w prawdziwych
    // położeniach dla oswietlenieTV — wcześniej jedna siatka w (0, 0, 0) odpadała z filtra y > 6 i misa w nocy nie miała jupiterów
    const matSw = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0x000000, roughness: 0.4, name: "swiatlaDachu" }), k = kolor(0xffffff), obud = kolor(0x3a3d42);
    for (const b of lista) if (b.t.dach) {
      const g = new Geo(), uF = b.prz.uTyl > 20 ? 2 : 0.2, dlug = b.s.luk ? (b.s.t1 - b.s.t0) * (b.s.r0 + uF) : b.s.t1 - b.s.t0, n = Math.max(4, Math.round(dlug / 3.4));
      for (let i = 0; i < n; i++) {
        const t = b.s.t0 + ((i + 0.5) / n) * (b.s.t1 - b.s.t0), v = b.s.map(t, uF + 0.7, b.yDach - 0.95), f = b.s.map(t, uF - 0.3, b.yDach - 0.95), rot = Math.atan2(f[0] - v[0], f[2] - v[2]);
        g.box(v[0], v[1], v[2], 1.1, 0.5, 0.45, k, rot); g.box(v[0], v[1] + 0.33, v[2], 1.2, 0.12, 0.6, obud, rot); // naświetlacz + wspornik
        if (i % 2 === 0) { const mk = new THREE.Object3D(); mk.name = "glowicaDachu"; mk.position.set(v[0], v[1] - 0.3, v[2]); grupa.add(mk); glowiceDachu.push(mk); } // poświata TV co drugi naświetlacz
      }
      const m = new THREE.Mesh(g.zbuduj(), matSw); m.name = "trybuny:swiatlaDach:" + b.st; grupa.add(m); swiatlaDachWsz.push(m);
      const uk = ukryjDachBoku.get(b.st); if (uk) ukrywana(m, uk);
    }
    swiatlaDach = swiatlaDachWsz[0];
  } else if (bieznia) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const kon = bok(sx > 0 ? "E" : "W"), R = (BIEZ_R + BIEZ_W + 1.6) + (kon ? kon.prz.uTyl + 5 : 8);
      maszty.push({ x: sx * (BIEZ_A + R * 0.72), z: sz * R * 0.72, h: hMaszt });
    }
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = bok(sz > 0 ? "S" : "N"), b = bok(sx > 0 ? "E" : "W"), rog = rogi.find((r) => r.sx === sx && r.sz === sz);
      const d = rog ? R_ROGU + rog.prz.uTyl + 4 : Math.max(19.8, 4 + 0.6 * Math.max(a?.prz.uTyl ?? 0, b?.prz.uTyl ?? 0) + 6);
      maszty.push({ x: sx * (L_SN / 2 + d * 0.707), z: sz * (L_WE / 2 + d * 0.707), h: hMaszt });
    }
  }
  const w = bok("W");
  let tablica: Trybuny3D["tablica"];
  if (w && w.t.dach && !w.s.luk) tablica = { x: -(w.front + (w.prz.uTyl > 20 ? 3 : 0.5)), y: w.yDach - 4.2, z: 0, rotY: Math.PI / 2, zawieszona: true };
  else if (w) { const v = w.s.map((w.s.t0 + w.s.t1) / 2, w.prz.uTyl + 1, 0); tablica = { x: v[0], y: w.prz.gora + 4, z: v[2], rotY: Math.PI / 2, zawieszona: false }; }
  else tablica = { x: -(bieznia ? BIEZ_A + BIEZ_R + BIEZ_W + 6 : DL / 2 + 10), y: 0, z: 0, rotY: Math.PI / 2, zawieszona: false };
  const telebimy = misa && br?.telebimy ? br.telebimy.rogi.map(([sx, sz]) => { // pod dachem narożnika, przodem do środka boiska
    const rg = rogi.find((q) => q.sx === sx && q.sz === sz)!, v = rg.s.map((rg.s.t0 + rg.s.t1) / 2, rg.prz.uTyl - 1.5, 0);
    return { x: v[0], y: rg.prz.gora + 0.6 + br.telebimy!.wys / 2, z: v[2], rotY: Math.atan2(-v[0], -v[2]), szer: br.telebimy!.szer, wys: br.telebimy!.wys };
  }) : undefined;
  return { grupa, strony, miejsca, zasieg, telebimy, maszty, swiatlaDach, swiatlaDachWsz, glowiceDachu, tablica, bieznia, gora };
}

/** Bieżnia: tartan (czerwony, z liniami torów) albo żużel. */
function biezniaMesh(rodzaj: "lekkoatletyczna" | "zuzlowa", snieg: boolean): THREE.Mesh {
  const owal = (R: number, odw = false) => {
    const p = new THREE.Path();
    p.moveTo(-BIEZ_A, -R); p.lineTo(BIEZ_A, -R); p.absarc(BIEZ_A, 0, R, -Math.PI / 2, Math.PI / 2, false);
    p.lineTo(-BIEZ_A, R); p.absarc(-BIEZ_A, 0, R, Math.PI / 2, Math.PI * 1.5, false);
    if (odw) return new THREE.Path(p.getPoints(24).reverse());
    return p;
  };
  const sh = new THREE.Shape(owal(BIEZ_R + BIEZ_W + 0.8).getPoints(24));
  sh.holes.push(owal(BIEZ_R - 0.3, true));
  const geo = new THREE.ShapeGeometry(sh, 24); geo.rotateX(-Math.PI / 2);
  // linie torów — tekstura z pasami po promieniu (współrzędna = odległość od owalu wewnętrznego)
  const pos = geo.getAttribute("position"), uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), dx = Math.max(0, Math.abs(x) - BIEZ_A);
    uv[i * 2] = (Math.hypot(dx, z) - BIEZ_R) / BIEZ_W; uv[i * 2 + 1] = 0.5;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 4; const x = cv.getContext("2d")!;
  const tartan = rodzaj === "lekkoatletyczna";
  x.fillStyle = snieg ? "#e6e2e0" : tartan ? "#b2452f" : "#6b5a4a"; x.fillRect(0, 0, 256, 4);
  if (tartan && !snieg) { x.fillStyle = "rgba(255,255,255,0.85)"; for (let i = 0; i <= 8; i++) x.fillRect(Math.min(253, Math.round((i / 8) * 248)), 0, 2, 4); }
  if (!tartan) { x.fillStyle = "#f2f2f2"; x.fillRect(250, 0, 6, 4); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  m.position.y = 0.012; m.receiveShadow = true;
  return m;
}

// ——— trybuna modułowa (sesja 7, API dla hali futsalu i plaży — sesja 3) ———
/** Pojedyncza trybuna na prostej: te same rzędy, przejścia, krzesełka 3D z LOD i miejsca kibiców co stadion.
 *  `rusztowanie` — trybuna tymczasowa (plaża, wydarzenia): stopnie na rusztowaniu z rur, otwarty tył, bez betonu pod spodem;
 *  `barierka` — balustrada przed pierwszym rzędem (hala: rzędy blisko boiska). Położenie: bok `st` i `front` — odległość
 *  frontu od środka (jak frontBoku), `dl` — długość wzdłuż boku. */
export interface OpcjeTrybunyModulowej {
  st: Strona; front: number; dl: number; rzedy: number; y0?: number; krzeselka: string[]; wzor?: KsztaltStadionu["wzor"];
  rusztowanie?: boolean; barierka?: boolean; lekka?: boolean; ziarno?: number; mat?: THREE.Material;
}
export function zbudujTrybuneModulowa(o: OpcjeTrybunyModulowej): { grupa: THREE.Group; miejsca: MiejscaKibicow } {
  const grupa = new THREE.Group(); grupa.name = "trybuna-modulowa:" + o.st;
  const c: Kolory = { stopien: kolor(o.rusztowanie ? 0x8f9399 : 0xa9aaa5), stopien2: kolor(o.rusztowanie ? 0x8a8e94 : 0xa4a5a0), stal: kolor(0xd5d9dc), wnetrze: kolor(0x16191b),
    beton: kolor(0x9a9b96), betonC: kolor(0x5d5f60), elew: kolor(0x8d8f8a), szklo: kolor(0x2a3d52), dachG: kolor(0xdfe5e8), dachD: kolor(0xb4babe), listwa: kolor(0xc9cdd0), szkloDach: kolor(0xdfe9ef) };
  const kw = paletaMiejsc(o.krzeselka.length ? o.krzeselka : ["#1f4fa0"], undefined, o.wzor ?? "jednolity", o.ziarno ?? 1);
  const y0 = o.y0 ?? (o.rusztowanie ? 0.6 : 0.4);
  const prz = przekroj(o.rzedy, 0, y0, (nr, p) => (k, i) => kw(k, nr, p, i), c, false, 0, true);
  const s = prosta(o.st, o.front, o.dl), g = new Geo();
  // rusztowanie: tylko stopnie i podstopnice (blacha), bez muru frontowego i tylnej ściany — konstrukcja z rur pod spodem
  ciagnij(g, s, o.rusztowanie ? prz.dolne.filter((z) => z.stopien || z.ao) : prz.dolne);
  if (o.rusztowanie) {
    const kR = kolor(0xb7bcc1), uK = prz.rzedy[prz.rzedy.length - 1].u1;
    for (let t = s.t0; t <= s.t1 + 1e-6; t += Math.max(1.5, o.dl / Math.max(1, Math.round(o.dl / 2)))) {
      for (const x of prz.rzedy.filter((_, i) => i % 2 === 0 || i === prz.rzedy.length - 1)) belka(g, s.map(t, x.u0 + 0.05, 0), s.map(t, x.u0 + 0.05, x.y), 0.05, kR);
      belka(g, s.map(t, uK, 0), s.map(t, uK, prz.rzedy[prz.rzedy.length - 1].y + 1.1), 0.05, kR); // tylny słupek z poręczą
      belka(g, s.map(t, 0.05, 0.3), s.map(t, uK, 0.3), 0.04, kR); belka(g, s.map(t, 0.05, 0.3), s.map(t, uK, prz.rzedy[prz.rzedy.length - 1].y * 0.8), 0.035, kR); // stężenia
    }
    belka(g, s.map(s.t0, uK, prz.rzedy[prz.rzedy.length - 1].y + 1.1), s.map(s.t1, uK, prz.rzedy[prz.rzedy.length - 1].y + 1.1), 0.05, kR); // poręcz tylna
  }
  if (o.barierka) { const yb = y0 + 1.0; belka(g, s.map(s.t0, 0.08, yb), s.map(s.t1, 0.08, yb), 0.05, c.stal);
    for (let t = s.t0; t <= s.t1 + 1e-6; t += 1.5) belka(g, s.map(t, 0.08, y0), s.map(t, 0.08, yb), 0.04, c.stal); }
  const wy = wyposaz(s, prz, c, g, g, true, false);
  const m = new THREE.Mesh(g.zbuduj(), o.mat ?? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: o.rusztowanie ? 0.4 : 0 }));
  m.name = grupa.name; m.castShadow = !o.lekka; m.receiveShadow = !o.lekka; grupa.add(m);
  const plaski = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide });
  const gk = krzeslaGrupa(wy.krzD.concat(wy.krzG), [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), plaski, plaski], geometrieKrzesla(), undefined, !!o.lekka);
  if (gk) grupa.add(gk);
  return { grupa, miejsca: { klucz: o.st, dolne: wy.dolne, gorne: wy.gorne } };
}
