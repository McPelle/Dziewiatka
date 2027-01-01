// P21 — SPRZĘT Z KREATORA NA MODELU 3D (zakładka „Sprzęt” edytora wyglądu): koszulka w spodenkach / na wierzchu, tejpy (kostki,
// nadgarstki, palce), opaska na włosy (frotka / opaska), getry nad kolano. Wybory czyta silnik (engine/wygladOsoby.wyborSprzetu,
// generatorUbioru.koszulkaWpuszczona, kompletMeczowy/getry.wariantGetrow) — tu tylko rysunek, JEDNO miejsce dla wszystkich scen
// (mecz, szatnia, rozmowy, prezentacja, zdjęcie drużyny, ceremonie, podgląd 360° kreatora): woła je stworzPostac.
// Wszystko to GEOMETRIA (nie shader): działa tak samo w WebGL, trybie lekkim i w WebGPU. Siatki liczone RAZ na model źródłowy
// (pamięć podręczna WeakMap wg geometrii) i współdzielone przez postacie; materiały wspólne wg koloru.
//   • koszulka „na wierzchu” — dół koszulki opada ~7 cm na spodenki i rozszerza się (luźny brzeg na biodrach);
//     „w spodenkach” — pas spodenek podniesiony o ~3 cm na koszulkę (koszulka wpuszczona, lekko bufiasta nad pasem);
//   • tejpy — kostki: pierścienie z siatki skarpety (te same wagi, idą za ruchem) w KOLORZE SKARPETY (Przepis 4: materiał
//     na zewnątrz getra/skarpety w kolorze tej części); nadgarstki i palce — biała taśma rysowana na skórze ręki
//     (akcesoria3d: opaska-taśma na obu nadgarstkach z generatora akcesoriów, pasy przez paliczki);
//   • opaska na włosy — pas na kości głowy (frotka szersza i grubsza, opaska wąska);
//   • getry nad kolano — kolor getra na skórze uda do wysokości z silnika (shader bielizny; WebGPU: patrz LUKI_P21).
import { pora, oddechKroku, poraP, miejsce, drzewoKroki, mapaPo, petlaPo } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce(), kL39_ = miejsce(), kL40_ = miejsce(), kL41_ = miejsce(), kL42_ = miejsce(), kL43_ = miejsce(), kL44_ = miejsce(), kL45_ = miejsce(), kL46_ = miejsce(), kL47_ = miejsce(), kL48_ = miejsce(), kL49_ = miejsce(), kL50_ = miejsce(), kL51_ = miejsce(), kL52_ = miejsce(), kL53_ = miejsce(), kL54_ = miejsce(), kL55_ = miejsce(), kL56_ = miejsce(), kL57_ = miejsce(), kL58_ = miejsce(), kL59_ = miejsce(), kL60_ = miejsce(), kL61_ = miejsce(), kL62_ = miejsce(), kL63_ = miejsce(), kL64_ = miejsce(), kL65_ = miejsce(), kL66_ = miejsce(), kL67_ = miejsce(), kL68_ = miejsce(), kL69_ = miejsce(), kL70_ = miejsce();
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import { wygladOsoby, wyborSprzetu } from "../../engine/wygladOsoby";
import { koszulkaWpuszczona } from "../../engine/generatorUbioru";
import { wagiCale } from "./wagiKosci";
import { wariantGetrow, WYSOKOSC_GETRA } from "../../engine/kompletMeczowy/getry";
import { bieliznaWSkorze } from "./bielizna3d";
import { cechyWygladu } from "../../engine/wygladDodatki";
import { bandazOsoby, opaskaWlosowOsoby, zakresBandaza } from "../../engine/generatorKorkow/akcesoria";
import { ZAPAS_FROTKI_NA_BANDAZU, bandazNaRekach, bandazNaRekachKroki, fryzuraMeczowa, getryNadKolanem, opaskaDopasowana, opaskaDopasowanaKroki, pasGetraNaSkorze, opaskaNaRamieGeo, pierscienNadgarstka, pierscienNadgarstkaKroki, plasterNaNosie, plasterNaNosieKroki, tatuazNaklejka, tejpPalcow, getrZeSkory4k, goraGetra4k } from "./wyglad3d2110";
import { teksturaNaklejki } from "./tatuaze3d"; // 2.1.10

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Krawędź koszulki i pasa spodenek w modelu (m, poza spoczynkowa) — siatki „Koszulka” 1,009–1,629, „Spodenki” 0,705–1,009 (2.1.11, krojStroju). */
export const PAS_SPODENEK = 1.009;
/** Wymiary efektów (m): opadnięcie koszulki na wierzchu, podniesienie pasa spodenek przy koszulce wpuszczonej. */
export const OPAD_KOSZULKI = 0.075, PAS_W_GORE = 0.03;

// ——— koszulka: wariant siatki ———
const wariantyGeo = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();
function przeksztalc(geo: THREE.BufferGeometry, klucz: string, f: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  let m = wariantyGeo.get(geo); if (!m) { m = new Map(); wariantyGeo.set(geo, m); }
  let g = m.get(klucz); if (g) return g;
  // 2.3.0 (pamięć telefonu): wspólne z oryginałem są tylko kształty osoby (81 sztuk, 4 MB na każdą długość nogawki — clone() je kopiował); położenia, normalne i trójkąty własne, bo krój pasa zmienia je w miejscu
  const dane = {}; g = new THREE.BufferGeometry(); g.name = geo.name; for (const k of Object.keys(geo.attributes)) if (k !== "position") g.setAttribute(k, (geo.attributes[k] as THREE.InterleavedBufferAttribute).clone(dane)); g.setIndex(geo.index ? geo.index.clone() : null); for (const q of geo.groups) g.addGroup(q.start, q.count, q.materialIndex);
  for (const k of Object.keys(geo.morphAttributes) as "position"[]) g.morphAttributes[k] = geo.morphAttributes[k]; g.morphTargetsRelative = geo.morphTargetsRelative;
  const p0 = geo.getAttribute("position"), pa = new THREE.BufferAttribute(new Float32Array(p0.count * 3), 3), v = new THREE.Vector3(); g.setAttribute("position", pa);
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(p0, i); f(v); pa.setXYZ(i, v.x, v.y, v.z); }
  g.computeBoundingBox(); g.computeBoundingSphere(); g.userData = { ...geo.userData, zrodloP21: geo, wariantP21: klucz };
  m.set(klucz, g); return g;
}
/** Koszulka na wierzchu: dół (od 1,07 m) opada o OPAD_KOSZULKI i rozszerza się o 14% (zakrywa pas spodenek). */
export function koszulkaNaWierzchu(p: THREE.Vector3) { const t = ss(1.07, PAS_SPODENEK, p.y); if (t <= 0) return; p.y -= OPAD_KOSZULKI * t; const s = 1 + 0.14 * t; p.x *= s; p.z = 0.03 + (p.z - 0.03) * s; }
/** Koszulka wpuszczona: dół (poniżej 1,05 m) schowany pod pasem spodenek (zwężony o 8%), nad pasem lekko bufiasta (+3% przy 1,06 m). */
export function koszulkaWpuszczonaGeo(p: THREE.Vector3) {
  const b = Math.max(0, 1 - Math.abs(p.y - 1.065) / 0.03), t = ss(1.05, PAS_SPODENEK, p.y), s = (1 + 0.03 * b) * (1 - 0.08 * t);
  if (s === 1) return; p.x *= s; p.z = 0.03 + (p.z - 0.03) * s;
}
/** Spodenki przy koszulce wpuszczonej: pas podniesiony o PAS_W_GORE i poszerzony o POSZERZENIE_PASA — nachodzi na koszulkę (zwężoną o 8%). */
export const POSZERZENIE_PASA = 0.03; // 2.1.11: 3% (było 6% — „bufiaste” biodra)
export function pasSpodenekWyzej(p: THREE.Vector3) { const t = ss(0.97, PAS_SPODENEK, p.y); if (t <= 0) return; p.y += PAS_W_GORE * t; const s = 1 + POSZERZENIE_PASA * t; p.x *= s; p.z = 0.017 + (p.z - 0.017) * s; }
/** Spodenki pod koszulką na wierzchu: pas zwężony o 9% i obniżony o 1 cm — chowa się pod opadającą koszulką (bez prześwitów). */
export function pasSpodenekPodKoszulka(p: THREE.Vector3) { const t = ss(0.93, PAS_SPODENEK, p.y); if (t <= 0) return; p.y -= 0.01 * t; const s = 1 - 0.09 * t; p.x *= s; p.z = 0.017 + (p.z - 0.017) * s; }

/** 2.1.20: postać 4K — pas spodenek (górny brzeg siatki „Spodenki”, generuj.py). Koszulka włożona: dół koszulki i góra spodenek prowadzone po JEDNYM obwodzie
 *  pasa, liczonym z siatki spodenek razem z morfami sylwetki — więc schodzą się równo dookoła na każdej budowie, bez przebić, szpar i uskoku na biodrach. */
export const PAS_SPODENEK_4K = 1.046;
const PODNIES_4K = 0.02, OS_Z = 0.02, NK = 48, SKRAJ = 0.95;
/** Surowa tablica atrybutu bez przeplotu i skali (szybka kopia); null — trzeba czytać po składniku. */
const plaska = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): Float32Array | null => (!(A as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && A.array instanceof Float32Array ? A.array : null);
const czynneMorfy = new WeakMap<THREE.BufferGeometry, boolean[]>();
/** Które morfy w ogóle ruszają tę siatkę (z 81 większość to twarz i dłonie) — pozostałe pomijane w liczeniu i niekopiowane. */
function czynne(g: THREE.BufferGeometry): boolean[] { let c = czynneMorfy.get(g); if (!c) czynneMorfy.set(g, (c = (g.morphAttributes.position ?? []).map((M) => { if (!g.morphTargetsRelative) return true; const pl = plaska(M); if (pl) { for (let i = 0; i < pl.length; i++) if (Math.abs(pl[i]) > 1e-7) return true; return false; } for (let i = 0; i < M.count; i++) if (Math.abs(M.getX(i)) + Math.abs(M.getY(i)) + Math.abs(M.getZ(i)) > 1e-7) return true; return false; }))); return c; }
/** Obwód siatki na wysokości y: w każdym z NK kierunków wokół osi ciała średnie położenie i przesunięcia morfów (puste kierunki — z sąsiadów, całość wygładzona). */
interface Obwod { p: Float32Array; m: Float32Array[] }
const kier = (x: number, z: number) => ((Math.atan2(x, z - OS_Z) / (2 * Math.PI) + 1) % 1) * NK;
function obwod(geo: THREE.BufferGeometry, y: number, dy: number): Obwod {
  const P = geo.getAttribute("position"), mp = geo.morphAttributes.position ?? [], rel = geo.morphTargetsRelative, cz = czynne(geo), ile = new Float32Array(NK), W = [new Float32Array(NK * 3), ...mp.map(() => new Float32Array(NK * 3))];
  for (let i = 0; i < P.count; i++) { if (Math.abs(P.getY(i) - y) > dy || Math.abs(P.getX(i)) > 0.32) continue; const k = Math.floor(kier(P.getX(i), P.getZ(i))) % NK; ile[k]++;
    W[0][k * 3] += P.getX(i); W[0][k * 3 + 2] += P.getZ(i); mp.forEach((M, j) => { if (!cz[j]) return; W[j + 1][k * 3] += M.getX(i) - (rel ? 0 : P.getX(i)); W[j + 1][k * 3 + 1] += M.getY(i) - (rel ? 0 : P.getY(i)); W[j + 1][k * 3 + 2] += M.getZ(i) - (rel ? 0 : P.getZ(i)); }); }
  const gl = W.map((w, nr) => { const o = new Float32Array(NK * 3); if (nr && !cz[nr - 1]) return o; for (let k = 0; k < NK; k++) for (let c = 0; c < 3; c++) { let a = 0, b = 0; for (let r = 1; r < 5 && b === 0 || r < 3; r++) for (let q = -r; q <= r; q++) { const h = (k + q + NK) % NK; if (ile[h]) { const wg = 1 / (1 + Math.abs(q)); a += (w[h * 3 + c] / ile[h]) * wg; b += wg; } } o[k * 3 + c] = b ? a / b : 0; } return o; });
  return { p: gl[0], m: gl.slice(1) };
}
const zObwodu = (o: Float32Array, k: number, v: THREE.Vector3) => { const q = k - 0.5 + NK, a = Math.floor(q), f = q - a, i = (a % NK) * 3, j = ((a + 1) % NK) * 3; return v.set(o[i] + (o[j] - o[i]) * f, o[i + 1] + (o[j + 1] - o[i + 1]) * f, o[i + 2] + (o[j + 2] - o[i + 2]) * f); };
/** Kopia siatki do przekształcenia (rejestr jak w `przeksztalc`): morfy na razie wspólne ze źródłem — nowe dostają tylko te, które coś ruszają. */
function kopiaBezMorfow(geo: THREE.BufferGeometry, klucz: string): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); g.name = geo.name; if (geo.index) g.setIndex(geo.index.clone()); for (const [k, A] of Object.entries(geo.attributes)) g.setAttribute(k, (A as THREE.BufferAttribute).clone());
  for (const [k, L] of Object.entries(geo.morphAttributes)) g.morphAttributes[k] = [...(L as THREE.BufferAttribute[])]; g.morphTargetsRelative = geo.morphTargetsRelative; for (const q of geo.groups) g.addGroup(q.start, q.count, q.materialIndex);
  g.userData = { ...geo.userData, zrodloP21: geo, wariantP21: klucz }; wariantyGeo.get(geo)!.set(klucz, g); return g;
}
/** Nowa siatka: każdy wierzchołek przechodzi w stopniu `t(y)` na obwód między `dol` i `gora` (udział `k(y)`), poszerzony `s(y)` razy; tak samo jego morfy. `ytr` — nowa wysokość. */
function naObwod(geo: THREE.BufferGeometry, klucz: string, dol: Obwod, gora: Obwod, t: (y: number) => number, k: (y: number) => number, s: (y: number) => number, ytr: (y: number, i: number) => number, ponizej?: number): THREE.BufferGeometry {
  let w = wariantyGeo.get(geo); if (!w) { w = new Map(); wariantyGeo.set(geo, w); } const jest = w.get(klucz); if (jest) return jest;
  const g = kopiaBezMorfow(geo, klucz), P0 = geo.getAttribute("position"), P1 = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal") as THREE.BufferAttribute | undefined, a = new THREE.Vector3(), b = new THREE.Vector3(), rel = geo.morphTargetsRelative;
  const mp = geo.morphAttributes.position ?? [], cz = czynne(geo), nowe = mp.map((M, j) => { if (!cz[j]) return null; const o = new Float32Array(M.count * 3), pl = plaska(M); if (pl) { o.set(pl); return o; } for (let i = 0; i < M.count; i++) { o[i * 3] = M.getX(i); o[i * 3 + 1] = M.getY(i); o[i * 3 + 2] = M.getZ(i); } return o; });
  const cel = (x: Float32Array, y2: Float32Array, kt: number, u: number, sk: number, v: THREE.Vector3) => { zObwodu(x, kt, v); zObwodu(y2, kt, b); return v.lerp(b, u).multiply(b.set(sk, 1, sk)); };
  for (let i = 0; i < P0.count; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), q = t(y); P1.setY(i, ytr(y, i)); if (q <= 0 || Math.abs(x) > 0.32) continue; const kt = kier(x, z), u = k(y), sk = s(y);
    cel(dol.p, gora.p, kt, u, sk, a); a.z += OS_Z * (1 - sk); P1.setX(i, x + (a.x - x) * q); P1.setZ(i, z + (a.z - z) * q);
    nowe.forEach((o, j) => { if (!o || !dol.m[j] || !gora.m[j]) return; cel(dol.m[j], gora.m[j], kt, u, sk, a); if (!rel) { a.x += P1.getX(i); a.y += P1.getY(i); a.z += P1.getZ(i); } o[i * 3] += (a.x - o[i * 3]) * q; o[i * 3 + 1] += (a.y - o[i * 3 + 1]) * q; o[i * 3 + 2] += (a.z - o[i * 3 + 2]) * q; });
    if (N) { const r = Math.hypot(x, z - OS_Z) || 1, zn = N.getX(i) * x + N.getZ(i) * (z - OS_Z) < 0 ? -1 : 1; a.set(N.getX(i), N.getY(i), N.getZ(i)).lerp(b.set((zn * x) / r, 0.05, (zn * (z - OS_Z)) / r), 0.92 * q).normalize(); N.setXYZ(i, a.x, a.y, a.z); } }
  if (nowe.length) g.morphAttributes.position = nowe.map((o, j) => { if (!o) return mp[j]; const A = new THREE.Float32BufferAttribute(o, 3); A.name = mp[j].name; return A; });
  if (ponizej !== undefined && geo.index) { const I = geo.index.array, n: number[] = []; for (let h = 0; h + 2 < I.length; h += 3) if (P0.getY(I[h]) > ponizej || P0.getY(I[h + 1]) > ponizej || P0.getY(I[h + 2]) > ponizej) n.push(I[h], I[h + 1], I[h + 2]); g.setIndex(n); g.clearGroups(); } // część schowana pod spodenkami
  P1.needsUpdate = true; if (N) N.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
