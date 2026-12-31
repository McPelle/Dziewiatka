// Obiekty małej architektury i ruchome: płoty (sztachety, siatka, przęsła z klinkierowymi słupkami, panele, deski, mur),
// żywopłoty, auta (hatchback, sedan/kombi, SUV, dostawczak, ciągnik), latarnie (PRL-owski „pastorał”, LED, parkowa,
// oprawa na słupie), słupy niskiego i średniego napięcia z przewodami i przyłączami, plamy światła latarni nocą,
// wieże ciśnień, kominy, maszty, wiatraki, kapliczki i krzyże przydrożne, przystanki, place zabaw, bramki boisk obok.
import * as THREE from "three";
import { Bryly, K, type V3 } from "./bryly";
import type { Auto, Lampa, Plot, Poi, Przewod, Slup, Zywoplot } from "./plan";
import { RZ, materialBryl, type UniformyOtoczenia } from "./materialy";
import { hp } from "./los";
import type { P2 } from "./geom";

const RZ_PLOT: Record<Plot["styl"], number> = { sztachety: RZ.sztachety, siatka: RZ.siatka, przesla: RZ.przesla, panel: RZ.panel, deski: RZ.deski, poziome: RZ.poziome, mur: 0 };

/** Płot do zbieraczy: `pelne` (słupki, podmurówka, mur) i `aż` (przęsła z wycięciami). */
export function plotDoBryl(pl: Plot, pelne: Bryly, azur: Bryly) {
  const pod = pl.podmurowka ? 0.28 : 0.02, kP = K(pl.kolor), kS = K(pl.slupki ?? (pl.styl === "siatka" || pl.styl === "panel" ? pl.kolor : "#6a5a4a"));
  for (let i = 0; i < pl.p.length - 1; i++) {
    const a = pl.p[i], b = pl.p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.2) continue;
    if (pl.podmurowka) pelne.belka(a, b, 0, pod, 0.2, K("#a8a49c"));
    if (pl.styl === "mur") { pelne.belka(a, b, 0, pl.h, 0.24, kP); pelne.belka(a, b, pl.h, 0.06, 0.32, K("#8a8a84")); }
    else azur.sciana(a, b, pod, pod + pl.h, kP, [RZ_PLOT[pl.styl] + 0.5, 1, pod + pl.h, 0], true);
    const gr = pl.slupki ? 0.36 : pl.styl === "sztachety" ? 0.09 : 0.06, krok = pl.slupki ? 2.6 : 2.5, hs = pl.slupki ? pl.h + pod + 0.12 : pl.h + pod;
    const ile = Math.max(1, Math.round(l / krok));
    for (let k = 0; k <= ile; k++) { const t = k / ile, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; pelne.box(x, 0, z, gr, hs, gr, -Math.atan2(b[1] - a[1], b[0] - a[0]), kS); if (pl.slupki) pelne.box(x, hs, z, gr + 0.06, 0.06, gr + 0.06, -Math.atan2(b[1] - a[1], b[0] - a[0]), K("#7a7a74")); }
  }
}
export function zywoplotDoBryl(z: Zywoplot, B: Bryly) {
  for (let i = 0; i < z.p.length - 1; i++) {
    const a = z.p[i], b = z.p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.3));
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, h = z.h * (0.92 + hp(a[0] + k, a[1], 5) * 0.16), kk = K(z.kolor).clone().multiplyScalar(0.9 + hp(a[1], a[0] + k, 6) * 0.2);
      B.belka([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1], 0, h, z.gr, kk, [14.5, 1, 1, 0]); }
  }
}

