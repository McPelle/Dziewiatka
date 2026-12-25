// PRAWDZIWE otoczenie stadionu z OpenStreetMap (dane ODbL, © autorzy OpenStreetMap) — dekodowane w otoczenieDane.ts.
// Budynki: obrysy wytłaczane do wysokości (OSM height/levels albo typowa dla typu), elewacje z atlasu Blendera (blok, dom,
// cegła, blacha) w JEDNEJ scalonej siatce, dachy dwu-/czterospadowe na prostokątnych domach, stodołach, kościołach i remizach,
// płaskie na blokach i halach; wieże kościołów i remiz (modele z Blendera, instancje). Teren: użytki (pola, łąki, osiedla,
// cmentarze, parki), lasy (wypełnione drzewami z atlasu impostorów), wody, drogi jako pasy z liniami, tory, parkingi z autami,
// boiska obok (orliki z piłkochwytami i oświetleniem, korty, boiska do kosza), ogrodzenia, wieże ciśnień, kominy, kapliczki,
// latarnie. Tanio: ok. 15–20 wywołań rysowania; warstwy płaskie bez zapisu głębi (bez migotania), instancje dla powtórzeń.
import * as THREE from "three";
import type { OtoczenieOsm, P2 } from "./otoczenieDane";
import { geoImpostora, instancjeDetalu, kafleGatunku, materialDrzewa, WYS_DRZEWA, type Detal } from "./zasobyBlender";
import { FASADY_TEX } from "./zasoby/fasady";

export interface StrefaStadionu { hx: number; hz: number }
export interface OpcjeOsm { noc: boolean; snieg: boolean; lekka: boolean; deszcz?: boolean; wies: boolean }

const R = 300;
const hash = (a: number, b: number, z = 0) => { let h = Math.imul(Math.round(a * 7) * 73856093 ^ Math.round(b * 7) * 19349663 ^ z, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const C = (h: number | string) => new THREE.Color(h);
function poleW(p: P2[]) { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length]; a += x1 * z2 - x2 * z1; } return a / 2; }
function wSrodku(x: number, z: number, p: P2[]) { let w = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) w = !w; } return w; }
/** Prostokąt opisany o najmniejszym polu (wzdłuż jednej z krawędzi): środek, oś, długość, szerokość. */
function obb(p: P2[]) {
  let best = { pole: Infinity, cx: 0, cz: 0, ux: 1, uz: 0, L: 0, W: 0 };
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; const l = Math.hypot(bx - ax, bz - az); if (l < 0.5) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of p) { const u = x * ux + z * uz, v = -x * uz + z * ux; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const pole = (u1 - u0) * (v1 - v0);
    if (pole < best.pole) { const uc = (u0 + u1) / 2, vc = (v0 + v1) / 2; best = { pole, cx: uc * ux - vc * uz, cz: uc * uz + vc * ux, ux, uz, L: u1 - u0, W: v1 - v0 }; }
  }
  if (best.L < best.W) best = { ...best, ux: -best.uz, uz: best.ux, L: best.W, W: best.L };
  return best;
}

/** Zbieracz płaskich warstw terenu (normalna w górę, kolory wierzchołków, UV w metrach). */
class Plaska {
  p: number[] = []; c: number[] = [];
  tri(a: P2, b: P2, d: P2, y: number, k: THREE.Color) { if ((b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) < 0) [b, d] = [d, b]; this.p.push(a[0], y, a[1], b[0], y, b[1], d[0], y, d[1]); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); }
  wielokat(p: P2[], y: number, k: THREE.Color) {
    if (p.length < 3) return;
    const v = p.map(([x, z]) => new THREE.Vector2(x, z));
    let tr: number[][]; try { tr = THREE.ShapeUtils.triangulateShape(v, []); } catch { return; }
    for (const [a, b, d] of tr) this.tri(p[a], p[b], p[d], y, k);
  }
  /** pas wzdłuż łamanej (droga, rzeka, tor), połączenia z ucięciem ostrych kątów */
  pas(p: P2[], w: number, y: number, k: THREE.Color) {
    const h = w / 2;
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.05) continue;
      const nx = (-(bz - az) / l) * h, nz = ((bx - ax) / l) * h, ex = ((bx - ax) / l) * h * 0.5, ez = ((bz - az) / l) * h * 0.5; // lekkie wydłużenie zakrywa szczeliny na zakrętach
      const a0: P2 = [ax - ex + nx, az - ez + nz], a1: P2 = [ax - ex - nx, az - ez - nz], b0: P2 = [bx + ex + nx, bz + ez + nz], b1: P2 = [bx + ex - nx, bz + ez - nz];
      this.tri(a0, a1, b1, y, k); this.tri(a0, b1, b0, y, k);
    }
  }
  get pusta() { return this.p.length === 0; }
  siatka(mat: THREE.Material, kolejnosc: number): THREE.Mesh {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { nor[i * 3 + 1] = 1; uv[i * 2] = this.p[i * 3] / 9; uv[i * 2 + 1] = this.p[i * 3 + 2] / 9; }
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.renderOrder = kolejnosc; m.receiveShadow = true; return m;
  }
}
/** Odcina części łamanej leżące w prostokącie stadionu (|x|<hx i |z|<hz). */
function pozaStrefa(p: P2[], s: StrefaStadionu): P2[][] {
  const wyn: P2[][] = []; let cur: P2[] = [];
  const wew = (x: number, z: number) => Math.abs(x) < s.hx && Math.abs(z) < s.hz;
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1];
    // przedział t odcinka wewnątrz prostokąta (Liang–Barsky)
    let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; let pusty = false;
    for (const [pp, q] of [[-dx, ax + s.hx], [dx, s.hx - ax], [-dz, az + s.hz], [dz, s.hz - az]] as [number, number][]) {
      if (pp === 0) { if (q < 0) pusty = true; } else { const t = q / pp; if (pp < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
    }
    if (pusty || t0 >= t1) { if (!cur.length) cur.push(p[i]); cur.push(p[i + 1]); continue; }
    if (t0 > 0) { if (!cur.length) cur.push(p[i]); cur.push([ax + dx * t0, az + dz * t0]); }
    if (cur.length >= 2) wyn.push(cur);
    cur = [];
    if (t1 < 1) cur.push([ax + dx * t1, az + dz * t1], p[i + 1]);
  }
  if (cur.length >= 2) wyn.push(cur);
  return wyn.filter((c) => c.length >= 2 && !c.every(([x, z]) => wew(x, z)));
}

