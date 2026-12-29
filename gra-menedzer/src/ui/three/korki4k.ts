// Korki postaci 4K (grafika 4K, etap 5): prawdziwe kopyto buta, sznurówki z kokardą, podeszwa z rantem i kołkami oraz mapy cholewek (szwy, żeberka,
// dzianina, pikowana skóra, okluzja) — własny projekt (scripts/postac4k/korki_model.py), bez skanów i bez wzorów prawdziwych marek. Zastępuje siatki
// butów z modelu bazowego RAZ po wczytaniu (korki3d.przebudujButy), kolory i wzór dalej daje generator korków z danych gry (KolorButow).
import * as THREE from "three";
import { anizotropia4k, zarejestrujTeksture } from "../jakosc4k/tekstury3d";
import { ladujTeksture } from "../jakosc4k/ktx2";
import { profilAktywny } from "../jakosc4k/profil";
import { teksturaLogo } from "./teksturaLogo";
import { KORKI_4K, type CzescKorka } from "./zasoby/korkiDane";
import type { KolorButow } from "./korki3d";

const DL = 0.302, Z0 = -0.057, X0 = 0.2165; // długość buta, tył pięty i oś stopy w układzie modelu (jak w korki_pakuj.py)
const bin = (s: string) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const sst = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Zrodlo { geo: THREE.BufferGeometry; lustro: Int32Array }
/** Najbliższy wierzchołek po drugiej stronie dawnej siatki (prawy but bierze morfy i wagi z prawej stopy). */
function lustroSiatki(g: THREE.BufferGeometry): Int32Array {
  const P = g.getAttribute("position"), n = P.count, mapa = new Map<string, number[]>(), kl = (x: number, y: number, z: number) => `${Math.round(x / 0.012)},${Math.round(y / 0.012)},${Math.round(z / 0.012)}`, w = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) { const k = kl(P.getX(i), P.getY(i), P.getZ(i)), l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); }
  for (let i = 0; i < n; i++) { const x = -P.getX(i), y = P.getY(i), z = P.getZ(i); let b = 9, j = i;
    for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (const q of mapa.get(kl(x + a * 0.012, y + c * 0.012, z + d * 0.012)) ?? []) { const r = (P.getX(q) - x) ** 2 + (P.getY(q) - y) ** 2 + (P.getZ(q) - z) ** 2; if (r < b) { b = r; j = q; } }
    w[i] = j; }
  return w;
}
/** Oba buty z danych lewego: odbicie, wagi (stopa → palce albo z dawnej siatki), morfy sylwetki z najbliższych wierzchołków dawnej siatki. */
function para(d: CzescKorka, zr: Zrodlo, kosci: Record<string, number>, zBall: number, wagiZeZrodla: boolean): THREE.BufferGeometry {
  const n = d.n, p = new Int16Array(bin(d.p)), o = new Int8Array(bin(d.o)), i0 = new Uint16Array(bin(d.i)), nb = new Uint16Array(bin(d.b)), uv = d.u ? new Uint16Array(bin(d.u)) : null, N2 = n * 2;
  const P = new Float32Array(N2 * 3), N = new Float32Array(N2 * 3), U = uv ? new Float32Array(N2 * 2) : null, B = new Float32Array(N2 * 4), J = new Uint16Array(N2 * 4), W = new Float32Array(N2 * 4), skad = new Int32Array(N2), g = new THREE.BufferGeometry();
  const sj = zr.geo.getAttribute("skinIndex"), sw = zr.geo.getAttribute("skinWeight");
  for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const k = s * n + i, m = s ? -1 : 1, x = p[i * 3] * 1e-5, y = p[i * 3 + 1] * 1e-5, z = p[i * 3 + 2] * 1e-5;
    P[k * 3] = x * m; P[k * 3 + 1] = y; P[k * 3 + 2] = z; N[k * 3] = (o[i * 3] / 127) * m; N[k * 3 + 1] = o[i * 3 + 1] / 127; N[k * 3 + 2] = o[i * 3 + 2] / 127; if (U && uv) { U[k * 2] = uv[i * 2] / 65535; U[k * 2 + 1] = uv[i * 2 + 1] / 65535; }
    B[k * 4] = (z - Z0) / DL; B[k * 4 + 1] = (y - 0.0045) / 0.109; B[k * 4 + 2] = (x - X0) / 0.046; B[k * 4 + 3] = m; // t od pięty do noska, h od podeszwy, bok (+ zewnętrzny), stopa
    const q = s ? zr.lustro[nb[i]] : nb[i]; skad[k] = q;
    if (wagiZeZrodla) for (let c = 0; c < 4; c++) { J[k * 4 + c] = sj.getComponent(q, c); W[k * 4 + c] = sw.getComponent(q, c); }
    else { const w = sst(zBall - 0.036, zBall + 0.012, z), st = s ? "r" : "l"; J[k * 4] = kosci["foot_" + st] ?? 0; J[k * 4 + 1] = kosci["ball_" + st] ?? 0; W[k * 4] = 1 - w; W[k * 4 + 1] = w; } }
  const nt = i0.length, I = new Uint16Array(nt * 2), kol = d.kolki ?? 0; // odbicie: odwrócona kolejność; podeszwa: najpierw płyty obu butów, potem kołki
  const wpisz = (od: number, dl: number, gdzie: number, s: number) => { for (let t = 0; t < dl; t += 3) { const a = i0[od + t], b = i0[od + t + 1], c = i0[od + t + 2], v = s ? n : 0; I[gdzie + t] = a + v; I[gdzie + t + 1] = (s ? c : b) + v; I[gdzie + t + 2] = (s ? b : c) + v; } };
  if (kol) { wpisz(0, kol, 0, 0); wpisz(0, kol, kol, 1); wpisz(kol, nt - kol, kol * 2, 0); wpisz(kol, nt - kol, kol + nt, 1); g.addGroup(0, kol * 2, 0); g.addGroup(kol * 2, (nt - kol) * 2, 1); } else { wpisz(0, nt, 0, 0); wpisz(0, nt, nt, 1); }
  g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3)); if (U) g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); g.setAttribute("aBut4", new THREE.BufferAttribute(B, 4));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(J, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const mp = zr.geo.morphAttributes.position; if (mp?.length) { let zero: THREE.BufferAttribute | null = null;
    g.morphAttributes.position = mp.map((a) => { let m = 0; const w = new Float32Array(N2 * 3); for (let k = 0; k < N2; k++) for (let c = 0; c < 3; c++) { const v = a.getComponent(skad[k], c); w[k * 3 + c] = v; m = Math.max(m, Math.abs(v)); } if (m > 1e-5) return new THREE.BufferAttribute(w, 3); return zero ??= new THREE.BufferAttribute(new Float32Array(N2 * 3), 3); }); g.morphTargetsRelative = zr.geo.morphTargetsRelative; }
  g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

/** Wysokość brzegu cholewki nad podłożem w funkcji z (układ modelu); za językiem — nieskończoność (skarpeta z przodu w bucie). */
function brzeg(z: number): number { const f = ((z - Z0) / 0.142) * (KORKI_4K.brzeg.length - 1); if (f < 0) return KORKI_4K.brzeg[0]; const i = Math.floor(f), b = KORKI_4K.brzeg; return i >= b.length - 1 ? 0.1125 : b[i] + (b[i + 1] - b[i]) * (f - i); }

/** Podmiana butów w świeżo wczytanym modelu postaci 4K: cholewka, sznurówki, dzianinowy kołnierz, podeszwy; skarpeta ucięta wewnątrz buta;
 *  buty dalszych planów (StrojLod) dopasowane do nowego kopyta. Zwraca false, gdy model ma inne siatki (zostają dawne buty). */
export function podmienButy(scena: THREE.Object3D, buty: THREE.SkinnedMesh, kosci: Record<string, number>, zBall: number, rodzaje: readonly string[]): boolean {
  const cz: Record<string, THREE.SkinnedMesh> = {}, lody: THREE.BufferGeometry[] = [];
  scena.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!m.isSkinnedMesh || Array.isArray(m.material)) return; if (m.geometry.userData.scalone === "StrojLod") lody.push(m.geometry); else if ((m.geometry.userData.lod ?? 0) === 0) cz[(m.material as THREE.Material).name] = m; });
  const g0 = buty.geometry, sk = cz.Skarpety; if (g0.getAttribute("position").count !== 10184 || !sk) return false; // indeksy najbliższych wierzchołków są dla tej siatki
  const zb: Zrodlo = { geo: g0, lustro: lustroSiatki(g0) }, zs: Zrodlo = { geo: sk.geometry, lustro: lustroSiatki(sk.geometry) }, ud = g0.userData;
  const st = profilButa(g0), nowa = para(KORKI_4K.cholewka, zb, kosci, zBall, false); nowa.userData = { ...ud, korki3d: true, but4k: true }; buty.geometry = nowa; const nw = profilButa(nowa);
  if (cz.Sznurowki) { const g = para(KORKI_4K.sznurowki, zb, kosci, zBall, false); g.userData = { ...cz.Sznurowki.geometry.userData, but4k: true }; cz.Sznurowki.geometry = g; }
  if (cz.KolnierzButa) { const g = para(KORKI_4K.kolnierz, zs, kosci, zBall, true); g.userData = { ...cz.KolnierzButa.geometry.userData, but4k: true }; cz.KolnierzButa.geometry = g; }
  for (const r of rodzaje) { const d = KORKI_4K.podeszwy[r]; if (!d) continue; const m = new THREE.SkinnedMesh(para(d, zb, kosci, zBall, false), [new THREE.MeshStandardMaterial({ name: "Podeszwa" }), new THREE.MeshStandardMaterial({ name: "Kolki" })]);
    m.name = "Korki" + r; m.userData.rodzajKorkow = r; m.castShadow = false; buty.parent!.add(m); m.bind(buty.skeleton, buty.bindMatrix); if (buty.morphTargetDictionary) { m.morphTargetDictionary = { ...buty.morphTargetDictionary }; m.morphTargetInfluences = [...(buty.morphTargetInfluences ?? [])]; } }
  { // skarpeta: bez części schowanej w bucie (wystawała przez zapiętek)
    const g = sk.geometry, P = g.getAttribute("position"), ind = g.index; if (ind) { const o: number[] = [], w = (i: number) => P.getY(i) < brzeg(P.getZ(i)) - 0.006; for (let t = 0; t < ind.count; t += 3) { const a = ind.getX(t), b = ind.getX(t + 1), c = ind.getX(t + 2); if (!(w(a) && w(b) && w(c))) o.push(a, b, c); } g.setIndex(o); } }
  for (const g of lody) { const P = g.getAttribute("position") as THREE.BufferAttribute, c = g.getAttribute("_czesc"); if (!c || g.userData.but4k) continue; const W = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (Math.round(c.getX(i)) === 8) { const s = x < 0 ? -1 : 1, t = Math.max(0, Math.min(1, (z - st.z0) / (st.z1 - st.z0))), a = st.przy(t), b = nw.przy(t); x = s * (b.cx + (s * x - a.cx) * (b.pol / a.pol)); y = 0.004 + (y - 0.004) * Math.min(1.15, b.gora / a.gora); z = nw.z0 + t * (nw.z1 - nw.z0); }
      W[i * 3] = x; W[i * 3 + 1] = y; W[i * 3 + 2] = z; }
    g.setAttribute("position", new THREE.BufferAttribute(W, 3)); g.userData.but4k = true; }
  return true;
}
/** Profil buta wzdłuż stopy: środek, połowa szerokości i wysokość nad podeszwą (16 przekrojów). */
function profilButa(g: THREE.BufferGeometry) {
  const P = g.getAttribute("position"), n = P.count, K = 16; let z0 = 9, z1 = -9; for (let i = 0; i < n; i++) if (P.getX(i) > 0) { z0 = Math.min(z0, P.getZ(i)); z1 = Math.max(z1, P.getZ(i)); }
  const lo = new Array(K).fill(9), hi = new Array(K).fill(-9), go = new Array(K).fill(0.01);
  for (let i = 0; i < n; i++) { const x = P.getX(i); if (x <= 0) continue; const k = Math.min(K - 1, Math.floor(((P.getZ(i) - z0) / (z1 - z0)) * K)); lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x); go[k] = Math.max(go[k], P.getY(i) - 0.004); }
  const w = (t: number[], f: number) => { const a = Math.max(0, Math.min(K - 1.001, f * K - 0.5)), i = Math.floor(a); return t[i] + (t[Math.min(K - 1, i + 1)] - t[i]) * (a - i); };
  return { z0, z1, przy: (t: number) => { const a = w(lo, t), b = w(hi, t); return { cx: (a + b) / 2, pol: Math.max(0.004, (b - a) / 2), gora: w(go, t) }; } };
}