// ——— auta ———
const SZYBA = K("#1d242b"), OPONA = K("#161616"), LAK: [number, number, number, number] = [RZ.karoseria + 0.25, 1, 1, 0];
function geoAuta(typ: number): THREE.BufferGeometry {
  const B = new Bryly(), bialy = K("#ffffff"), sw = K("#f4f0dc"), tyl = K("#a01818");
  const kola = (L: number, W: number, r: number, przod = 0) => { for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const rr = sz > 0 && przod ? przod : r; B.box(sx * (W / 2 - 0.12), 0, sz * (L / 2 - 0.75), 0.26, rr * 2, rr * 2, 0, OPONA); } };
  if (typ === 4) { // ciągnik rolniczy
    B.box(0, 0.75, 0.9, 0.9, 0.85, 2.0, 0, bialy, LAK); B.box(0, 0.75, -0.6, 1.3, 1.0, 1.4, 0, bialy, LAK); B.box(0, 1.75, -0.6, 1.2, 1.25, 1.2, 0, SZYBA); B.box(0, 3.0, -0.6, 1.35, 0.08, 1.35, 0, bialy, LAK);
    for (const sx of [-1, 1]) { B.box(sx * 0.85, 0, -0.85, 0.45, 1.55, 1.55, 0, OPONA); B.box(sx * 0.62, 0, 1.4, 0.3, 0.85, 0.85, 0, OPONA); }
    B.box(0.3, 1.6, 1.4, 0.1, 0.9, 0.1, 0, K("#333")); return B.geometria();
  }
  const [L, W, h0, h1, h2, c0, c1] = typ === 0 ? [3.95, 1.74, 0.3, 0.92, 1.45, -1.75, 0.55] : typ === 1 ? [4.6, 1.78, 0.3, 0.92, 1.44, -1.45, 0.85] : typ === 2 ? [4.5, 1.86, 0.38, 1.1, 1.68, -1.95, 0.75] : [5.1, 1.95, 0.35, 2.15, 2.2, -2.55, 1.6];
  kola(L, W, 0.32);
  B.box(0, h0, 0, W, h1 - h0, L, 0, bialy, LAK);
  if (typ === 3) { B.box(0, h0 + 0.85, L / 2 - 0.42, W - 0.05, 0.75, 0.04, 0, SZYBA); B.box(0, h1, 0, W, 0.06, L, 0, bialy, LAK); }
  else { // kabina: szyby + dach
    const y1 = h1, y2 = h2, zf = c1, zb = c0, w = W / 2 - 0.08, wt = w - 0.1;
    const P = (x: number, y: number, z: number): V3 => [x, y, z];
    B.quad(P(-w, y1, zf), P(w, y1, zf), P(wt, y2, zf - 0.55), P(-wt, y2, zf - 0.55), SZYBA);
    B.quad(P(w, y1, zb), P(-w, y1, zb), P(-wt, y2, zb + 0.3), P(wt, y2, zb + 0.3), SZYBA);
    for (const s of [-1, 1]) B.quad(P(s * w, y1, zb), P(s * w, y1, zf), P(s * wt, y2, zf - 0.55), P(s * wt, y2, zb + 0.3), SZYBA, [0, 1, 1, 0], [s, 0.15, 0]);
    B.quad(P(-wt, y2, zb + 0.3), P(wt, y2, zb + 0.3), P(wt, y2, zf - 0.55), P(-wt, y2, zf - 0.55), bialy, LAK, [0, 1, 0]);
  }
  for (const sx of [-1, 1]) { B.box(sx * (W / 2 - 0.3), h1 - 0.32, L / 2, 0.36, 0.16, 0.04, 0, sw); B.box(sx * (W / 2 - 0.25), h1 - 0.3, -L / 2, 0.3, 0.14, 0.04, 0, tyl); }
  return B.geometria();
}
export function zbudujAuta(auta: Auto[], u: UniformyOtoczenia): THREE.Object3D[] {
  const wyn: THREE.Object3D[] = [], mat = materialBryl(u), m = new THREE.Matrix4(), q = new THREE.Quaternion(), osY = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  for (let t = 0; t <= 4; t++) {
    const l = auta.filter((a) => a.typ === t); if (!l.length) continue;
    const im = new THREE.InstancedMesh(geoAuta(t), mat, l.length);
    l.forEach((a, i) => { q.setFromAxisAngle(osY, a.rot); im.setMatrixAt(i, m.compose(v.set(a.x, 0, a.z), q, s)); im.setColorAt(i, K(t === 3 && hp(a.x, a.z, 3) < 0.6 ? "#f0f0ee" : a.kolor)); });
    im.computeBoundingSphere(); im.name = "auta"; wyn.push(im);
  }
  return wyn;
}