let _atlas: THREE.Texture | null = null;
let _szum: THREE.Texture | null = null;
/** Delikatna faktura gruntu (szum), powtarzana — żeby pola i łąki nie były płaskimi plamami koloru. */
function teksturaSzumu(): THREE.Texture {
  if (_szum) return _szum;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; const img = g.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const v = 205 + Math.floor(hash(i % 128, Math.floor(i / 128), 9) * 50); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); g.globalAlpha = 0.25; g.fillStyle = "#808080"; for (let y = 0; y < 128; y += 8) g.fillRect(0, y, 128, 2); // bruzdy / pasy koszenia
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; _szum = t; return t;
}
const U_NOC = { value: 0 };
/** Materiał budynków: kolor wierzchołka × moduł elewacji z atlasu (aKaf; −1 = bez tekstury), okna świecą nocą. */
function materialBudynkow(noc: boolean): THREE.MeshLambertMaterial {
  if (!_atlas) { _atlas = new THREE.TextureLoader().load(FASADY_TEX); _atlas.colorSpace = THREE.SRGBColorSpace; _atlas.anisotropy = 4; }
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAtlas = { value: _atlas }; sh.uniforms.uNoc = U_NOC;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aKaf; attribute vec2 aUv; varying float vKaf; varying vec2 vUvF;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvKaf = aKaf; vUvF = aUv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uAtlas; uniform float uNoc; varying float vKaf; varying vec2 vUvF;")
      .replace("#include <map_fragment>", `float okno = 0.0;
if (vKaf > -0.5) {
  vec2 t = fract(vUvF); vec2 o = vec2(mod(vKaf, 2.0), 1.0 - floor(vKaf / 2.0)) * 0.5;
  vec4 tx = textureGrad(uAtlas, o + (t * 0.96 + 0.02) * 0.5, dFdx(vUvF) * 0.48, dFdy(vUvF) * 0.48);
  diffuseColor.rgb *= tx.rgb * 1.08; okno = step(tx.a, 0.75);
}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
vec2 ko = floor(vUvF); float los = fract(sin(dot(ko, vec2(12.9898, 78.233)) + vKaf * 3.1) * 43758.5453);
totalEmissiveRadiance += uNoc * okno * step(0.5, los) * mix(vec3(1.0, 0.8, 0.45), vec3(0.75, 0.85, 1.0), step(0.85, los)) * 0.9;`);
  };
  m.customProgramCacheKey = () => "budynki-osm";
  U_NOC.value = noc ? 1 : 0;
  return m;
}

// ——— palety ———
const PAL = {
  dom: ["#f1ece0", "#e8dcc0", "#f3e3c3", "#e9d0b8", "#dfe4d8", "#f5f1e8", "#e6d8c8", "#d9d2c4", "#efe2a8", "#dcc9b0"],
  blok: ["#e8e2d2", "#d5d9dc", "#e6d6b8", "#c9d4c0", "#d8c6c0", "#bfc9d6", "#efe6c8", "#d9e2e6", "#e3cdb5"],
  hala: ["#c9cdd2", "#aab4bf", "#d4d4cc", "#9fb0a0", "#c8c0b0", "#7f97b5"],
  dachowka: ["#8a3b2a", "#6b2e22", "#7a4a2a", "#4a4d52", "#3d3f44", "#9a4a32", "#5a3a2e", "#6a6e72"],
  plaski: ["#6f7174", "#5e6164", "#7c7a76", "#55585c"],
  publ: ["#efe6cf", "#e9dcc4", "#f2efe6", "#dfd2b8"],
  kamienica: ["#d9b98a", "#cfa77a", "#e5d2a8", "#b9a48a", "#d8c4a0", "#c4b49c"],
};
const wybierz = <T,>(a: T[], h: number) => a[Math.floor(h * a.length) % a.length];
// moduł elewacji: [kafel atlasu, szerokość modułu (m), wysokość modułu (m)]
const MODUL: Record<number, [number, number, number]> = { 0: [0, 3.2, 3], 1: [1, 4, 3], 2: [2, 2, 2], 3: [3, 4, 4] };

interface Bud { p: P2[]; typ: number; h: number; dach: "plaski" | "dwu" | "cztero" | "brak"; kSc: THREE.Color; kDach: THREE.Color; modul: number; hDach: number }

