// Łatka 2.1.19 — KOŃ SŁUŻBOWY POLICJI KONNEJ (3D, własny model proceduralny, bez modeli zewnętrznych).
// Anatomia z przekrojów (loft po krzywej kręgosłupa): kłoda z kłębem, grzbietem, lędźwiami i zadem, pierś, łopatki i uda,
// szyja z grzebieniem, głowa (ganasze, czoło, chrapy, nozdrza, oczy, uszy), nogi przednie (przedramię → nadgarstek → nadpęcie →
// pęcina → koronka → kopyto) i tylne (podudzie → staw skokowy → nadpęcie → pęcina → kopyto) ze stawami jako przegubami,
// grzywa, grzywka i ogon z pasm włosia. Rząd: siodło (siedzisko, łęk, tylny łęk, tybinki), popręg, napierśnik, strzemiona,
// ogłowie (nachrapnik, naczółek odblaskowy, policzki, podgardle), wędzidło i wodze do rąk jeźdźca, czaprak granatowy
// z napisem POLICJA i taśmą odblaskową, owijki odblaskowe na nadpęciach.
// Maść i odmiany (gwiazdka, strzałka, łysina, białe pęciny) oraz proporcje z DNA jeźdźca (ta sama para na każdym meczu).
// Ruch w miejscu: oddech, odciążanie tylnej nogi (spadek biodra, ugięty staw skokowy, kopyto na czubku), rozglądanie się,
// strzyżenie uszami, parsknięcie z potrząśnięciem łbem, machanie ogonem (pasma z opóźnieniem); stęp przy zmianie miejsca.
// TEKSTURY: proceduralne, generowane w rozdzielczości 1024 / 2048 / 4096 (źródło 4K: `teksturyKonia(4096)`, opcja `rozdzielczosc`).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { posadzOsobe, SIAD_KON } from "./posadzOsobe";

// ——— Maści (umaszczenia) i odmiany ———————————————————————————————————————————————————————————————————————————————————————
interface Masc { nazwa: string; siersc: string; grzbiet: string; brzuch: string; konczyny: string; grzywa: string; pysk: string; kopyto: string; jablka?: boolean }
const MASCI: [Masc, number][] = [
  [{ nazwa: "gniada", siersc: "#6e3b1f", grzbiet: "#5a2f18", brzuch: "#7a4626", konczyny: "#17120f", grzywa: "#120e0c", pysk: "#3b2a22", kopyto: "#2a2624" }, 30],
  [{ nazwa: "ciemnogniada", siersc: "#45271a", grzbiet: "#331d13", brzuch: "#56321f", konczyny: "#141010", grzywa: "#0f0c0b", pysk: "#2c201b", kopyto: "#262220" }, 22],
  [{ nazwa: "kara", siersc: "#1d1918", grzbiet: "#171413", brzuch: "#25201e", konczyny: "#141211", grzywa: "#0e0c0c", pysk: "#211c1a", kopyto: "#232120" }, 16],
  [{ nazwa: "kasztanowata", siersc: "#8c4a22", grzbiet: "#7a3e1b", brzuch: "#9a5730", konczyny: "#7c4020", grzywa: "#6a3417", pysk: "#5e3a28", kopyto: "#4a4440" }, 12],
  [{ nazwa: "siwa", siersc: "#b3b0aa", grzbiet: "#9d9a94", brzuch: "#c4c2bd", konczyny: "#8a8782", grzywa: "#d6d4cf", pysk: "#3a3735", kopyto: "#4a4643", jablka: true }, 12],
  [{ nazwa: "skarogniada", siersc: "#30201a", grzbiet: "#241812", brzuch: "#3c2a21", konczyny: "#121010", grzywa: "#0d0b0a", pysk: "#261c18", kopyto: "#242120" }, 8],
];
const BIALY = "#ece9e2", ROZ = "#c9a5a0";