// ——— latarnie, słupy, przewody ———
function geoLatarni(typ: Lampa["typ"]): THREE.BufferGeometry {
  const B = new Bryly(), sod: [number, number, number, number] = [RZ.latarniaSod + 0.25, 1, 1, 0], led: [number, number, number, number] = [RZ.latarniaLed + 0.25, 1, 1, 0];
  if (typ === "pastoral") { const k = K("#a8a69e"); B.walec(0, 0, 0, 0.14, 0.09, 8.6, 6, k); B.box(0, 8.45, 0.75, 0.1, 0.1, 1.6, 0, k); B.box(0, 8.25, 1.55, 0.1, 0.32, 0.1, 0, k); B.box(0, 8.0, 1.75, 0.36, 0.22, 0.7, 0, K("#c9c6bc"), sod); }
  else if (typ === "led") { const k = K("#6a6e72"); B.walec(0, 0, 0, 0.09, 0.06, 7.6, 6, k); B.box(0, 7.55, 0.5, 0.08, 0.08, 1.1, 0, k); B.box(0, 7.45, 1.15, 0.3, 0.1, 0.62, 0, K("#5a5e62"), led); }
  else if (typ === "park") { const k = K("#2e3236"); B.walec(0, 0, 0, 0.07, 0.06, 3.6, 6, k); B.walec(0, 3.6, 0, 0.22, 0.25, 0.5, 8, K("#d8d8d0"), true); B.box(0, 3.6, 0, 0.3, 0.45, 0.3, 0, K("#ffffff"), led); }
  else { const k = K("#8a8d90"); B.box(0, 6.9, 0.55, 0.06, 0.06, 1.1, 0, k); B.box(0, 6.8, 1.15, 0.26, 0.1, 0.55, 0, K("#5a5e62"), led); }
  return B.geometria();
}
function geoSlupa(sn: boolean): THREE.BufferGeometry {
  const B = new Bryly(), beton = K("#b4b2aa"), stal = K("#6a6c6e"), izol = K("#e8e4da");
  if (sn) { B.walec(0, 0, 0, 0.2, 0.12, 12.4, 6, beton); B.box(0, 11.4, 0, 3.2, 0.14, 0.14, 0, stal); for (const dx of [-1.4, 1.4]) B.walec(dx, 11.54, 0, 0.07, 0.05, 0.3, 6, izol); B.walec(0, 12.4, 0, 0.07, 0.05, 0.3, 6, izol); }
  else { B.walec(0, 0, 0, 0.15, 0.09, 9.2, 6, beton); for (const y of [8.05, 7.6]) { B.box(0, y, 0, 1.4, 0.1, 0.1, 0, stal); for (const dx of [-0.55, 0.55]) B.walec(dx, y + 0.1, 0, 0.05, 0.04, 0.16, 5, izol); } }
  return B.geometria();
}
function swiatlo(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(0.45, "rgba(255,255,255,0.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.userData.maska = true; return t; // biel + alfa: maska jasności (dane), nie kolor
}
export function zbudujLampy(lampy: Lampa[], slupy: Slup[], przewody: Przewod[], ciemno: number, u: UniformyOtoczenia, lekka: boolean): THREE.Object3D[] {
  const wyn: THREE.Object3D[] = [], mat = materialBryl(u), m = new THREE.Matrix4(), q = new THREE.Quaternion(), osY = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
  for (const typ of ["pastoral", "led", "park", "slupowa"] as Lampa["typ"][]) {
    const l = lampy.filter((a) => a.typ === typ); if (!l.length) continue;
    const im = new THREE.InstancedMesh(geoLatarni(typ), mat, l.length); l.forEach((a, i) => { q.setFromAxisAngle(osY, a.rot); im.setMatrixAt(i, m.compose(v.set(a.x, 0, a.z), q, s1)); });
    im.computeBoundingSphere(); im.name = "latarnie"; wyn.push(im);
  }
  for (const sn of [false, true]) {
    const l = slupy.filter((a) => a.sn === sn); if (!l.length) continue;
    const im = new THREE.InstancedMesh(geoSlupa(sn), mat, l.length); l.forEach((a, i) => { q.setFromAxisAngle(osY, a.rot); im.setMatrixAt(i, m.compose(v.set(a.x, 0, a.z), q, s1)); });
    im.computeBoundingSphere(); im.name = "slupy"; wyn.push(im);
  }
  if (przewody.length) {
    const pos: number[] = [], N = lekka ? 4 : 8;
    for (const p of przewody) for (let i = 0; i < N; i++) for (const t of [i / N, (i + 1) / N]) pos.push(p.a[0] + (p.b[0] - p.a[0]) * t, p.a[1] + (p.b[1] - p.a[1]) * t - 4 * p.zwis * t * (1 - t), p.a[2] + (p.b[2] - p.a[2]) * t);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere();
    const ls = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2c2e, transparent: true, opacity: 0.85 })); ls.name = "przewody"; wyn.push(ls);
  }
  if (lampy.length && typeof document !== "undefined") { // plamy światła na jezdni (w dzień ukryte; zwiedzanie/pora.ts zapala je razem z porą)
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
    const mt = new THREE.MeshBasicMaterial({ map: swiatlo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1, 0.8, 0.55).multiplyScalar(0.55 * ciemno), polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -16 });
    const im = new THREE.InstancedMesh(g, mt, lampy.length);
    lampy.forEach((a, i) => { const r = a.typ === "park" ? 7 : 15, d = a.typ === "pastoral" ? 1.75 : a.typ === "park" ? 0 : 1.15; im.setMatrixAt(i, m.compose(v.set(a.x + Math.sin(a.rot) * d, 0.02, a.z + Math.cos(a.rot) * d), q.identity(), new THREE.Vector3(r, 1, r))); });
    im.renderOrder = -1; im.name = "plamy-swiatla"; im.visible = ciemno > 0.2; wyn.push(im);
  }
  return wyn;
}

