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
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import { wygladOsoby, wyborSprzetu } from "../../engine/wygladOsoby";
import { koszulkaWpuszczona } from "../../engine/generatorUbioru";
import { wariantGetrow, WYSOKOSC_GETRA } from "../../engine/kompletMeczowy/getry";
import { bieliznaWSkorze } from "./bielizna3d";
import { cechyWygladu } from "../../engine/wygladDodatki";
import { bandazOsoby, opaskaWlosowOsoby, zakresBandaza } from "../../engine/generatorKorkow/akcesoria";
import { ZAPAS_FROTKI_NA_BANDAZU, bandazNaRekach, fryzuraMeczowa, getryNadKolanem, opaskaDopasowana, pasGetraNaSkorze, opaskaNaRamieGeo, pierscienNadgarstka, plasterNaNosie, tatuazNaklejka, tejpPalcow, getrZeSkory4k, goraGetra4k } from "./wyglad3d2110";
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
  g = geo.clone(); const pa = g.getAttribute("position") as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); f(v); pa.setXYZ(i, v.x, v.y, v.z); }
  pa.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); g.userData = { ...geo.userData, zrodloP21: geo, wariantP21: klucz };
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

/** 2.1.20: postać 4K — pas spodenek (górny brzeg siatki „Spodenki”, generuj.py) i koszulka wpuszczona: dół koszulki (poniżej pasa)
 *  zwężony do środka spodenek, tuż nad pasem lekko bufiasta; spodenki — pas o 1,5 cm wyżej i o 3% szerszy (nachodzi na koszulkę). */
export const PAS_SPODENEK_4K = 1.046;
export function koszulkaWpuszczona4k(p: THREE.Vector3) {
  // nad pasem lekko bufiasta; od pasa w dół schowana pod spodenkami — zwężona do wnętrza ciała (pod pasem niewidoczna, bez przebić)
  const b = Math.max(0, 1 - Math.abs(p.y - (PAS_SPODENEK_4K + 0.025)) / 0.025), t = ss(PAS_SPODENEK_4K + 0.012, PAS_SPODENEK_4K - 0.01, p.y), s = (1 + 0.02 * b) * (1 - 0.2 * t);
  if (s !== 1) { p.x *= s; p.z = 0.02 + (p.z - 0.02) * s; }
  if (t > 0) p.y = Math.max(p.y, PAS_SPODENEK_4K - 0.05 * t); // dół nie zwisa pod pasem
}
export function pasSpodenekWyzej4k(p: THREE.Vector3) { const t = ss(PAS_SPODENEK_4K - 0.08, PAS_SPODENEK_4K, p.y); if (t <= 0) return; p.y += 0.02 * t; const s = 1 + 0.035 * t; p.x *= s; p.z = 0.017 + (p.z - 0.017) * s; }
function ustawKoszulke(rig: Rig, wpuszczona: boolean) {
  rig.korzen.traverse((o) => {
    const sm = o as THREE.SkinnedMesh; if (!sm.isMesh) return; const cz = sm.userData.czesc;
    if (cz !== "Koszulka" && cz !== "Spodenki") return;
    const zr = (sm.geometry.userData.zrodloP21 as THREE.BufferGeometry | undefined) ?? sm.geometry;
    if (zr.userData.postac4k) { // 2.1.20 (sesja 5): postać 4K — strój dopasowany w generatorze (koszulka NA spodenkach; pas spodenek 1,046 m)
      if (cz === "Koszulka") sm.geometry = wpuszczona ? przeksztalc(zr, "wpuszczona4k", koszulkaWpuszczona4k) : zr;
      else sm.geometry = wpuszczona ? przeksztalc(zr, "pasWyzej4k", pasSpodenekWyzej4k) : zr;
      return;
    }
    if (cz === "Koszulka") sm.geometry = wpuszczona ? przeksztalc(zr, "wpuszczona", koszulkaWpuszczonaGeo) : przeksztalc(zr, "naWierzchu", koszulkaNaWierzchu);
    else sm.geometry = wpuszczona ? przeksztalc(zr, "pasWyzej", pasSpodenekWyzej) : przeksztalc(zr, "pasNizej", pasSpodenekPodKoszulka);
  });
  rig.korzen.userData.koszulkaWpuszczona = wpuszczona;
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
  rig.korzen.traverse((o) => { const sm = o as THREE.Mesh; if (!sm.isMesh || (sm.userData.czesc !== "Koszulka" && sm.userData.czesc !== "Spodenki")) return; const zr = sm.geometry.userData.zrodloP21 as THREE.BufferGeometry | undefined; if (zr) sm.geometry = zr; });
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
  if (bd && zb) bandazNaRekach(rig, bd.strona === "obie" ? [1, -1] : bd.strona === "lewa" ? [1] : [-1], zb, o.bandazKolor ?? o.termo ?? o.koszulka ?? "#f1efe8", !!o.lekka, !!o.akcesoria?.opaska && !o.dlugiRekaw && !zb.reka);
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
  const bdS = new Set<number>(bd && zb?.reka ? (bd.strona === "obie" ? [1, -1] : bd.strona === "lewa" ? [1] : [-1]) : []);
  const tj = w.tejpy === "kostki" || (w.tejpy === "nadgarstki" && !o.dlugiRekaw) || (w.tejpy === "palce" && !o.rekawiczki) ? w.tejpy : null;
  if (tj === "kostki") zalozTejpy(rig, tj, o.skarpety ?? o.getry, lekka);
  const akS = new Set<number>(ak && !o.dlugiRekaw ? (ak.reka === "obie" ? [1, -1] : ak.reka === "lewa" ? [1] : [-1]) : []), tjS = ([1, -1] as (1 | -1)[]).filter((s) => !bdS.has(s) && !akS.has(s)); // 2.3.0: opaska zakrywa cały tejp — rysowany pod nią przebijał ją o 2,4 mm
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