/** Prosty, deterministyczny generator z DNA (mulberry32). */
function rng(z: number) { let a = z >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const wybierz = <T,>(r: () => number, l: [T, number][]) => { const s = l.reduce((a, [, w]) => a + w, 0); let x = r() * s; for (const [v, w] of l) { x -= w; if (x <= 0) return v; } return l[l.length - 1][0]; };
const gladko = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ——— Tekstury proceduralne (kafelkowe; 1024 / 2048 / 4096) ——————————————————————————————————————————————————————————————————
export type RozdzielczoscKonia = 1024 | 2048 | 4096;
/** Rozdzielczość źródła 4K (do podpięcia pod system jakości 4K po scaleniu: `zbudujKonia(dna, { rozdzielczosc: ZRODLO_4K })`). */
export const ZRODLO_4K: RozdzielczoscKonia = 4096;
export interface TeksturyKonia { wlos: THREE.Texture; grzywa: THREE.Texture; czaprak: THREE.Texture; odblask: THREE.Texture; skora: THREE.Texture; owijka: THREE.Texture; rozdz: number }
const PAMIEC_TEKSTUR = new Map<number, TeksturyKonia>();

/** Szum wartości okresowy (kafelek bez szwu): siatka gu × gv komórek. */
function szumOkresowy(gu0: number, gv0: number, ziarno: number) {
  const gu = Math.max(1, Math.round(gu0)), gv = Math.max(1, Math.round(gv0)), r = rng(ziarno), w = new Float32Array(gu * gv); for (let i = 0; i < w.length; i++) w[i] = r();
  return (u: number, v: number) => { // u, v w [0,1)
    const x = u * gu, y = v * gv, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = ((x0 % gu) + gu) % gu, b = ((y0 % gv) + gv) % gv, a1 = (a + 1) % gu, b1 = (b + 1) % gv;
    const p = w[b * gu + a], q = w[b * gu + a1], s = w[b1 * gu + a], t = w[b1 * gu + a1];
    return p + (q - p) * sx + (s - p) * sy + (p - q - s + t) * sx * sy;
  };
}
function plotno(sz: number, wy: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement("canvas"); c.width = sz; c.height = wy; return [c, c.getContext("2d")!]; }
function tekstura(c: HTMLCanvasElement, srgb: boolean, powtarzaj = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (powtarzaj) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
}

/** Sierść: szare włosie ułożone wzdłuż osi v (kierunek włosa), mnożone przez kolor maści z wierzchołków. Też mapa wypukłości. */
function teksturaWlosa(R: number) {
  const [c, x] = plotno(R, R), im = x.createImageData(R, R), d = im.data;
  const n1 = szumOkresowy(R / 4, R / 48, 11), n2 = szumOkresowy(R / 10, R / 128, 23), n3 = szumOkresowy(16, 16, 37), r = rng(5);
  for (let j = 0; j < R; j++) { const v = j / R; for (let i = 0; i < R; i++) { const u = i / R;
    const g = 0.9 + 0.08 * (n1(u, v) - 0.5) * 2 + 0.05 * (n2(u, v) - 0.5) * 2 + 0.04 * (n3(u, v) - 0.5) * 2 + (r() - 0.5) * 0.05;
    const k = Math.max(0, Math.min(255, g * 255)) | 0, o = (j * R + i) * 4; d[o] = d[o + 1] = d[o + 2] = k; d[o + 3] = 255; } }
  x.putImageData(im, 0, 0); return tekstura(c, true);
}
/** Włosie grzywy i ogona: pasma z przezroczystością i postrzępionymi końcami (kanał alfa — alphaTest). */
function teksturaGrzywy(R: number) {
  const [c, x] = plotno(R, R), im = x.createImageData(R, R), d = im.data, ns = szumOkresowy(R / 3, 6, 71), nd = szumOkresowy(R / 24, 1, 73), r = rng(77);
  const kon = new Float32Array(R); for (let i = 0; i < R; i++) kon[i] = 0.7 + 0.3 * nd(i / R, 0) + (r() - 0.5) * 0.12;
  for (let j = 0; j < R; j++) { const v = j / R; for (let i = 0; i < R; i++) {
    const fal = Math.sin(v * 9 + i * 0.002) * 0.004, u = (((i / R + fal) % 1) + 1) % 1, s = ns(u, v);
    const kolumna = Math.min(R - 1, Math.max(0, Math.round(u * R))), dl = kon[kolumna], o = (j * R + i) * 4;
    const g = 0.55 + 0.45 * s, a = v > dl ? 0 : Math.min(1, (dl - v) * 14) * (0.55 + 0.45 * gladko(0.28, 0.5, s));
    d[o] = d[o + 1] = d[o + 2] = Math.min(255, g * 255) | 0; d[o + 3] = Math.min(255, a * 255) | 0; } }
  x.putImageData(im, 0, 0); const t = tekstura(c, true); t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** Czaprak: granatowe sukno, taśma odblaskowa żółto-zielona i srebrna, napis POLICJA (odblaskowy). Bez godła i logo. */
function teksturaCzapraka(R: number): [THREE.Texture, THREE.Texture] {
  const W = R, H = R / 2, [c, x] = plotno(W, H), [cm, xm] = plotno(W, H), n = szumOkresowy(W / 6, H / 6, 91), im = x.createImageData(W, H), d = im.data, r = rng(93);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const g = 0.9 + 0.12 * (n(i / W, j / H) - 0.5) + (r() - 0.5) * 0.08, o = (j * W + i) * 4;
    d[o] = 19 * g; d[o + 1] = 34 * g; d[o + 2] = 74 * g; d[o + 3] = 255; }
  x.putImageData(im, 0, 0); xm.fillStyle = "#000"; xm.fillRect(0, 0, W, H);
  const pas = H * 0.085, wew = H * 0.03;
  for (const [cx, kol, kolM] of [[x, "#cfe83a", "#9aa63a"], [xm, "#ffffff", "#ffffff"]] as [CanvasRenderingContext2D, string, string][]) {
    cx.fillStyle = kol; cx.fillRect(0, H - pas * 1.7, W, pas * 1.7); cx.fillRect(W - pas * 1.6, 0, pas * 1.6, H); cx.fillRect(0, 0, pas * 1.6, H); // taśma odblaskowa dół i boki
    cx.fillStyle = kolM === "#ffffff" ? "#ffffff" : "#c8ccd2"; cx.fillRect(0, H - pas * 1.0, W, wew); // srebrny pasek w środku taśmy
    cx.fillStyle = kol === "#ffffff" ? "#ffffff" : "#e8ecef"; cx.font = `bold ${Math.round(H * 0.24)}px Arial, Helvetica, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.fillText("POLICJA", W * 0.5, H * 0.44);
  }
  // przeszycia
  x.strokeStyle = "rgba(200,205,215,0.35)"; x.lineWidth = Math.max(1, R / 900); x.setLineDash([R / 120, R / 160]); x.strokeRect(pas * 2.1, H * 0.06, W - pas * 4.2, H - pas * 2.2 - H * 0.1);
  const t = tekstura(c, true, false), m = tekstura(cm, true, false); return [t, m];
}
/** Skóra (siodło, ogłowie): drobne ziarno — mapa wypukłości i lekkie zróżnicowanie barwy. */
function teksturaSkory(R: number) {
  const S = Math.min(R, 1024), [c, x] = plotno(S, S), im = x.createImageData(S, S), d = im.data, n = szumOkresowy(S / 6, S / 6, 101), n2 = szumOkresowy(S / 24, S / 24, 103);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const g = 0.82 + 0.16 * (n(i / S, j / S) - 0.5) + 0.12 * (n2(i / S, j / S) - 0.5), k = Math.min(255, g * 255) | 0, o = (j * S + i) * 4; d[o] = d[o + 1] = d[o + 2] = k; d[o + 3] = 255; }
  x.putImageData(im, 0, 0); return tekstura(c, true);
}
/** Owijka odblaskowa: fluorescencyjna żółto-zielona dzianina z srebrnym pasem odblaskowym w połowie wysokości. */
function teksturaOwijki(R: number) {
  const [c, x] = plotno(R, R), im = x.createImageData(R, R), d = im.data, n = szumOkresowy(R / 8, R / 8, 111), r = rng(113);
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const v = j / R, pas = v > 0.44 && v < 0.56, g = 0.9 + 0.1 * (n(i / R, v) - 0.5) + (r() - 0.5) * 0.06, o = (j * R + i) * 4;
    if (pas) { d[o] = d[o + 1] = 205 * g; d[o + 2] = 212 * g; } else { d[o] = 212 * g; d[o + 1] = 239 * g; d[o + 2] = 58 * g; } d[o + 3] = 255; }
  x.putImageData(im, 0, 0); return tekstura(c, true);
}
/** Komplet tekstur konia w danej rozdzielczości (pamięć podręczna: jedna kopia na rozdzielczość, wspólna dla wszystkich koni). */
export function teksturyKonia(rozdz: RozdzielczoscKonia = 1024): TeksturyKonia {
  const p = PAMIEC_TEKSTUR.get(rozdz); if (p) return p;
  if (typeof document === "undefined") { // bez DOM (testy silnika w Node): tekstury 1×1 — geometria i ruch bez zmian
    const d = () => { const t = new THREE.DataTexture(new Uint8Array([210, 210, 210, 255]), 1, 1); t.needsUpdate = true; return t; };
    const t: TeksturyKonia = { wlos: d(), grzywa: d(), czaprak: d(), odblask: d(), skora: d(), owijka: d(), rozdz: 1 }; PAMIEC_TEKSTUR.set(rozdz, t); return t; }
  const [czaprak, odblask] = teksturaCzapraka(rozdz);
  const t: TeksturyKonia = { wlos: teksturaWlosa(rozdz), grzywa: teksturaGrzywy(Math.min(rozdz, 2048)), czaprak, odblask, skora: teksturaSkory(rozdz), owijka: teksturaOwijki(Math.min(rozdz, 1024)), rozdz };
  PAMIEC_TEKSTUR.set(rozdz, t); return t;
}

// ——— Loft: powierzchnia z przekrojów (superelipsy) rozpiętych na krzywej ————————————————————————————————————————————————————
/** Przekrój kluczowy: środek (z, y) w płaszczyźnie strzałkowej, półszerokość w (oś x), półgłębokość po stronie normalnej (hG)
 *  i przeciwnej (hD), wykładnik superelipsy n, zwężenie strony G (wG) i D (wD). */
interface Klucz { z: number; y: number; w: number; hG: number; hD: number; n?: number; wG?: number; wD?: number }
const X = new THREE.Vector3(1, 0, 0);
class Loft {
  private k: Klucz[]; private x0: number;
  constructor(k: Klucz[], x0 = 0) { this.k = k; this.x0 = x0; }
  private cr(f: (q: Klucz) => number, t: number) {
    const K = this.k, s = Math.min(0.99999, Math.max(0, t)) * (K.length - 1), i = Math.floor(s), u = s - i;
    const p0 = f(K[Math.max(0, i - 1)]), p1 = f(K[i]), p2 = f(K[Math.min(K.length - 1, i + 1)]), p3 = f(K[Math.min(K.length - 1, i + 2)]);
    return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  }
  srodek(t: number, v = new THREE.Vector3()) { return v.set(this.x0, this.cr((q) => q.y, t), this.cr((q) => q.z, t)); }
  sekcja(t: number) {
    const c = this.srodek(t), e = 0.004, T = this.srodek(Math.min(1, t + e)).sub(this.srodek(Math.max(0, t - e))).normalize(), N = new THREE.Vector3().crossVectors(T, X).normalize();
    return { c, T, N, w: Math.max(0.004, this.cr((q) => q.w, t)), hG: Math.max(0.004, this.cr((q) => q.hG, t)), hD: Math.max(0.004, this.cr((q) => q.hD, t)),
      n: this.cr((q) => q.n ?? 2.4, t), wG: this.cr((q) => q.wG ?? 1, t), wD: this.cr((q) => q.wD ?? 1, t) };
  }
  /** Punkt powierzchni: t ∈ [0,1] wzdłuż, θ wokół (0 = prawy bok +x, π/2 = strona G, −π/2 = strona D), `off` — odsunięcie na zewnątrz. */
  punkt(t: number, th: number, off = 0, s = this.sekcja(t)) {
    const ct = Math.cos(th), st = Math.sin(th), e = 2 / s.n, zw = st > 0 ? 1 - (1 - s.wG) * st * st : 1 - (1 - s.wD) * st * st;
    const px = s.w * zw * Math.sign(ct) * Math.pow(Math.abs(ct), e), py = (st > 0 ? s.hG : s.hD) * Math.sign(st) * Math.pow(Math.abs(st), e);
    const p = s.c.clone().addScaledVector(X, px).addScaledVector(s.N, py);
    if (off) { const nn = X.clone().multiplyScalar(px / (s.w * s.w)).addScaledVector(s.N, py / Math.pow(st > 0 ? s.hG : s.hD, 2)).normalize(); p.addScaledVector(nn, off); }
    return p;
  }
  /** Siatka fragmentu powierzchni: zakres t i θ (θ może zależeć od t), odsunięcie stałe lub z funkcji, kolory wierzchołków, UV w metrach. */
  siatka(o: { t0?: number; t1?: number; th0?: number | ((t: number) => number); th1?: number | ((t: number) => number); nV: number; nU: number; off?: number | ((t: number, th: number) => number);
    kolor?: (t: number, th: number, p: THREE.Vector3) => THREE.Color; zaslepki?: boolean; uvWlasne?: (t: number, a: number) => [number, number] }) {
    const t0 = o.t0 ?? 0, t1 = o.t1 ?? 1, f0 = typeof o.th0 === "function" ? o.th0 : () => (o.th0 as number) ?? -Math.PI / 2, f1 = typeof o.th1 === "function" ? o.th1 : () => (o.th1 as number) ?? Math.PI * 1.5;
    const off = typeof o.off === "function" ? o.off : () => (o.off as number) ?? 0, nV = o.nV, nU = o.nU, poz: number[] = [], uv: number[] = [], kol: number[] = [], ind: number[] = [];
    let dl = 0, pop: THREE.Vector3 | null = null; const obwody: number[] = [];
    for (let i = 0; i < nV; i++) { const t = t0 + ((t1 - t0) * i) / (nV - 1), s = this.sekcja(t); if (pop) dl += pop.distanceTo(s.c); pop = s.c;
      const a0 = f0(t), a1 = f1(t); let ob = 0, pp: THREE.Vector3 | null = null;
      for (let j = 0; j <= nU; j++) { const a = j / nU, th = a0 + (a1 - a0) * a, p = this.punkt(t, th, off(t, th), s); if (pp) ob += pp.distanceTo(p); pp = p;
        poz.push(p.x, p.y, p.z); const [uu, vv] = o.uvWlasne ? o.uvWlasne((t - t0) / (t1 - t0), a) : [a, dl]; uv.push(uu, vv);
        const c = o.kolor ? o.kolor(t, th, p) : new THREE.Color(1, 1, 1); kol.push(c.r, c.g, c.b); }
      obwody.push(ob); }
    if (!o.uvWlasne) { const ob = Math.max(...obwody); for (let q = 0; q < uv.length; q += 2) uv[q] *= ob; }
    for (let i = 0; i < nV - 1; i++) for (let j = 0; j < nU; j++) { const a = i * (nU + 1) + j, b = a + nU + 1; ind.push(a, a + 1, b, a + 1, b + 1, b); } // normalne na zewnątrz
    if (o.zaslepki) for (const [i, t, odwr] of [[0, t0, true], [nV - 1, t1, false]] as [number, number, boolean][]) {
      const c = this.srodek(t), base = poz.length / 3; poz.push(c.x, c.y, c.z); uv.push(0, 0); const k = o.kolor ? o.kolor(t, 0, c) : new THREE.Color(1, 1, 1); kol.push(k.r, k.g, k.b);
      for (let j = 0; j < nU; j++) { const a = i * (nU + 1) + j; if (odwr) ind.push(base, a + 1, a); else ind.push(base, a, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(poz, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); g.setIndex(ind); g.computeVertexNormals();
    // szew (j = 0 i j = nU w tym samym miejscu przy pełnym obwodzie): uśrednione normalne
    const pelny = Math.abs(f1(t0) - f0(t0) - Math.PI * 2) < 1e-6, nr = g.getAttribute("normal") as THREE.BufferAttribute;
    if (pelny) for (let i = 0; i < nV; i++) { const a = i * (nU + 1), b = a + nU, v = new THREE.Vector3(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); }
    return g;
  }
  /** t dla zadanego z (kłoda) — przeszukanie po środku przekroju. */
  tDlaZ(z: number) { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (this.srodek(m).z < z) lo = m; else hi = m; } return (lo + hi) / 2; }
}

/** Zbieracz geometrii: scala części jednej grupy z tym samym materiałem w jedną siatkę (mniej wywołań rysowania). */
class Zbieracz {
  private m = new Map<THREE.Object3D, Map<THREE.Material, THREE.BufferGeometry[]>>();
  dodaj(gr: THREE.Object3D, mat: THREE.Material, geo: THREE.BufferGeometry, mac?: THREE.Matrix4) {
    let g = geo.index ? geo : geo; if (mac) g.applyMatrix4(mac);
    if (!g.getAttribute("color")) { const c = new Float32Array(g.getAttribute("position").count * 3).fill(1); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); }
    if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2));
    if (!g.index) { const n = g.getAttribute("position").count; g.setIndex(Array.from({ length: n }, (_, i) => i)); }
    for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) g.deleteAttribute(k);
    let mm = this.m.get(gr); if (!mm) this.m.set(gr, (mm = new Map())); const l = mm.get(mat) ?? []; l.push(g); mm.set(mat, l);
  }
  zbuduj(cien: boolean) { let n = 0; for (const [gr, mm] of this.m) for (const [mat, l] of mm) { const g = l.length === 1 ? l[0] : mergeGeometries(l, false); if (!g) continue;
    const s = new THREE.Mesh(g, mat); s.castShadow = cien; s.receiveShadow = true; gr.add(s); n++; for (const q of l) if (q !== g) q.dispose(); } return n; }
}

/** Cechy konia z DNA jeźdźca (maść, odmiany, proporcje, temperament) — bez budowania siatek (testy, opisy). */
export function cechyKonia(dna: number) {
  const r = rng(dna ^ 0x9e3779b9), masc = wybierz(r, MASCI), odmiana = wybierz(r, [["brak", 45], ["gwiazdka", 25], ["strzałka", 18], ["łysina", 12]] as [string, number][]);
  const biale = [0, 1, 2, 3].map(() => r() < 0.22), sk = 0.985 + r() * 0.07, dl = 0.97 + r() * 0.06, sz = 0.96 + r() * 0.08, szy = 0.95 + r() * 0.1, temper = r();
  return { r, masc, odmiana, biale, sk, dl, sz, szy, temper };
}

export interface Kon3D {
  g: THREE.Group;
  /** punkt osadzenia jeźdźca (siedzisko siodła; jeździec w pozie „siedzi” — wysokość siedziska postaci odjęta) */
  siodlo: THREE.Object3D;
  /** `odl` — odległość od kamery (m, po mnożniku jakości): LOD ruchu i drobnych detali (L3) */
  aktualizuj: (dt: number, v: number, odl?: number) => void;
  /** dosiad: po animacji postaci — uda w dół (ok. 45°) i rozchylone na kłodzie, łydki przy popręgu, miednica na siodle (posadzOsobe) */
  dosiad: (korzen?: THREE.Object3D) => void;
  /** maść (nazwa polska) i odmiany — do testów i podpisu */
  opis: { masc: string; odmiana: string; pecinyBiale: number; wysKlebu: number };
}

/** Koń służbowy (ok. 1,62–1,72 m w kłębie). `dna` — maść, odmiany, proporcje i charakter ruchu; `ultra` — gęstsze siatki,
 *  tekstury 2048 i materiał z połyskiem sierści; `rozdzielczosc` — wymuszona rozdzielczość tekstur (np. ZRODLO_4K). */
export function zbudujKonia(dna: number, o: { ultra?: boolean; rozdzielczosc?: RozdzielczoscKonia } = {}): Kon3D {
  const U = o.ultra ? 1 : 0.6, nU = Math.round(56 * U), nV = Math.round(64 * U), seg = (k: number) => Math.max(6, Math.round(k * U));
  const { r, masc, odmiana, biale, sk, dl, sz, szy, temper } = cechyKonia(dna);
  const T = teksturyKonia(o.rozdzielczosc ?? (o.ultra ? 2048 : 1024));
  const g = new THREE.Group(); g.name = "kon"; g.scale.setScalar(sk);
  const cialo = new THREE.Group(); cialo.name = "cialo"; g.add(cialo); const zb = new Zbieracz();
  // materiały
  const mSiersc = o.ultra ? new THREE.MeshPhysicalMaterial({ color: "#ffffff", vertexColors: true, map: T.wlos, bumpMap: T.wlos, bumpScale: 0.35, roughness: 0.5, sheen: 0.35, sheenRoughness: 0.45, sheenColor: new THREE.Color("#8a6a55") })
    : new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, map: T.wlos, bumpMap: T.wlos, bumpScale: 0.3, roughness: 0.55 });
  for (const t of [T.wlos]) t.repeat.set(5, 5);
  const mWlosie = new THREE.MeshStandardMaterial({ color: masc.grzywa, map: T.grzywa, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.48 });
  const mKopyto = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.42, bumpMap: T.skora, bumpScale: 0.6 });
  const mOko = new THREE.MeshPhysicalMaterial({ color: "#1a110c", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.04 });
  const mNozdrza = new THREE.MeshStandardMaterial({ color: "#120d0b", roughness: 0.6 });
  const mSkora = new THREE.MeshStandardMaterial({ color: "#16110e", roughness: 0.45, map: T.skora, bumpMap: T.skora, bumpScale: 0.8 });
  const mSiodlo = new THREE.MeshStandardMaterial({ color: "#2a1c14", roughness: 0.4, map: T.skora, bumpMap: T.skora, bumpScale: 1.0 });
  const mMetal = new THREE.MeshStandardMaterial({ color: "#c9ccd0", roughness: 0.22, metalness: 1 });
  const mOdblask = new THREE.MeshStandardMaterial({ color: "#d4ef3a", roughness: 0.38, emissive: "#3c4a06", emissiveIntensity: 0.6 });
  const mCzaprak = new THREE.MeshStandardMaterial({ map: T.czaprak, emissiveMap: T.odblask, emissive: "#6c7038", emissiveIntensity: 0.55, roughness: 0.82, side: THREE.DoubleSide });
  const mOwijka = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, emissive: "#ffffff", emissiveIntensity: 0.22, map: T.owijka, emissiveMap: T.owijka });
  const C = (h: string) => new THREE.Color(h), mix = (a: THREE.Color, b: THREE.Color, t: number) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
  const cS = C(masc.siersc), cG = C(masc.grzbiet), cB = C(masc.brzuch), cK = C(masc.konczyny), cP = C(masc.pysk), cW = C(BIALY);
  const jab = masc.jablka ? (() => { const n = szumOkresowy(32, 32, dna & 0xffff); return (p: THREE.Vector3) => n(((p.z * 0.9) % 1 + 1) % 1, ((p.y * 0.9 + p.x * 0.4) % 1 + 1) % 1); })() : null;
  const kolorTulowia = (th: number, p: THREE.Vector3) => { const st = Math.sin(th); let c = st > 0 ? mix(cS, cG, st * st * 0.9) : mix(cS, cB, st * st * 0.8);
    if (jab) { const q = jab(p); c = mix(c, C("#d2d0cb"), gladko(0.5, 0.75, q) * 0.7); c = mix(c, C("#8d8a85"), gladko(0.45, 0.2, q) * 0.25); } return c; };

  // ——— KŁODA: zad → lędźwie → grzbiet → kłąb → łopatka → pierś ———
  const Z = (z: number) => z * dl, Wd = (w: number) => w * sz;
  const kloda = new Loft([
    { z: Z(-1.0), y: 1.36, w: Wd(0.04), hG: 0.04, hD: 0.04 }, { z: Z(-0.975), y: 1.3, w: Wd(0.16), hG: 0.17, hD: 0.22, wG: 0.7 },
    { z: Z(-0.91), y: 1.31, w: Wd(0.275), hG: 0.255, hD: 0.27, wG: 0.82 }, { z: Z(-0.76), y: 1.31, w: Wd(0.335), hG: 0.29, hD: 0.31, wG: 0.86 },
    { z: Z(-0.55), y: 1.33, w: Wd(0.345), hG: 0.255, hD: 0.22, wG: 0.8, wD: 0.9 }, { z: Z(-0.32), y: 1.28, w: Wd(0.335), hG: 0.255, hD: 0.25, wG: 0.8, wD: 0.92 },
    { z: Z(-0.05), y: 1.225, w: Wd(0.345), hG: 0.295, hD: 0.30, wG: 0.8, wD: 0.92 }, { z: Z(0.18), y: 1.245, w: Wd(0.34), hG: 0.315, hD: 0.315, wG: 0.72, wD: 0.84 },
    { z: Z(0.36), y: 1.31, w: Wd(0.30), hG: 0.335, hD: 0.33, wG: 0.5, wD: 0.74 }, { z: Z(0.52), y: 1.325, w: Wd(0.27), hG: 0.295, hD: 0.30, wG: 0.6, wD: 0.7 },
    { z: Z(0.66), y: 1.31, w: Wd(0.25), hG: 0.24, hD: 0.245, wG: 0.8, wD: 0.72 }, { z: Z(0.78), y: 1.285, w: Wd(0.2), hG: 0.165, hD: 0.17, wD: 0.8 },
    { z: Z(0.86), y: 1.28, w: Wd(0.12), hG: 0.085, hD: 0.09 }, { z: Z(0.9), y: 1.28, w: Wd(0.04), hG: 0.02, hD: 0.02 },
  ]);
  const geoKlody = kloda.siatka({ nV: Math.round(nV * 1.1), nU, kolor: (_t, th, p) => kolorTulowia(th, p), zaslepki: true });
  const klodaM = new THREE.Mesh(geoKlody, mSiersc); klodaM.castShadow = klodaM.receiveShadow = true; cialo.add(klodaM); // osobno: oddech (skala)
  // łopatki i uda — mięśnie wtapiające się w kłodę (elipsoidy z tą samą sierścią)
  const elipsoida = (rx: number, ry: number, rz: number, poz: THREE.Vector3, rotX: number) => {
    const ge = new THREE.SphereGeometry(1, seg(28), seg(20)); ge.scale(rx, ry, rz); ge.rotateX(rotX); ge.translate(poz.x, poz.y, poz.z);
    const p = ge.getAttribute("position"), kol = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = kolorTulowia(Math.asin(Math.max(-1, Math.min(1, (v.y - poz.y) / ry))) * 0.6, v); kol.set([c.r, c.g, c.b], i * 3); }
    ge.setAttribute("color", new THREE.BufferAttribute(kol, 3)); ge.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2).map((_, i) => (i % 2 ? (p.getY(i >> 1) * 1.5) : (Math.atan2(p.getZ(i >> 1) - poz.z, p.getX(i >> 1) - poz.x) * 0.3))), 2));
    zb.dodaj(cialo, mSiersc, ge);
  };
  const xWew = (z: number, rx: number, wyst: number) => kloda.sekcja(kloda.tDlaZ(Z(z))).w - rx + wyst; // środek mięśnia tak, by wystawał o `wyst` poza kłodę
  for (const s of [-1, 1]) {
  }

  // ——— SZYJA i GŁOWA ———
  const szyja = new THREE.Group(); szyja.name = "szyja"; szyja.position.set(0, 1.4, Z(0.62)); cialo.add(szyja);
  const kS = (z: number, y: number) => ({ z: z * szy, y: y * szy });
  const szyjaL = new Loft([
    { ...kS(-0.12, -0.08), w: Wd(0.19), hG: 0.34, hD: 0.22, wG: 0.6 }, { ...kS(0.14, 0.15), w: Wd(0.2), hG: 0.27, hD: 0.25, wG: 0.55 },
    { ...kS(0.3, 0.36), w: Wd(0.15), hG: 0.19, hD: 0.17, wG: 0.5 }, { ...kS(0.4, 0.54), w: Wd(0.12), hG: 0.14, hD: 0.13, wG: 0.55 },
    { ...kS(0.45, 0.64), w: Wd(0.1), hG: 0.11, hD: 0.11 }, { ...kS(0.47, 0.69), w: Wd(0.05), hG: 0.05, hD: 0.05 },
  ]);
  zb.dodaj(szyja, mSiersc, szyjaL.siatka({ nV, nU, kolor: (_t, th, p) => kolorTulowia(th, p), zaslepki: true }));
  // grzywa (przycięta, opada na prawą stronę) — dwie warstwy pasm wzdłuż grzebienia szyi
  for (const [war, dlug] of [[0, 1], [1, 0.8]] as [number, number][]) {
    const pz: number[] = [], uv: number[] = [], ind: number[] = [], nS = seg(40), RZ = 4;
    for (let i = 0; i < nS; i++) { const t = 0.04 + (0.9 * i) / (nS - 1), w = Math.sin(Math.PI * Math.min(1, t * 1.3)) * 0.9 + 0.1;
      for (let k = 0; k < RZ; k++) { const a = k / (RZ - 1), th = Math.PI / 2 - a * (0.75 * dlug) * w - war * 0.05, p = szyjaL.punkt(t, th, 0.035 * (1 - a) + 0.012 + war * 0.008);
        pz.push(p.x, p.y, p.z); uv.push(t * 9, 1 - a * 0.98); } }
    for (let i = 0; i < nS - 1; i++) for (let k = 0; k < RZ - 1; k++) { const a = i * RZ + k, b = a + RZ; ind.push(a, b, a + 1, a + 1, b, b + 1); }
    const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.Float32BufferAttribute(pz, 3)); gm.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gm.setIndex(ind); gm.computeVertexNormals();
    zb.dodaj(szyja, mWlosie, gm);
  }
  // głowa: oś w dół i do przodu (ok. 55° od poziomu); przekroje od potylicy do chrap
  const leb = new THREE.Group(); leb.name = "leb"; const pot = szyjaL.srodek(0.86); leb.position.set(0, pot.y, pot.z); szyja.add(leb);
  const kat = 0.96, dz = Math.cos(kat), dy = -Math.sin(kat), dlG = 0.98 + r() * 0.05, kG = (s: number) => ({ z: dz * s * dlG, y: dy * s * dlG });
  const glowaL = new Loft([
    { ...kG(-0.05), w: 0.07, hG: 0.06, hD: 0.08 }, { ...kG(0.05), w: 0.115, hG: 0.085, hD: 0.155, wD: 0.85 }, { ...kG(0.16), w: 0.128, hG: 0.09, hD: 0.14, wD: 0.75, wG: 0.85 },
    { ...kG(0.29), w: 0.102, hG: 0.072, hD: 0.09, wD: 0.8 }, { ...kG(0.41), w: 0.082, hG: 0.062, hD: 0.066 }, { ...kG(0.51), w: 0.086, hG: 0.062, hD: 0.072, n: 2.2 },
    { ...kG(0.585), w: 0.078, hG: 0.048, hD: 0.058, n: 2.1 }, { ...kG(0.62), w: 0.03, hG: 0.02, hD: 0.02 },
  ]);
  const tS = (s: number) => (s + 0.05) / 0.67; // s (m wzdłuż osi) → t loftu (klucze równomierne wg indeksu — przybliżenie)
  const sKl = [-0.05, 0.05, 0.16, 0.29, 0.41, 0.51, 0.585, 0.62], tG = (s: number) => { for (let i = 0; i < sKl.length - 1; i++) if (s <= sKl[i + 1]) return (i + (s - sKl[i]) / (sKl[i + 1] - sKl[i])) / (sKl.length - 1); return 1; };
  void tS; const sZT = (t: number) => { const q = Math.min(0.9999, Math.max(0, t)) * (sKl.length - 1), i = Math.floor(q); return sKl[i] + (sKl[i + 1] - sKl[i]) * (q - i); };
  const odm = odmiana, kolorGlowy = (t: number, th: number, p: THREE.Vector3) => {
    let c = kolorTulowia(th * 0.5, p); const s = sZT(t), przod = Math.max(0, Math.sin(th)), bok = Math.abs(Math.cos(th));
    c = mix(c, cP, gladko(0.43, 0.56, s) * 0.9); // ciemny pysk (chrapy)
    if (odm !== "brak" && przod > 0.2) { // odmiany: gwiazdka (czoło), strzałka (wąski pas), łysina (szeroki pas do chrap); miękka krawędź
      const x = Math.abs(p.x), b = odm === "gwiazdka" ? 1 - Math.hypot(x / 0.04, (s - 0.15) / 0.05) : odm === "strzałka" ? Math.min(0.022 + s * 0.02 - x, Math.min(s - 0.12, 0.47 - s) * 0.5) / 0.012
        : Math.min(0.055 + s * 0.03 - x, Math.min(s - 0.09, 0.6 - s) * 0.4) / 0.012;
      const w = gladko(0, 0.35, b); if (w > 0) c = mix(c, odm === "łysina" && s > 0.48 ? mix(cW, C(ROZ), 0.6) : cW, w); }
    return c; };
  zb.dodaj(leb, mSiersc, glowaL.siatka({ nV: Math.round(nV * 0.8), nU, kolor: kolorGlowy, zaslepki: true }));
  // oczy, powieki, nozdrza
  for (const s of [-1, 1]) {
    const th = s > 0 ? 0.5 : Math.PI - 0.5, p = glowaL.punkt(tG(0.19), th, -0.017);
    const oko = new THREE.Mesh(new THREE.SphereGeometry(0.024, seg(16), seg(12)), mOko); oko.scale.set(0.6, 0.8, 1.1); oko.position.copy(p); oko.rotation.x = -0.4; leb.add(oko);
    const pw = new THREE.TorusGeometry(0.027, 0.006, seg(8), seg(20)); pw.scale(1, 0.8, 1.2); pw.rotateY(Math.PI / 2); pw.rotateX(-0.4); pw.translate(p.x + s * 0.006, p.y, p.z); { const n = pw.getAttribute("position").count, kk = new Float32Array(n * 3), c = mix(cS, cP, 0.5); for (let i = 0; i < n; i++) kk.set([c.r, c.g, c.b], i * 3); pw.setAttribute("color", new THREE.BufferAttribute(kk, 3)); } zb.dodaj(leb, mSiersc, pw);
    const pn = glowaL.punkt(tG(0.545), s > 0 ? 0.95 : Math.PI - 0.95, -0.009), nz = new THREE.SphereGeometry(0.019, seg(12), seg(8)); nz.scale(0.35, 1.3, 0.75); nz.rotateX(-0.5); nz.rotateZ(s * 0.35); nz.translate(pn.x, pn.y, pn.z); zb.dodaj(leb, mNozdrza, nz);
  }
  // linia pyska
  { const pz: THREE.Vector3[] = []; for (let k = 0; k <= 10; k++) { const th = -Math.PI / 2 - 1.1 + (2.2 * k) / 10; pz.push(glowaL.punkt(tG(0.585), th - 0.0, 0.001)); }
    zb.dodaj(leb, mNozdrza, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pz), 12, 0.0035, 4, false)); }
  // uszy (osobne grupy — strzyżenie uszami)
  const uszy: THREE.Group[] = [];
  const profilUcha = [new THREE.Vector2(0.001, 0), new THREE.Vector2(0.032, 0.012), new THREE.Vector2(0.04, 0.05), new THREE.Vector2(0.034, 0.1), new THREE.Vector2(0.018, 0.14), new THREE.Vector2(0.001, 0.165)];
  for (const s of [-1, 1]) {
    const pu = glowaL.punkt(tG(-0.005), s > 0 ? Math.PI / 2 - 0.62 : Math.PI / 2 + 0.62, -0.01), ucho = new THREE.Group(); ucho.position.copy(pu); ucho.rotation.set(0.2, 0, -s * 0.22); leb.add(ucho);
    const ge = new THREE.LatheGeometry(profilUcha, seg(14)); ge.scale(1, 1, 0.62); const p = ge.getAttribute("position"), kol = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const c = mix(cS, cG, 0.6); kol.set([c.r, c.g, c.b], i * 3); }
    ge.setAttribute("color", new THREE.BufferAttribute(kol, 3)); zb.dodaj(ucho, mSiersc, ge);
    const wn = new THREE.LatheGeometry(profilUcha.map((v) => new THREE.Vector2(v.x * 0.72, v.y * 0.9)), seg(12)); wn.scale(1, 1, 0.35); wn.translate(0, 0.008, 0.012); zb.dodaj(ucho, mNozdrza, wn); // małżowina od przodu
    uszy.push(ucho);
  }
  // grzywka między uszami, opadająca na czoło
  { const pz: number[] = [], uv: number[] = [], ind: number[] = [], NS = 6, RZ = 5;
    for (let i = 0; i < NS; i++) { const b = (i / (NS - 1) - 0.5) * 0.85; for (let k = 0; k < RZ; k++) { const a = k / (RZ - 1), p = glowaL.punkt(tG(-0.03 + a * 0.18), Math.PI / 2 + b * (1 - a * 0.3), 0.03 * (1 - a) + 0.01); pz.push(p.x, p.y, p.z); uv.push(i / (NS - 1) * 0.6, 1 - a * 0.95); } }
    for (let i = 0; i < NS - 1; i++) for (let k = 0; k < RZ - 1; k++) { const a = i * RZ + k, b = a + RZ; ind.push(a, b, a + 1, a + 1, b, b + 1); }
    const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.Float32BufferAttribute(pz, 3)); gm.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gm.setIndex(ind); gm.computeVertexNormals(); zb.dodaj(leb, mWlosie, gm); }
  // ogłowie: potylicznik z podgardlem, naczółek odblaskowy, nachrapnik, policzki; wędzidło
  const pasekG = (s0: number, s1: number, th0: number | ((t: number) => number), th1: number | ((t: number) => number), mat: THREE.Material, off = 0.006) =>
    zb.dodaj(leb, mat, glowaL.siatka({ t0: tG(s0), t1: tG(s1), th0, th1, nV: 3, nU: seg(28), off }));
  pasekG(0.0, 0.028, -Math.PI / 2, Math.PI * 1.5, mSkora); // potylicznik + podgardle
  pasekG(0.05, 0.085, Math.PI / 2 - 1.05, Math.PI / 2 + 1.05, mOdblask, 0.008); // naczółek
  pasekG(0.39, 0.42, -Math.PI / 2, Math.PI * 1.5, mSkora); // nachrapnik
  for (const s of [-1, 1]) { const c0 = s > 0 ? 0.12 : Math.PI - 0.12, c1 = s > 0 ? -0.42 : Math.PI + 0.42, a = (t: number) => c0 + (c1 - c0) * Math.min(1, Math.max(0, (t - tG(0.02)) / (tG(0.55) - tG(0.02))));
    zb.dodaj(leb, mSkora, glowaL.siatka({ t0: tG(0.02), t1: tG(0.55), th0: (t) => a(t) - 0.1, th1: (t) => a(t) + 0.1, nV: 12, nU: 2, off: 0.007 })); }
  const pierscien: THREE.Vector3[] = [];
  for (const s of [-1, 1]) { const p = glowaL.punkt(tG(0.56), s > 0 ? -0.45 : Math.PI + 0.45, 0.012); pierscien.push(p); const k = new THREE.TorusGeometry(0.022, 0.004, seg(6), seg(16)); k.rotateY(Math.PI / 2); k.translate(p.x + s * 0.004, p.y, p.z); zb.dodaj(leb, mMetal, k); }

  // ——— NOGI (przeguby: bark/staw kolanowy → nadgarstek/staw skokowy → pęcina) ———
  interface Noga { g1: THREE.Group; g2: THREE.Group; g3: THREE.Group; tyl: boolean; strona: number; faza: number }
  const nogi: Noga[] = [];
  const kopyto = (biala: boolean) => { const ge = new THREE.CylinderGeometry(0.05, 0.068, 0.09, seg(20), 2); const p = ge.getAttribute("position"), kol = new Float32Array(p.count * 3), kc = C(biala ? "#7d746a" : masc.kopyto);
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.045; p.setZ(i, p.getZ(i) * 1.08 - y * 0.42 + (p.getZ(i) < 0 ? y * 0.15 : 0)); const pas = 0.92 + 0.08 * Math.sin(y * 260); kol.set([kc.r * pas, kc.g * pas, kc.b * pas], i * 3); }
    ge.setAttribute("color", new THREE.BufferAttribute(kol, 3)); ge.computeVertexNormals(); return ge; };
  const kolorNogi = (wysPunktow: number, biala: boolean, wysBiel: number) => (_t: number, _th: number, p: THREE.Vector3, yAbs: number) => { void p;
    let c = masc.konczyny === masc.siersc ? cS.clone() : mix(cS, cK, gladko(wysPunktow + 0.12, wysPunktow - 0.06, yAbs)); if (biala) c = mix(c, cW, gladko(wysBiel + 0.02, wysBiel - 0.02, yAbs)); return c; };
  const POZ_NOG: [number, number, boolean][] = [[-1, 0.5, false], [1, 0.5, false], [-1, -0.56, true], [1, -0.56, true]];
  POZ_NOG.forEach(([s, z0, tyl], ni) => {
    const biala = biale[ni], wysBiel = 0.11 + r() * 0.12;
    const y0 = tyl ? 1.03 : 1.035, g1 = new THREE.Group(); g1.position.set(s * Wd(tyl ? 0.18 : 0.15), y0, Z(z0)); cialo.add(g1);
    const k1: Klucz[] = tyl
      ? [{ z: 0.02, y: 0.16, w: 0.085, hG: 0.13, hD: 0.13 }, { z: 0, y: 0, w: 0.1, hG: 0.13, hD: 0.14 }, { z: -0.06, y: -0.18, w: 0.075, hG: 0.075, hD: 0.095 },
        { z: -0.12, y: -0.34, w: 0.052, hG: 0.05, hD: 0.075 }, { z: -0.14, y: -0.42, w: 0.056, hG: 0.055, hD: 0.082 }, { z: -0.145, y: -0.47, w: 0.05, hG: 0.05, hD: 0.06 }]
      : [{ z: 0, y: 0.2, w: 0.08, hG: 0.1, hD: 0.1 }, { z: 0, y: 0.04, w: 0.098, hG: 0.11, hD: 0.1 }, { z: 0.005, y: -0.18, w: 0.078, hG: 0.08, hD: 0.07 },
        { z: 0.01, y: -0.34, w: 0.056, hG: 0.055, hD: 0.055 }, { z: 0.012, y: -0.44, w: 0.06, hG: 0.058, hD: 0.06 }, { z: 0.012, y: -0.5, w: 0.064, hG: 0.06, hD: 0.07 }, { z: 0.012, y: -0.555, w: 0.05, hG: 0.05, hD: 0.05 }];
    const piv2 = tyl ? new THREE.Vector3(0, -0.44, -0.14) : new THREE.Vector3(0, -0.5, 0.012);
    const k2: Klucz[] = tyl
      ? [{ z: 0, y: 0.02, w: 0.052, hG: 0.055, hD: 0.07 }, { z: 0, y: -0.08, w: 0.043, hG: 0.04, hD: 0.058 }, { z: 0.005, y: -0.28, w: 0.042, hG: 0.039, hD: 0.055 }, { z: 0.01, y: -0.36, w: 0.05, hG: 0.046, hD: 0.064 }]
      : [{ z: 0, y: 0.02, w: 0.058, hG: 0.058, hD: 0.06 }, { z: 0, y: -0.08, w: 0.042, hG: 0.038, hD: 0.055 }, { z: 0, y: -0.22, w: 0.041, hG: 0.037, hD: 0.053 }, { z: 0.005, y: -0.3, w: 0.05, hG: 0.045, hD: 0.065 }];
    const piv3 = tyl ? new THREE.Vector3(0, -0.37, 0.012) : new THREE.Vector3(0, -0.32, 0.007);
    const k3: Klucz[] = [{ z: 0, y: 0.03, w: 0.05, hG: 0.046, hD: 0.064 }, { z: 0.004, y: -0.02, w: 0.052, hG: 0.048, hD: 0.066 }, { z: 0.03, y: -0.08, w: 0.042, hG: 0.04, hD: 0.045 },
      { z: 0.052, y: -0.11, w: 0.05, hG: 0.05, hD: 0.05 }, { z: 0.057, y: -0.125, w: 0.05, hG: 0.05, hD: 0.05 }];
    const g2 = new THREE.Group(); g2.position.copy(piv2); g1.add(g2); const g3 = new THREE.Group(); g3.position.copy(piv3); g2.add(g3);
    const wysP = tyl ? 0.62 : 0.66; // granica podpalania (maść z czarnymi kończynami: od nadgarstka / stawu skokowego w dół)
    const kn = kolorNogi(wysP, biala, wysBiel), yA = (grupa: THREE.Vector3, p: THREE.Vector3) => grupa.y + p.y;
    const L1 = new Loft(k1), L2 = new Loft(k2), L3 = new Loft(k3), b2 = new THREE.Vector3(0, y0 + piv2.y, 0), b3 = new THREE.Vector3(0, y0 + piv2.y + piv3.y, 0);
    zb.dodaj(g1, mSiersc, L1.siatka({ nV: seg(26), nU: seg(32), kolor: (t, th, p) => kn(t, th, p, y0 + p.y), zaslepki: true }));
    zb.dodaj(g2, mSiersc, L2.siatka({ nV: seg(18), nU: seg(28), kolor: (t, th, p) => kn(t, th, p, yA(b2, p)), zaslepki: true }));
    zb.dodaj(g3, mSiersc, L3.siatka({ nV: seg(12), nU: seg(28), kolor: (t, th, p) => kn(t, th, p, yA(b3, p)), zaslepki: true }));
    const kp = kopyto(biala); kp.translate(0, -0.125 - 0.045, 0.061); zb.dodaj(g3, mKopyto, kp);
    // owijka odblaskowa na nadpęciu (służbowa) — powłoka nad skórą
    zb.dodaj(g2, mOwijka, L2.siatka({ t0: 0.06, t1: 0.93, nV: seg(10), nU: seg(28), off: 0.011, uvWlasne: (tt, a) => [a * 3, 1 - tt] })); // srebrny pasek odblaskowy w teksturze
    nogi.push({ g1, g2, g3, tyl, strona: s, faza: tyl ? (s < 0 ? 0 : 0.5) : (s < 0 ? 0.25 : 0.75) });
  });

  // ——— OGON: nasada (kość ogonowa) + pasma włosia w osobnych grupach (opóźnienie ruchu) ———
  const ogon = new THREE.Group(); ogon.name = "ogon"; ogon.position.set(0, 1.43, Z(-0.965)); ogon.rotation.x = 0.0; cialo.add(ogon);
  const nasada = new Loft([{ z: 0.03, y: 0.03, w: 0.06, hG: 0.06, hD: 0.06 }, { z: -0.03, y: -0.05, w: 0.052, hG: 0.05, hD: 0.05 }, { z: -0.045, y: -0.17, w: 0.042, hG: 0.04, hD: 0.04 }, { z: -0.045, y: -0.3, w: 0.026, hG: 0.026, hD: 0.026 }]);
  zb.dodaj(ogon, mSiersc, nasada.siatka({ nV: seg(14), nU: seg(20), kolor: () => mix(cS, C(masc.grzywa), 0.5), zaslepki: true }));
  const pasma: { g: THREE.Group; f: number }[] = [], ileP = o.ultra ? 6 : 4, dlO = 0.86 + r() * 0.12;
  for (let k = 0; k < ileP; k++) {
    const pg = new THREE.Group(); pg.position.set(0, -0.02, -0.035); ogon.add(pg); const kat0 = (k / ileP) * Math.PI * 2, rx = Math.cos(kat0) * 0.03, rz = Math.sin(kat0) * 0.025;
    for (const skr of [0, Math.PI / 2]) { // dwie skrzyżowane wstęgi = objętość pasma
      const pz: number[] = [], uv: number[] = [], ind: number[] = [], NS = seg(14);
      for (let i = 0; i < NS; i++) { const a = i / (NS - 1), y = -a * dlO, z = -0.06 - Math.sin(Math.min(1, a * 2.2) * Math.PI / 2) * 0.09 + a * 0.02, sz2 = (0.035 + 0.035 * Math.sin(Math.PI * Math.min(1, a * 1.4))) * (1 - a * 0.25);
        const ox = Math.cos(skr + kat0 * 0.3) * sz2, oz = Math.sin(skr + kat0 * 0.3) * sz2;
        pz.push(rx - ox, y, z + rz - oz, rx + ox, y, z + rz + oz); uv.push(k * 0.11, 1 - a * 0.97, k * 0.11 + 0.1, 1 - a * 0.97); }
      for (let i = 0; i < NS - 1; i++) { const a = i * 2; ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const gm = new THREE.BufferGeometry(); gm.setAttribute("position", new THREE.Float32BufferAttribute(pz, 3)); gm.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gm.setIndex(ind); gm.computeVertexNormals(); zb.dodaj(pg, mWlosie, gm);
    }
    pasma.push({ g: pg, f: k / ileP });
  }

  // ——— RZĄD: czaprak, siodło, popręg, napierśnik, strzemiona ———
  const tz = (z: number) => kloda.tDlaZ(Z(z));
  for (const s of [-1, 1]) { // czaprak — po każdej stronie osobno (napis czytelny z obu stron)
    const th0 = s > 0 ? -0.2 : Math.PI / 2, th1 = s > 0 ? Math.PI / 2 : Math.PI + 0.2;
    zb.dodaj(cialo, mCzaprak, kloda.siatka({ t0: tz(-0.36), t1: tz(0.42), th0, th1, nV: seg(30), nU: seg(26), off: 0.012,
      uvWlasne: (tt, a) => s > 0 ? [1 - tt, a] : [tt, 1 - a] }));
  }
  { // siedzisko siodła: własny loft wzdłuż grzbietu — tylny łęk wysoki, obniżenie siedziska, przedni łęk nad kłębem
    const gr = (z: number) => kloda.punkt(tz(z), Math.PI / 2, 0).y, kl = (z: number, w: number, hG: number, hD: number) => ({ z: Z(z), y: gr(z) + 0.012, w, hG, hD, wG: 0.8 });
    const sd = new Loft([kl(-0.25, 0.03, 0.02, 0.02), kl(-0.235, 0.12, 0.1, 0.03), kl(-0.2, 0.16, 0.085, 0.035), kl(-0.12, 0.175, 0.045, 0.04), kl(0.0, 0.17, 0.03, 0.04),
      kl(0.12, 0.165, 0.035, 0.045), kl(0.22, 0.14, 0.06, 0.05), kl(0.28, 0.1, 0.075, 0.05), kl(0.31, 0.04, 0.04, 0.03)]);
    zb.dodaj(cialo, mSiodlo, sd.siatka({ nV: seg(30), nU: seg(32), zaslepki: true }));
  }
  for (const s of [-1, 1]) { // tybinki
    const th0 = s > 0 ? 0.05 : Math.PI / 2 + 0.6, th1 = s > 0 ? Math.PI / 2 - 0.6 : Math.PI - 0.05;
    zb.dodaj(cialo, mSiodlo, kloda.siatka({ t0: tz(-0.08), t1: tz(0.27), th0, th1, nV: seg(14), nU: seg(12), off: 0.026 }));
    // puśliska i strzemię
    const p = kloda.punkt(tz(0.14), s > 0 ? Math.PI / 2 - 0.5 : Math.PI / 2 + 0.5, 0.035), dolY = 1.02;
    const pus = new THREE.BoxGeometry(0.008, p.y - dolY, 0.028); pus.translate(p.x + s * 0.005, (p.y + dolY) / 2, p.z); zb.dodaj(cialo, mSkora, pus);
    const st = new THREE.TorusGeometry(0.06, 0.006, seg(6), seg(18), Math.PI); st.rotateY(Math.PI / 2); st.rotateX(Math.PI); st.translate(p.x + s * 0.01, dolY, p.z); zb.dodaj(cialo, mMetal, st);
    const pod = new THREE.BoxGeometry(0.11, 0.006, 0.045); pod.translate(p.x + s * 0.01, dolY - 0.06, p.z); zb.dodaj(cialo, mMetal, pod);
  }
  zb.dodaj(cialo, mSkora, kloda.siatka({ t0: tz(0.14), t1: tz(0.2), th0: -Math.PI / 2 - 1.25, th1: -Math.PI / 2 + 1.25, nV: 3, nU: seg(30), off: 0.012 })); // popręg
  { const pkt: THREE.Vector3[] = []; // od tybinek przez łopatki na pierś (po powierzchni kłody i nasady szyi)
    for (const s of [1, -1]) { const l = [kloda.punkt(tz(0.26), s > 0 ? 0.55 : Math.PI - 0.55, 0.02), kloda.punkt(tz(0.5), s > 0 ? 0.05 : Math.PI - 0.05, 0.03), kloda.punkt(tz(0.7), s > 0 ? -0.35 : Math.PI + 0.35, 0.03)];
      const sr = szyjaL.punkt(0.05, s > 0 ? -0.55 : Math.PI + 0.55, 0.02).add(szyja.position); l.push(sr); if (s < 0) l.reverse(); if (s > 0) pkt.push(...l); else { pkt.push(szyjaL.punkt(0.02, -Math.PI / 2, 0.02).add(szyja.position), ...l); } }
    zb.dodaj(cialo, mSkora, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pkt), seg(40), 0.012, 5, false)); // napierśnik
  }
  const siodlo = new THREE.Object3D(); siodlo.name = "siodlo"; const ps = kloda.punkt(tz(0.03), Math.PI / 2, 0.03); siodlo.position.set(0, ps.y - 0.43 - 0.02, ps.z); cialo.add(siodlo);
  // wodze: od kółek wędzidła do rąk jeźdźca (przed łękiem) — siatka przeliczana co klatkę
  const rece = new THREE.Vector3(0, ps.y + 0.26, ps.z + 0.34), NW = 14, RW = 4, wodzeGeo = new THREE.BufferGeometry(), wPoz = new Float32Array(2 * NW * (RW + 1) * 3), wInd: number[] = [];
  for (let s = 0; s < 2; s++) for (let i = 0; i < NW - 1; i++) for (let j = 0; j < RW; j++) { const a = s * NW * (RW + 1) + i * (RW + 1) + j, b = a + RW + 1; wInd.push(a, b, a + 1, a + 1, b, b + 1); }
  const wNor = new Float32Array(wPoz.length); wodzeGeo.setAttribute("position", new THREE.BufferAttribute(wPoz, 3)); wodzeGeo.setAttribute("normal", new THREE.BufferAttribute(wNor, 3)); wodzeGeo.setIndex(wInd);
  const wodze = new THREE.Mesh(wodzeGeo, mSkora); wodze.name = "wodze"; wodze.frustumCulled = false; cialo.add(wodze);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), nPrz = new THREE.Vector3(), bPrz = new THREE.Vector3();
  const przeliczWodze = () => {
    leb.updateMatrix(); szyja.updateMatrix(); // łańcuch szyja → łeb w układzie kłody (bez przeliczania całego drzewa)
    for (let s = 0; s < 2; s++) { tmp.copy(pierscien[s]).applyMatrix4(leb.matrix).applyMatrix4(szyja.matrix); const kon = tmp2.copy(rece).setX((s ? 1 : -1) * 0.06);
      for (let i = 0; i < NW; i++) { const a = i / (NW - 1), p = new THREE.Vector3().lerpVectors(tmp, kon, a); p.y -= Math.sin(Math.PI * a) * 0.07; p.x *= 1 + Math.sin(Math.PI * a) * 0.6;
        const d = new THREE.Vector3().subVectors(kon, tmp).normalize(); nPrz.crossVectors(d, X).normalize(); bPrz.crossVectors(d, nPrz).normalize();
        for (let j = 0; j <= RW; j++) { const f = (j / RW) * Math.PI * 2, o3 = (s * NW * (RW + 1) + i * (RW + 1) + j) * 3, rr = 0.006;
          const nx = nPrz.x * Math.cos(f) + bPrz.x * Math.sin(f), ny = nPrz.y * Math.cos(f) + bPrz.y * Math.sin(f), nz = nPrz.z * Math.cos(f) + bPrz.z * Math.sin(f);
          wPoz[o3] = p.x + nx * rr; wPoz[o3 + 1] = p.y + ny * rr; wPoz[o3 + 2] = p.z + nz * rr; wNor[o3] = nx; wNor[o3 + 1] = ny; wNor[o3 + 2] = nz; } } }
    wodzeGeo.attributes.position.needsUpdate = true; wodzeGeo.attributes.normal.needsUpdate = true;
  };
  zb.zbuduj(true);

  // ——— RUCH ———
  let t = ((dna >>> 5) % 1000) / 100, odpoczywa = (dna & 1) ? 2 : 3, zmianaNogi = 4 + r() * 8, wR = 0;
  let celYaw = 0, celPitch = 0, yaw = 0, pitch = 0, zmianaGlowy = 1 + r() * 3, parsk = -1, zmParsk = 8 + r() * 14;
  const usz = [{ c: 0, v: 0, cz: 0, vz: 0, zm: r() * 2 }, { c: 0, v: 0, cz: 0, vz: 0, zm: r() * 2 }]; let mach = -1, zmMach = 3 + r() * 6, wPrzejscia = 0;
  const eas = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
  // L3 (2.1.19): LOD — blisko pełny ruch; dalej wodze i pasma ogona rzadziej; bardzo daleko tylko oddech, bez wodzy i włosia
  let klatka = 0, poziomLod = 0, zalegle = 0;
  const ustawLod = (odl: number) => { const p = odl > 75 ? 2 : odl > 32 ? 1 : 0; if (p === poziomLod) return; poziomLod = p; wodze.visible = p < 2; for (const q of pasma) q.g.visible = p < 2 || q.f < 0.34; };
  const aktualizuj = (dt: number, v: number, odl = 0) => {
    ustawLod(odl); klatka++;
    if (poziomLod === 2 && klatka % 4) { zalegle += dt; return; } // daleko: co 4. klatka (krok czasu skumulowany)
    dt += zalegle; zalegle = 0;
    t += dt; const ch = v > 0.05; wPrzejscia = eas(wPrzejscia, ch ? 1 : 0, 4, dt);
    // oddech
    const odd = Math.sin(t * (1.2 + temper * 0.4)) * 0.006; klodaM.scale.set(1 + odd, 1 + odd * 0.7, 1);
    // odciążanie tylnej nogi
    zmianaNogi -= dt; if (zmianaNogi <= 0) { zmianaNogi = 6 + r() * 10; odpoczywa = r() < 0.25 ? -1 : (odpoczywa === 2 ? 3 : 2); }
    wR = eas(wR, ch ? 0 : 1, 1.6, dt);
    for (const [i, n] of nogi.entries()) {
      if (ch) { const w = (t * 5.0 * Math.min(1.6, v) / (Math.PI * 2) + n.faza) % 1, faza = w * Math.PI * 2, przen = w > 0.62; // stęp: 4 takty
        n.g1.rotation.x = Math.sin(faza) * (n.tyl ? 0.28 : 0.32) * -1; n.g2.rotation.x = przen ? (n.tyl ? -1 : 1) * Math.sin((w - 0.62) / 0.38 * Math.PI) * 0.7 : 0; n.g3.rotation.x = przen ? Math.sin((w - 0.62) / 0.38 * Math.PI) * 0.6 : -Math.sin(faza) * 0.12;
        continue; }
      const odp = i === odpoczywa ? wR : 0, prz = i < 2 ? 0 : 0;
      n.g1.rotation.x = eas(n.g1.rotation.x, -0.16 * odp + prz, 5, dt); n.g2.rotation.x = eas(n.g2.rotation.x, -0.4 * odp, 5, dt); n.g3.rotation.x = eas(n.g3.rotation.x, 0.55 * odp, 5, dt);
    }
    const rs = odpoczywa < 0 || ch ? 0 : nogi[odpoczywa].strona; cialo.rotation.z = eas(cialo.rotation.z, rs * 0.022 * wR, 3, dt); cialo.position.y = eas(cialo.position.y, -0.012 * wR * Math.abs(rs), 3, dt);
    // głowa: rozglądanie się, opuszczanie, parsknięcie
    zmianaGlowy -= dt; if (zmianaGlowy <= 0) { zmianaGlowy = 2.5 + r() * 4.5; celYaw = (r() - 0.5) * 0.7; celPitch = (r() - 0.35) * 0.35 * (0.6 + temper); }
    yaw = eas(yaw, ch ? 0 : celYaw, 1.4, dt); pitch = eas(pitch, ch ? 0 : celPitch, 1.2, dt);
    szyja.rotation.y = yaw * 0.6; szyja.rotation.x = pitch * 0.6 + (ch ? Math.sin(t * 10 * Math.min(1.6, v)) * 0.04 : 0); leb.rotation.y = yaw * 0.5; leb.rotation.x = pitch * 0.5;
    zmParsk -= dt; if (zmParsk <= 0) { zmParsk = 10 + r() * 18; parsk = 0; }
    if (parsk >= 0) { parsk += dt; leb.rotation.z = Math.sin(parsk * 22) * 0.12 * Math.max(0, 1 - parsk / 0.7); szyja.rotation.z = Math.sin(parsk * 22 - 0.6) * 0.03 * Math.max(0, 1 - parsk / 0.7); if (parsk > 0.7) { parsk = -1; leb.rotation.z = 0; szyja.rotation.z = 0; } }
    // uszy: szybkie, niezależne ruchy
    for (const [k, u] of usz.entries()) { u.zm -= dt; if (u.zm <= 0) { u.zm = 0.8 + r() * 3; u.c = (r() - 0.4) * 0.9; u.cz = (r() - 0.5) * 0.5; }
      uszy[k].rotation.x = eas(uszy[k].rotation.x, 0.2 + u.c * 0.5, 9, dt); uszy[k].rotation.y = eas(uszy[k].rotation.y, (k ? -1 : 1) * u.c * 0.8, 9, dt); uszy[k].rotation.z = eas(uszy[k].rotation.z, (k ? -1 : 1) * (0.22 + u.cz * 0.3), 9, dt); }
    // ogon: spokojne kołysanie + machnięcie (pasma z opóźnieniem)
    zmMach -= dt; if (zmMach <= 0) { zmMach = 3 + r() * 7; mach = 0; } let am = 0; if (mach >= 0) { mach += dt; am = Math.sin(mach * 5.5) * Math.max(0, 1 - mach / 1.4); if (mach > 1.4) mach = -1; }
    ogon.rotation.z = Math.sin(t * 0.7) * 0.04 + am * 0.45; ogon.rotation.x = -0.05 + Math.abs(am) * 0.08;
    for (const p of pasma) { p.g.rotation.z = Math.sin(t * 0.7 - 0.5 - p.f) * 0.03 + (mach >= 0 ? Math.sin((mach - 0.08 - p.f * 0.08) * 5.5) * Math.max(0, 1 - mach / 1.4) * 0.25 : 0); p.g.rotation.x = Math.sin(t * 1.3 + p.f * 6) * 0.015; }
    void wPrzejscia;
    if (poziomLod === 0 || (poziomLod === 1 && klatka % 3 === 0)) przeliczWodze();
  };
  // dosiad jeźdźca (posadzOsobe): uda w dół i na boki (obejmują kłodę), łydki przy popręgu, miednica na siedzisku siodła
  const siadKon = SIAD_KON(ps.y + 0.1);
  const dosiad = (korzen?: THREE.Object3D) => { posadzOsobe(korzen, siodlo, siadKon); };
  przeliczWodze();
  return { g, siodlo, aktualizuj, dosiad, opis: { masc: masc.nazwa, odmiana, pecinyBiale: biale.filter(Boolean).length, wysKlebu: Math.round(1.645 * sk * 100) / 100 } };
}