// ——— POI ———
export function poiDoBryl(t: Poi, B: Bryly) {
  const { x, z, h } = t;
  if (t.k === 0) { const k = K(["#d8d4cc", "#c9b8a0", "#a8563e", "#e8e4da"][Math.floor(h * 4)]); B.walec(x, 0, z, 2.4, 2.0, 22, 10, k); B.walec(x, 22, z, 2.0, 5.6, 3, 12, k, false); B.walec(x, 25, z, 5.6, 5.6, 4.5, 12, K("#e8e6e0")); B.walec(x, 29.5, z, 5.8, 0.6, 2.2, 12, K("#6a6e72")); }
  else if (t.k === 1) { const H = 30 + h * 25; B.walec(x, 0, z, 2.2, 1.2, H, 10, K(h < 0.6 ? "#9a4a36" : "#a8a8a0")); B.walec(x, H - 3, z, 1.3, 1.3, 3, 10, K(h < 0.6 ? "#3a2a22" : "#c8202a")); }
  else if (t.k === 2) { const H = 35 + h * 20; B.walec(x, 0, z, 1.8, 0.35, H, 4, K("#b8bcc0")); B.walec(x, H * 0.75, z, 0.8, 0.4, H * 0.25, 4, K("#c8302a"), false); }
  else if (t.k === 3) {
    B.walec(x, 0, z, 2.2, 1.3, 82, 10, K("#eef0f2")); B.box(x, 81, z - 1, 2.6, 2.8, 6, 0, K("#eef0f2"));
    for (let i = 0; i < 3; i++) { const a = h * 6 + (i * Math.PI * 2) / 3, dx = Math.cos(a), dy = Math.sin(a), y = 82.4, zz = z + 2.2;
      B.quad([x + dx * 1.2, y + dy * 1.2, zz], [x + dx * 40, y + dy * 40, zz], [x + dx * 38 - dy * 1.4, y + dy * 38 + dx * 1.4, zz], [x + dx * 1.2 - dy * 1.8, y + dy * 1.2 + dx * 1.8, zz], K("#f4f5f6"), [0, 1, 1, 0], [0, 0, 1]);
      B.quad([x + dx * 1.2, y + dy * 1.2, zz], [x + dx * 1.2 - dy * 1.8, y + dy * 1.2 + dx * 1.8, zz], [x + dx * 38 - dy * 1.4, y + dy * 38 + dx * 1.4, zz], [x + dx * 40, y + dy * 40, zz], K("#e4e6e8"), [0, 1, 1, 0], [0, 0, -1]); }
  }
  else if (t.k === 4) {
    if (h < 0.55) { const r = h * 10; B.box(x, 0, z, 1.3, 0.4, 1.1, r, K("#9a968c")); B.box(x, 0.4, z, 1.1, 1.9, 0.9, r, K("#f2efe6")); B.box(x + Math.sin(r) * 0.0, 1.15, z + Math.cos(r) * 0.46, 0.5, 0.7, 0.04, r, K("#3a5a8a")); B.walec(x, 2.3, z, 0.95, 0.0, 1.1, 4, K(h < 0.3 ? "#3a5a8a" : "#8a3b2a"), false); B.box(x, 3.3, z, 0.06, 0.7, 0.06, r, K("#c9a640")); B.box(x, 3.7, z, 0.36, 0.06, 0.06, r, K("#c9a640")); }
    else { const kk = K(h < 0.8 ? "#5a3a24" : "#e8e8e4"), r = h * 9; B.box(x, 0, z, 0.2, 4.4, 0.2, r, kk); B.box(x, 3.2, z, 1.7, 0.18, 0.18, r, kk); B.box(x, 0, z, 2.2, 0.06, 2.2, r, K("#7a6a5a")); for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(x + dx * 1.0, 0, z + dz * 1.0, 0.08, 0.7, 0.08, r, K("#e8e8e4")); }
  }
  else if (t.k === 5) { const r = t.rot ?? h * 6; B.box(x, 0.42, z, 1.8, 0.07, 0.45, r, K("#7a5a3a")); B.box(x, 0, z, 1.6, 0.42, 0.06, r, K("#3a3a3a")); B.box(x, 0.45, z - 0.2, 1.8, 0.45, 0.05, r, K("#7a5a3a")); }
  else if (t.k === 9) { const r = t.rot ?? h * 6, [bx, bz] = t.tyl ?? [0, 1], wx = x + bx * 0.7, wz = z + bz * 0.7; B.box(wx, 0, wz, 3.2, 2.4, 0.06, r, K("#3a5f7a")); B.box(x, 2.4, z, 3.5, 0.1, 1.6, r, K("#5a6a74")); B.box(x + bx * 0.35, 0, z + bz * 0.35, 2.4, 0.45, 0.4, r, K("#7a5a3a")); for (const s of [-1, 1]) B.box(x + Math.cos(r) * s * 1.7, 0, z - Math.sin(r) * s * 1.7, 0.06, 2.4, 1.5, r, K("#5a6a74")); }
  else if (t.k === 10) { const kol = ["#d83a2a", "#2a6ad8", "#f2c230", "#3aa84a"]; B.box(x - 2, 0, z, 0.1, 2.2, 0.1, 0, K(kol[0])); B.box(x + 1, 0, z, 0.1, 2.2, 0.1, 0, K(kol[0])); B.box(x - 0.5, 2.2, z, 3.2, 0.1, 0.1, 0, K(kol[0])); B.box(x + 3, 0, z + 2, 0.8, 1.6, 0.8, 0, K(kol[2])); B.box(x + 3, 0.6, z + 3.2, 0.6, 0.06, 2.2, 0.35, K(kol[1])); B.box(x - 2, 0, z + 3, 2.4, 0.25, 2.4, 0, K("#d8c890")); }
}

/** Mała bramka boiska obok (słupki i poprzeczka). */
export function bramkaDoBryl(B: Bryly, a: P2, b: P2, wys: number) { const k = K("#f2f2f2"); B.box(a[0], 0, a[1], 0.1, wys, 0.1, 0, k); B.box(b[0], 0, b[1], 0.1, wys, 0.1, 0, k); B.belka(a, b, wys - 0.1, 0.1, 0.1, k); }