/** naObwod w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function naObwodKroki(geo: THREE.BufferGeometry, klucz: string, dol: Obwod, gora: Obwod, t: (y: number) => number, k: (y: number) => number, s: (y: number) => number, ytr: (y: number, i: number) => number, ponizej?: number): Promise<THREE.BufferGeometry> {
  let w = wariantyGeo.get(geo); if (pora()) await oddechKroku(); if (!w) { if (pora()) await oddechKroku(); w = new Map(); if (pora()) await oddechKroku(); wariantyGeo.set(geo, w); } if (pora()) await oddechKroku(); const jest = w.get(klucz); if (pora()) await oddechKroku(); if (jest) return jest;
  if (pora()) await oddechKroku(); const g = kopiaBezMorfow(geo, klucz), P0 = geo.getAttribute("position"), P1 = g.getAttribute("position") as THREE.BufferAttribute, N = g.getAttribute("normal") as THREE.BufferAttribute | undefined, a = new THREE.Vector3(), b = new THREE.Vector3(), rel = geo.morphTargetsRelative;
  if (pora()) await oddechKroku(); const mp = geo.morphAttributes.position ?? [], cz = czynne(geo), nowe = (await mapaPo(mp, (M, j) => { if (!cz[j]) return null; const o = new Float32Array(M.count * 3), pl = plaska(M); if (pl) { o.set(pl); return o; } for (let i = 0; i < M.count; i++) { o[i * 3] = M.getX(i); o[i * 3 + 1] = M.getY(i); o[i * 3 + 2] = M.getZ(i); } return o; }));
  if (pora()) await oddechKroku(); const cel = (x: Float32Array, y2: Float32Array, kt: number, u: number, sk: number, v: THREE.Vector3) => { zObwodu(x, kt, v); zObwodu(y2, kt, b); return v.lerp(b, u).multiply(b.set(sk, 1, sk)); };
  if (pora()) await oddechKroku(); for (let i = 0; i < P0.count; i++) { if (poraP(kL13_)) await oddechKroku();  const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i), q = t(y); if (poraP(kL2_)) await oddechKroku(); P1.setY(i, ytr(y, i)); if (poraP(kL3_)) await oddechKroku(); if (q <= 0 || Math.abs(x) > 0.32) continue; if (poraP(kL4_)) await oddechKroku(); const kt = kier(x, z), u = k(y), sk = s(y);
    if (poraP(kL5_)) await oddechKroku(); cel(dol.p, gora.p, kt, u, sk, a); a.z += OS_Z * (1 - sk); if (poraP(kL6_)) await oddechKroku(); P1.setX(i, x + (a.x - x) * q); if (poraP(kL7_)) await oddechKroku(); P1.setZ(i, z + (a.z - z) * q);
    if (poraP(kL9_)) await oddechKroku(); (await petlaPo(nowe, (o, j) => { if (!o || !dol.m[j] || !gora.m[j]) return; cel(dol.m[j], gora.m[j], kt, u, sk, a); if (!rel) { a.x += P1.getX(i); a.y += P1.getY(i); a.z += P1.getZ(i); } o[i * 3] += (a.x - o[i * 3]) * q; o[i * 3 + 1] += (a.y - o[i * 3 + 1]) * q; o[i * 3 + 2] += (a.z - o[i * 3 + 2]) * q; }, kL8_));
    if (poraP(kL12_)) await oddechKroku(); if (N) { const r = Math.hypot(x, z - OS_Z) || 1, zn = N.getX(i) * x + N.getZ(i) * (z - OS_Z) < 0 ? -1 : 1; if (poraP(kL10_)) await oddechKroku(); a.set(N.getX(i), N.getY(i), N.getZ(i)).lerp(b.set((zn * x) / r, 0.05, (zn * (z - OS_Z)) / r), 0.92 * q).normalize(); if (poraP(kL11_)) await oddechKroku(); N.setXYZ(i, a.x, a.y, a.z); } }
  if (pora()) await oddechKroku(); if (nowe.length) g.morphAttributes.position = nowe.map((o, j) => { if (!o) return mp[j]; const A = new THREE.Float32BufferAttribute(o, 3); A.name = mp[j].name; return A; });
  if (pora()) await oddechKroku(); if (ponizej !== undefined && geo.index) { if (pora()) await oddechKroku(); const I = geo.index.array, n: number[] = []; if (pora()) await oddechKroku(); for (let h = 0; h + 2 < I.length; h += 3) { if (poraP(kL14_)) await oddechKroku(); if (P0.getY(I[h]) > ponizej || P0.getY(I[h + 1]) > ponizej || P0.getY(I[h + 2]) > ponizej) n.push(I[h], I[h + 1], I[h + 2]); } if (pora()) await oddechKroku(); g.setIndex(n); if (pora()) await oddechKroku(); g.clearGroups(); } // część schowana pod spodenkami
  if (pora()) await oddechKroku(); P1.needsUpdate = true; if (pora()) await oddechKroku(); if (N) N.needsUpdate = true; if (pora()) await oddechKroku(); g.computeBoundingBox(); if (pora()) await oddechKroku(); g.computeBoundingSphere(); if (pora()) await oddechKroku(); return g;
}
const obwody = new WeakMap<THREE.BufferGeometry, { dol: Obwod; gora: Obwod }>();
const obwodySpodenek = (sp: THREE.BufferGeometry) => { let o = obwody.get(sp); if (!o) obwody.set(sp, (o = { dol: obwod(sp, SKRAJ, 0.012), gora: obwod(sp, PAS_SPODENEK_4K - 0.012, 0.012) })); return o; };
/** Sklejenie szwów: dla każdego wierzchołka numer pierwszego leżącego w tym samym miejscu (do 0,06 mm; kratka z sąsiadami — samo zaokrąglanie gubiło pary na granicy kratki). */
export function sklejPunkty(ile: number, x: (i: number) => number, y: (i: number) => number, z: (i: number) => number, tol = 6e-5): Int32Array {
  const H = 2 * tol, m = new Map<number, number[]>(), w = new Int32Array(ile), kl = (a: number, b: number, c: number) => ((a + 8192) * 16384 + (b + 8192)) * 16384 + (c + 8192);
  for (let i = 0; i < ile; i++) { const X = x(i), Y = y(i), Z = z(i), a = Math.floor(X / H), b = Math.floor((Y - 0.9) / H), c = Math.floor(Z / H), da = X / H - a < 0.5 ? -1 : 1, db = (Y - 0.9) / H - b < 0.5 ? -1 : 1, dc = Z / H - c < 0.5 ? -1 : 1; let j = -1;
    for (let q = 0; q < 8 && j < 0; q++) for (const e of m.get(kl(a + (q & 1 ? da : 0), b + (q & 2 ? db : 0), c + (q & 4 ? dc : 0))) ?? []) if (Math.abs(x(e) - X) <= tol && Math.abs(y(e) - Y) <= tol && Math.abs(z(e) - Z) <= tol) { j = e; break; }
    if (j < 0) { const k = kl(a, b, c), l = m.get(k); if (l) l.push(i); else m.set(k, [i]); j = i; } w[i] = j; }
  return w;
}
const sklejone = (P: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => sklejPunkty(P.count, (i) => P.getX(i), (i) => P.getY(i), (i) => P.getZ(i));
/** Krawędzie jednego trójkąta (skierowane), po sklejeniu szwów UV. */
function wolneKrawedzie(g: THREE.BufferGeometry, y0: number, y1: number): { kr: [number, number][]; wsp: ArrayLike<number> } {
  const P = g.getAttribute("position"), I = g.index?.array; if (!I) return { kr: [], wsp: [] };
  const wsp = sklejone(P), ile = new Map<string, number>(), kr: [number, number][] = [], w = (i: number) => P.getY(i) > y0 && P.getY(i) < y1;
  const kl = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`); for (let t = 0; t + 2 < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = wsp[I[t + k]], b = wsp[I[t + ((k + 1) % 3)]]; if (a === b || !w(a) || !w(b)) continue; ile.set(kl(a, b), (ile.get(kl(a, b)) ?? 0) + 1); kr.push([a, b]); }
  return { kr: kr.filter(([a, b]) => ile.get(kl(a, b)) === 1), wsp };
}
/** Wierzchołki górnego brzegu spodenek — brzeg siatki jest poszarpany o kilka milimetrów. */
function brzegPasa(g: THREE.BufferGeometry): Set<number> { const { kr, wsp } = wolneKrawedzie(g, PAS_SPODENEK_4K - 0.022, 9), b = new Set(kr.flat()), w = new Set<number>(); for (let i = 0; i < wsp.length; i++) if (b.has(wsp[i])) w.add(i); return w; }
const zgodne = new WeakSet<THREE.BufferGeometry>();
/** Trójkąty odwrócone względem swoich normalnych (cienkie drzazgi przy szwach) świeciły od złej strony — ciemna szczelina z tyłu spodenek i kropkowane rysy. Obrócone na właściwą stronę. */
function nawinZgodnie(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (zgodne.has(g) || !g.index) return g; zgodne.add(g); const P = g.getAttribute("position"), N = g.getAttribute("normal"), I = (g.index.array as Uint32Array).slice() /* kopia: tablicę dzielą odmiany sylwetek — obrót w miejscu psuł szew innej osobie */, w = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), q = new THREE.Vector3(); if (!N) return g;
  let zmian = 0; const sc = new Set<number>(), kl = (a: number, b: number, c: number) => { const m = Math.min(a, b, c), [y, z] = m === a ? [b, c] : m === b ? [c, a] : [a, b]; return (m * 65536 + y) * 65536 + z; }; for (let t = 0; t + 2 < I.length; t += 3) sc.add(kl(I[t], I[t + 1], I[t + 2]));
  for (let t = 0; t + 2 < I.length; t += 3) { if (sc.has(kl(I[t], I[t + 2], I[t + 1]))) continue; /* ściana ma już drugą stronę */ n.set(0, 0, 0); for (let k = 0; k < 3; k++) { w[k].fromBufferAttribute(P, I[t + k]); n.add(q.fromBufferAttribute(N, I[t + k])); } const dl = Math.max(w[0].distanceTo(w[1]), w[1].distanceTo(w[2]), w[2].distanceTo(w[0])), pole = w[1].sub(w[0]).cross(w[2].sub(w[0])); if (pole.length() < 6e-4 * dl && pole.dot(n) < 0) { /* tylko drzazgi — w kroku normalne wierzchołków bywają skręcone, a ściany są dobre */ const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; zmian++; } }
  if (zmian) g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
/** nawinZgodnie w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function nawinZgodnieKroki(g: THREE.BufferGeometry): Promise<THREE.BufferGeometry> {
  if (zgodne.has(g) || !g.index) return g; if (pora()) await oddechKroku(); zgodne.add(g); if (pora()) await oddechKroku(); const P = g.getAttribute("position"), N = g.getAttribute("normal"), I = (g.index.array as Uint32Array).slice() /* kopia: tablicę dzielą odmiany sylwetek — obrót w miejscu psuł szew innej osobie */, w = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), q = new THREE.Vector3(); if (pora()) await oddechKroku(); if (!N) return g;
  if (pora()) await oddechKroku(); let zmian = 0; if (pora()) await oddechKroku(); const sc = new Set<number>(), kl = (a: number, b: number, c: number) => { const m = Math.min(a, b, c), [y, z] = m === a ? [b, c] : m === b ? [c, a] : [a, b]; return (m * 65536 + y) * 65536 + z; }; if (pora()) await oddechKroku(); for (let t = 0; t + 2 < I.length; t += 3) { if (poraP(kL46_)) await oddechKroku(); sc.add(kl(I[t], I[t + 1], I[t + 2])); }
  if (pora()) await oddechKroku(); for (let t = 0; t + 2 < I.length; t += 3) { if (poraP(kL52_)) await oddechKroku();  if (sc.has(kl(I[t], I[t + 2], I[t + 1]))) continue; /* ściana ma już drugą stronę */ if (poraP(kL47_)) await oddechKroku(); n.set(0, 0, 0); if (poraP(kL49_)) await oddechKroku(); for (let k = 0; k < 3; k++) { w[k].fromBufferAttribute(P, I[t + k]); if (poraP(kL48_)) await oddechKroku(); n.add(q.fromBufferAttribute(N, I[t + k])); } if (poraP(kL50_)) await oddechKroku(); const dl = Math.max(w[0].distanceTo(w[1]), w[1].distanceTo(w[2]), w[2].distanceTo(w[0])), pole = w[1].sub(w[0]).cross(w[2].sub(w[0])); if (poraP(kL51_)) await oddechKroku(); if (pole.length() < 6e-4 * dl && pole.dot(n) < 0) { /* tylko drzazgi — w kroku normalne wierzchołków bywają skręcone, a ściany są dobre */ const x = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = x; zmian++; } }
  if (pora()) await oddechKroku(); if (zmian) g.setIndex(new THREE.BufferAttribute(I, 1)); if (pora()) await oddechKroku(); return g;
}
const zaszyte = new WeakSet<THREE.BufferGeometry>();
/** Małe otwory po zagęszczeniu siatki (podzielona krawędź przy niepodzielonej): kilkumilimetrowa dziurka w szwie z tyłu spodenek i włosowate szczeliny — zamknięte trójkątami z ich brzegu. */
function zaszyjDziurki(g: THREE.BufferGeometry): THREE.BufferGeometry {
  if (zaszyte.has(g) || !g.index) return g; zaszyte.add(g); const po = new Map(wolneKrawedzie(g, -1, PAS_SPODENEK_4K - 0.022).kr), nowe: number[] = [];
  while (po.size) { const [a0] = po.keys(), petla: number[] = []; let a: number | undefined = a0; while (a !== undefined && po.has(a)) { petla.push(a); const b: number = po.get(a)!; po.delete(a); a = b; }
    if (a === a0 && petla.length > 2 && petla.length < 25) for (let i = 1; i + 1 < petla.length; i++) nowe.push(petla[i + 1], petla[i], a0); }
  if (nowe.length) { const n = g.index.count, o = g.groups[g.groups.length - 1]; g.setIndex([...Array.from(g.index.array), ...nowe]); if (o && o.start + o.count === n) o.count += nowe.length; } return g;
}
/** zaszyjDziurki w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zaszyjDziurkiKroki(g: THREE.BufferGeometry): Promise<THREE.BufferGeometry> {
  if (zaszyte.has(g) || !g.index) return g; if (pora()) await oddechKroku(); zaszyte.add(g); if (pora()) await oddechKroku(); const po = new Map(wolneKrawedzie(g, -1, PAS_SPODENEK_4K - 0.022).kr), nowe: number[] = [];
  if (pora()) await oddechKroku(); while (po.size) { if (poraP(kL57_)) await oddechKroku();  const [a0] = po.keys(), petla: number[] = []; let a: number | undefined = a0; if (poraP(kL55_)) await oddechKroku(); while (a !== undefined && po.has(a)) { petla.push(a); if (poraP(kL53_)) await oddechKroku(); const b: number = po.get(a)!; if (poraP(kL54_)) await oddechKroku(); po.delete(a); a = b; }
    if (poraP(kL56_)) await oddechKroku(); if (a === a0 && petla.length > 2 && petla.length < 25) for (let i = 1; i + 1 < petla.length; i++) nowe.push(petla[i + 1], petla[i], a0); }
  if (pora()) await oddechKroku(); if (nowe.length) { if (pora()) await oddechKroku(); const n = g.index.count, o = g.groups[g.groups.length - 1]; if (pora()) await oddechKroku(); g.setIndex([...Array.from(g.index.array), ...nowe]); if (pora()) await oddechKroku(); if (o && o.start + o.count === n) o.count += nowe.length; } if (pora()) await oddechKroku(); return g;
}
const drzazgi = new WeakSet<THREE.BufferGeometry>();
/** Trójkąty bez szerokości (zszywają szwy siatki): środkowy wierzchołek leży na krawędzi dwóch pozostałych, ale morfy sylwetki przesuwały go inaczej niż tę krawędź —
 *  drzazga otwierała się w ciemną szczelinę z tyłu spodenek i w kropkowane rysy. Morf środkowego wierzchołka = krawędź. */
function zamknijDrzazgi(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const M = (g.morphAttributes.position ?? []) as THREE.BufferAttribute[], cz = czynne(g), Mc = M.filter((_, j) => cz[j]); if (drzazgi.has(g) || !g.index || !M.length || !g.morphTargetsRelative) return g; drzazgi.add(g);
  const P = g.getAttribute("position"), I = g.index.array, wsp = sklejone(P), te = new Map<number, number[]>(); for (let i = 0; i < P.count; i++) { const l = te.get(wsp[i]); if (l) l.push(i); else te.set(wsp[i], [i]); }
  const v = [0, 1, 2].map(() => new THREE.Vector3()), kr = new THREE.Vector3(), lista: [number, number, number[], number][] = [];
  for (let t = 0; t + 2 < I.length; t += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I[t + k]); const d = [0, 1, 2].map((k) => v[(k + 1) % 3].distanceTo(v[(k + 2) % 3])), m = d.indexOf(Math.max(...d)), a = (m + 1) % 3, b = (m + 2) % 3; if (d[m] < 1e-5 || v[m].y < 0.76) continue; /* brzeg nogawki ma zostać idealnie równy */ kr.copy(v[b]).sub(v[a]); const u = (v[m].x - v[a].x) * kr.x + (v[m].y - v[a].y) * kr.y + (v[m].z - v[a].z) * kr.z, U = Math.min(1, Math.max(0, u / kr.lengthSq()));
    if (kr.multiplyScalar(U).add(v[a]).distanceTo(v[m]) < 2.5e-4) lista.push([I[t + a], I[t + b], te.get(wsp[I[t + m]])!, U]); }
  for (let r = 0; r < 4; r++) for (const [a, b, sr, u] of lista) for (const A of Mc) { const x = A.getX(a) + (A.getX(b) - A.getX(a)) * u, y = A.getY(a) + (A.getY(b) - A.getY(a)) * u, w = A.getZ(a) + (A.getZ(b) - A.getZ(a)) * u; for (const i of sr) A.setXYZ(i, x, y, w); }
  // 0,1 mm szerokości: trójkąt o zerowym polu wypadał na ekranie raz przodem, raz tyłem — ciemne kropki wzdłuż szwu
  const N = g.getAttribute("normal"), byl = new Set<number>(); if (N) for (const [a, b, sr] of lista) { if (byl.has(sr[0])) continue; byl.add(sr[0]); v[0].fromBufferAttribute(N, sr[0]).cross(kr.fromBufferAttribute(P, b).sub(v[1].fromBufferAttribute(P, a))).normalize().multiplyScalar(1e-4); for (const i of sr) P.setXYZ(i, P.getX(i) + v[0].x, P.getY(i) + v[0].y, P.getZ(i) + v[0].z); } P.needsUpdate = true;
  return g;
}
/** zamknijDrzazgi w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zamknijDrzazgiKroki(g: THREE.BufferGeometry): Promise<THREE.BufferGeometry> {
  const M = (g.morphAttributes.position ?? []) as THREE.BufferAttribute[], cz = czynne(g), Mc = M.filter((_, j) => cz[j]); if (pora()) await oddechKroku(); if (drzazgi.has(g) || !g.index || !M.length || !g.morphTargetsRelative) return g; if (pora()) await oddechKroku(); drzazgi.add(g);
  if (pora()) await oddechKroku(); const P = g.getAttribute("position"), I = g.index.array, wsp = sklejone(P), te = new Map<number, number[]>(); if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL59_)) await oddechKroku();  const l = te.get(wsp[i]); if (poraP(kL58_)) await oddechKroku(); if (l) l.push(i); else te.set(wsp[i], [i]); }
  if (pora()) await oddechKroku(); const v = [0, 1, 2].map(() => new THREE.Vector3()), kr = new THREE.Vector3(), lista: [number, number, number[], number][] = [];
  if (pora()) await oddechKroku(); for (let t = 0; t + 2 < I.length; t += 3) { if (poraP(kL64_)) await oddechKroku();  for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I[t + k]); if (poraP(kL60_)) await oddechKroku(); const d = [0, 1, 2].map((k) => v[(k + 1) % 3].distanceTo(v[(k + 2) % 3])), m = d.indexOf(Math.max(...d)), a = (m + 1) % 3, b = (m + 2) % 3; if (d[m] < 1e-5 || v[m].y < 0.76) continue; /* brzeg nogawki ma zostać idealnie równy */ if (poraP(kL61_)) await oddechKroku(); kr.copy(v[b]).sub(v[a]); if (poraP(kL62_)) await oddechKroku(); const u = (v[m].x - v[a].x) * kr.x + (v[m].y - v[a].y) * kr.y + (v[m].z - v[a].z) * kr.z, U = Math.min(1, Math.max(0, u / kr.lengthSq()));
    if (poraP(kL63_)) await oddechKroku(); if (kr.multiplyScalar(U).add(v[a]).distanceTo(v[m]) < 2.5e-4) lista.push([I[t + a], I[t + b], te.get(wsp[I[t + m]])!, U]); }
  if (pora()) await oddechKroku(); for (let r = 0; r < 4; r++) for (const [a, b, sr, u] of lista) { if (poraP(kL66_)) await oddechKroku(); for (const A of Mc) { if (poraP(kL65_)) await oddechKroku();  const x = A.getX(a) + (A.getX(b) - A.getX(a)) * u, y = A.getY(a) + (A.getY(b) - A.getY(a)) * u, w = A.getZ(a) + (A.getZ(b) - A.getZ(a)) * u; for (const i of sr) A.setXYZ(i, x, y, w); } }
  // 0,1 mm szerokości: trójkąt o zerowym polu wypadał na ekranie raz przodem, raz tyłem — ciemne kropki wzdłuż szwu
  if (pora()) await oddechKroku(); const N = g.getAttribute("normal"), byl = new Set<number>(); if (pora()) await oddechKroku(); if (N) for (const [a, b, sr] of lista) { if (poraP(kL70_)) await oddechKroku();  if (byl.has(sr[0])) continue; if (poraP(kL67_)) await oddechKroku(); byl.add(sr[0]); if (poraP(kL68_)) await oddechKroku(); v[0].fromBufferAttribute(N, sr[0]).cross(kr.fromBufferAttribute(P, b).sub(v[1].fromBufferAttribute(P, a))).normalize().multiplyScalar(1e-4); if (poraP(kL69_)) await oddechKroku(); for (const i of sr) P.setXYZ(i, P.getX(i) + v[0].x, P.getY(i) + v[0].y, P.getZ(i) + v[0].z); } if (pora()) await oddechKroku(); P.needsUpdate = true;
  if (pora()) await oddechKroku(); return g;
}
const NG = 96, GUMKA = [[-0.034, -0.001, 1.016], [-0.0335, 0.0012, 1.016], [0.002, 0.0012, 1.016], [0.0015, 0, 0.97]] as const;
/** Gumka pasa: gładka, lekko marszczona taśma 3,5 cm na tym samym obwodzie co spodenki — równy brzeg, a od góry domknięta do koszulki. Morfy i kości jak spodenki pod nią. */
function gumkaPasa(g: THREE.BufferGeometry, zr: THREE.BufferGeometry, dol: Obwod, gora: Obwod): THREE.BufferGeometry {
  if (g.userData.gumka || !g.index) return g; g.userData.gumka = true; nawinZgodnie(zamknijDrzazgi(g)); const P0 = zr.getAttribute("position"), n0 = P0.count, W = GUMKA.length, ile = NG * W, Y = PAS_SPODENEK_4K + PODNIES_4K, a = new THREE.Vector3(), b = new THREE.Vector3(), poz = new Float32Array(ile * 3), nor = new Float32Array(ile * 3), cz = czynne(g), mor = (g.morphAttributes.position ?? []).map((_, j) => (cz[j] ? new Float32Array(ile * 3) : null)), wz = new Int32Array(ile), rel = g.morphTargetsRelative;
  const kub: number[][] = Array.from({ length: NK }, () => []); for (let i = 0; i < n0; i++) if (P0.getY(i) > SKRAJ && Math.abs(P0.getX(i)) < 0.32) kub[Math.floor(kier(P0.getX(i), P0.getZ(i))) % NK].push(i);
  for (let w = 0; w < W; w++) { const [dy, od, sk] = GUMKA[w]; let lo = SKRAJ, hi = PAS_SPODENEK_4K; for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (m + PODNIES_4K * ss(SKRAJ, PAS_SPODENEK_4K, m) < Y + dy) lo = m; else hi = m; } const u = ss(SKRAJ - 0.01, PAS_SPODENEK_4K, lo);
    for (let k = 0; k < NG; k++) { const i = w * NG + k, kt = (k / NG) * NK; zObwodu(dol.p, kt, a); zObwodu(gora.p, kt, b); a.lerp(b, u); const x = a.x * sk, z = OS_Z + (a.z - OS_Z) * sk, r = Math.hypot(x, z - OS_Z) || 1, nx = x / r, nz = (z - OS_Z) / r, f = k % 2 ? 0.22 : -0.22; poz.set([x + nx * od, Y + dy, z + nz * od], i * 3);
      if (w === 3) nor.set([nx * 0.3, 0.95, nz * 0.3], i * 3); else { b.set(nx + nz * f, w === 2 ? 0.25 : 0, nz - nx * f).normalize(); nor.set([b.x, b.y, b.z], i * 3); }
      mor.forEach((o, j) => { if (!o) return; zObwodu(dol.m[j], kt, a); zObwodu(gora.m[j], kt, b); a.lerp(b, u); if (!rel) a.set(a.x * sk + poz[i * 3], a.y + poz[i * 3 + 1], a.z * sk + poz[i * 3 + 2]); else { a.x *= sk; a.z *= sk; } o.set([a.x, a.y, a.z], i * 3); });
      let naj = 9; for (let q = -1; q <= 1; q++) for (const c of kub[(Math.floor(kt) + q + NK) % NK]) { const d = Math.abs(P0.getY(c) - lo) + Math.hypot(P0.getX(c) - x, P0.getZ(c) - z); if (d < naj) { naj = d; wz[i] = c; } } } }
  // kości: średnia z sąsiednich kierunków, jedna dla całej wysokości taśmy — inaczej w pozie brzeg gumki łamał się w ząbki
  const SI = zr.getAttribute("skinIndex"), SW = zr.getAttribute("skinWeight"), kosci = new Float32Array(ile * 4), wagi = new Float32Array(ile * 4);
  if (SI && SW) for (let k = 0; k < NG; k++) { const m = new Map<number, number>(); for (let q = -5; q <= 5; q++) { const c = wz[2 * NG + ((k + q + NG) % NG)], wg = 6 - Math.abs(q); for (let e = 0; e < 4; e++) { const w = SW.getComponent(c, e); if (w > 0) m.set(SI.getComponent(c, e), (m.get(SI.getComponent(c, e)) ?? 0) + w * wg); } }
    const t = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), su = t.reduce((x, y) => x + y[1], 0) || 1, cale = wagiCale(t.map(([, v]) => v / su), SW.normalized); for (let w = 0; w < W; w++) t.forEach(([b, v], e) => { kosci[(w * NG + k) * 4 + e] = b; wagi[(w * NG + k) * 4 + e] = cale[e]; }); }
  g.userData.kosciGumki = { k: kosci.slice(0, NG * 4), w: Float32Array.from(wagi.subarray(0, NG * 4), (v) => (SW?.normalized ? v / 255 : v)) };
  // tkanina schowana pod gumką nie jest rysowana, a jej wierzchołki przejmuje gumka — liczba wierzchołków (i pamięć tekstury morfów) prawie bez zmian
  const PG = g.getAttribute("position"), I0 = g.index.array, I: number[] = [], uz = new Uint8Array(n0), gora0 = Y - 0.029; for (let t = 0; t + 2 < I0.length; t += 3) { if (PG.getY(I0[t]) > gora0 && PG.getY(I0[t + 1]) > gora0 && PG.getY(I0[t + 2]) > gora0) continue; for (let k = 0; k < 3; k++) { I.push(I0[t + k]); uz[I0[t + k]] = 1; } }
  const wolne: number[] = []; for (let i = 0; i < n0 && wolne.length < ile; i++) if (!uz[i] && PG.getY(i) > gora0) wolne.push(i); const ub = wolne.length, nr = (i: number) => (i < ub ? wolne[i] : n0 + i - ub), n1 = n0 + ile - ub, zera = new Map<number, Float32Array>();
  const dopisz = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, w?: Float32Array | null) => { const s = A.itemSize, T = (A as THREE.BufferAttribute).array.constructor as Float32ArrayConstructor, o = new T(n1 * s), q = new THREE.BufferAttribute(o, s, A.normalized), pl = plaska(A); if (pl) (o as Float32Array).set(pl); else for (let i = 0; i < n0; i++) for (let c = 0; c < s; c++) o[i * s + c] = rawSkl(A, i, c); for (let i = 0; i < ile; i++) for (let c = 0; c < s; c++) o[nr(i) * s + c] = w ? w[i * s + c] : w === null ? 0 : rawSkl(A, wz[i], c); q.name = A.name; return q; };
  // kierunki światła w modelu to liczby całkowite (−127…127): ułamki wpisane wprost dawały same zera i guma nie łapała światła
  { const N = g.getAttribute("normal"), T = N && ((N as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (N as THREE.InterleavedBufferAttribute).data.array : N.array); if (N?.normalized && !(T instanceof Float32Array)) { const m = T instanceof Int8Array ? 127 : 32767; for (let i = 0; i < nor.length; i++) nor[i] = Math.round(nor[i] * m); } }
  for (const [k, A] of Object.entries(g.attributes)) g.setAttribute(k, dopisz(A as THREE.BufferAttribute, k === "position" ? poz : k === "normal" ? nor : k === "skinIndex" ? kosci : k === "skinWeight" ? wagi : undefined));
  for (const [k, L] of Object.entries(g.morphAttributes)) g.morphAttributes[k] = (L as THREE.BufferAttribute[]).map((A, j) => { if (k !== "position" || mor[j]) return dopisz(A, k === "position" ? mor[j] : null); let o = zera.get(A.itemSize); if (!o) zera.set(A.itemSize, (o = new Float32Array(n1 * A.itemSize))); const q = new THREE.BufferAttribute(o, A.itemSize); q.name = A.name; return q; });
  for (let w = 0; w + 1 < W; w++) for (let k = 0; k < NG; k++) { const p = nr(w * NG + k), q = nr(w * NG + ((k + 1) % NG)), p2 = nr((w + 1) * NG + k), q2 = nr((w + 1) * NG + ((k + 1) % NG)); I.push(p, q, p2, q, q2, p2); }
  g.setIndex(I); g.clearGroups(); g.userData.gumkaOd = I.length - (W - 1) * NG * 6; czynneMorfy.delete(g); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
/** gumkaPasa w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function gumkaPasaKroki(g: THREE.BufferGeometry, zr: THREE.BufferGeometry, dol: Obwod, gora: Obwod): Promise<THREE.BufferGeometry> {
  if (g.userData.gumka || !g.index) return g; if (pora()) await oddechKroku(); g.userData.gumka = true; if (pora()) await oddechKroku(); (await nawinZgodnieKroki((await zamknijDrzazgiKroki(g)))); if (pora()) await oddechKroku(); const P0 = zr.getAttribute("position"), n0 = P0.count, W = GUMKA.length, ile = NG * W, Y = PAS_SPODENEK_4K + PODNIES_4K, a = new THREE.Vector3(), b = new THREE.Vector3(), poz = new Float32Array(ile * 3), nor = new Float32Array(ile * 3), cz = czynne(g), mor = (g.morphAttributes.position ?? []).map((_, j) => (cz[j] ? new Float32Array(ile * 3) : null)), wz = new Int32Array(ile), rel = g.morphTargetsRelative;
  if (pora()) await oddechKroku(); const kub: number[][] = Array.from({ length: NK }, () => []); if (pora()) await oddechKroku(); for (let i = 0; i < n0; i++) { if (poraP(kL15_)) await oddechKroku(); if (P0.getY(i) > SKRAJ && Math.abs(P0.getX(i)) < 0.32) kub[Math.floor(kier(P0.getX(i), P0.getZ(i))) % NK].push(i); }
  if (pora()) await oddechKroku(); for (let w = 0; w < W; w++) { if (poraP(kL31_)) await oddechKroku();  const [dy, od, sk] = GUMKA[w]; let lo = SKRAJ, hi = PAS_SPODENEK_4K; if (poraP(kL17_)) await oddechKroku(); for (let q = 0; q < 24; q++) { const m = (lo + hi) / 2; if (poraP(kL16_)) await oddechKroku(); if (m + PODNIES_4K * ss(SKRAJ, PAS_SPODENEK_4K, m) < Y + dy) lo = m; else hi = m; } if (poraP(kL18_)) await oddechKroku(); const u = ss(SKRAJ - 0.01, PAS_SPODENEK_4K, lo);
    if (poraP(kL30_)) await oddechKroku(); for (let k = 0; k < NG; k++) { if (poraP(kL29_)) await oddechKroku();  const i = w * NG + k, kt = (k / NG) * NK; if (poraP(kL19_)) await oddechKroku(); zObwodu(dol.p, kt, a); if (poraP(kL20_)) await oddechKroku(); zObwodu(gora.p, kt, b); if (poraP(kL21_)) await oddechKroku(); a.lerp(b, u); if (poraP(kL22_)) await oddechKroku(); const x = a.x * sk, z = OS_Z + (a.z - OS_Z) * sk, r = Math.hypot(x, z - OS_Z) || 1, nx = x / r, nz = (z - OS_Z) / r, f = k % 2 ? 0.22 : -0.22; if (poraP(kL23_)) await oddechKroku(); poz.set([x + nx * od, Y + dy, z + nz * od], i * 3);
      if (poraP(kL25_)) await oddechKroku(); if (w === 3) nor.set([nx * 0.3, 0.95, nz * 0.3], i * 3); else { b.set(nx + nz * f, w === 2 ? 0.25 : 0, nz - nx * f).normalize(); if (poraP(kL24_)) await oddechKroku(); nor.set([b.x, b.y, b.z], i * 3); }
      if (poraP(kL27_)) await oddechKroku(); (await petlaPo(mor, (o, j) => { if (!o) return; zObwodu(dol.m[j], kt, a); zObwodu(gora.m[j], kt, b); a.lerp(b, u); if (!rel) a.set(a.x * sk + poz[i * 3], a.y + poz[i * 3 + 1], a.z * sk + poz[i * 3 + 2]); else { a.x *= sk; a.z *= sk; } o.set([a.x, a.y, a.z], i * 3); }, kL26_));
      let naj = 9; if (poraP(kL28_)) await oddechKroku(); for (let q = -1; q <= 1; q++) for (const c of kub[(Math.floor(kt) + q + NK) % NK]) { const d = Math.abs(P0.getY(c) - lo) + Math.hypot(P0.getX(c) - x, P0.getZ(c) - z); if (d < naj) { naj = d; wz[i] = c; } } } }
  // kości: średnia z sąsiednich kierunków, jedna dla całej wysokości taśmy — inaczej w pozie brzeg gumki łamał się w ząbki
  if (pora()) await oddechKroku(); const SI = zr.getAttribute("skinIndex"), SW = zr.getAttribute("skinWeight"), kosci = new Float32Array(ile * 4), wagi = new Float32Array(ile * 4);
  if (pora()) await oddechKroku(); if (SI && SW) for (let k = 0; k < NG; k++) { if (poraP(kL37_)) await oddechKroku();  const m = new Map<number, number>(); if (poraP(kL33_)) await oddechKroku(); for (let q = -5; q <= 5; q++) { const c = wz[2 * NG + ((k + q + NG) % NG)], wg = 6 - Math.abs(q); if (poraP(kL32_)) await oddechKroku(); for (let e = 0; e < 4; e++) { const w = SW.getComponent(c, e); if (w > 0) m.set(SI.getComponent(c, e), (m.get(SI.getComponent(c, e)) ?? 0) + w * wg); } }
    if (poraP(kL34_)) await oddechKroku(); const t = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), su = t.reduce((x, y) => x + y[1], 0) || 1, cale = wagiCale(t.map(([, v]) => v / su), SW.normalized); if (poraP(kL36_)) await oddechKroku(); for (let w = 0; w < W; w++) (await petlaPo(t, ([b, v], e) => { kosci[(w * NG + k) * 4 + e] = b; wagi[(w * NG + k) * 4 + e] = cale[e]; }, kL35_)); }
  g.userData.kosciGumki = { k: kosci.slice(0, NG * 4), w: Float32Array.from(wagi.subarray(0, NG * 4), (v) => (SW?.normalized ? v / 255 : v)) };
  // tkanina schowana pod gumką nie jest rysowana, a jej wierzchołki przejmuje gumka — liczba wierzchołków (i pamięć tekstury morfów) prawie bez zmian
  if (pora()) await oddechKroku(); const PG = g.getAttribute("position"), I0 = g.index.array, I: number[] = [], uz = new Uint8Array(n0), gora0 = Y - 0.029; if (pora()) await oddechKroku(); for (let t = 0; t + 2 < I0.length; t += 3) { if (poraP(kL39_)) await oddechKroku();  if (PG.getY(I0[t]) > gora0 && PG.getY(I0[t + 1]) > gora0 && PG.getY(I0[t + 2]) > gora0) continue; if (poraP(kL38_)) await oddechKroku(); for (let k = 0; k < 3; k++) { I.push(I0[t + k]); uz[I0[t + k]] = 1; } }
  if (pora()) await oddechKroku(); const wolne: number[] = []; if (pora()) await oddechKroku(); for (let i = 0; i < n0 && wolne.length < ile; i++) { if (poraP(kL40_)) await oddechKroku(); if (!uz[i] && PG.getY(i) > gora0) wolne.push(i); } if (pora()) await oddechKroku(); const ub = wolne.length, nr = (i: number) => (i < ub ? wolne[i] : n0 + i - ub), n1 = n0 + ile - ub, zera = new Map<number, Float32Array>();
  if (pora()) await oddechKroku(); const dopisz = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, w?: Float32Array | null) => { const s = A.itemSize, T = (A as THREE.BufferAttribute).array.constructor as Float32ArrayConstructor, o = new T(n1 * s), q = new THREE.BufferAttribute(o, s, A.normalized), pl = plaska(A); if (pl) (o as Float32Array).set(pl); else for (let i = 0; i < n0; i++) for (let c = 0; c < s; c++) o[i * s + c] = rawSkl(A, i, c); for (let i = 0; i < ile; i++) for (let c = 0; c < s; c++) o[nr(i) * s + c] = w ? w[i * s + c] : w === null ? 0 : rawSkl(A, wz[i], c); q.name = A.name; return q; };
  // kierunki światła w modelu to liczby całkowite (−127…127): ułamki wpisane wprost dawały same zera i guma nie łapała światła
  if (pora()) await oddechKroku(); { if (pora()) await oddechKroku(); const N = g.getAttribute("normal"), T = N && ((N as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (N as THREE.InterleavedBufferAttribute).data.array : N.array); if (pora()) await oddechKroku(); if (N?.normalized && !(T instanceof Float32Array)) { if (pora()) await oddechKroku(); const m = T instanceof Int8Array ? 127 : 32767; if (pora()) await oddechKroku(); for (let i = 0; i < nor.length; i++) { if (poraP(kL41_)) await oddechKroku(); nor[i] = Math.round(nor[i] * m); } } }
  if (pora()) await oddechKroku(); for (const [k, A] of Object.entries(g.attributes)) { if (poraP(kL42_)) await oddechKroku(); g.setAttribute(k, dopisz(A as THREE.BufferAttribute, k === "position" ? poz : k === "normal" ? nor : k === "skinIndex" ? kosci : k === "skinWeight" ? wagi : undefined)); }
  if (pora()) await oddechKroku(); for (const [k, L] of Object.entries(g.morphAttributes)) { if (poraP(kL43_)) await oddechKroku(); g.morphAttributes[k] = (L as THREE.BufferAttribute[]).map((A, j) => { if (k !== "position" || mor[j]) return dopisz(A, k === "position" ? mor[j] : null); let o = zera.get(A.itemSize); if (!o) zera.set(A.itemSize, (o = new Float32Array(n1 * A.itemSize))); const q = new THREE.BufferAttribute(o, A.itemSize); q.name = A.name; return q; }); }
  if (pora()) await oddechKroku(); for (let w = 0; w + 1 < W; w++) { if (poraP(kL45_)) await oddechKroku(); for (let k = 0; k < NG; k++) { const p = nr(w * NG + k), q = nr(w * NG + ((k + 1) % NG)), p2 = nr((w + 1) * NG + k), q2 = nr((w + 1) * NG + ((k + 1) % NG)); if (poraP(kL44_)) await oddechKroku(); I.push(p, q, p2, q, q2, p2); } }
  if (pora()) await oddechKroku(); g.setIndex(I); if (pora()) await oddechKroku(); g.clearGroups(); if (pora()) await oddechKroku(); g.userData.gumkaOd = I.length - (W - 1) * NG * 6; if (pora()) await oddechKroku(); czynneMorfy.delete(g); if (pora()) await oddechKroku(); g.computeBoundingBox(); if (pora()) await oddechKroku(); g.computeBoundingSphere(); if (pora()) await oddechKroku(); return g;
}
/** Styk w pasie: dół koszulki włożonej i spodenki tuż pod gumą dostają te same kości co guma (przejście na kilku centymetrach). Każda warstwa miała własne wagi, więc w biegu i przysiadzie
 *  rozjeżdżały się o kilka milimetrów i brzeg gumy raz chował się w spodenkach, raz przepuszczał koszulkę — poszarpana linia. Raz na siatkę. */
function wspolneKosciPasa(rig: Rig): void {
  const Y = PAS_SPODENEK_4K + PODNIES_4K, wez = (cz: string) => { const s = new Set<THREE.BufferGeometry>(); rig.korzen.traverse((o) => { const m = o as THREE.Mesh, u = m.userData as { czesc?: string; geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }; if (m.isMesh && u.czesc === cz) for (const g of [m.geometry, u.geoHD, u.geoBaza]) if (g) s.add(g); }); return [...s]; };
  const sp = wez("Spodenki"), G = sp.find((g) => g.userData.kosciGumki)?.userData.kosciGumki as { k: Float32Array; w: Float32Array } | undefined; if (!G) return;
  for (const [L, t] of [[sp, (y: number) => ss(Y - 0.08, Y - 0.04, y)], [wez("Koszulka"), (y: number) => ss(Y + 0.06, Y + 0.012, y)]] as [THREE.BufferGeometry[], (y: number) => number][]) for (const g of L) {
    if (!g.userData.wariantP21 || g.userData.kosciPasa) continue; g.userData.kosciPasa = true; const P = g.getAttribute("position"), J = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"); if (!J || !W) continue;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), q = t(P.getY(i)); if (q <= 0 || Math.abs(x) > 0.32) continue; const m = new Map<number, number>(), dod = (b: number, v: number) => { if (v > 0) m.set(b, (m.get(b) ?? 0) + v); };
      for (let e = 0; e < 4; e++) dod(J.getComponent(i, e), W.getComponent(i, e) * (1 - q)); const kt = (kier(x, P.getZ(i)) / NK) * NG, k0 = Math.floor(kt), f = kt - k0; for (let e = 0; e < 4; e++) { const a = (k0 % NG) * 4 + e, b = ((k0 + 1) % NG) * 4 + e; dod(G.k[a], G.w[a] * q * (1 - f)); dod(G.k[b], G.w[b] * q * f); }
      const l = [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), su = l.reduce((a, b) => a + b[1], 0) || 1, w = wagiCale(l.map((a) => a[1] / su), W.normalized); for (let e = 0; e < 4; e++) { J.setComponent(i, e, l[e]?.[0] ?? 0); W.setComponent(i, e, W.normalized ? (w[e] ?? 0) / 255 : w[e] ?? 0); } }
    J.needsUpdate = W.needsUpdate = true; }
}
const rawSkl = (A: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number, c: number) => { const L = A as THREE.InterleavedBufferAttribute; return L.isInterleavedBufferAttribute ? L.data.array[i * L.data.stride + L.offset + c] : A.array[i * A.itemSize + c]; };
/** Spodenki pod koszulką włożoną: od bioder do pasa równa powierzchnia, brzeg na jednej wysokości, 2 cm wyżej. */
const spodenkiPodWlozona = (sp: THREE.BufferGeometry) => { const { dol, gora } = obwodySpodenek(sp), brzeg = brzegPasa(sp); return gumkaPasa(naObwod(sp, "pasWyzej4k", dol, gora, (y) => ss(SKRAJ - 0.02, SKRAJ + 0.04, y), (y) => ss(SKRAJ - 0.01, PAS_SPODENEK_4K, y), (y) => 1.016 - 0.006 * ss(PAS_SPODENEK_4K - 0.016, PAS_SPODENEK_4K, y), (y, i) => (brzeg.has(i) ? PAS_SPODENEK_4K + PODNIES_4K - 0.007 : Math.min(PAS_SPODENEK_4K + PODNIES_4K - 0.008, y + PODNIES_4K * ss(SKRAJ, PAS_SPODENEK_4K, y)))), sp, dol, gora); };
/** spodenkiPodWlozona w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export const spodenkiPodWlozonaKroki = async (sp: THREE.BufferGeometry) => { const { dol, gora } = obwodySpodenek(sp), brzeg = brzegPasa(sp); if (pora()) await oddechKroku(); return (await gumkaPasaKroki((await naObwodKroki(sp, "pasWyzej4k", dol, gora, (y) => ss(SKRAJ - 0.02, SKRAJ + 0.04, y), (y) => ss(SKRAJ - 0.01, PAS_SPODENEK_4K, y), (y) => 1.016 - 0.006 * ss(PAS_SPODENEK_4K - 0.016, PAS_SPODENEK_4K, y), (y, i) => (brzeg.has(i) ? PAS_SPODENEK_4K + PODNIES_4K - 0.007 : Math.min(PAS_SPODENEK_4K + PODNIES_4K - 0.008, y + PODNIES_4K * ss(SKRAJ, PAS_SPODENEK_4K, y))))), sp, dol, gora)); };
/** Koszulka włożona: nad pasem lekko wypuszczona, schodzi do obwodu pasa tuż przed brzegiem spodenek i chowa się pod nimi. */
const koszulkaWpuszczona4k = (ko: THREE.BufferGeometry, sp: THREE.BufferGeometry) => { const { gora } = obwodySpodenek(sp), Y = PAS_SPODENEK_4K + PODNIES_4K; return naObwod(ko, `wpuszczona4k|${gora.p.reduce((a, x) => a + Math.abs(x), 0).toFixed(2)}` /* ten sam pas = ta sama koszulka przy każdej długości nogawki */, gora, gora, (y) => ss(Y + 0.06, Y + 0.012, y), () => 0, (y) => 0.99 - 0.015 * ss(Y + 0.02, Y + 0.006, y) - 0.14 * ss(Y + 0.004, Y - 0.02, y), (y) => y, PAS_SPODENEK_4K - 0.002); };
/** koszulkaWpuszczona4k w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export const koszulkaWpuszczona4kKroki = async (ko: THREE.BufferGeometry, sp: THREE.BufferGeometry) => { const { gora } = obwodySpodenek(sp), Y = PAS_SPODENEK_4K + PODNIES_4K; if (pora()) await oddechKroku(); return (await naObwodKroki(ko, `wpuszczona4k|${gora.p.reduce((a, x) => a + Math.abs(x), 0).toFixed(2)}` /* ten sam pas = ta sama koszulka przy każdej długości nogawki */, gora, gora, (y) => ss(Y + 0.06, Y + 0.012, y), () => 0, (y) => 0.99 - 0.015 * ss(Y + 0.02, Y + 0.006, y) - 0.14 * ss(Y + 0.004, Y - 0.02, y), (y) => y, PAS_SPODENEK_4K - 0.002)); };
export function ustawKoszulke(rig: Rig, wpuszczona: boolean) {
  let spodenki: THREE.BufferGeometry | undefined; rig.korzen.traverse((o) => { const m = o as THREE.Mesh; if (!spodenki && m.isMesh && m.userData.czesc === "Spodenki") spodenki = m.geometry; });
  rig.korzen.traverse((o) => {
    const sm = o as THREE.SkinnedMesh; if (!sm.isMesh) return; const cz = sm.userData.czesc;
    if (cz !== "Koszulka" && cz !== "Spodenki") return;
    const zr = (sm.geometry.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? sm.geometry;
    if (zr.userData.postac4k) { // 2.1.20 (sesja 5): postać 4K — strój dopasowany w generatorze (koszulka NA spodenkach; pas spodenek 1,046 m)
      // koszulka ma dwie siatki — gęstą z bliska i zwykłą (userData.geoHD / geoBaza, przełącza je pilkarzModel.lodPostaci) — wariant dostają obie; dawniej
      // tylko aktualna, więc z bliska wracała koszulka wypuszczona na spodenki podniesione jak do włożonej (czerwony płat na białych spodenkach)
      const zrodlo = (g: THREE.BufferGeometry) => (g.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? g;
      const war = (g: THREE.BufferGeometry) => { const z = cz === "Spodenki" ? nawinZgodnie(zamknijDrzazgi(zaszyjDziurki(zrodlo(g)))) : zrodlo(g); return !wpuszczona || !spodenki ? z : cz === "Koszulka" ? koszulkaWpuszczona4k(z, zrodlo(spodenki)) : spodenkiPodWlozona(z); };
      const u = sm.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry };
      if (u.geoHD) u.geoHD = war(u.geoHD); if (u.geoBaza) u.geoBaza = war(u.geoBaza); sm.geometry = war(sm.geometry);
      return;
    }
    if (cz === "Koszulka") sm.geometry = wpuszczona ? przeksztalc(zr, "wpuszczona", koszulkaWpuszczonaGeo) : przeksztalc(zr, "naWierzchu", koszulkaNaWierzchu);
    else sm.geometry = wpuszczona ? przeksztalc(zr, "pasWyzej", pasSpodenekWyzej) : przeksztalc(zr, "pasNizej", pasSpodenekPodKoszulka);
  });
  if (wpuszczona) wspolneKosciPasa(rig); rig.korzen.userData.koszulkaWpuszczona = wpuszczona; const pod = rig.korzen.userData.pasPodKoszulka as { value: number } | undefined; if (pod) pod.value = wpuszczona ? 0 : 1; // słaby telefon: pas cofnięty tylko pod koszulką wypuszczoną (pilkarzModel.spodenkiPodKoszulka)
}
/** ustawKoszulke w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function ustawKoszulkeKroki(rig: Rig, wpuszczona: boolean) {
  let spodenki: THREE.BufferGeometry | undefined; if (pora()) await oddechKroku(); (await drzewoKroki(rig.korzen, async (o) => { const m = o as THREE.Mesh; if (pora()) await oddechKroku(); if (!spodenki && m.isMesh && m.userData.czesc === "Spodenki") spodenki = m.geometry; }));
  if (pora()) await oddechKroku(); (await drzewoKroki(rig.korzen, async (o) => {
    const sm = o as THREE.SkinnedMesh; if (pora()) await oddechKroku(); if (!sm.isMesh) return; if (pora()) await oddechKroku(); const cz = sm.userData.czesc;
    if (pora()) await oddechKroku(); if (cz !== "Koszulka" && cz !== "Spodenki") return;
    if (pora()) await oddechKroku(); const zr = (sm.geometry.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? sm.geometry;
    if (pora()) await oddechKroku(); if (zr.userData.postac4k) { // 2.1.20 (sesja 5): postać 4K — strój dopasowany w generatorze (koszulka NA spodenkach; pas spodenek 1,046 m)
      // koszulka ma dwie siatki — gęstą z bliska i zwykłą (userData.geoHD / geoBaza, przełącza je pilkarzModel.lodPostaci) — wariant dostają obie; dawniej
      // tylko aktualna, więc z bliska wracała koszulka wypuszczona na spodenki podniesione jak do włożonej (czerwony płat na białych spodenkach)
      if (pora()) await oddechKroku(); const zrodlo = (g: THREE.BufferGeometry) => (g.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? g;
      if (pora()) await oddechKroku(); const war = async (g: THREE.BufferGeometry) => { const z = cz === "Spodenki" ? (await nawinZgodnieKroki((await zamknijDrzazgiKroki((await zaszyjDziurkiKroki(zrodlo(g))))))) : zrodlo(g); if (pora()) await oddechKroku(); return !wpuszczona || !spodenki ? z : cz === "Koszulka" ? (await koszulkaWpuszczona4kKroki(z, zrodlo(spodenki))) : (await spodenkiPodWlozonaKroki(z)); };
      if (pora()) await oddechKroku(); const u = sm.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry };
      if (pora()) await oddechKroku(); if (u.geoHD) u.geoHD = (await war(u.geoHD)); if (pora()) await oddechKroku(); if (u.geoBaza) u.geoBaza = (await war(u.geoBaza)); if (pora()) await oddechKroku(); sm.geometry = (await war(sm.geometry));
      if (pora()) await oddechKroku(); return;
    }
    if (pora()) await oddechKroku(); if (cz === "Koszulka") sm.geometry = wpuszczona ? przeksztalc(zr, "wpuszczona", koszulkaWpuszczonaGeo) : przeksztalc(zr, "naWierzchu", koszulkaNaWierzchu);
    else sm.geometry = wpuszczona ? przeksztalc(zr, "pasWyzej", pasSpodenekWyzej) : przeksztalc(zr, "pasNizej", pasSpodenekPodKoszulka);
  }));
  if (pora()) await oddechKroku(); if (wpuszczona) wspolneKosciPasa(rig); rig.korzen.userData.koszulkaWpuszczona = wpuszczona; const pod = rig.korzen.userData.pasPodKoszulka as { value: number } | undefined; if (pod) pod.value = wpuszczona ? 0 : 1; // słaby telefon: pas cofnięty tylko pod koszulką wypuszczoną (pilkarzModel.spodenkiPodKoszulka)
}

/** 2.1.11: wierzch (kurtka, bluza, parka, znacznik) na ławce i rozgrzewce — zakładany NA spodenki, nigdy wpuszczony w nie: tułów
 *  dostaje siatkę „na wierzchu” (dół opada na biodra), pas spodenek chowa się pod nim. `false` — zdjęcie wierzchu: koszulka wraca
 *  do wyboru zawodnika (wpuszczona / na wierzchu) albo do siatki źródłowej, gdy wybór nie był nakładany. */
export function koszulkaPodWierzchem(rig: Rig, wierzch: boolean) {
  const wyb = rig.korzen.userData.koszulkaWpuszczona as boolean | undefined;
  if (wierzch) { const w0 = wyb; ustawKoszulke(rig, false); rig.korzen.userData.koszulkaWpuszczona = w0; rig.korzen.userData.wierzchNaKoszulce = true; return; }
  if (!rig.korzen.userData.wierzchNaKoszulce) return;
  delete rig.korzen.userData.wierzchNaKoszulce;
  if (wyb !== undefined) { ustawKoszulke(rig, wyb); return; }
  rig.korzen.traverse((o) => { const sm = o as THREE.Mesh; if (!sm.isMesh || (sm.userData.czesc !== "Koszulka" && sm.userData.czesc !== "Spodenki")) return; const u = sm.userData as { geoHD?: THREE.BufferGeometry; geoBaza?: THREE.BufferGeometry }, z = (g?: THREE.BufferGeometry) => (g?.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? g; if (u.geoHD) u.geoHD = z(u.geoHD); if (u.geoBaza) u.geoBaza = z(u.geoBaza); sm.geometry = z(sm.geometry)!; });
}

// ——— pierścienie z siatki ciała (tejpy) ———
const pierscienie = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
/** Trójkąty siatki, których wszystkie wierzchołki spełniają warunek, odsunięte wzdłuż normalnej o `odstep` (m) — te same wagi skóry. */
export function pierscienZSiatki(geo: THREE.BufferGeometry, klucz: string, war: (p: THREE.Vector3) => boolean, odstep: number): THREE.BufferGeometry | null {
  let m = pierscienie.get(geo); if (!m) { m = new Map(); pierscienie.set(geo, m); }
  if (m.has(klucz)) return m.get(klucz)!;
  const P = geo.getAttribute("position"), N = geo.getAttribute("normal"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  if (!P || !N || !SI || !SW) { m.set(klucz, null); return null; }
  const idx = geo.index, n = idx ? idx.count : P.count, v = new THREE.Vector3(), ok = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); ok[i] = war(v) ? 1 : 0; }
  const wyb: number[] = [];
  for (let t = 0; t + 2 < n; t += 3) { const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2; if (ok[a] && ok[b] && ok[c]) wyb.push(a, b, c); }
  if (!wyb.length) { m.set(klucz, null); return null; }
  const pos = new Float32Array(wyb.length * 3), nor = new Float32Array(wyb.length * 3), si = new Float32Array(wyb.length * 4), sw = new Float32Array(wyb.length * 4);
  wyb.forEach((k, j) => {
    const nx = N.getX(k), ny = N.getY(k), nz = N.getZ(k);
    pos[j * 3] = P.getX(k) + nx * odstep; pos[j * 3 + 1] = P.getY(k) + ny * odstep; pos[j * 3 + 2] = P.getZ(k) + nz * odstep;
    nor[j * 3] = nx; nor[j * 3 + 1] = ny; nor[j * 3 + 2] = nz;
    for (let q = 0; q < 4; q++) { si[j * 4 + q] = SI.getComponent(k, q); sw[j * 4 + q] = SW.getComponent(k, q); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
  g.computeBoundingSphere(); m.set(klucz, g); return g;
}
/** Oś ramienia (jak bielizna3d.bzRamie): t wzdłuż ramienia (nadgarstek ≈ 0,19, palce 0,30–0,42), r — odległość od osi. */
export function osRamienia(q: THREE.Vector3): { t: number; r: number } {
  const dx = Math.abs(q.x) - 0.417, dy = q.y - 1.278, dz = q.z - 0.088;
  const t = dx * 0.587 - dy * 0.567 + dz * 0.578, x1 = dx * 0.404 + dy * 0.824 + dz * 0.398, x2 = -dx * 0.702 + dz * 0.713;
  return { t, r: Math.hypot(x1, x2) };
}
const rurki = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry | null>>();
/** Pas taśmy wokół ramienia/dłoni (oś ramienia, t0–t1): przekrój z obrysu siatki (największy promień w 36 kątach, wygładzony)
 *  + odstęp; równe, proste krawędzie; wagi skóry z najbliższego wierzchołka siatki (taśma idzie za nadgarstkiem i dłonią). Obie ręce. */
export function pasWokolRamienia(geo: THREE.BufferGeometry, t0: number, t1: number, odstep: number): THREE.BufferGeometry | null {
  const klucz = `${t0}|${t1}|${odstep}`;
  let m = rurki.get(geo); if (!m) { m = new Map(); rurki.set(geo, m); }
  if (m.has(klucz)) return m.get(klucz)!;
  const P = geo.getAttribute("position"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  if (!P || !SI || !SW) { m.set(klucz, null); return null; }
  const O = new THREE.Vector3(0.417, 1.278, 0.088), A = new THREE.Vector3(0.587, -0.567, 0.578), X1 = new THREE.Vector3(0.404, 0.824, 0.398), X2 = new THREE.Vector3(-0.702, 0, 0.713);
  const NK = 36, v = new THREE.Vector3(), d = new THREE.Vector3(), pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (const znak of [1, -1]) {
    const R = new Array<number>(NK).fill(0);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.x * znak < 0.2) continue; d.set(Math.abs(v.x), v.y, v.z).sub(O); const t = d.dot(A); if (t < t0 - 0.012 || t > t1 + 0.012) continue;
      const x1 = d.dot(X1), x2 = d.dot(X2), r = Math.hypot(x1, x2), a = Math.atan2(x2, x1), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK; R[k] = Math.max(R[k], r); }
    if (!R.some((x) => x > 0)) continue;
    for (let k = 0; k < NK; k++) if (!R[k]) { let a = k, b = k; while (!R[a]) a = (a + NK - 1) % NK; while (!R[b]) b = (b + 1) % NK; R[k] = (R[a] + R[b]) / 2; }
    const Rw = R.map((_, k) => (R[(k + NK - 1) % NK] + 2 * R[k] + R[(k + 1) % NK]) / 4 + odstep);
    const baza = pos.length / 3, wiersze = [t0, (t0 + t1) / 2, t1];
    for (const t of wiersze) for (let k = 0; k < NK; k++) {
      const a = (k / NK) * 2 * Math.PI, r = Rw[k];
      const q = O.clone().addScaledVector(A, t).addScaledVector(X1, Math.cos(a) * r).addScaledVector(X2, Math.sin(a) * r); q.x *= znak;
      pos.push(q.x, q.y, q.z);
      let best = 0, bd = 1e9; for (let i = 0; i < P.count; i++) { const dd = (P.getX(i) - q.x) ** 2 + (P.getY(i) - q.y) ** 2 + (P.getZ(i) - q.z) ** 2; if (dd < bd) { bd = dd; best = i; } }
      for (let c = 0; c < 4; c++) { si.push(SI.getComponent(best, c)); sw.push(SW.getComponent(best, c)); }
    }
    for (let w = 0; w < wiersze.length - 1; w++) for (let k = 0; k < NK; k++) { const a = baza + w * NK + k, b = baza + w * NK + (k + 1) % NK, c = a + NK, e = b + NK; idx.push(a, b, c, b, e, c); }
  }
  if (!pos.length) { m.set(klucz, null); return null; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  m.set(klucz, g); return g;
}
/** Pas taśmy wokół kostki (oś pionowa każdej nogi, y0–y1 m): przekrój z obrysu skarpety, równe krawędzie, wagi z najbliższego wierzchołka. */
export function pasWokolKostki(geo: THREE.BufferGeometry, y0: number, y1: number, odstep: number): THREE.BufferGeometry | null {
  const klucz = `kostka|${y0}|${y1}|${odstep}`;
  let m = rurki.get(geo); if (!m) { m = new Map(); rurki.set(geo, m); }
  if (m.has(klucz)) return m.get(klucz)!;
  const P = geo.getAttribute("position"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  if (!P || !SI || !SW) { m.set(klucz, null); return null; }
  const NK = 36, pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (const znak of [1, -1]) {
    let cx = 0, cz = 0, n = 0;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); if (x * znak <= 0 || y < y0 - 0.01 || y > y1 + 0.01) continue; cx += x; cz += P.getZ(i); n++; }
    if (!n) continue; cx /= n; cz /= n;
    const R = new Array<number>(NK).fill(0);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (x * znak <= 0 || y < y0 - 0.01 || y > y1 + 0.01) continue; const a = Math.atan2(z - cz, x - cx), k = ((Math.round((a / (2 * Math.PI)) * NK) % NK) + NK) % NK; R[k] = Math.max(R[k], Math.hypot(x - cx, z - cz)); }
    for (let k = 0; k < NK; k++) if (!R[k]) { let a = k, b = k; while (!R[a]) a = (a + NK - 1) % NK; while (!R[b]) b = (b + 1) % NK; R[k] = (R[a] + R[b]) / 2; }
    const Rw = R.map((_, k) => (R[(k + NK - 1) % NK] + 2 * R[k] + R[(k + 1) % NK]) / 4 + odstep);
    const baza = pos.length / 3, wiersze = [y0, (y0 + y1) / 2, y1];
    for (const y of wiersze) for (let k = 0; k < NK; k++) {
      const a = (k / NK) * 2 * Math.PI, q = new THREE.Vector3(cx + Math.cos(a) * Rw[k], y, cz + Math.sin(a) * Rw[k]); pos.push(q.x, q.y, q.z);
      let best = 0, bd = 1e9; for (let i = 0; i < P.count; i++) { const dd = (P.getX(i) - q.x) ** 2 + (P.getY(i) - q.y) ** 2 + (P.getZ(i) - q.z) ** 2; if (dd < bd) { bd = dd; best = i; } }
      for (let c = 0; c < 4; c++) { si.push(SI.getComponent(best, c)); sw.push(SW.getComponent(best, c)); }
    }
    for (let w = 0; w < wiersze.length - 1; w++) for (let k = 0; k < NK; k++) { const a = baza + w * NK + k, b = baza + w * NK + (k + 1) % NK, c = a + NK, e = b + NK; idx.push(a, b, c, b, e, c); }
  }
  if (!pos.length) { m.set(klucz, null); return null; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  m.set(klucz, g); return g;
}
const matTejpu = new Map<string, THREE.Material>();
function materialTejpu(kolor: string, lekka: boolean): THREE.Material {
  const k = `${kolor}|${lekka ? 1 : 0}`; let m = matTejpu.get(k);
  if (!m) { m = lekka ? new THREE.MeshLambertMaterial({ color: kolor, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.16, metalness: 0.08, side: THREE.DoubleSide }); m.name = "tejp"; m.userData.wspolny = true; matTejpu.set(k, m); } // połysk taśmy (czytelna także w kolorze skarpety)
  return m;
}
/** Pasy tejpu (m / oś ramienia): kostka — dwa pasy na skarpecie nad butem; nadgarstek — szeroki pas; palce — pas przez paliczki. */
export const PASY_TEJPOW = { kostki: [[0.112, 0.134], [0.141, 0.163], [0.17, 0.19]], nadgarstki: [[0.14, 0.188]], palce: [[0.335, 0.352], [0.368, 0.385]] } as const;
function zalozTejpy(rig: Rig, rodzaj: "kostki" | "nadgarstki" | "palce", kolorSkarpet: string, lekka: boolean) {
  const cel = rodzaj === "kostki" ? "Skarpety" : rodzaj === "nadgarstki" ? "Przedramie" : "Dlonie";
  rig.korzen.traverse((o) => {
    const sm = o as THREE.SkinnedMesh; if (!sm.isSkinnedMesh || sm.userData.czesc !== cel || !sm.skeleton) return;
    for (const st of sm.children.filter((c) => c.name === "tejpP21")) sm.remove(st);
    const pasy = PASY_TEJPOW[rodzaj] as readonly (readonly [number, number])[];
    let geo: THREE.BufferGeometry | null;
    { const czesci = pasy.map(([a, b]) => rodzaj === "kostki" ? pasWokolKostki(sm.geometry, a, b, 0.003) : pasWokolRamienia(sm.geometry, a, b, rodzaj === "palce" ? 0.002 : 0.0025)).filter((x): x is THREE.BufferGeometry => !!x); geo = czesci.length === 1 ? czesci[0] : czesci.length ? scal(czesci) : null; }
    if (!geo) return;
    const r = new THREE.SkinnedMesh(geo, materialTejpu(rodzaj === "kostki" ? kolorSkarpet : "#f1efe8", lekka)); r.name = "tejpP21";
    r.bind(sm.skeleton, sm.bindMatrix); r.bindMode = sm.bindMode; r.frustumCulled = sm.frustumCulled; r.boundingSphere = sm.boundingSphere?.clone() ?? null;
    r.castShadow = false; r.userData.czesc = "Tejp"; sm.add(r);
  });
}

const scalone = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function scal(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const st = scalone.get(gs[0]); if (st) return st;
  const pos: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  for (const g of gs) { const b = pos.length / 3; pos.push(...(g.getAttribute("position").array as Float32Array)); si.push(...(g.getAttribute("skinIndex").array as Float32Array)); sw.push(...(g.getAttribute("skinWeight").array as Float32Array)); const ia = g.index!.array; for (let i = 0; i < ia.length; i++) idx.push(ia[i] + b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("skinIndex", new THREE.Float32BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
  scalone.set(gs[0], g); return g;
}

// ——— opaska na włosy (kość głowy) ———
const geoOpaskiWl = new Map<string, THREE.BufferGeometry>();
function opaskaNaWlosy(rig: Rig, rodzaj: "frotka" | "opaska", kolor: string, lekka: boolean) {
  const glowa = rig.kosci.head; if (!glowa) return;
  const st = glowa.getObjectByName("opaskaWlosowP21"); if (st) glowa.remove(st);
  let geo = geoOpaskiWl.get(rodzaj);
  if (!geo) { geo = (rodzaj === "frotka" ? new THREE.CylinderGeometry(0.108, 0.11, 0.042, 32, 1, true) : new THREE.CylinderGeometry(0.104, 0.106, 0.02, 32, 1, true)).scale(0.92, 1, 1.12).rotateX(-0.12); geoOpaskiWl.set(rodzaj, geo); }
  const mat = materialTejpu(kolor, lekka) as THREE.MeshStandardMaterial;
  const m = new THREE.Mesh(geo, mat); m.name = "opaskaWlosowP21"; (m.material as THREE.Material).side = THREE.DoubleSide;
  rig.korzen.updateWorldMatrix(true, true);
  const pG = new THREE.Vector3().setFromMatrixPosition(glowa.matrixWorld), qK = rig.korzen.getWorldQuaternion(new THREE.Quaternion()), sK = rig.korzen.getWorldScale(new THREE.Vector3()).y || 1;
  glowa.add(m); m.position.copy(glowa.worldToLocal(pG.clone().add(new THREE.Vector3(0, 0.08, 0.004).multiplyScalar(sK).applyQuaternion(qK))));
  m.quaternion.copy(glowa.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qK));
  const sG = glowa.getWorldScale(new THREE.Vector3()).y || 1; m.scale.multiplyScalar(sK / sG);
}

export interface OsobaSprzetu3d { /** 2.2.0: dziecko (eskorta, podający) — bez sprzętu z DNA */ dziecko?: boolean; /** 2.1.10: kolor włosów, łysy, tekstura projektu (opaska na ramię w teksturze), koszulka/dodatek, akcesoria z generatora */ wlosy?: string; lysy?: boolean; projekt?: unknown; koszulka?: string; dodatek?: string; akcesoria?: import("./akcesoria3d").Akcesoria3D | null; dna?: number; osoba?: string; seed?: number; rola?: string; getry: string; skarpety?: string; dlugiRekaw?: boolean; rekawiczki?: string; lekka?: boolean; cywil?: boolean; sedzia?: boolean; wiek?: number; /** 2.1.14: kolor bandaża = warstwa termo (Ubior.bandaz.kolor); brak — kolor główny koszulki (kolorBielizny.termo) */ bandazKolor?: string; termo?: string }
/** Bandaż na rękach (opis przy bandazNaRekach). Przy długim rękawie wołać po mankiecie: zaczyna się pod jego brzegiem. */
export function bandazOsoby3d(rig: Rig | undefined, o: OsobaSprzetu3d): void {
  if (!rig || o.cywil || o.sedzia || o.dziecko || o.dna == null || (o.rola && o.rola !== "zawodnik" && o.rola !== "bramkarz" && o.rola !== "junior")) return;
  const bd = bandazOsoby({ id: o.osoba ?? `seed:${o.seed ?? 0}`, dna: o.dna, bramkarz: o.rola === "bramkarz" }), zb = zakresBandaza(bd, { dlugiRekaw: o.dlugiRekaw, rekawiczki: !!o.rekawiczki });
  const op = o.akcesoria?.opaska, zOp = (s: 1 | -1) => !!op && !o.dlugiRekaw && (op.reka === "obie" || (op.reka === "lewa") === (s === 1)), strony = bd ? ([1, -1] as (1 | -1)[]).filter((s) => (bd.strona === "obie" || (bd.strona === "lewa") === (s === 1)) && !(zb?.reka === "tasma" && zOp(s))) : []; // wąska taśma i opaska nigdy na jednym nadgarstku (jak tejp)
  if (bd && zb) bandazNaRekach(rig, strony, zb, bd.kolor ?? o.bandazKolor ?? o.termo ?? o.koszulka ?? "#f1efe8", !!o.lekka, !!o.akcesoria?.opaska && !o.dlugiRekaw && !zb.reka);
}
/** bandazOsoby3d w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function bandazOsoby3dKroki(rig: Rig | undefined, o: OsobaSprzetu3d): Promise<void> {
  if (!rig || o.cywil || o.sedzia || o.dziecko || o.dna == null || (o.rola && o.rola !== "zawodnik" && o.rola !== "bramkarz" && o.rola !== "junior")) return;
  if (pora()) await oddechKroku(); const bd = bandazOsoby({ id: o.osoba ?? `seed:${o.seed ?? 0}`, dna: o.dna, bramkarz: o.rola === "bramkarz" }), zb = zakresBandaza(bd, { dlugiRekaw: o.dlugiRekaw, rekawiczki: !!o.rekawiczki });
  if (pora()) await oddechKroku(); const op = o.akcesoria?.opaska, zOp = (s: 1 | -1) => !!op && !o.dlugiRekaw && (op.reka === "obie" || (op.reka === "lewa") === (s === 1)), strony = bd ? ([1, -1] as (1 | -1)[]).filter((s) => (bd.strona === "obie" || (bd.strona === "lewa") === (s === 1)) && !(zb?.reka === "tasma" && zOp(s))) : []; // wąska taśma i opaska nigdy na jednym nadgarstku (jak tejp)
  if (pora()) await oddechKroku(); if (bd && zb) (await bandazNaRekachKroki(rig, strony, zb, bd.kolor ?? o.bandazKolor ?? o.termo ?? o.koszulka ?? "#f1efe8", !!o.lekka, !!o.akcesoria?.opaska && !o.dlugiRekaw && !zb.reka));
}
/** Sprzęt z kreatora i nawyku na modelu (raz przy tworzeniu postaci). Kolejność niezależna od warstwyPoUtworzeniu (te same dane silnika). */
export function nalozSprzetOsoby(rig: Rig | undefined, o: OsobaSprzetu3d): { wpuszczona: boolean; tejpy: string | null; opaska: string | null; fryzura?: string | null; plaster?: string | null; tatuaz?: string | null } | null {
  if (!rig || o.cywil || o.sedzia || o.dna == null || (o.rola && o.rola !== "zawodnik" && o.rola !== "bramkarz" && o.rola !== "junior")) return null;
  const id = o.osoba ?? `seed:${o.seed ?? 0}`, dz = !!o.dziecko, w = dz ? ({} as ReturnType<typeof wyborSprzetu>) : wyborSprzetu(o.dna), lekka = !!o.lekka; // 2.2.0: dziecko z eskorty i podający — sam strój, bez bandaży, tejpów, tatuaży i opasek z DNA zawodnika
  const wp = !dz && koszulkaWpuszczona({ id, dna: o.dna }); ustawKoszulke(rig, wp);
  // 2.1.14: bandaż na rękach — jedno źródło (akcesoria.bandazOsoby + zakresBandaza, te same co Ubior.bandaz i karta)
  const bd = dz ? null : bandazOsoby({ id, dna: o.dna, bramkarz: o.rola === "bramkarz" }), zb = zakresBandaza(bd, { dlugiRekaw: o.dlugiRekaw, rekawiczki: !!o.rekawiczki });
  const ak = o.akcesoria?.opaska; // opaska na nadgarstek z generatora akcesoriów (kolor + pasek) — pierścień zamiast farby na skórze
  if (!(o.dlugiRekaw && !lekka)) bandazOsoby3d(rig, o); // 2.3.0: przy długim rękawie dopiero po mankiecie (zawodnik3d) — inaczej bandaż w kolorze rękawa wchodził na mankiet
  const bdS = new Set<number>(bd && zb?.reka && zb.reka !== "tasma" ? (bd.strona === "obie" ? [1, -1] : bd.strona === "lewa" ? [1] : [-1]) : []);
  const tj = w.tejpy === "kostki" || (w.tejpy === "nadgarstki" && !o.dlugiRekaw) || (w.tejpy === "palce" && !o.rekawiczki) ? w.tejpy : null;
  if (tj === "kostki") zalozTejpy(rig, tj, o.skarpety ?? o.getry, lekka);
  const akS = new Set<number>(ak && !o.dlugiRekaw ? (ak.reka === "obie" ? [1, -1] : ak.reka === "lewa" ? [1] : [-1]) : []), tjS = ([1, -1] as (1 | -1)[]).filter((s) => !bdS.has(s) && !akS.has(s) && !(zb?.reka === "tasma" && (bd!.strona === "obie" || (bd!.strona === "lewa") === (s === 1)))); // 2.3.0: opaska zakrywa cały tejp — rysowany pod nią przebijał ją o 2,4 mm
  // 2.1.10: nadgarstki i palce — geometria (wyglad3d2110: pierścienie; palce — dwa środkowe palce razem), widać też w WebGPU
  if (tj === "nadgarstki" && tjS.length) pierscienNadgarstka(rig, tjS, "#f1efe8", "tasma", null, lekka, "tejpNadgarstka2110"); // pod bandażem tejpu nie widać
  if (tj === "palce") tejpPalcow(rig, lekka);
  // 2.1.14: frotka z logo marki butów (umowa osobista) — pierścień i rysunek opasek na ochraniaczach
  if (ak && akS.size) for (const [naB, n] of [[false, "opaskaNadgarstka2110"], [true, "opaskaNadgarstka2110b"]] as const) { const rk = ([1, -1] as (1 | -1)[]).filter((s) => akS.has(s) && bdS.has(s) === naB); if (rk.length) pierscienNadgarstka(rig, rk, ak.kolor, ak.rodzaj, ak.marka ?? null, lekka, n, naB ? ZAPAS_FROTKI_NA_BANDAZU : 0); } // 2.3.0: luz na bandaż tylko na ręce, która go ma
  const c = dz ? ({} as ReturnType<typeof cechyWygladu>) : cechyWygladu(o.dna);
  const dl = wygladOsoby(o.dna)?.v?.dlugosc; // krótkie włosy: gumka, kok i warkoczyki się nie trzymają (opis w kreatorze)
  const fm = c.fryzuraMecz && !o.lysy && !(c.fryzuraMecz !== "opaska" && dl != null && dl < 1.2) ? c.fryzuraMecz : null;
  // 2.1.13: opaska na włosy z jednego źródła (kreator → nawyk) — ta sama co na portrecie (rodzaj, kolor, siatka)
  // 2.1.14: logo marki butów z osobistej umowy (osoba sceny — ten sam id co buty w meczu; bez id — rejestr DNA jak portret)
  const ow = dz ? null : opaskaWlosowOsoby(o.dna, o.osoba && !o.osoba.startsWith("seed:") ? { id: o.osoba, dna: o.dna, wiek: o.wiek, bramkarz: o.rola === "bramkarz" } : undefined), op = fm === "opaska" ? null : ow?.rodzaj ?? null;
  if (op && !opaskaDopasowana(rig, ow!.kolor, op, lekka, ow!.marka)) opaskaNaWlosy(rig, op, ow!.kolor, lekka);
  if (fm) fryzuraMeczowa(rig, fm, o.wlosy ?? "#2b1d12", lekka, ow?.kolor, ow?.marka ?? null);
  if (c.plasterNos) plasterNaNosie(rig, c.plasterNos, lekka);
  if (w.opaskaRamie && !o.projekt && o.rola !== "bramkarz") opaskaNaRamieGeo(rig, w.opaskaRamie === "czarna" ? "#141414" : (o.dodatek && o.koszulka && o.dodatek.toLowerCase() !== o.koszulka.toLowerCase() ? o.dodatek : "#f4f4f4"), lekka);
  // getry nad kolano z NAWYKU (sceny bez pełnego ubioru meczowego). Z ubiorem decyduje wariant ubioru: warstwyPoUtworzeniu →
  // getryKompletu → wyglad3d2110.getryNadKolanemWariantu zdejmuje te siatki i kolor getra na skórze i zakłada wg ubioru (2.1.26, G47)
  const g = wariantGetrow(id, o.dna, { temp: 15 }, o.rola === "bramkarz", o.wiek);
  // 2.1.11: do kolana — kolor getra na skórze tuż pod rzepkę (nad siatką getra 0,506 m); nad kolano — także rękaw getra (geometria, WebGPU)
  const boso = !!rig.korzen.userData.boso; // 2.1.20: plaża (Przepis 4 BSWW) — bez getrów i ochraniaczy
  const pasG = boso ? null : pasGetraNaSkorze(rig, g.wariant, g.gora); // G135 cz. 3: jedno źródło z ubiorem (4K „do kolana” — bez malowania)
  if (pasG) rig.korzen.traverse((x) => { const sm = x as THREE.Mesh; if (sm.isMesh && sm.userData.czesc === "Skora") { const U = bieliznaWSkorze(sm.material as THREE.Material); U.uGetK.value.set(o.getry); U.uGetOd.value = pasG.od; U.uGetDo.value = pasG.do; U.uGetUkryj.value = pasG.ukryj ? 1 : 0; } });
  if (!boso && g.wariant === "nadKolano") getryNadKolanem(rig, o.getry, g.gora, lekka);
  // 2.2.0: górny brzeg getra 4K także w scenach bez pełnego ubioru (dres w szatni, rozmowy) — bez progu siatka getra szła aż na udo razem
  // z odsłoniętą tam skórą i obie warstwy przebijały się kropkami na zgiętym kolanie
  if (!boso && getrZeSkory4k(rig)) { const prog = Math.min(goraGetra4k(g.wariant, g.gora), (rig as { styl?: { getry?: number } }).styl?.getry ?? 9); rig.korzen.traverse((x) => { const m = x as THREE.Mesh; const u = m.isMesh && m.userData.czesc === "Getry" ? (m.material as THREE.Material).userData?.uProg as { value: number } | undefined : undefined; if (u) u.value = prog; }); }
  // tatuaż w miejscu z kreatora (ramię / łydka / szyja) — naklejka na siatce; łydka tylko przy zrolowanym getrze (odsłonięta skóra)
  if (c.tatuazMiejsce) tatuazNaklejka(rig, c.tatuazMiejsce, teksturaNaklejki(c.tatuazMotyw, o.dna, c.tatuazWielkosc, c.tatuazMiejsce !== "szyja"), c.tatuazWielkosc, lekka, g.wariant === "zrolowane" ? g.gora : null);
  return { wpuszczona: wp, tejpy: tj, opaska: op, fryzura: fm, plaster: c.plasterNos, tatuaz: c.tatuazMiejsce } as ReturnType<typeof nalozSprzetOsoby>;
}
/** nalozSprzetOsoby w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function nalozSprzetOsobyKroki(rig: Rig | undefined, o: OsobaSprzetu3d): Promise<{ wpuszczona: boolean; tejpy: string | null; opaska: string | null; fryzura?: string | null; plaster?: string | null; tatuaz?: string | null } | null> {
  if (!rig || o.cywil || o.sedzia || o.dna == null || (o.rola && o.rola !== "zawodnik" && o.rola !== "bramkarz" && o.rola !== "junior")) return null;
  if (pora()) await oddechKroku(); const id = o.osoba ?? `seed:${o.seed ?? 0}`, dz = !!o.dziecko, w = dz ? ({} as ReturnType<typeof wyborSprzetu>) : wyborSprzetu(o.dna), lekka = !!o.lekka; // 2.2.0: dziecko z eskorty i podający — sam strój, bez bandaży, tejpów, tatuaży i opasek z DNA zawodnika
  if (pora()) await oddechKroku(); const wp = !dz && koszulkaWpuszczona({ id, dna: o.dna }); if (pora()) await oddechKroku(); (await ustawKoszulkeKroki(rig, wp));
  // 2.1.14: bandaż na rękach — jedno źródło (akcesoria.bandazOsoby + zakresBandaza, te same co Ubior.bandaz i karta)
  if (pora()) await oddechKroku(); const bd = dz ? null : bandazOsoby({ id, dna: o.dna, bramkarz: o.rola === "bramkarz" }), zb = zakresBandaza(bd, { dlugiRekaw: o.dlugiRekaw, rekawiczki: !!o.rekawiczki });
  if (pora()) await oddechKroku(); const ak = o.akcesoria?.opaska; // opaska na nadgarstek z generatora akcesoriów (kolor + pasek) — pierścień zamiast farby na skórze
  if (pora()) await oddechKroku(); if (!(o.dlugiRekaw && !lekka)) (await bandazOsoby3dKroki(rig, o)); // 2.3.0: przy długim rękawie dopiero po mankiecie (zawodnik3d) — inaczej bandaż w kolorze rękawa wchodził na mankiet
  if (pora()) await oddechKroku(); const bdS = new Set<number>(bd && zb?.reka && zb.reka !== "tasma" ? (bd.strona === "obie" ? [1, -1] : bd.strona === "lewa" ? [1] : [-1]) : []);
  if (pora()) await oddechKroku(); const tj = w.tejpy === "kostki" || (w.tejpy === "nadgarstki" && !o.dlugiRekaw) || (w.tejpy === "palce" && !o.rekawiczki) ? w.tejpy : null;
  if (pora()) await oddechKroku(); if (tj === "kostki") zalozTejpy(rig, tj, o.skarpety ?? o.getry, lekka);
  if (pora()) await oddechKroku(); const akS = new Set<number>(ak && !o.dlugiRekaw ? (ak.reka === "obie" ? [1, -1] : ak.reka === "lewa" ? [1] : [-1]) : []), tjS = ([1, -1] as (1 | -1)[]).filter((s) => !bdS.has(s) && !akS.has(s) && !(zb?.reka === "tasma" && (bd!.strona === "obie" || (bd!.strona === "lewa") === (s === 1)))); // 2.3.0: opaska zakrywa cały tejp — rysowany pod nią przebijał ją o 2,4 mm
  // 2.1.10: nadgarstki i palce — geometria (wyglad3d2110: pierścienie; palce — dwa środkowe palce razem), widać też w WebGPU
  if (pora()) await oddechKroku(); if (tj === "nadgarstki" && tjS.length) (await pierscienNadgarstkaKroki(rig, tjS, "#f1efe8", "tasma", null, lekka, "tejpNadgarstka2110")); // pod bandażem tejpu nie widać
  if (pora()) await oddechKroku(); if (tj === "palce") tejpPalcow(rig, lekka);
  // 2.1.14: frotka z logo marki butów (umowa osobista) — pierścień i rysunek opasek na ochraniaczach
  if (pora()) await oddechKroku(); if (ak && akS.size) for (const [naB, n] of [[false, "opaskaNadgarstka2110"], [true, "opaskaNadgarstka2110b"]] as const) { if (poraP(kL1_)) await oddechKroku();  const rk = ([1, -1] as (1 | -1)[]).filter((s) => akS.has(s) && bdS.has(s) === naB); if (poraP(kL0_)) await oddechKroku(); if (rk.length) (await pierscienNadgarstkaKroki(rig, rk, ak.kolor, ak.rodzaj, ak.marka ?? null, lekka, n, naB ? ZAPAS_FROTKI_NA_BANDAZU : 0)); } // 2.3.0: luz na bandaż tylko na ręce, która go ma
  if (pora()) await oddechKroku(); const c = dz ? ({} as ReturnType<typeof cechyWygladu>) : cechyWygladu(o.dna);
  if (pora()) await oddechKroku(); const dl = wygladOsoby(o.dna)?.v?.dlugosc; // krótkie włosy: gumka, kok i warkoczyki się nie trzymają (opis w kreatorze)
  if (pora()) await oddechKroku(); const fm = c.fryzuraMecz && !o.lysy && !(c.fryzuraMecz !== "opaska" && dl != null && dl < 1.2) ? c.fryzuraMecz : null;
  // 2.1.13: opaska na włosy z jednego źródła (kreator → nawyk) — ta sama co na portrecie (rodzaj, kolor, siatka)
  // 2.1.14: logo marki butów z osobistej umowy (osoba sceny — ten sam id co buty w meczu; bez id — rejestr DNA jak portret)
  if (pora()) await oddechKroku(); const ow = dz ? null : opaskaWlosowOsoby(o.dna, o.osoba && !o.osoba.startsWith("seed:") ? { id: o.osoba, dna: o.dna, wiek: o.wiek, bramkarz: o.rola === "bramkarz" } : undefined), op = fm === "opaska" ? null : ow?.rodzaj ?? null;
  if (pora()) await oddechKroku(); if (op && !(await opaskaDopasowanaKroki(rig, ow!.kolor, op, lekka, ow!.marka))) opaskaNaWlosy(rig, op, ow!.kolor, lekka);
  if (pora()) await oddechKroku(); if (fm) fryzuraMeczowa(rig, fm, o.wlosy ?? "#2b1d12", lekka, ow?.kolor, ow?.marka ?? null);
  if (pora()) await oddechKroku(); if (c.plasterNos) (await plasterNaNosieKroki(rig, c.plasterNos, lekka));
  if (pora()) await oddechKroku(); if (w.opaskaRamie && !o.projekt && o.rola !== "bramkarz") opaskaNaRamieGeo(rig, w.opaskaRamie === "czarna" ? "#141414" : (o.dodatek && o.koszulka && o.dodatek.toLowerCase() !== o.koszulka.toLowerCase() ? o.dodatek : "#f4f4f4"), lekka);
  // getry nad kolano z NAWYKU (sceny bez pełnego ubioru meczowego). Z ubiorem decyduje wariant ubioru: warstwyPoUtworzeniu →
  // getryKompletu → wyglad3d2110.getryNadKolanemWariantu zdejmuje te siatki i kolor getra na skórze i zakłada wg ubioru (2.1.26, G47)
  if (pora()) await oddechKroku(); const g = wariantGetrow(id, o.dna, { temp: 15 }, o.rola === "bramkarz", o.wiek);
  // 2.1.11: do kolana — kolor getra na skórze tuż pod rzepkę (nad siatką getra 0,506 m); nad kolano — także rękaw getra (geometria, WebGPU)
  if (pora()) await oddechKroku(); const boso = !!rig.korzen.userData.boso; // 2.1.20: plaża (Przepis 4 BSWW) — bez getrów i ochraniaczy
  if (pora()) await oddechKroku(); const pasG = boso ? null : pasGetraNaSkorze(rig, g.wariant, g.gora); // G135 cz. 3: jedno źródło z ubiorem (4K „do kolana” — bez malowania)
  if (pora()) await oddechKroku(); if (pasG) rig.korzen.traverse((x) => { const sm = x as THREE.Mesh; if (sm.isMesh && sm.userData.czesc === "Skora") { const U = bieliznaWSkorze(sm.material as THREE.Material); U.uGetK.value.set(o.getry); U.uGetOd.value = pasG.od; U.uGetDo.value = pasG.do; U.uGetUkryj.value = pasG.ukryj ? 1 : 0; } });
  if (pora()) await oddechKroku(); if (!boso && g.wariant === "nadKolano") getryNadKolanem(rig, o.getry, g.gora, lekka);
  // 2.2.0: górny brzeg getra 4K także w scenach bez pełnego ubioru (dres w szatni, rozmowy) — bez progu siatka getra szła aż na udo razem
  // z odsłoniętą tam skórą i obie warstwy przebijały się kropkami na zgiętym kolanie
  if (pora()) await oddechKroku(); if (!boso && getrZeSkory4k(rig)) { if (pora()) await oddechKroku(); const prog = Math.min(goraGetra4k(g.wariant, g.gora), (rig as { styl?: { getry?: number } }).styl?.getry ?? 9); if (pora()) await oddechKroku(); rig.korzen.traverse((x) => { const m = x as THREE.Mesh; const u = m.isMesh && m.userData.czesc === "Getry" ? (m.material as THREE.Material).userData?.uProg as { value: number } | undefined : undefined; if (u) u.value = prog; }); }
  // tatuaż w miejscu z kreatora (ramię / łydka / szyja) — naklejka na siatce; łydka tylko przy zrolowanym getrze (odsłonięta skóra)
  if (pora()) await oddechKroku(); if (c.tatuazMiejsce) tatuazNaklejka(rig, c.tatuazMiejsce, teksturaNaklejki(c.tatuazMotyw, o.dna, c.tatuazWielkosc, c.tatuazMiejsce !== "szyja"), c.tatuazWielkosc, lekka, g.wariant === "zrolowane" ? g.gora : null);
  if (pora()) await oddechKroku(); return { wpuszczona: wp, tejpy: tj, opaska: op, fryzura: fm, plaster: c.plasterNos, tatuaz: c.tatuazMiejsce } as ReturnType<typeof nalozSprzetOsoby>;
}