/** Buduje prawdziwe otoczenie z danych OSM. `strefa` — prostokąt stadionu (bez zabudowy z OSM). */
export function zbudujOtoczenieOsm(d: OtoczenieOsm, strefa: StrefaStadionu, o: OpcjeOsm, ziarno: number): THREE.Group {
  const grupa = new THREE.Group(); grupa.name = "otoczenie-osm";
  const sn = o.snieg, lek = o.lekka;
  const wStrefie = (x: number, z: number, m = 0) => Math.abs(x) < strefa.hx + m && Math.abs(z) < strefa.hz + m;
  const dotykaStrefy = (p: P2[]) => p.some(([x, z]) => wStrefie(x, z)) || wStrefie(p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length, 2);
  const szum = teksturaSzumu();
  const matPlaski = (kol: number) => new THREE.MeshLambertMaterial({ vertexColors: true, map: szum, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -kol, polygonOffsetUnits: -kol * 2 });
  // ——— podłoże (zastępuje zieloną płaszczyznę stadionu) ———
  { const g = new THREE.PlaneGeometry(2 * R, 2 * R); g.rotateX(-Math.PI / 2); const uv = g.getAttribute("uv") as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 60, uv.getY(i) * 60);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: sn ? 0xe8eef2 : o.wies ? 0x5d7f3a : 0x557a3a, map: szum, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3 }) /* pod murawą stadionu (odsunięta 1) — jak grunt otoczenia */); m.position.y = -0.03; m.receiveShadow = true; m.renderOrder = -6; grupa.add(m); }
  // ——— użytki i lasy (podszyt) ———
  const KOL_UZ = sn ? ["#eef2f5", "#e9eef2", "#dfe4e8", "#d8dde0", "#e6ebee", "#e8edf0", "#e4e9ec", "#e9eef1", "#e2e7ea", "#dfe3e5", "#e3e8eb", "#e6ebee", "#e9e6df"]
    : ["", "#6c9a45", "#7d8c6a", "#8b8b84", "#4f6b45", "#5f8a45", "#6f8f4a", "#4f8a3f", "#6b7a45", "#8a7f6a", "#7c8f68", "#5f8f4a", "#d8c890"];
  const POLA = sn ? ["#f0f3f6", "#e6ebef"] : ["#c9b36a", "#d8c47a", "#6f8f3a", "#5d7f35", "#7a5f3e", "#e0d050", "#8aa04a", "#9c8a5a", "#b5a35a"];
  const uz = new Plaska();
  for (const u of d.uzytki) { const h = hash(u.p[0][0], u.p[0][1], ziarno); uz.wielokat(u.p, 0, C(u.k === 0 ? wybierz(POLA, h) : KOL_UZ[u.k] || "#6c9a45").offsetHSL(0, 0, (h - 0.5) * 0.04)); }
  for (const l of d.lasy) uz.wielokat(l.p, 0, C(sn ? "#dfe6e2" : l.k === 1 ? "#34502c" : "#3b5a30"));
  if (!uz.pusta) grupa.add(uz.siatka(matPlaski(1), -5));
  // ——— wody ———
  const woda = new Plaska(), kWoda = C(sn ? "#c9d8e2" : "#3d6f8f");
  for (const w of d.wody) woda.wielokat(w.p, 0, kWoda);
  for (const c of d.cieki) woda.pas(c.p, c.k === 0 ? 12 : c.k === 1 ? 3.5 : 1.6, 0, kWoda);
  if (!woda.pusta) { const m = woda.siatka(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: sn ? 0.6 : 0.12, metalness: 0.15, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), -4); grupa.add(m); }
  // ——— drogi, tory, parkingi ———
  const dr = new Plaska(), lin = new Plaska();
  const asf = C(sn ? "#b9bec4" : "#47494d"), asfJ = C(sn ? "#c8ccd0" : "#56585c"), grunt = C(sn ? "#e2e2dc" : "#8a7559"), chodnik = C(sn ? "#eceff1" : "#aaa69e"), sciezka = C(sn ? "#eef1f3" : "#9a8a6a");
  const SZER = [11, 8, 6, 4.5, 3.4, 6, 2];
  const drogiPoza: { k: number; p: P2[] }[] = [];
  for (const r of d.drogi) for (const p of pozaStrefa(r.p, strefa)) {
    const k = r.k; drogiPoza.push({ k, p });
    dr.pas(p, SZER[k] ?? 4, 0, k <= 1 ? asf : k <= 3 ? asfJ : k === 4 ? grunt : k === 5 ? chodnik : sciezka);
    if (k <= 1 && !sn) { // przerywana linia środkowa
      for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az);
        for (let s = 2; s < l - 3; s += 9) lin.pas([[ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l], [ax + ((bx - ax) * (s + 4)) / l, az + ((bz - az) * (s + 4)) / l]], 0.15, 0, C("#e8e8e0")); }
    }
  }
  for (const pk of d.parkingi) if (!dotykaStrefy(pk.p)) dr.wielokat(pk.p, 0, asfJ);
  const tluczen = C(sn ? "#d8dadc" : "#7d7468"), szyna = C("#8d9094");
  for (const t of d.tory) for (const p of pozaStrefa(t.p, strefa)) { dr.pas(p, 4.2, 0, tluczen); lin.pas(p.map(([x, z]) => [x, z] as P2), 0.12, 0, szyna); }
  if (!dr.pusta) grupa.add(dr.siatka(matPlaski(3), -3));
  if (!lin.pusta) grupa.add(lin.siatka(matPlaski(4), -2));
  // ——— budynki ———
  const budynki: Bud[] = [];
  const wieze: { det: Detal; m: THREE.Matrix4; k: THREE.Color }[] = [];
  for (const b of d.budynki) {
    if (b.typ === 9 || b.p.length < 3 || dotykaStrefy(b.p)) continue;
    let p = b.p; if (poleW(p) < 0) p = p.slice().reverse();
    const A = poleW(p), bx = obb(p), h0 = hash(p[0][0], p[0][1], ziarno), h1 = hash(p[0][1], p[0][0], 7);
    const prost = A / Math.max(1, bx.L * bx.W) > 0.82 && p.length <= 8;
    let typ = b.typ, h = b.h;
    if (!h) h = typ === 1 ? (bx.L > 55 && h1 < 0.35 ? 33 : h1 < 0.25 ? 12.5 : 15.5) : typ === 0 ? (A > 140 ? 6.2 : 3.4 + h1 * 2.8) : typ === 2 ? 13 : typ === 3 ? 6 + h1 * 4 : typ === 4 ? 2.6 : typ === 5 ? 9.5 + h1 * 4 : typ === 6 ? 5 : typ === 7 ? 12 + h1 * 6 : typ === 8 ? 7 : 6;
    if (typ === 0 && h > 11) typ = 7;
    const dwuspad = (typ === 0 || typ === 6 || typ === 8 || typ === 2 || (typ === 7 && A < 300)) && prost && bx.W < 24;
    const dach: Bud["dach"] = dwuspad ? (typ === 0 && h1 < 0.45 ? "cztero" : "dwu") : typ === 4 && h1 < 0.3 ? "brak" : "plaski";
    const nach = typ === 2 ? 0.95 : typ === 6 ? 0.55 : 0.7 + h0 * 0.25; // tangens kąta połaci
    const hDach = dwuspad ? Math.min(bx.W * 0.5 * nach, 9) : 0;
    const kScStr = typ === 0 ? wybierz(PAL.dom, h0) : typ === 1 ? wybierz(PAL.blok, h0) : typ === 3 ? wybierz(PAL.hala, h0) : typ === 5 ? wybierz(PAL.publ, h0) : typ === 7 ? wybierz(PAL.kamienica, h0)
      : typ === 2 ? (h0 < 0.5 ? "#ffffff" : "#f4f0e6") : typ === 6 ? (h0 < 0.5 ? "#ffffff" : "#b08a64") : typ === 8 ? (h0 < 0.5 ? "#ffffff" : "#efe2c8") : typ === 4 ? wybierz(["#b9b4aa", "#9a948a", "#c8c2b6", "#8a7a6a"], h0) : "#d8d4cc";
    const modul = typ === 1 || typ === 5 ? 0 : typ === 3 || typ === 4 ? 3 : typ === 2 || typ === 8 ? (h0 < 0.5 ? 2 : 1) : typ === 6 ? (h0 < 0.5 ? 2 : 3) : 1;
    const kDach = C(sn ? (dach === "plaski" ? "#e4e8ea" : "#f2f5f7") : dach === "plaski" ? wybierz(PAL.plaski, h1) : typ === 2 ? (h1 < 0.5 ? "#8a3b2a" : "#3e5a50") : typ === 6 && h1 < 0.4 ? "#7a7d80" : wybierz(PAL.dachowka, h1));
    budynki.push({ p, typ, h, dach, kSc: C(kScStr).offsetHSL(0, 0, (h1 - 0.5) * 0.05), kDach, modul, hDach });
    if (typ === 2 && A > 120) { // wieża kościoła na krótszym końcu
      const s = Math.min(1.1, Math.max(0.5, bx.W / 9)), dx = bx.ux * (bx.L / 2 - 3 * s), dz = bx.uz * (bx.L / 2 - 3 * s);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(bx.cx + dx, 0, bx.cz + dz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(bx.ux, bx.uz)), new THREE.Vector3(s, Math.max(s, (h + 14) / 28), s));
      wieze.push({ det: "wieza_kosciola", m, k: C(modul === 2 ? "#a8563e" : "#f2eee4") });
    }
    if (typ === 8) { const m = new THREE.Matrix4().compose(new THREE.Vector3(bx.cx + bx.ux * (bx.L / 2 + 1.4), 0, bx.cz + bx.uz * (bx.L / 2 + 1.4)), new THREE.Quaternion(), new THREE.Vector3(0.8, 0.9, 0.8)); wieze.push({ det: "wieza_remizy", m, k: C(modul === 2 ? "#a8563e" : "#efe2c8") }); }
  }
  if (budynki.length) grupa.add(siatkaBudynkow(budynki, o, lek));
  for (const det of ["wieza_kosciola", "wieza_remizy"] as Detal[]) { const l = wieze.filter((w) => w.det === det); const g = instancjeDetalu(det, l.map((w) => w.m), l.map((w) => w.k), !lek); if (g) grupa.add(g); }
  // ——— drzewa: punkty z OSM + wypełnienie lasów, parków, cmentarzy ———
  const drz: { x: number; z: number; igl: boolean; s: number }[] = [];
  for (const t of d.drzewa) if (!wStrefie(t.x, t.z)) drz.push({ x: t.x, z: t.z, igl: t.rodzaj === 1, s: 0.75 + hash(t.x, t.z, 3) * 0.45 });
  const LIM = lek ? 650 : 1800;
  const wypelnij = (p: P2[], krok: number, igl: number) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let x = x0 + krok / 2; x < x1; x += krok) for (let z = z0 + krok / 2; z < z1; z += krok) {
      if (drz.length >= LIM) return;
      const jx = x + (hash(x, z, 1) - 0.5) * krok * 0.8, jz = z + (hash(z, x, 2) - 0.5) * krok * 0.8;
      if (wStrefie(jx, jz, 3) || !wSrodku(jx, jz, p)) continue;
      drz.push({ x: jx, z: jz, igl: hash(jx, jz, 5) < igl, s: 0.8 + hash(jx, jz, 4) * 0.5 });
    }
  };
  const lasy = d.lasy.slice().sort((a, b) => Math.abs(poleW(a.p)) - Math.abs(poleW(b.p)));
  for (const l of lasy) wypelnij(l.p, lek ? 9 : 6.5, l.k === 1 ? 0.92 : l.k === 0 ? 0.08 : 0.5);
  for (const u of d.uzytki) if (u.k === 7 || u.k === 4 || u.k === 5) wypelnij(u.p, u.k === 5 ? 7 : 13, u.k === 4 ? 0.45 : 0.15);
  if (drz.length) {
    const geo = geoImpostora(), n = drz.length, kafel = new Float32Array(n);
    const im = new THREE.InstancedMesh(geo, materialDrzewa(o.noc, sn), n);
    const LIS = ["brzoza", "klon", "klon", "wierzba", "brzoza", "klon"], IGL = ["sosna", "swierk", "sosna"];
    const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), osY = new THREE.Vector3(0, 1, 0);
    drz.forEach((t, i) => {
      const hh = hash(t.x, t.z, 11), gat = t.igl ? IGL[Math.floor(hh * 3)] : LIS[Math.floor(hh * LIS.length)];
      const kafle = kafleGatunku(gat); kafel[i] = kafle[Math.floor(hash(t.z, t.x, 12) * kafle.length)] ?? 0;
      const h = WYS_DRZEWA[gat] * t.s; q.setFromAxisAngle(osY, hh * 6.28); mtx.compose(v.set(t.x, 0, t.z), q, sc.set(h, h, h)); im.setMatrixAt(i, mtx);
    });
    const g2 = geo.clone(); g2.setAttribute("aKafel", new THREE.InstancedBufferAttribute(kafel, 1)); im.geometry = g2; geo.dispose();
    im.computeBoundingSphere(); grupa.add(im);
  }
  // ——— boiska obok (treningowe, orliki, korty) ———
  const boiska = d.boiska.filter((b) => !wStrefie(b.x, b.z) && b.dl >= 12);
  const geoOgr = new OgrodzenieZbior(), bramki = new THREE.Group(), lampy: THREE.Matrix4[] = [];
  const stale: THREE.Mesh[] = [];
  for (const b of boiska) {
    const g = new THREE.PlaneGeometry(b.dl, b.sz); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, materialBoiska(b.k, sn)); m.position.set(b.x, 0, b.z); m.rotation.y = -b.kat; m.renderOrder = -1; m.receiveShadow = true; stale.push(m);
    const ux = Math.cos(b.kat), uz = Math.sin(b.kat), vx = -uz, vz = ux; // oś boiska w układzie x,z (kąt jak w danych: obrót od osi x)
    const naR = (u: number, v: number): P2 => [b.x + ux * u + vx * v, b.z + uz * u + vz * v];
    if (b.k <= 1 && b.dl > 25) { // bramki
      const sz = b.dl > 80 ? 7.32 : b.dl > 45 ? 5 : 3, wys = b.dl > 80 ? 2.44 : 2;
      for (const s of [-1, 1]) { const [gx, gz] = naR((s * b.dl) / 2 - s * 0.3, 0); bramki.add(malaBramka(gx, gz, Math.atan2(-uz, ux), sz, wys, s)); }
    }
    if ((b.k === 1 && b.dl < 80) || b.k === 3 || b.k === 2) { // orlik / kort: wysokie ogrodzenie z piłkochwytami za bramkami
      const hh = b.k === 1 ? 4 : 3.2, hb = b.k === 1 ? 6 : hh, m2 = 2;
      const rogi: P2[] = [naR(-b.dl / 2 - m2, -b.sz / 2 - m2), naR(b.dl / 2 + m2, -b.sz / 2 - m2), naR(b.dl / 2 + m2, b.sz / 2 + m2), naR(-b.dl / 2 - m2, b.sz / 2 + m2)];
      geoOgr.siatka([rogi[0], rogi[1]], hh); geoOgr.siatka([rogi[2], rogi[3]], hh); geoOgr.siatka([rogi[1], rogi[2]], hb); geoOgr.siatka([rogi[3], rogi[0]], hb);
      if (b.k === 1) for (const s of [-1, 1]) for (const t of [-0.35, 0, 0.35]) { const [lx, lz] = naR(t * b.dl, s * (b.sz / 2 + m2 + 0.6)); lampy.push(new THREE.Matrix4().compose(new THREE.Vector3(lx, 0, lz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-s * vx, -s * vz) + Math.PI), new THREE.Vector3(1, 1, 1))); }
    }
  }
  for (const s of stale) grupa.add(s);
  if (bramki.children.length) grupa.add(bramki);
  // ——— ogrodzenia z OSM ———
  const murGeo: number[] = [], murKol: number[] = [];
  for (const og of d.ogrodzenia) for (const p of pozaStrefa(og.p, strefa)) {
    const rodzaj = og.k >> 2, typ = og.k & 3;
    if (rodzaj === 0) { if (typ === 2) murek(murGeo, murKol, p, 2.0, 0.2, C(sn ? "#dcdcd8" : "#9a9a92")); else geoOgr.siatka(p, typ === 3 ? 1.4 : 1.9, typ === 3); }
    else murek(murGeo, murKol, p, rodzaj === 2 ? 1.5 : 2.1, rodzaj === 2 ? 0.9 : 0.35, C(rodzaj === 2 ? (sn ? "#cfd8d0" : "#3f6a35") : (sn ? "#e6e2dc" : "#a39888")));
  }
  if (murGeo.length) grupa.add(siatkaZKolorami(murGeo, murKol, !lek));
  const ogr = geoOgr.siatkaMesh(); if (ogr) grupa.add(ogr);
  // ——— POI: wieże ciśnień, kominy, maszty, wiatraki, kapliczki, ławki, latarnie, przystanki, place zabaw ———
  const inst: Partial<Record<Detal, { m: THREE.Matrix4[]; k: THREE.Color[] }>> = {};
  const dodajI = (det: Detal, x: number, z: number, rot: number, s = 1, k = C("#ffffff")) => { const e = (inst[det] ??= { m: [], k: [] }); e.m.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), new THREE.Vector3(s, s, s))); e.k.push(k); };
  const pg: number[] = [], pk: number[] = [];
  for (const pt of d.poi) {
    if (wStrefie(pt.x, pt.z)) continue;
    const h = hash(pt.x, pt.z, 21);
    if (pt.k === 0) dodajI("wieza_cisnien", pt.x, pt.z, h * 6, 0.85 + h * 0.3, C(wybierz(["#d8d4cc", "#c9b8a0", "#a8563e", "#e8e4da"], h)));
    else if (pt.k === 1) murek(pg, pk, [[pt.x - 1.2, pt.z], [pt.x + 1.2, pt.z]], 30 + h * 25, 2.4, C(h < 0.6 ? "#9a4a36" : "#a8a8a0"));
    else if (pt.k === 2) { murek(pg, pk, [[pt.x - 0.4, pt.z], [pt.x + 0.4, pt.z]], 35 + h * 20, 0.8, C("#c9ccd0")); }
    else if (pt.k === 3) { // turbina wiatrowa: wieża, gondola, trzy łopaty (statyczne)
      murek(pg, pk, [[pt.x - 1.1, pt.z], [pt.x + 1.1, pt.z]], 80, 2.2, C("#eef0f2")); murek(pg, pk, [[pt.x - 1.4, pt.z], [pt.x + 1.4, pt.z]], 3, 5, C("#eef0f2"), 79);
      for (let i = 0; i < 3; i++) { const a = h * 6 + (i * Math.PI * 2) / 3, dx = Math.cos(a), dy = Math.sin(a);
        pos3(pg, pk, [pt.x + dx * 1.5, 81 + dy * 1.5, pt.z - 2.6], [pt.x + dx * 38, 81 + dy * 38, pt.z - 2.6], [pt.x + dx * 36 - dy * 1.6, 81 + dy * 36 + dx * 1.6, pt.z - 2.6], C("#f4f5f6")); } }
    else if (pt.k === 4) dodajI("kapliczka", pt.x, pt.z, h * 6);
    else if (pt.k === 5) dodajI("lawka_park", pt.x, pt.z, h * 6);
    else if (pt.k === 8) dodajI("latarnia", pt.x, pt.z, h * 6);
    else if (pt.k === 9) murek(pg, pk, [[pt.x - 1.8, pt.z], [pt.x + 1.8, pt.z]], 2.4, 1.4, C("#5a7080"));
    else if (pt.k === 10) for (let i = 0; i < 4; i++) murek(pg, pk, [[pt.x - 3 + i * 2, pt.z], [pt.x - 2.2 + i * 2, pt.z]], 0.6 + (i % 2) * 1.6, 0.8, C(["#d83a2a", "#2a6ad8", "#f2c230", "#3aa84a"][i]));
  }
  // latarnie wzdłuż dróg (co ok. 32 m, po jednej stronie), auta zaparkowane przy ulicach osiedlowych
  let nLamp = 0, nAut = 0; const auta: { x: number; z: number; r: number }[] = [];
  for (const r of drogiPoza) {
    if (r.k > 3) continue;
    for (let i = 0; i < r.p.length - 1; i++) {
      const [ax, az] = r.p[i], [bx, bz] = r.p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 4) continue;
      const tx = (bx - ax) / l, tz = (bz - az) / l, nx = -tz, nz = tx, off = (SZER[r.k] ?? 6) / 2 + 1.2;
      for (let s = 10 + hash(ax, az, 31) * 20; s < l; s += 32) {
        const x = ax + tx * s + nx * off, z = az + tz * s + nz * off;
        if (r.k <= 2 && nLamp < (lek ? 25 : 70) && !wStrefie(x, z, 2) && Math.hypot(x, z) < 240) { dodajI("latarnia", x, z, Math.atan2(nx, nz)); nLamp++; }
        const x2 = ax + tx * (s + 12) - nx * (off - 0.3), z2 = az + tz * (s + 12) - nz * (off - 0.3);
        if (r.k === 2 && nAut < (lek ? 10 : 30) && hash(x2, z2, 33) < 0.45 && !wStrefie(x2, z2, 3)) { auta.push({ x: x2, z: z2, r: Math.atan2(tx, tz) }); nAut++; }
      }
    }
  }
  // auta na parkingach: rzędy wzdłuż dłuższego boku, zapełnienie z hasza (dzień meczowy → tłoczno)
  const LIM_AUT = lek ? 40 : 110;
  for (const p of d.parkingi) {
    if (dotykaStrefy(p.p)) continue;
    const b = obb(p.p), zap = 0.45 + hash(b.cx, b.cz, 41) * 0.5;
    for (let v = -b.W / 2 + 2.8; v <= b.W / 2 - 2.6; v += 5.6) for (let u = -b.L / 2 + 1.5; u <= b.L / 2 - 1.3; u += 2.6) {
      if (auta.length >= LIM_AUT) break;
      const x = b.cx + b.ux * u - b.uz * v, z = b.cz + b.uz * u + b.ux * v;
      if (hash(x, z, 43) > zap || !wSrodku(x, z, p.p)) continue;
      auta.push({ x, z, r: Math.atan2(b.ux, b.uz) + Math.PI / 2 + (hash(z, x, 44) < 0.5 ? Math.PI : 0) });
    }
  }
  const KOL_AUT = ["#c8102e", "#1d3f94", "#e8e8e8", "#222222", "#8a8f96", "#2f6b3a", "#c9c9c9", "#5a3a2a", "#f2f2f2", "#3a4a6a", "#9a9da0", "#e0c040"];
  for (const a of auta) dodajI("auto", a.x, a.z, a.r, 1, C(wybierz(KOL_AUT, hash(a.x, a.z, 45))));
  for (const lm of lampy) { const e = (inst.latarnia ??= { m: [], k: [] }); e.m.push(lm); e.k.push(C("#ffffff")); }
  for (const [det, e] of Object.entries(inst) as [Detal, { m: THREE.Matrix4[]; k: THREE.Color[] }][]) { const g = instancjeDetalu(det, e.m, e.k, !lek && det !== "latarnia"); if (g) grupa.add(g); }
  // proste bryły (kominy, maszty, wiatraki, przystanki, place zabaw) — jedna siatka
  if (pg.length) grupa.add(siatkaZKolorami(pg, pk, !lek));
  return grupa;
}