// ——— mapy cholewek ———
export type RodzajCholewki = "syntetyk" | "dzianina" | "skora" | "bezsznur";
interface Mapy { n: { value: THREE.Texture }; m: { value: THREE.Texture }; gotowe: { value: number }; stan: number }
const mapy = new Map<RodzajCholewki, Mapy>(); let dane: Promise<Record<string, string>> | null = null;
const pusta = (r: number, g: number, b: number) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
function ustaw(t: THREE.Texture, nazwa: string): THREE.Texture { t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = Math.min(8, anizotropia4k()); t.userData.wspolna = true; t.needsUpdate = true; zarejestrujTeksture(t, { nazwa, scena: "wspolne" }); return t; }
function mapyCholewki(r: RodzajCholewki): Mapy {
  let m = mapy.get(r); if (m) return m; const w: Mapy = { n: { value: pusta(128, 128, 255) }, m: { value: pusta(0, 0, 0) }, gotowe: { value: 0 }, stan: 0 }; mapy.set(r, w); m = w;
  dane ??= import("./zasoby/korkiMapyDane").then((x) => x.KORKI_MAPY);
  void dane.then(async (d) => { const l = async (k: string) => { const t = await new THREE.TextureLoader().loadAsync(d[`${r}-${k}`]); t.flipY = false; return ustaw(t, `but-${r}-${k}`); }; const [a, b] = await Promise.all([l("n"), l("m")]); if (w.stan < 1) { w.n.value = a; w.m.value = b; w.stan = 1; } w.gotowe.value = 1; }).catch(() => { dane = null; });
  return m;
}
/** Mapy 1024 px z pliku (KTX2 / WebP) na wysokim poziomie — przy pierwszej kompilacji materiału. */
function ulepsz(r: RodzajCholewki, renderer: THREE.WebGLRenderer | undefined): void {
  const w = mapy.get(r), p = profilAktywny().profil; if (!w || w.stan >= 2 || !renderer || (p !== "wysoki" && p !== "ultra") || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return; w.stan = 2;
  for (const k of ["n", "m"] as const) void ladujTeksture({ ktx2: `3d/tekstury/korki/but-${r}-${k}.ktx2`, zapas: `3d/tekstury/korki/but-${r}-${k}.webp` }, renderer, { srgb: false, scena: "wspolne", nazwa: `but-${r}-${k}-1k` }).then((t) => { if (!(t as THREE.CompressedTexture).isCompressedTexture) t.flipY = false; w[k].value = ustaw(t, `but-${r}-${k}-1k`); w.gotowe.value = 1; }).catch(() => { /* zostaje wersja z paczki */ });
}
/** Rodzaj cholewki pary: krój i wzór z generatora korków, reszta z koloru (ta sama para — zawsze ta sama cholewka). */
export function rodzajCholewki(k: KolorButow): RodzajCholewki {
  const w = k.wzor; if (w && (w.kroj === 2 || w.kroj === 3)) return "bezsznur"; const m = w?.material; if (m === 1) return "dzianina"; if (m === 2 || m === 3) return "skora"; if (m === 0) return "syntetyk";
  if (w?.wzor === 6 || w?.kroj === 1) return "dzianina"; let h = 7; for (const z of `${k.gorna}|${k.akcent}|${w?.znak ?? ""}`) h = Math.imul(h ^ z.charCodeAt(0), 16777619) >>> 0; return (["syntetyk", "dzianina", "skora"] as const)[h % 3];
}

const jasn = (c: THREE.Color) => c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, cache = new Map<string, THREE.Material>();
/** Materiał cholewki 4K: kolory i wzór pary z generatora, kształt (szwy, żeberka, dzianina, pikowanie) z map. */
export function materialButa4k(k: KolorButow, glslZnak: string, lekka = false): THREE.Material {
  const w = k.wzor, r = rodzajCholewki(k), klucz = `b4${lekka ? "L" : ""}|${r}|${k.gorna}|${k.akcent}|${k.podeszwa}|${w ? `${w.znak}${w.pelny ? 1 : 0}|${w.wzor}|${w.sila.toFixed(2)}|${w.kroj}|${w.kolnierz}|${w.znakKolor}|${w.drugi}|${w.zuzycie.toFixed(1)}|${w.logo ?? ""}|${w.wykonczenie ?? 0}` : "-"}`;
  const z = cache.get(klucz); if (z) return z;
  const wk = w?.wykonczenie ?? 0, mat: THREE.Material = lekka ? new THREE.MeshLambertMaterial({ color: k.gorna }) : new THREE.MeshStandardMaterial({ color: k.gorna, roughness: [0.46, 0.24, 0.3, 0.32][wk] ?? 0.4, metalness: wk === 2 ? 0.3 : 0 }), M = mapyCholewki(r), baza = new THREE.Color(k.gorna), drugi = new THREE.Color(w?.drugi ?? k.akcent), J = jasn(baza);
  const nakl = Math.abs(jasn(drugi) - J) + Math.abs(drugi.r - baza.r) * 0.4 > 0.06 ? drugi.clone() : baza.clone().lerp(new THREE.Color(J > 0.35 ? 0x101012 : 0xf0f0f2), 0.55); // nakładki zawsze czytelne na cholewce
  const wnetrze = new THREE.Color(w?.kolnierz ?? k.gorna).multiplyScalar(0.8), szew = J > 0.4 ? baza.clone().multiplyScalar(0.55) : baza.clone().lerp(new THREE.Color(0.9, 0.9, 0.9), 0.62);
  const U = { tKBn: M.n, tKBm: M.m, uKBg: M.gotowe, uKNakl: { value: nakl }, uKWn: { value: wnetrze }, uKSz: { value: szew }, uKPod: { value: new THREE.Color(k.podeszwa) }, uKDr: { value: drugi }, uKZn: { value: new THREE.Color(w?.znakKolor ?? k.akcent) }, uKP: { value: new THREE.Vector4(w ? w.znak : -1, w?.pelny ? 1 : 0, w ? w.wzor : 0, w?.sila ?? 0) }, uKZ: { value: new THREE.Vector4(w?.zuzycie ?? 0, w?.logo ? 1 : 0, r === "skora" ? 1 : 0, 0) }, uKLogo: { value: teksturaLogo(w?.logo) } };
  mat.onBeforeCompile = (sh, renderer) => {
    if (!lekka) ulepsz(r, renderer); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBut4; varying vec4 vKB; varying vec2 vKUv; varying vec3 vKP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKB = aBut4; vKUv = uv; vKP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec4 vKB; varying vec2 vKUv; varying vec3 vKP; uniform sampler2D tKBn; uniform sampler2D tKBm; uniform sampler2D uKLogo; uniform float uKBg; uniform vec3 uKNakl; uniform vec3 uKWn; uniform vec3 uKSz; uniform vec3 uKPod; uniform vec3 uKDr; uniform vec3 uKZn; uniform vec4 uKP; uniform vec4 uKZ; vec3 gKN = vec3(0.5, 0.5, 1.0), gKM = vec3(0.0); ${glslZnak}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
{ gKN = mix(vec3(0.5, 0.5, 1.0), texture2D(tKBn, vKUv).rgb, uKBg); gKM = texture2D(tKBm, vKUv).rgb * uKBg; float t = vKB.x, h = vKB.y, la = abs(vKB.z), wz = uKP.z, zu = uKZ.x; vec3 c = diffuseColor.rgb; float wm = 0.0, jez = smoothstep(0.55, 0.9, gKM.g);
  if (wz > 0.5 && wz < 1.5) wm = smoothstep(0.2, 0.95, t);
  else if (wz < 2.5 && wz > 1.5) { vec2 f = fract(vec2(t * 52.0, h * 17.0)) - 0.5; wm = 1.0 - smoothstep(0.16 + 0.22 * t, 0.24 + 0.22 * t, length(f)); }
  else if (wz < 3.5 && wz > 2.5) { vec2 q = vec2(t * 30.0, h * 11.0); q.x += step(1.0, mod(floor(q.y), 2.0)) * 0.5; vec2 f = abs(fract(q) - 0.5); wm = smoothstep(0.38, 0.46, max(f.x * 1.15, f.y)); }
  else if (wz < 4.5 && wz > 3.5) { float n = k3Szum(vec2(t * 7.0, h * 4.0 + la * 2.0)) * 6.0; wm = 1.0 - smoothstep(0.06, 0.14, abs(fract(n) - 0.5)); }
  else if (wz < 5.5 && wz > 4.5) { float n = k3Szum(vec2(t * 5.0 + k3Szum(vec2(h * 6.0, t * 3.0)) * 2.0, h * 3.0)); wm = smoothstep(0.55, 0.7, n) * (1.0 - smoothstep(0.7, 0.85, n)) * 2.0; }
  else if (wz < 6.5 && wz > 5.5) wm = 0.25 * step(0.5, fract(h * 40.0));
  else if (wz > 6.5) wm = step(0.5, fract(t * 34.0)) == step(0.5, fract(h * 12.0)) ? 1.0 : 0.0;
  c = mix(c, uKDr, clamp(wm, 0.0, 1.0) * uKP.w * (1.0 - jez)); c = mix(c, uKNakl, gKM.r * 0.94); c = mix(c, uKWn, jez * (1.0 - gKM.r)); c = mix(c, uKSz, gKM.b * 0.9);
  // znak marki: bok zewnętrzny i wewnętrzny między zapiętkiem a śródstopiem (czytelny z obu stron), mały na pięcie
  if (uKP.x > -0.5 && jez < 0.5) { float zew = step(0.0, vKB.z), kier = (zew > 0.5 ? -1.0 : 1.0) * vKB.w; vec2 q = vec2((t - 0.335) * kier, (h - 0.385) * 0.361) / vec2(0.078, 0.062); float zn = 0.0;
    if (uKZ.y > 0.5) { vec2 u = q * 0.5 + 0.5; zn = texture2D(uKLogo, u).a * step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); } else zn = 1.0 - smoothstep(0.0, 0.08, k3Znak(q * 1.25, uKP.x, uKP.y));
    c = mix(c, uKZn, zn * smoothstep(0.35, 0.55, la)); }
  float rant = 1.0 - smoothstep(0.012, 0.022, h); c = mix(c, uKPod, rant * step(0.1, t));
  float brud = max(zu * smoothstep(0.72, 0.98, t), 0.35 * zu) * (0.35 + 0.65 * k3Szum(vec2(t * 40.0, h * 20.0 + la * 9.0))) * (1.0 - smoothstep(0.25, 0.6, h)); c = mix(c, c * 0.5 + vec3(0.07, 0.065, 0.045), brud * 0.8);
  if (zu > 0.85) c = mix(c, vec3(0.72, 0.73, 0.75), (1.0 - smoothstep(0.012, 0.02, abs(t - 0.88))) * (1.0 - smoothstep(0.42, 0.5, h)));
  c *= 0.42 + 0.58 * gKN.b; diffuseColor.rgb = c; }`);
    if (lekka) return; // tryb lekki: kolory, szwy i okluzja z map, bez normalnych i połysku
    sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.9, clamp(gKM.g * 1.15, 0.0, 1.0)); roughnessFactor = mix(roughnessFactor, 0.34, gKM.r * 0.8); if (uKZ.z > 0.5) roughnessFactor = mix(roughnessFactor, 0.5, 0.6 * (1.0 - gKM.g));")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ vec2 fN = (gKN.xy * 2.0 - 1.0) * 1.15; vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a = cross(q1, normal), b = cross(normal, q0); vec2 s0 = dFdx(vKUv), s1 = dFdy(vKUv); if (abs(s0.x) > 0.4) s0.x = 0.0; if (abs(s1.x) > 0.4) s1.x = 0.0;
  vec3 tx = a * s0.x + b * s1.x, ty = a * s0.y + b * s1.y; float lx = dot(tx, tx), ly = dot(ty, ty); if (lx > 0.0) normal += normalize(tx) * fN.x; if (ly > 0.0) normal += normalize(ty) * fN.y; normal = normalize(normal); }`)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= 0.35 + 0.65 * gKN.b; reflectedLight.indirectSpecular *= gKN.b * gKN.b; reflectedLight.directSpecular *= 0.3 + 0.7 * gKN.b;");
  };
  mat.customProgramCacheKey = () => "korki4k-cholewka-1" + (lekka ? "L" : ""); mat.name = "Buty"; mat.userData.wspolny = true; mat.userData.but4k = true; cache.set(klucz, mat); return mat;
}
/** Sznurówki 4K: płaska plecionka (jodełka), ciemniejsza przy brzegach. Nakładane na materiał z buty4k.materialSznurowek. */
export function plecionkaSznurowek(m: THREE.Material): void {
  const mm = m as THREE.MeshStandardMaterial; if (!mm.isMeshStandardMaterial) return;
  mm.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vSzUv;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSzUv = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vSzUv;").replace("#include <map_fragment>", `#include <map_fragment>
{ float u = vSzUv.x, f = fract(vSzUv.y * 620.0 + abs(u - 0.5) * 2.4), w = smoothstep(0.0, 0.35, f) * (1.0 - smoothstep(0.65, 1.0, f)), z = max(fwidth(vSzUv.y) * 620.0, 0.0); diffuseColor.rgb *= mix(0.72 + 0.32 * w, 0.88, smoothstep(0.35, 0.9, z)) * (0.55 + 0.45 * smoothstep(0.0, 0.14, min(u, 1.0 - u))); }`);
  };
  mm.customProgramCacheKey = () => "korki4k-sznur-1";
}