/** Pojedynczy trójkąt (dwustronny materiał) do zbiorczej siatki. */
function pos3(pos: number[], kol: number[], a: number[], b: number[], c: number[], k: THREE.Color) { pos.push(...a, ...b, ...c); for (let j = 0; j < 3; j++) kol.push(k.r, k.g, k.b); }
/** Murek / żywopłot / komin: prostopadłościany wzdłuż łamanej (szer. `gr`, wys. `h`, od `y0`). */
function murek(pos: number[], kol: number[], p: P2[], h: number, gr: number, k: THREE.Color, y0 = 0) {
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.005) continue;
    const nx = (-(bz - az) / l) * gr / 2, nz = ((bx - ax) / l) * gr / 2;
    const A: P2 = [ax + nx, az + nz], B: P2 = [bx + nx, bz + nz], Cc: P2 = [bx - nx, bz - nz], D: P2 = [ax - nx, az - nz];
    const q = (a: P2, b: P2, y1: number, y2: number) => { pos.push(a[0], y1, a[1], b[0], y1, b[1], b[0], y2, b[1], a[0], y1, a[1], b[0], y2, b[1], a[0], y2, a[1]); for (let j = 0; j < 6; j++) kol.push(k.r, k.g, k.b); };
    q(A, B, y0, y0 + h); q(Cc, D, y0, y0 + h); q(B, Cc, y0, y0 + h); q(D, A, y0, y0 + h);
    // wierzch
    pos.push(A[0], y0 + h, A[1], D[0], y0 + h, D[1], Cc[0], y0 + h, Cc[1], A[0], y0 + h, A[1], Cc[0], y0 + h, Cc[1], B[0], y0 + h, B[1]); for (let j = 0; j < 6; j++) kol.push(k.r, k.g, k.b);
  }
}
function siatkaZKolorami(pos: number[], kol: number[], cien: boolean): THREE.Mesh {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = cien; m.receiveShadow = cien; return m;
}

/** Ogrodzenia z siatki (jedna siatka z teksturą w romby + słupki). */
class OgrodzenieZbior {
  pos: number[] = []; uv: number[] = []; slupy: number[] = []; kol: number[] = [];
  siatka(p: P2[], h: number, drewno = false) {
    const k = C(drewno ? "#7a5a3a" : "#4f6b52");
    for (let i = 0; i < p.length - 1; i++) {
      const [ax, az] = p[i], [bx, bz] = p[i + 1], l = Math.hypot(bx - ax, bz - az); if (l < 0.1) continue;
      this.pos.push(ax, 0, az, bx, 0, bz, bx, h, bz, ax, 0, az, bx, h, bz, ax, h, az);
      this.uv.push(0, 0, l / 1.2, 0, l / 1.2, h / 1.2, 0, 0, l / 1.2, h / 1.2, 0, h / 1.2);
      for (let s = 0; s <= l; s += 3) murek(this.slupy, this.kol, [[ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l], [ax + ((bx - ax) * s) / l + 0.06, az + ((bz - az) * s) / l]], h, 0.06, k);
    }
  }
  siatkaMesh(): THREE.Group | null {
    if (!this.pos.length) return null;
    const g = new THREE.Group();
    const cv = document.createElement("canvas"); cv.width = cv.height = 32; const x = cv.getContext("2d")!; x.strokeStyle = "rgba(70,95,75,0.9)"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(0, 16); x.lineTo(16, 0); x.lineTo(32, 16); x.lineTo(16, 32); x.closePath(); x.stroke();
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); sg.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); sg.computeVertexNormals(); sg.computeBoundingSphere();
    g.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, depthWrite: false })));
    if (this.slupy.length) g.add(siatkaZKolorami(this.slupy, this.kol, false));
    return g;
  }
}

/** Mała bramka (słupki + poprzeczka + siatka) boiska treningowego / orlika. */
function malaBramka(x: number, z: number, rot: number, w: number, h: number, strona: number): THREE.Group {
  const g = new THREE.Group(); const pos: number[] = [], kol: number[] = [], k = C("#f2f2f2");
  murek(pos, kol, [[0, -w / 2], [0.001, -w / 2]], h, 0.1, k); murek(pos, kol, [[0, w / 2], [0.001, w / 2]], h, 0.1, k);
  murek(pos, kol, [[0, -w / 2], [0, w / 2]], 0.1, 0.1, k, h - 0.1);
  g.add(siatkaZKolorami(pos, kol, true));
  const siatka = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  siatka.rotation.y = Math.PI / 2; siatka.position.set(strona * 1.2, h / 2, 0); g.add(siatka);
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}

const _texBoisk = new Map<string, THREE.CanvasTexture>();
/** Nawierzchnia boiska obok: trawa / sztuczna trawa (orlik) / kosz / kort ziemny / piasek / asfalt / bieżnia — z liniami. */
function materialBoiska(k: number, snieg: boolean): THREE.MeshLambertMaterial {
  const klucz = `${k}|${snieg}`; let t = _texBoisk.get(klucz);
  if (!t) {
    const c = document.createElement("canvas"); c.width = 256; c.height = 160; const g = c.getContext("2d")!; const W = 256, H = 160;
    const tlo = ["#3f9a44", "#2fa050", "#b5473a", "#c0643a", "#dcc88f", "#7a7c80", "#b2452f"][k] ?? "#7a7c80";
    g.fillStyle = tlo; g.fillRect(0, 0, W, H);
    if (k === 0) for (let i = 0; i < 12; i++) if (i % 2) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect((i * W) / 12, 0, W / 12, H); }
    if (k === 2) { g.fillStyle = "#2f6a4a"; g.fillRect(6, 6, W - 12, H - 12); }
    g.strokeStyle = k === 1 ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.85)"; g.lineWidth = 2;
    if (k <= 1) { g.strokeRect(3, 3, W - 6, H - 6); g.beginPath(); g.moveTo(W / 2, 3); g.lineTo(W / 2, H - 3); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 18, 0, Math.PI * 2); g.stroke(); g.strokeRect(3, H / 2 - 32, 34, 64); g.strokeRect(W - 37, H / 2 - 32, 34, 64);
      if (k === 1) { g.strokeStyle = "rgba(242,194,48,0.9)"; g.strokeRect(14, 14, W - 28, H - 28); } }
    else if (k === 2) { g.strokeRect(10, 10, W - 20, H - 20); g.beginPath(); g.moveTo(W / 2, 10); g.lineTo(W / 2, H - 10); g.stroke(); for (const sx of [10, W - 10]) { g.beginPath(); g.arc(sx, H / 2, 46, -Math.PI / 2, Math.PI / 2, sx > W / 2); g.stroke(); } }
    else if (k === 3) { g.strokeRect(16, 12, W - 32, H - 24); g.strokeRect(16, 28, W - 32, H - 56); g.beginPath(); g.moveTo(W / 2, 12); g.lineTo(W / 2, H - 12); g.stroke(); g.beginPath(); g.moveTo(70, H / 2); g.lineTo(W - 70, H / 2); g.stroke(); }
    else if (k === 6) { for (let i = 0; i < 6; i++) { g.strokeRect(4 + i * 4, 4 + i * 4, W - 8 - i * 8, H - 8 - i * 8); } }
    if (snieg) { g.fillStyle = "rgba(245,248,255,0.75)"; g.fillRect(0, 0, W, H); }
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; _texBoisk.set(klucz, t);
  }
  return new THREE.MeshLambertMaterial({ map: t, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -10 });
}

/** Jedna scalona siatka wszystkich budynków: ściany z modułami elewacji (UV w modułach), dachy. */
function siatkaBudynkow(lista: Bud[], o: OpcjeOsm, lek: boolean): THREE.Mesh {
  const pos: number[] = [], nor: number[] = [], kol: number[] = [], uv: number[] = [], kaf: number[] = [];
  const v3 = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nn = new THREE.Vector3();
  const tri = (a: number[], b: number[], c: number[], k: THREE.Color, ka: number, ua: number[], ub: number[], uc: number[], chciana?: THREE.Vector3) => {
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); nn.crossVectors(e1, e2).normalize();
    if (chciana && nn.dot(chciana) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; nn.negate(); }
    pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) { nor.push(nn.x, nn.y, nn.z); kol.push(k.r, k.g, k.b); kaf.push(ka); }
    uv.push(...ua, ...ub, ...uc);
  };
  const GORA = new THREE.Vector3(0, 1, 0);
  for (const b of lista) {
    const { p, h } = b; const [kafel, mw, mh] = MODUL[b.modul];
    // ściany
    let s = 0;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, bz - az); if (l < 0.05) continue;
      v3.set(bz - az, 0, -(bx - ax)).normalize(); // na zewnątrz dla CCW (pole > 0 w układzie x,z)
      const u0 = s / mw, u1 = (s + l) / mw, vh = h / mh; s += l;
      tri([ax, 0, az], [bx, 0, bz], [bx, h, bz], b.kSc, kafel, [u0, 0], [u1, 0], [u1, vh], v3.clone());
      tri([ax, 0, az], [bx, h, bz], [ax, h, az], b.kSc, kafel, [u0, 0], [u1, vh], [u0, vh], v3.clone());
    }
    // dach
    if (b.dach === "plaski" || b.dach === "brak") {
      const v = p.map(([x, z]) => new THREE.Vector2(x, z)); let tr: number[][] = [];
      try { tr = THREE.ShapeUtils.triangulateShape(v, []); } catch { tr = []; }
      for (const [a, c, d2] of tr) tri([p[a][0], h, p[a][1]], [p[c][0], h, p[c][1]], [p[d2][0], h, p[d2][1]], b.kDach, -1, [0, 0], [0, 0], [0, 0], GORA);
      if (b.typ === 1 || b.typ === 3 || b.typ === 5) for (let i = 0; i < p.length; i++) { // attyka
        const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; v3.set(bz - az, 0, -(bx - ax)).normalize();
        tri([ax, h, az], [bx, h, bz], [bx, h + 0.6, bz], b.kSc, -1, [0, 0], [0, 0], [0, 0], v3.clone()); tri([ax, h, az], [bx, h + 0.6, bz], [ax, h + 0.6, az], b.kSc, -1, [0, 0], [0, 0], [0, 0], v3.clone());
      }
    } else {
      const bx = obb(p), L = bx.L / 2 + 0.35, W = bx.W / 2 + 0.35, hd = b.hDach; // okap 35 cm
      const P = (u: number, w: number, y: number) => [bx.cx + bx.ux * u - bx.uz * w, y, bx.cz + bx.uz * u + bx.ux * w];
      const kal = b.dach === "cztero" ? Math.max(0, L - W) : L; // kalenica
      const a0 = P(-L, -W, h), a1 = P(L, -W, h), a2 = P(L, W, h), a3 = P(-L, W, h), r0 = P(-kal, 0, h + hd), r1 = P(kal, 0, h + hd);
      const nz = new THREE.Vector3(-bx.uz, 0, bx.ux); // kierunek +w
      const up1 = nz.clone().multiplyScalar(-1).add(GORA), up2 = nz.clone().add(GORA);
      tri(a0, a1, r1, b.kDach, -1, [0, 0], [0, 0], [0, 0], up1); tri(a0, r1, r0, b.kDach, -1, [0, 0], [0, 0], [0, 0], up1);
      tri(a2, a3, r0, b.kDach, -1, [0, 0], [0, 0], [0, 0], up2); tri(a2, r0, r1, b.kDach, -1, [0, 0], [0, 0], [0, 0], up2);
      const ox = new THREE.Vector3(bx.ux, 0, bx.uz);
      if (b.dach === "cztero") { tri(a1, a2, r1, b.kDach, -1, [0, 0], [0, 0], [0, 0], ox.clone().add(GORA)); tri(a3, a0, r0, b.kDach, -1, [0, 0], [0, 0], [0, 0], ox.clone().negate().add(GORA)); }
      else { // szczyty (ściana trójkątna w kolorze elewacji)
        const g0 = P(-L + 0.35, -W + 0.35, h), g1 = P(-L + 0.35, W - 0.35, h), g2 = P(L - 0.35, -W + 0.35, h), g3 = P(L - 0.35, W - 0.35, h), s0 = P(-L + 0.35, 0, h + hd - 0.2), s1 = P(L - 0.35, 0, h + hd - 0.2);
        tri(g0, g1, s0, b.kSc, -1, [0, 0], [0, 0], [0, 0], ox.clone().negate()); tri(g2, g3, s1, b.kSc, -1, [0, 0], [0, 0], [0, 0], ox.clone());
        tri(a0, a1, a2, b.kDach, -1, [0, 0], [0, 0], [0, 0], GORA.clone().negate()); tri(a0, a2, a3, b.kDach, -1, [0, 0], [0, 0], [0, 0], GORA.clone().negate()); // podbitka
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); g.setAttribute("aUv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aKaf", new THREE.Float32BufferAttribute(kaf, 1));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, materialBudynkow(o.noc)); m.castShadow = !lek; m.receiveShadow = !lek; m.name = "budynki-osm";
  return m;
}
