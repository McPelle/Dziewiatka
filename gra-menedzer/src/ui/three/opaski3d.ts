// P20b — opaski na ochraniacze i taśma jako PRAWDZIWA geometria (życzenie gracza: „mają odstawać od nogi jak prawdziwa opaska
// i naprawdę trzymać ochraniacz”). Dotąd opaska była rysunkiem na getrze (wyglądała jak nadruk). Teraz:
//  • getr kompletu meczowego dostaje zagęszczoną, gładką siatkę (trójkąty PN — krzywe z normalnych, jedna na model, w pamięci
//    podręcznej): wypukłość płytki ochraniacza pod getrem jest gładka i wyraźna, bez schodków niskiej siatki modelu;
//  • opaska i taśma to osobna siatka-pierścień owinięta wokół łydki NA getrze: przekrój getra na wysokości pasa (wygładzony
//    szereg Fouriera — bez fasetek), wewnętrzna krawędź schowana 2,5 mm w getrze (getr pod opaską jest ściśnięty), zewnętrzna
//    4 mm nad getrem (opaska) albo zwoje 2,2 mm + 0,7 mm na każdy kolejny zwój (taśma) — każdy zwój odstaje schodkiem;
//  • krawędzie pasa to DOKŁADNIE płaszczyzny y = const (wiersze profilu, nie przecięcia trójkątów) — idealnie poziome, równe,
//    bez ząbków; zaokrąglony brzeg (ćwierć okręgu) łapie światło, ścianka od spodu jest w cieniu (okluzja w atrybucie);
//  • pierścień jest SkinnedMesh na tym samym szkielecie i z tymi samymi wagami co getr (wagi z przekroju) — idzie za łydką
//    w każdej animacji, nie „odpływa”; dziecko siatki getra (ta sama widoczność, LOD, lustro);
//  • wysokości pasów liczy silnik z płytki ochraniacza (kompletMeczowy/getry: pozycjeOpasek) — opaska leży na krawędzi płytki.
// Kolor, nadruk marki, rzep i zwoje rysuje ta sama funkcja co dotąd (OPASKA_GLSL ↔ port TSL „opaska”), z tych samych uniformów.
import { pora, oddechKroku, poraP, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce(), kL12_ = miejsce(), kL13_ = miejsce(), kL14_ = miejsce(), kL15_ = miejsce(), kL16_ = miejsce(), kL17_ = miejsce(), kL18_ = miejsce(), kL19_ = miejsce(), kL20_ = miejsce(), kL21_ = miejsce(), kL22_ = miejsce(), kL23_ = miejsce(), kL24_ = miejsce(), kL25_ = miejsce(), kL26_ = miejsce(), kL27_ = miejsce(), kL28_ = miejsce(), kL29_ = miejsce(), kL30_ = miejsce(), kL31_ = miejsce(), kL32_ = miejsce(), kL33_ = miejsce(), kL34_ = miejsce(), kL35_ = miejsce(), kL36_ = miejsce(), kL37_ = miejsce(), kL38_ = miejsce();
import * as THREE from "three";
import { PROPORCJA_NAPISU_MARKI } from "./teksturaLogo";
import { oznaczTSL } from "./renderer/zgodnosc";
import { bajtyGeometrii, limitBajtow, PamiecMB } from "../obraz3d/budzet";

/** Pas opaski/taśmy na getrze (m, poza spoczynkowa): y0–y1, rodzaj 1 opaska / 2 taśma, zwoje taśmy, i: 0 pod kolanem, 1 nad kostką. */
export interface PasOpaski { y0: number; y1: number; rodzaj: 1 | 2; zw: number; i: 0 | 1 }
/** Płytka ochraniacza pod getrem: od–do (m) i wypchnięcie getra (m). */
export interface PlytkaOchr { od: number; do: number; g: number }

// ——— wymiary (m) ———
/** Grubość opaski ponad getrem (tkana gumka z lamówką — w grze lekko przesadzona, żeby była czytelna z kamery). */
export const GRUBOSC_OPASKI = 0.0016; // 2.2.0: 4 mm → 1,6 mm (pomiar: z luzem i ściśniętym getrem odstawała 5,6 mm — wyglądała jak mankiet)
/** Taśma: pierwszy zwój nad getrem i przyrost na każdy kolejny zwój (zakładka leży na poprzednim zwoju). */
export const GRUBOSC_TASMY = 0.0022, PRZYROST_ZWOJU = 0.0007;
/** Wewnętrzna krawędź pierścienia schowana w getrze (getr pod opaską ściśnięty) — bez szczeliny i bez prześwitu. */
export const WCISK = 0.0025;
const N_KAT = 48; // próbek po obwodzie
const PROMIEN_ZAOKR = 0.0007, PROMIEN_ZAOKR_T = 0.0006;

// ——— wypukłość płytki ochraniacza (ta sama funkcja co GLSL_WYPUKLOSC i port TSL) ———
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Przejście krawędzi płytki (m): dół i góra. */
export const PRZEJSCIE_PLYTKI = 0.022; // 2.2.0: 15 → 22 mm (krótszy brzeg wyglądał z boku łydki jak schodek na getrze)
/** Boczne brzegi płytki (składowa z normalnej goleni). 2.2.0: płytka obejmuje przód goleni i ma czytelny, łagodny brzeg po bokach — dawne 0,08–0,72 rozmywało go na pół łydki i ochraniacza nie było widać. WZÓR:
 *  oficjalna galeria klubu (lechpoznan.pl, XII 2026): getr leży gładko, przód goleni szerszy i płaski, brzeg ledwie zaznaczony. MODEL: liczby. */
export const BOK_PLYTKI = [0.3, 0.62] as const;
/** Wypchnięcie getra przez płytkę (m) na wysokości y przy składowej z normalnej (przód goleni = 1). */
export function wypukloscPlytki(y: number, nz: number, p: PlytkaOchr): number {
  if (p.g <= 0 || p.od > 5) return 0;
  return p.g * ss(p.od, p.od + PRZEJSCIE_PLYTKI, y) * (1 - ss(p.do - PRZEJSCIE_PLYTKI, p.do, y)) * ss(BOK_PLYTKI[0], BOK_PLYTKI[1], nz) * (0.7 + 0.3 * ss(0.5, 0.95, nz));
}
/** GLSL (vertex i fragment): wypukłość płytki i jej analityczne nachylenie (pochodne funkcji, nie ekranu — gładko i bez ząbków).
 *  uNag.xy — od/do płytki, uNagG — wypchnięcie. Vertex: `nagWypukl(position.y, nz)`; fragment: `nagNachylenie(y, nz, nx)`. */
export const GLSL_WYPUKLOSC = `
float nagSs(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float nagSd(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return 6.0 * t * (1.0 - t) / (b - a); }
float nagA(float y) { return nagSs(uNag.x, uNag.x + ${PRZEJSCIE_PLYTKI}, y) * (1.0 - nagSs(uNag.y - ${PRZEJSCIE_PLYTKI}, uNag.y, y)); }
float nagF(float nz) { return nagSs(${BOK_PLYTKI[0]}, ${BOK_PLYTKI[1]}, nz) * (0.7 + 0.3 * nagSs(0.5, 0.95, nz)); }
float nagWypukl(float y, float nz) { return uNagG * nagA(y) * nagF(nz); }
// nachylenie wypukłości: x — dD/dy (w górę łydki), y — dD/ds (po obwodzie, ku +x z przodu); liczone PER PIKSEL z wysokości
// i normalnej modelu (nie z wierzchołków: na rzadkiej siatce dawało to piłokształtne cienie, nie z pochodnych ekranu: ząbki)
vec2 nagNachylenie(float y, float nz, float nx) {
  if (uNagG <= 0.0 || uNag.x > 5.0) return vec2(0.0);
  float s1 = nagSs(uNag.x, uNag.x + ${PRZEJSCIE_PLYTKI}, y), s2 = nagSs(uNag.y - ${PRZEJSCIE_PLYTKI}, uNag.y, y);
  float dA = nagSd(uNag.x, uNag.x + ${PRZEJSCIE_PLYTKI}, y) * (1.0 - s2) - s1 * nagSd(uNag.y - ${PRZEJSCIE_PLYTKI}, uNag.y, y);
  float f1 = nagSs(${BOK_PLYTKI[0]}, ${BOK_PLYTKI[1]}, nz), f2 = 0.7 + 0.3 * nagSs(0.5, 0.95, nz);
  float dF = nagSd(${BOK_PLYTKI[0]}, ${BOK_PLYTKI[1]}, nz) * f2 + f1 * 0.3 * nagSd(0.5, 0.95, nz);
  float R = mix(0.036, 0.05, clamp((y - 0.2) / 0.25, 0.0, 1.0)); // promień łydki (łuk po obwodzie)
  return vec2(uNagG * dA * f1 * f2, uNagG * s1 * (1.0 - s2) * dF * (-nx) / R);
}`;

// ——— zagęszczona, gładka siatka getra (trójkąty PN: Vlachos i in. 2001 — powierzchnia sześcienna z pozycji i normalnych) ———
const KRZYWIZNA_OD = 0.205, KRZYWIZNA_DO = 0.462;
const zageszczone = new WeakMap<THREE.BufferGeometry, Map<number, THREE.BufferGeometry>>();
type Wagi = Map<number, number>;
function wagiWierzcholka(si: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, sw: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number): Wagi {
  const m: Wagi = new Map(); for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > 0) { const j = si.getComponent(i, k); m.set(j, (m.get(j) ?? 0) + w); } } return m;
}
function mieszajWagi(ws: Wagi[], b: number[]): [number[], number[]] {
  const m: Wagi = new Map(); ws.forEach((w, k) => { if (b[k] <= 0) return; for (const [j, x] of w) m.set(j, (m.get(j) ?? 0) + x * b[k]); });
  const top = [...m].sort((a, c) => c[1] - a[1]).slice(0, 4); const s = top.reduce((a, c) => a + c[1], 0) || 1;
  const idx = [0, 0, 0, 0], wg = [0, 0, 0, 0]; top.forEach(([j, x], k) => { idx[k] = j; wg[k] = x / s; }); if (!top.length) wg[0] = 1;
  return [idx, wg];
}
/** Getr kompletu: siatka modelu (≈ 480 trójkątów, rzędy co ~2,7 cm) zagęszczona `n`× na krawędź i wygładzona (PN) — wypukłość
 *  płytki i ściśnięcie pod opaską są gładkie. Jedna na siatkę źródłową i stopień (wszyscy zawodnicy ją współdzielą). */
export function zageszczonyGetr(geo: THREE.BufferGeometry, n: number): THREE.BufferGeometry {
  let m = zageszczone.get(geo); if (!m) { m = new Map(); zageszczone.set(geo, m); }
  const g0 = m.get(n); if (g0) return g0;
  const krzDo = (geo.userData?.krzywiznaDo as number | undefined) ?? KRZYWIZNA_DO; // 2.1.27 (G135 cz. 5): getr z powierzchni nogi — bez podwójnego mankietu, PN na całej długości
  const P = geo.getAttribute("position"), Nn = geo.getAttribute("normal"), UV = geo.getAttribute("uv"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  const ind = geo.index ? Array.from(geo.index.array as ArrayLike<number>) : Array.from({ length: P.count }, (_, i) => i);
  // normalne zespawane po pozycji (szwy UV): krzywe krawędzi takie same z obu stron — siatka bez pęknięć
  const klucz = (i: number) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`;
  const sumN = new Map<string, THREE.Vector3>();
  for (let i = 0; i < P.count; i++) { const k = klucz(i); const v = sumN.get(k) ?? new THREE.Vector3(); v.add(new THREE.Vector3(Nn.getX(i), Nn.getY(i), Nn.getZ(i))); sumN.set(k, v); }
  const pos = (i: number) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)), nor = (i: number) => sumN.get(klucz(i))!.clone().normalize();
  const oP: number[] = [], oN: number[] = [], oUV: number[] = [], oSI: number[] = [], oSW: number[] = [], oI: number[] = [], oKI: number[] = [], oKB: number[] = [];
  const t = new THREE.Vector3(), tn = new THREE.Vector3();
  for (let f = 0; f < ind.length; f += 3) {
    const [a, b, c] = [ind[f], ind[f + 1], ind[f + 2]];
    const P1 = pos(a), P2 = pos(b), P3 = pos(c), N1 = nor(a), N2 = nor(b), N3 = nor(c);
    // krzywizna PN tylko w pasie łydki: górny mankiet i obręb (podwójna dzianina — dwie warstwy blisko siebie) zostają płaskie,
    // inaczej warstwa wewnętrzna przebija zewnętrzną; krawędź decyduje sama o sobie — po obu stronach ta sama krzywa (bez pęknięć)
    const bez = (Pi: THREE.Vector3, Pj: THREE.Vector3) => Math.min(Pi.y, Pj.y) < KRZYWIZNA_OD || Math.max(Pi.y, Pj.y) > krzDo;
    const w = (Pi: THREE.Vector3, Pj: THREE.Vector3, Ni: THREE.Vector3) => (bez(Pi, Pj) ? 0 : Pj.clone().sub(Pi).dot(Ni));
    const bb = (Pi: THREE.Vector3, Pj: THREE.Vector3, Ni: THREE.Vector3) => Pi.clone().multiplyScalar(2).add(Pj).sub(Ni.clone().multiplyScalar(w(Pi, Pj, Ni))).divideScalar(3);
    const b210 = bb(P1, P2, N1), b120 = bb(P2, P1, N2), b021 = bb(P2, P3, N2), b012 = bb(P3, P2, N3), b102 = bb(P3, P1, N3), b201 = bb(P1, P3, N1);
    const E = b210.clone().add(b120).add(b021).add(b012).add(b102).add(b201).divideScalar(6), V = P1.clone().add(P2).add(P3).divideScalar(3);
    const plaski = bez(P1, P2) && bez(P2, P3) && bez(P3, P1);
    const b111 = plaski ? V.clone() : E.clone().add(E.clone().sub(V).multiplyScalar(0.5));
    const nv = (Pi: THREE.Vector3, Pj: THREE.Vector3, Ni: THREE.Vector3, Nj: THREE.Vector3) => { const d = Pj.clone().sub(Pi); const v = (2 * d.dot(Ni.clone().add(Nj))) / Math.max(1e-12, d.dot(d)); return Ni.clone().add(Nj).sub(d.multiplyScalar(v)).normalize(); };
    const n110 = nv(P1, P2, N1, N2), n011 = nv(P2, P3, N2, N3), n101 = nv(P3, P1, N3, N1);
    const W = [wagiWierzcholka(SI, SW, a), wagiWierzcholka(SI, SW, b), wagiWierzcholka(SI, SW, c)];
    const baza = oP.length / 3, id = (i: number, j: number) => baza + (i * (2 * n + 3 - i)) / 2 + j; // i — wiersz (ku P3), j — kolumna
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
      const v = i / n, u = j / n, ww = 1 - u - v; // ww — P1, u — P2, v — P3
      t.set(0, 0, 0).addScaledVector(P1, ww ** 3).addScaledVector(P2, u ** 3).addScaledVector(P3, v ** 3)
        .addScaledVector(b210, 3 * ww * ww * u).addScaledVector(b120, 3 * ww * u * u).addScaledVector(b201, 3 * ww * ww * v)
        .addScaledVector(b021, 3 * u * u * v).addScaledVector(b102, 3 * ww * v * v).addScaledVector(b012, 3 * u * v * v).addScaledVector(b111, 6 * ww * u * v);
      tn.set(0, 0, 0).addScaledVector(N1, ww * ww).addScaledVector(N2, u * u).addScaledVector(N3, v * v).addScaledVector(n110, ww * u).addScaledVector(n011, u * v).addScaledVector(n101, ww * v).normalize();
      oP.push(t.x, t.y, t.z); oN.push(tn.x, tn.y, tn.z);
      if (UV) oUV.push(UV.getX(a) * ww + UV.getX(b) * u + UV.getX(c) * v, UV.getY(a) * ww + UV.getY(b) * u + UV.getY(c) * v);
      const [si, sw] = mieszajWagi(W, [ww, u, v]); oSI.push(...si); oSW.push(...sw); oKI.push(a, b, c); oKB.push(ww, u, v);
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      oI.push(id(i, j), id(i, j + 1), id(i + 1, j));
      if (j < n - i - 1) oI.push(id(i, j + 1), id(i + 1, j + 1), id(i + 1, j));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(oP, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(oN, 3));
  if (UV) g.setAttribute("uv", new THREE.Float32BufferAttribute(oUV, 2));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(oSI, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(oSW, 4));
  g.setIndex(oI); g.userData.zageszczona = geo; g.userData.kotwice = { i: Uint32Array.from(oKI), b: Float32Array.from(oKB) } satisfies Kotwice;
  const z = zespolona(g); z.name = `${geo.name || "Getry"}|PN${n}`; m.set(n, z); return z;
}
/** zageszczonyGetr w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function zageszczonyGetrKroki(geo: THREE.BufferGeometry, n: number): Promise<THREE.BufferGeometry> {
  let m = zageszczone.get(geo); if (pora()) await oddechKroku(); if (!m) { if (pora()) await oddechKroku(); m = new Map(); if (pora()) await oddechKroku(); zageszczone.set(geo, m); }
  if (pora()) await oddechKroku(); const g0 = m.get(n); if (pora()) await oddechKroku(); if (g0) return g0;
  if (pora()) await oddechKroku(); const krzDo = (geo.userData?.krzywiznaDo as number | undefined) ?? KRZYWIZNA_DO; // 2.1.27 (G135 cz. 5): getr z powierzchni nogi — bez podwójnego mankietu, PN na całej długości
  if (pora()) await oddechKroku(); const P = geo.getAttribute("position"), Nn = geo.getAttribute("normal"), UV = geo.getAttribute("uv"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  if (pora()) await oddechKroku(); const ind = geo.index ? Array.from(geo.index.array as ArrayLike<number>) : Array.from({ length: P.count }, (_, i) => i);
  // normalne zespawane po pozycji (szwy UV): krzywe krawędzi takie same z obu stron — siatka bez pęknięć
  if (pora()) await oddechKroku(); const klucz = (i: number) => `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`;
  if (pora()) await oddechKroku(); const sumN = new Map<string, THREE.Vector3>();
  if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL3_)) await oddechKroku();  const k = klucz(i); if (poraP(kL0_)) await oddechKroku(); const v = sumN.get(k) ?? new THREE.Vector3(); if (poraP(kL1_)) await oddechKroku(); v.add(new THREE.Vector3(Nn.getX(i), Nn.getY(i), Nn.getZ(i))); if (poraP(kL2_)) await oddechKroku(); sumN.set(k, v); }
  if (pora()) await oddechKroku(); const pos = (i: number) => new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)), nor = (i: number) => sumN.get(klucz(i))!.clone().normalize();
  if (pora()) await oddechKroku(); const oP: number[] = [], oN: number[] = [], oUV: number[] = [], oSI: number[] = [], oSW: number[] = [], oI: number[] = [], oKI: number[] = [], oKB: number[] = [];
  if (pora()) await oddechKroku(); const t = new THREE.Vector3(), tn = new THREE.Vector3();
  if (pora()) await oddechKroku(); for (let f = 0; f < ind.length; f += 3) { if (poraP(kL15_)) await oddechKroku(); 
    const [a, b, c] = [ind[f], ind[f + 1], ind[f + 2]];
    if (poraP(kL4_)) await oddechKroku(); const P1 = pos(a), P2 = pos(b), P3 = pos(c), N1 = nor(a), N2 = nor(b), N3 = nor(c);
    // krzywizna PN tylko w pasie łydki: górny mankiet i obręb (podwójna dzianina — dwie warstwy blisko siebie) zostają płaskie,
    // inaczej warstwa wewnętrzna przebija zewnętrzną; krawędź decyduje sama o sobie — po obu stronach ta sama krzywa (bez pęknięć)
    const bez = (Pi: THREE.Vector3, Pj: THREE.Vector3) => Math.min(Pi.y, Pj.y) < KRZYWIZNA_OD || Math.max(Pi.y, Pj.y) > krzDo;
    const w = (Pi: THREE.Vector3, Pj: THREE.Vector3, Ni: THREE.Vector3) => (bez(Pi, Pj) ? 0 : Pj.clone().sub(Pi).dot(Ni));
    const bb = (Pi: THREE.Vector3, Pj: THREE.Vector3, Ni: THREE.Vector3) => Pi.clone().multiplyScalar(2).add(Pj).sub(Ni.clone().multiplyScalar(w(Pi, Pj, Ni))).divideScalar(3);
    if (poraP(kL5_)) await oddechKroku(); const b210 = bb(P1, P2, N1), b120 = bb(P2, P1, N2), b021 = bb(P2, P3, N2), b012 = bb(P3, P2, N3), b102 = bb(P3, P1, N3), b201 = bb(P1, P3, N1);
    if (poraP(kL6_)) await oddechKroku(); const E = b210.clone().add(b120).add(b021).add(b012).add(b102).add(b201).divideScalar(6), V = P1.clone().add(P2).add(P3).divideScalar(3);
    if (poraP(kL7_)) await oddechKroku(); const plaski = bez(P1, P2) && bez(P2, P3) && bez(P3, P1);
    if (poraP(kL8_)) await oddechKroku(); const b111 = plaski ? V.clone() : E.clone().add(E.clone().sub(V).multiplyScalar(0.5));
    const nv = (Pi: THREE.Vector3, Pj: THREE.Vector3, Ni: THREE.Vector3, Nj: THREE.Vector3) => { const d = Pj.clone().sub(Pi); const v = (2 * d.dot(Ni.clone().add(Nj))) / Math.max(1e-12, d.dot(d)); return Ni.clone().add(Nj).sub(d.multiplyScalar(v)).normalize(); };
    if (poraP(kL9_)) await oddechKroku(); const n110 = nv(P1, P2, N1, N2), n011 = nv(P2, P3, N2, N3), n101 = nv(P3, P1, N3, N1);
    if (poraP(kL10_)) await oddechKroku(); const W = [wagiWierzcholka(SI, SW, a), wagiWierzcholka(SI, SW, b), wagiWierzcholka(SI, SW, c)];
    const baza = oP.length / 3, id = (i: number, j: number) => baza + (i * (2 * n + 3 - i)) / 2 + j; // i — wiersz (ku P3), j — kolumna
    if (poraP(kL12_)) await oddechKroku(); for (let i = 0; i <= n; i++) { if (poraP(kL11_)) await oddechKroku(); for (let j = 0; j <= n - i; j++) {
      const v = i / n, u = j / n, ww = 1 - u - v; // ww — P1, u — P2, v — P3
      t.set(0, 0, 0).addScaledVector(P1, ww ** 3).addScaledVector(P2, u ** 3).addScaledVector(P3, v ** 3)
        .addScaledVector(b210, 3 * ww * ww * u).addScaledVector(b120, 3 * ww * u * u).addScaledVector(b201, 3 * ww * ww * v)
        .addScaledVector(b021, 3 * u * u * v).addScaledVector(b102, 3 * ww * v * v).addScaledVector(b012, 3 * u * v * v).addScaledVector(b111, 6 * ww * u * v);
      tn.set(0, 0, 0).addScaledVector(N1, ww * ww).addScaledVector(N2, u * u).addScaledVector(N3, v * v).addScaledVector(n110, ww * u).addScaledVector(n011, u * v).addScaledVector(n101, ww * v).normalize();
      oP.push(t.x, t.y, t.z); oN.push(tn.x, tn.y, tn.z);
      if (UV) oUV.push(UV.getX(a) * ww + UV.getX(b) * u + UV.getX(c) * v, UV.getY(a) * ww + UV.getY(b) * u + UV.getY(c) * v);
      const [si, sw] = mieszajWagi(W, [ww, u, v]); oSI.push(...si); oSW.push(...sw); oKI.push(a, b, c); oKB.push(ww, u, v);
    } }
    if (poraP(kL14_)) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL13_)) await oddechKroku(); for (let j = 0; j < n - i; j++) {
      oI.push(id(i, j), id(i, j + 1), id(i + 1, j));
      if (j < n - i - 1) oI.push(id(i, j + 1), id(i + 1, j + 1), id(i + 1, j));
    } }
  }
  if (pora()) await oddechKroku(); const g = new THREE.BufferGeometry();
  if (pora()) await oddechKroku(); g.setAttribute("position", new THREE.Float32BufferAttribute(oP, 3)); if (pora()) await oddechKroku(); g.setAttribute("normal", new THREE.Float32BufferAttribute(oN, 3));
  if (pora()) await oddechKroku(); if (UV) g.setAttribute("uv", new THREE.Float32BufferAttribute(oUV, 2));
  if (pora()) await oddechKroku(); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(oSI, 4)); if (pora()) await oddechKroku(); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(oSW, 4));
  if (pora()) await oddechKroku(); g.setIndex(oI); if (pora()) await oddechKroku(); g.userData.zageszczona = geo; if (pora()) await oddechKroku(); g.userData.kotwice = { i: Uint32Array.from(oKI), b: Float32Array.from(oKB) } satisfies Kotwice;
  if (pora()) await oddechKroku(); const z = zespolona(g); if (pora()) await oddechKroku(); z.name = `${geo.name || "Getry"}|PN${n}`; if (pora()) await oddechKroku(); m.set(n, z); if (pora()) await oddechKroku(); return z;
}
/** 2.2.0 UBIÓR: skąd wierzchołek bierze zmianę kształtu osoby — trójkąt siatki źródłowej (i: 3 na wierzchołek) i wagi (b). */
interface Kotwice { i: Uint32Array; b: Float32Array }
/** Wspólne wierzchołki sąsiednich płatów w jeden (pozycja + UV): ~3× mniej danych — geometria osoby (naKsztaltOsoby) jest tania. */
function zespolona(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = g.getAttribute("position"), UV = g.getAttribute("uv"), n = P.count, mapa = new Map<string, number>(), na = new Uint32Array(n), st: number[] = [];
  for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 1e6)},${Math.round(P.getY(i) * 1e6)},${Math.round(P.getZ(i) * 1e6)},${UV ? `${Math.round(UV.getX(i) * 1e5)},${Math.round(UV.getY(i) * 1e5)}` : ""}`;
    let j = mapa.get(k); if (j === undefined) { j = st.length; mapa.set(k, j); st.push(i); } na[i] = j; }
  const h = new THREE.BufferGeometry(); h.userData = { ...g.userData };
  for (const [nz, a] of Object.entries(g.attributes)) { const c = a.itemSize, zr = a.array as Float32Array, o = new (zr.constructor as { new (n: number): Float32Array })(st.length * c); st.forEach((i, j) => { for (let q = 0; q < c; q++) o[j * c + q] = zr[i * c + q]; }); h.setAttribute(nz, new THREE.BufferAttribute(o, c)); }
  const k0 = g.userData.kotwice as Kotwice, k1: Kotwice = { i: new Uint32Array(st.length * 3), b: new Float32Array(st.length * 3) };
  st.forEach((i, j) => { for (let q = 0; q < 3; q++) { k1.i[j * 3 + q] = k0.i[i * 3 + q]; k1.b[j * 3 + q] = k0.b[i * 3 + q]; } }); h.userData.kotwice = k1;
  h.setIndex(Array.from(g.index!.array as ArrayLike<number>, (i) => na[i])); return h;
}
/** Kotwice pierścienia opasek: najbliższy punkt siatki źródłowej getra (raz na geometrię pierścienia). */
function kotwicePierscienia(g: THREE.BufferGeometry, zr: THREE.BufferGeometry): Kotwice {
  const got = g.userData.kotwice as Kotwice | undefined; if (got) return got;
  const P = g.getAttribute("position"), Z = zr.getAttribute("position"), I = zr.index, nT = (I ? I.count : Z.count) / 3, id = (t: number, j: number) => (I ? I.getX(t * 3 + j) : t * 3 + j);
  let mn = 9, mx = -9; for (let i = 0; i < P.count; i++) { mn = Math.min(mn, P.getY(i)); mx = Math.max(mx, P.getY(i)); }
  const tr: { v: [number, number, number]; t: THREE.Triangle; y0: number; y1: number; zn: number }[] = [], w = (i: number) => new THREE.Vector3(Z.getX(i), Z.getY(i), Z.getZ(i));
  for (let t = 0; t < nT; t++) { const v: [number, number, number] = [id(t, 0), id(t, 1), id(t, 2)], T = new THREE.Triangle(w(v[0]), w(v[1]), w(v[2])), y0 = Math.min(T.a.y, T.b.y, T.c.y), y1 = Math.max(T.a.y, T.b.y, T.c.y);
    if (y1 < mn - 0.01 || y0 > mx + 0.01 || T.getArea() < 1e-10) continue; tr.push({ v, t: T, y0, y1, zn: Math.sign(T.a.x + T.b.x + T.c.x) }); }
  const k: Kotwice = { i: new Uint32Array(P.count * 3), b: new Float32Array(P.count * 3) }, p = new THREE.Vector3(), q = new THREE.Vector3(), b = new THREE.Vector3(), qN = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { p.set(P.getX(i), P.getY(i), P.getZ(i)); let best = 9, naj: (typeof tr)[number] | null = null;
    for (const x of tr) { if (p.y < x.y0 - 0.01 || p.y > x.y1 + 0.01 || x.zn !== Math.sign(p.x)) continue; x.t.closestPointToPoint(p, q); const d = q.distanceToSquared(p); if (d < best) { best = d; naj = x; qN.copy(q); } }
    if (!naj) continue; naj.t.getBarycoord(qN, b); k.i.set(naj.v, i * 3); k.b.set([b.x, b.y, b.z], i * 3); }
  g.userData.kotwice = k; return k;
}
/** kotwicePierscienia w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function kotwicePierscieniaKroki(g: THREE.BufferGeometry, zr: THREE.BufferGeometry): Promise<Kotwice> {
  const got = g.userData.kotwice as Kotwice | undefined; if (pora()) await oddechKroku(); if (got) return got;
  if (pora()) await oddechKroku(); const P = g.getAttribute("position"), Z = zr.getAttribute("position"), I = zr.index, nT = (I ? I.count : Z.count) / 3, id = (t: number, j: number) => (I ? I.getX(t * 3 + j) : t * 3 + j);
  if (pora()) await oddechKroku(); let mn = 9, mx = -9; if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL26_)) await oddechKroku();  mn = Math.min(mn, P.getY(i)); if (poraP(kL25_)) await oddechKroku(); mx = Math.max(mx, P.getY(i)); }
  if (pora()) await oddechKroku(); const tr: { v: [number, number, number]; t: THREE.Triangle; y0: number; y1: number; zn: number }[] = [], w = (i: number) => new THREE.Vector3(Z.getX(i), Z.getY(i), Z.getZ(i));
  if (pora()) await oddechKroku(); for (let t = 0; t < nT; t++) { if (poraP(kL29_)) await oddechKroku();  const v: [number, number, number] = [id(t, 0), id(t, 1), id(t, 2)], T = new THREE.Triangle(w(v[0]), w(v[1]), w(v[2])), y0 = Math.min(T.a.y, T.b.y, T.c.y), y1 = Math.max(T.a.y, T.b.y, T.c.y);
    if (poraP(kL27_)) await oddechKroku(); if (y1 < mn - 0.01 || y0 > mx + 0.01 || T.getArea() < 1e-10) continue; if (poraP(kL28_)) await oddechKroku(); tr.push({ v, t: T, y0, y1, zn: Math.sign(T.a.x + T.b.x + T.c.x) }); }
  if (pora()) await oddechKroku(); const k: Kotwice = { i: new Uint32Array(P.count * 3), b: new Float32Array(P.count * 3) }, p = new THREE.Vector3(), q = new THREE.Vector3(), b = new THREE.Vector3(), qN = new THREE.Vector3();
  if (pora()) await oddechKroku(); for (let i = 0; i < P.count; i++) { if (poraP(kL38_)) await oddechKroku();  p.set(P.getX(i), P.getY(i), P.getZ(i)); let best = 9, naj: (typeof tr)[number] | null = null;
    if (poraP(kL34_)) await oddechKroku(); for (const x of tr) { if (p.y < x.y0 - 0.01 || p.y > x.y1 + 0.01 || x.zn !== Math.sign(p.x)) continue; if (poraP(kL30_)) await oddechKroku(); x.t.closestPointToPoint(p, q); if (poraP(kL31_)) await oddechKroku(); const d = q.distanceToSquared(p); if (poraP(kL33_)) await oddechKroku(); if (d < best) { best = d; naj = x; if (poraP(kL32_)) await oddechKroku(); qN.copy(q); } }
    if (!naj) continue; if (poraP(kL35_)) await oddechKroku(); naj.t.getBarycoord(qN, b); if (poraP(kL36_)) await oddechKroku(); k.i.set(naj.v, i * 3); if (poraP(kL37_)) await oddechKroku(); k.b.set([b.x, b.y, b.z], i * 3); }
  if (pora()) await oddechKroku(); g.userData.kotwice = k; if (pora()) await oddechKroku(); return k;
}
/** 2.2.0 UBIÓR: kształt osoby (morfy budowy: waga, mięśnie, brzuch, wiek…) na zagęszczonym getrze i opasce. Zagęszczona siatka nie
 *  miała morfów, więc skóra i skarpeta szły za budową, a getr zostawał w kształcie bazowym — odstawał nawet o centymetr (pomiar:
 *  2,5 mm w spoczynku → 7–13 mm), stąd czarna szpara nad brzegiem getra i nad skarpetą. Zmiana liczona z siatki źródłowej (te same
 *  morfy co skóra) i złożona w JEDEN morf osoby z wagą 1 (nie 81 warstw tekstury na kolejną geometrię); `position` zostaje bazowe,
 *  więc wysokości w shaderach (próg getra, opaski, płytka) liczą się jak na skórze. Brak aktywnych morfów — wspólna geometria. */
import { dodajMorf } from "../mecz2/silnik/obraz/szybkieWczytanie";
export function naKsztaltOsoby(g: THREE.BufferGeometry, zr: THREE.BufferGeometry, wplywy?: ArrayLike<number> | null): THREE.BufferGeometry {
  const M = zr.morphAttributes.position, akt: number[] = []; if (!M?.length || !wplywy) return g;
  for (let j = 0; j < M.length && j < wplywy.length; j++) if (Math.abs(wplywy[j]) > 1e-4) akt.push(j);
  if (!akt.length) return g;
  const Z = zr.getAttribute("position"), nz = Z.count, d = new Float32Array(nz * 3), rel = zr.morphTargetsRelative;
  for (const j of akt) { const m = M[j], w = wplywy[j]; if (rel && m.count === nz) { dodajMorf(d, m as never, w); continue; } for (let i = 0; i < nz; i++) { d[i * 3] += w * (m.getX(i) - (rel ? 0 : Z.getX(i))); d[i * 3 + 1] += w * (m.getY(i) - (rel ? 0 : Z.getY(i))); d[i * 3 + 2] += w * (m.getZ(i) - (rel ? 0 : Z.getZ(i))); } }
  const k = (g.userData.kotwice as Kotwice | undefined) ?? kotwicePierscienia(g, zr), n = g.getAttribute("position").count, o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { const w = k.b[i * 3 + r], v = k.i[i * 3 + r] * 3; if (w) for (let q = 0; q < 3; q++) o[i * 3 + q] += w * d[v + q]; }
  const h = new THREE.BufferGeometry(); for (const [nz2, a] of Object.entries(g.attributes)) h.setAttribute(nz2, a);
  const mo = new THREE.BufferAttribute(o, 3); mo.name = "osoba"; h.morphAttributes.position = [mo]; h.morphTargetsRelative = true;
  h.setIndex(g.index); h.name = g.name; h.userData = { ...g.userData, osobista: true };
  return h;
}
/** naKsztaltOsoby w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function naKsztaltOsobyKroki(g: THREE.BufferGeometry, zr: THREE.BufferGeometry, wplywy?: ArrayLike<number> | null): Promise<THREE.BufferGeometry> {
  const M = zr.morphAttributes.position, akt: number[] = []; if (pora()) await oddechKroku(); if (!M?.length || !wplywy) return g;
  if (pora()) await oddechKroku(); for (let j = 0; j < M.length && j < wplywy.length; j++) { if (poraP(kL16_)) await oddechKroku(); if (Math.abs(wplywy[j]) > 1e-4) akt.push(j); }
  if (pora()) await oddechKroku(); if (!akt.length) return g;
  if (pora()) await oddechKroku(); const Z = zr.getAttribute("position"), nz = Z.count, d = new Float32Array(nz * 3), rel = zr.morphTargetsRelative;
  if (pora()) await oddechKroku(); for (const j of akt) { if (poraP(kL21_)) await oddechKroku();  const m = M[j], w = wplywy[j]; if (poraP(kL17_)) await oddechKroku(); if (rel && m.count === nz) { dodajMorf(d, m as never, w); continue; } if (poraP(kL20_)) await oddechKroku(); for (let i = 0; i < nz; i++) { d[i * 3] += w * (m.getX(i) - (rel ? 0 : Z.getX(i))); if (poraP(kL18_)) await oddechKroku(); d[i * 3 + 1] += w * (m.getY(i) - (rel ? 0 : Z.getY(i))); if (poraP(kL19_)) await oddechKroku(); d[i * 3 + 2] += w * (m.getZ(i) - (rel ? 0 : Z.getZ(i))); } }
  if (pora()) await oddechKroku(); const k = (g.userData.kotwice as Kotwice | undefined) ?? (await kotwicePierscieniaKroki(g, zr)), n = g.getAttribute("position").count, o = new Float32Array(n * 3);
  if (pora()) await oddechKroku(); for (let i = 0; i < n; i++) { if (poraP(kL23_)) await oddechKroku(); for (let r = 0; r < 3; r++) { const w = k.b[i * 3 + r], v = k.i[i * 3 + r] * 3; if (poraP(kL22_)) await oddechKroku(); if (w) for (let q = 0; q < 3; q++) o[i * 3 + q] += w * d[v + q]; } }
  if (pora()) await oddechKroku(); const h = new THREE.BufferGeometry(); if (pora()) await oddechKroku(); for (const [nz2, a] of Object.entries(g.attributes)) { if (poraP(kL24_)) await oddechKroku(); h.setAttribute(nz2, a); }
  if (pora()) await oddechKroku(); const mo = new THREE.BufferAttribute(o, 3); if (pora()) await oddechKroku(); mo.name = "osoba"; if (pora()) await oddechKroku(); h.morphAttributes.position = [mo]; if (pora()) await oddechKroku(); h.morphTargetsRelative = true;
  if (pora()) await oddechKroku(); h.setIndex(g.index); if (pora()) await oddechKroku(); h.name = g.name; if (pora()) await oddechKroku(); h.userData = { ...g.userData, osobista: true };
  if (pora()) await oddechKroku(); return h;
}

// ——— przekrój getra płaszczyzną y = const ———
interface PunktPrzekroju { x: number; z: number; nz: number; w: Wagi }
type Odcinek = [PunktPrzekroju, PunktPrzekroju];
// 2.1.24 (sesja 2, płynność „Klub”): zakres y każdego trójkąta liczony raz na geometrię — trójkąt, który nie sięga poziomu y, nie
// daje odcinka (krawędź przecina y tylko, gdy min < y ≤ max), więc pomijamy go bez liczenia; kolejność i wartości odcinków te same
// (bit w bit). Do tego pamięć przekrojów dla DOKŁADNEJ wartości y (ta sama siatka getra u wielu postaci — SkeletonUtils dzieli geometrie).
const zakresyTrojkatow = new WeakMap<THREE.BufferGeometry, { mn: Float64Array; mx: Float64Array; wersja: number }>();
// 2.1.25 (G24): przekroje w pamięci z limitem w MB (budzet.ts: 12 MB, słaby telefon 4 MB) zamiast 400 wpisów na siatkę (~16 MB sterty
// po kilkudziesięciu zawodnikach). Klucz: siatka + jej wersja + DOKŁADNE y; wyrzucony przekrój liczy się od nowa tak samo (bit w bit).
const BAJTY_ODCINKA = 640; // dwa punkty (x, z, nz) z mapą wag kości + para — szacunek sterty V8
const przekroje = new PamiecMB<string, Odcinek[]>("przekroje", () => limitBajtow("przekroje"));
function wersjaSiatki(geo: THREE.BufferGeometry): number { const P = geo.getAttribute("position") as THREE.BufferAttribute; return (P.version ?? 0) * 1e6 + (geo.index?.version ?? 0) * 1e3 + P.count; }
function przekroj(geo: THREE.BufferGeometry, y: number): Odcinek[] {
  const wer = wersjaSiatki(geo), k = `${geo.uuid}|${wer}|${y}`;
  const gotowy = przekroje.get(k); if (gotowy) return gotowy;
  const wynik = przekrojLicz(geo, y, wer); return przekroje.set(k, wynik, 64 + wynik.length * BAJTY_ODCINKA);
}
function przekrojLicz(geo: THREE.BufferGeometry, y: number, wer: number): Odcinek[] {
  const P = geo.getAttribute("position"), Nn = geo.getAttribute("normal"), SI = geo.getAttribute("skinIndex"), SW = geo.getAttribute("skinWeight");
  const ind = geo.index ? (geo.index.array as ArrayLike<number>) : null, nT = (ind ? ind.length : P.count) / 3, out: Odcinek[] = [];
  let zk = zakresyTrojkatow.get(geo);
  if (!zk || zk.wersja !== wer) { const mn = new Float64Array(nT), mx = new Float64Array(nT);
    for (let f = 0; f < nT; f++) { const a = P.getY(ind ? ind[f * 3] : f * 3), b = P.getY(ind ? ind[f * 3 + 1] : f * 3 + 1), c = P.getY(ind ? ind[f * 3 + 2] : f * 3 + 2); mn[f] = Math.min(a, b, c); mx[f] = Math.max(a, b, c); }
    zk = { mn, mx, wersja: wer }; zakresyTrojkatow.set(geo, zk); }
  const { mn, mx } = zk;
  const pkt = (i: number, j: number): PunktPrzekroju => { const yi = P.getY(i), yj = P.getY(j), t = (y - yi) / (yj - yi);
    const w: Wagi = new Map(); for (const [k, s] of [[i, 1 - t], [j, t]] as const) for (const [b, x] of wagiWierzcholka(SI, SW, k)) w.set(b, (w.get(b) ?? 0) + x * s);
    return { x: P.getX(i) + (P.getX(j) - P.getX(i)) * t, z: P.getZ(i) + (P.getZ(j) - P.getZ(i)) * t, nz: Nn.getZ(i) + (Nn.getZ(j) - Nn.getZ(i)) * t, w }; };
  for (let f = 0; f < nT; f++) {
    if (!(mn[f] < y && mx[f] >= y)) continue; // żadna krawędź nie przecina y (bez zmiany wyniku)
    const v = [0, 1, 2].map((k) => (ind ? ind[f * 3 + k] : f * 3 + k)); const pts: PunktPrzekroju[] = [];
    for (let k = 0; k < 3; k++) { const i = v[k], j = v[(k + 1) % 3], yi = P.getY(i), yj = P.getY(j); if ((yi < y) !== (yj < y)) pts.push(pkt(i, j)); }
    if (pts.length === 2) out.push([pts[0], pts[1]]);
  }
  return out;
}
/** Promień przekroju od środka (cx, cz) pod kątem a (0 — przód +z, π — tył): najdalsze przecięcie promienia z odcinkami. */
function promien(odc: Odcinek[], cx: number, cz: number, a: number): PunktPrzekroju & { r: number } | null {
  const dx = Math.sin(a), dz = Math.cos(a); let best: (PunktPrzekroju & { r: number }) | null = null;
  for (const [p, q] of odc) {
    const ex = q.x - p.x, ez = q.z - p.z, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-12) continue;
    const ox = p.x - cx, oz = p.z - cz, r = (ox * ez - oz * ex) / den, s = (ox * dz - oz * dx) / den;
    if (r <= 0 || s < -1e-6 || s > 1 + 1e-6) continue;
    if (!best || r > best.r) { const w: Wagi = new Map(); for (const [b, x] of p.w) w.set(b, (w.get(b) ?? 0) + x * (1 - s)); for (const [b, x] of q.w) w.set(b, (w.get(b) ?? 0) + x * s);
      best = { r, x: cx + dx * r, z: cz + dz * r, nz: p.nz + (q.nz - p.nz) * s, w }; }
  }
  return best;
}
/** Wygładzenie promienia po obwodzie (szereg Fouriera do rzędu 6) i miejscowe podniesienie tak, by krzywa nigdzie nie weszła w getr. */
function wygladz(r: number[]): number[] {
  const n = r.length, K = 6, A: number[] = [], B: number[] = [];
  for (let k = 0; k <= K; k++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = (2 * Math.PI * k * i) / n; a += r[i] * Math.cos(t); b += r[i] * Math.sin(t); } A.push((a * (k ? 2 : 1)) / n); B.push((b * 2) / n); }
  const f = r.map((_, i) => { let s = A[0]; for (let k = 1; k <= K; k++) { const t = (2 * Math.PI * k * i) / n; s += A[k] * Math.cos(t) + B[k] * Math.sin(t); } return s; });
  // 2.2.0: podniesienie tylko tam, gdzie krzywa weszłaby w getr (dawniej największy brak z całego obwodu podnosił CAŁY pierścień i brzeg
  // odstawał jak mankiet); brak rozlany na sąsiednie kąty (okno ±4 z zanikiem), żeby nie robił ząbków
  const brak = r.map((x, i) => Math.max(0, x - f[i]));
  return f.map((x, i) => { let d = 0; for (let k = -4; k <= 4; k++) d = Math.max(d, brak[(i + k + n) % n] * (1 - (k * k) / 25)); return x + d; });
}

// ——— profil przekroju pierścienia: (y, odsunięcie od getra, normalna 2D [na zewnątrz, w górę], okluzja) ———
export type Profil = { y: number; o: number; nr: number; ny: number; ao: number; brk?: boolean }[];
/** Profil przekroju pasa (2.1.14: eksport — ten sam profil dla frotek i bandaży na rękach; rodzaj 3 jak 1 — gumka z zaokrąglonym brzegiem). */
export function profil(p: Omit<PasOpaski, "rodzaj"> & { rodzaj: 1 | 2 | 3 }): Profil {
  const out: Profil = [], luk = (yc: number, oc: number, R: number, a0: number, a1: number, kroki: number) => {
    for (let k = 0; k <= kroki; k++) { const a = a0 + ((a1 - a0) * k) / kroki; out.push({ y: yc + Math.sin(a) * R, o: oc + Math.cos(a) * R, nr: Math.cos(a), ny: Math.sin(a), ao: 0.78 + 0.22 * Math.max(0, Math.cos(a)) }); } };
  if (p.rodzaj !== 2) {
    const T = GRUBOSC_OPASKI, c = PROMIEN_ZAOKR;
    out.push({ y: p.y0, o: -WCISK, nr: 0, ny: -1, ao: 0.45 });
    luk(p.y0 + c, T - c, c, -Math.PI / 2, 0, 4);
    luk(p.y1 - c, T - c, c, 0, Math.PI / 2, 4);
    out.push({ y: p.y1, o: -WCISK, nr: 0, ny: 1, ao: 0.6 });
    return out;
  }
  const zw = Math.max(1, p.zw), hz = (p.y1 - p.y0) / zw, c = PROMIEN_ZAOKR_T;
  out.push({ y: p.y0, o: -WCISK, nr: 0, ny: -1, ao: 0.45 });
  for (let k = 0; k < zw; k++) {
    const yk = p.y0 + k * hz, T = GRUBOSC_TASMY + k * PRZYROST_ZWOJU;
    if (k > 0) out.push({ y: yk, o: T - PRZYROST_ZWOJU, nr: 0, ny: -1, ao: 0.6, brk: true }); // schodek: spód kolejnego zwoju
    luk(yk + c, T - c, c, -Math.PI / 2, 0, 3);
    if (k < zw - 1) out.push({ y: yk + hz, o: T, nr: 1, ny: 0, ao: 0.9 }); // grzbiet zwoju pod następnym (cień zakładki)
  }
  const Tn = GRUBOSC_TASMY + (zw - 1) * PRZYROST_ZWOJU;
  luk(p.y1 - c, Tn - c, c, 0, Math.PI / 2, 3);
  out.push({ y: p.y1, o: -WCISK, nr: 0, ny: 1, ao: 0.6 });
  return out;
}

// 2.1.25 (G24): limit w MB (budzet.ts: 16 MB, słaby telefon 6 MB) zamiast 160 wpisów; wyrzucona geometria — dispose() jak dotąd
const geoOpasek = new PamiecMB<string, THREE.BufferGeometry>("opaski", () => limitBajtow("opaski"), (g) => g.dispose());
((globalThis as { __poMeczu?: Set<() => void> }).__poMeczu ??= new Set()).add(() => { geoOpasek.wyczysc(); przekroje.wyczysc(); });
/** Pierścienie opasek/taśmy dla siatki getra (obie nogi, oba pasy): jedna geometria na rozmiar (siatka, pasy w 0,1 mm, płytka). */
export function geometriaOpasek(getr: THREE.BufferGeometry, pasy: PasOpaski[], pl: PlytkaOchr): THREE.BufferGeometry | null {
  const k = `${getr.uuid}|${pasy.map((p) => [p.y0, p.y1].map((x) => Math.round(x * 1e4)).join(":") + `:${p.rodzaj}:${p.zw}:${p.i}`).join("/")}|${[pl.od, pl.do, pl.g].map((x) => Math.round(x * 1e4)).join(":")}`;
  const z = geoOpasek.get(k); if (z) return z;
  const oP: number[] = [], oN: number[] = [], oSI: number[] = [], oSW: number[] = [], oOp: number[] = [], oI: number[] = [];
  const cache = new Map<number, Odcinek[]>(), prz = (y: number) => { const q = Math.round(y * 1e5); let o = cache.get(q); if (!o) { o = przekroj(getr, y); cache.set(q, o); } return o; };
  for (const p of pasy) {
    const prof = profil(p), ym = (p.y0 + p.y1) / 2, odcM = prz(ym);
    for (const strona of [-1, 1]) {
      const noga = (o: Odcinek[]) => o.filter(([a, b]) => (a.x + b.x) * strona > 0);
      const om = noga(odcM); if (om.length < 6) continue;
      // środek łydki: środek długości krzywej przekroju
      let sx = 0, sz = 0, sl = 0; for (const [a, b] of om) { const l = Math.hypot(b.x - a.x, b.z - a.z); sx += ((a.x + b.x) / 2) * l; sz += ((a.z + b.z) / 2) * l; sl += l; }
      const cx = sx / sl, cz = sz / sl;
      // promień pasa (getr + wypukłość płytki) na dole i górze; w środku pas nigdy nie wchodzi w getr (próbki co ~5 mm)
      const ryY = (y: number) => { const o = noga(prz(y)); const h = Array.from({ length: N_KAT }, (_, i) => promien(o, cx, cz, (2 * Math.PI * i) / N_KAT));
        if (h.some((x) => !x)) return null; const surowy = h.map((x) => x!.r + wypukloscPlytki(y, x!.nz, pl));
        return { r: wygladz(surowy), surowy, h: h as (PunktPrzekroju & { r: number })[] }; };
      const d0 = ryY(p.y0 + 0.0002), d1 = ryY(p.y1 - 0.0002); if (!d0 || !d1) continue;
      // 2.2.0: luz na wypukłość łydki liczony osobno dla każdego kąta (dawniej największy z całego obwodu podnosił cały pas — brzeg
      // odstawał od getra jak luźny mankiet); wygładzony po obwodzie, nigdy poniżej własnej wypukłości
      const podS = new Array<number>(N_KAT).fill(0); for (let s = 1; s < 6; s++) { const t = s / 6, dm = ryY(p.y0 + (p.y1 - p.y0) * t); if (!dm) continue; for (let i = 0; i < N_KAT; i++) podS[i] = Math.max(podS[i], dm.r[i] - (d0.r[i] * (1 - t) + d1.r[i] * t)); }
      const podW = wygladz(podS), pod = podS.map((x, i) => Math.max(x, podW[i]));
      const R = (i: number, t: number) => d0.r[i] * (1 - t) + d1.r[i] * t + pod[i] * Math.min(1, 6 * Math.min(t, 1 - t));
      const rSr = d0.r.reduce((a, b) => a + b, 0) / N_KAT;
      const baza = oP.length / 3, nP = prof.length;
      for (let i0 = 0; i0 <= N_KAT; i0++) { // kolumna N_KAT = kolumna 0 z kątem 2π (szew bez zawijania kąta w interpolacji)
        const i = i0 % N_KAT, a = (2 * Math.PI * i0) / N_KAT, sa = Math.sin(a), ca = Math.cos(a);
        // normalna pozioma krzywej r(a): prostopadła do stycznej (dr/da z sąsiadów)
        const ip = (i + 1) % N_KAT, im = (i + N_KAT - 1) % N_KAT, dr = (R(ip, 0.5) - R(im, 0.5)) / ((4 * Math.PI) / N_KAT), r0 = R(i, 0.5);
        const tx = dr * sa + r0 * ca, tz = dr * ca - r0 * sa, tl = Math.hypot(tx, tz) || 1, nx = tz / tl, nz = -tx / tl; // (tx,tz) obrócone o -90°
        const nzz = nx * sa + nz * ca < 0 ? -1 : 1; // na zewnątrz
        const spad = (d1.r[i] - d0.r[i]) / (p.y1 - p.y0); // pochylenie pasa (łydka zwęża się ku kostce, płytka)
        const [si, sw] = mieszajWagi([d0.h[i].w, d1.h[i].w], [0.5, 0.5]);
        for (const q of prof) {
          // ścianka (o < 0) sięga aż do getra: elastyczny pas przechodzi nad wklęsłością łydki jak prawdziwa opaska, bez prześwitu
          const t = (q.y - p.y0) / (p.y1 - p.y0), dno = (t < 0.5 ? d0.surowy[i] - R(i, 0) : d1.surowy[i] - R(i, 1)) - WCISK;
          const rr = R(i, t) - (p.rodzaj === 1 ? 0.0006 : 0) + (q.o < 0 ? Math.min(q.o, dno) : q.o); // 2.2.0: opaska wciska się w getr (ściśnięty o 1,2 mm — ubior3d opScisk)
          oP.push(cx + sa * rr, q.y, cz + ca * rr);
          const fr = q.nr, fy = q.ny - q.nr * spad; const nl = Math.hypot(fr, fy) || 1;
          oN.push((nx * nzz * fr) / nl, fy / nl, (nz * nzz * fr) / nl);
          oSI.push(...si); oSW.push(...sw);
          oOp.push(q.y, a, p.i + Math.min(0.99, rSr + q.o + 0.0005), q.ao);
        }
      }
      for (let i = 0; i < N_KAT; i++) { const j = i + 1; for (let k2 = 0; k2 < nP - 1; k2++) {
        const a0 = prof[k2], a1 = prof[k2 + 1]; if (a1.brk && Math.abs(a1.y - a0.y) < 1e-7 && Math.abs(a1.o - a0.o) < 1e-7) continue;
        const v00 = baza + i * nP + k2, v01 = v00 + 1, v10 = baza + j * nP + k2, v11 = v10 + 1;
        oI.push(v00, v10, v01, v01, v10, v11); // na zewnątrz (kąt rośnie od +z ku +x)
      } }
    }
  }
  if (!oP.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(oP, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(oN, 3));
  g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(oSI, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(oSW, 4));
  g.setAttribute("aOp", new THREE.Float32BufferAttribute(oOp, 4)); g.setIndex(oI); g.name = "opaskiP20b";
  return geoOpasek.set(k, g, bajtyGeometrii(g));
}

/** Rysunek opaski/taśmy (P20, przeniesiony z ubior3d w 2.1.14 — JEDNA funkcja dla opasek na ochraniaczach, frotek na nadgarstkach
 *  i bandaży): P = (y0, y1, rodzaj, koniec): rodzaj 1 — opaska na rzep (gumka, lamówka, nadruk marki, patka rzepu), 2 — taśma (równe
 *  zwoje; 2.3.0: P.w ≥ 5 — taśma i bandaż na ręce: matowe, miękki cień zakładki zamiast cienkiej kreski, bez połysku krawędzi), 3 — opaska bez rzepu (frotka/opaska elastyczna: gumka, lamówka, nadruk marki mniejszy — 40% wysokości pasa). */
export const OPASKA_GLSL = `
float opWrap(float a) { return mod(a + 3.14159265, 6.2831853) - 3.14159265; }
float opAA(float y) { return max(fwidth(y), 0.00025); }
float opMaska(vec4 P, float y, float a) { if (P.z < 0.5) return 0.0; float e = opAA(y);
  return smoothstep(P.x - e * 0.5, P.x + e * 0.5, y) * (1.0 - smoothstep(P.y - e * 0.5, P.y + e * 0.5, y)); }
float opHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// nadruk producenta: logo powtarzane równo na łuku poza patką rzepu (nieparzysta liczba — jedno zawsze na środku przodu)
float opLogo(float a, float v, float r, float hB, float tabC, float tabL, float skL) {
  float skala = fwidth(v) * hB, daleko = 1.0 - smoothstep(0.0012, 0.0028, skala); vec2 gA = vec2(dFdx(a), dFdy(a)) * r, gV = vec2(dFdx(v), dFdy(v)) * hB; if (abs(gA.x) > r) gA.x = 0.0; if (abs(gA.y) > r) gA.y = 0.0; // 2.2.0: pochodne przed rozgałęzieniem (powtarzany nadruk miał skoki mipmap), z daleka napis zanika zamiast rozpadać się na kropki
  float lh = hB * skL, lw = lh * ${PROPORCJA_NAPISU_MARKI.toFixed(1)};
  float L = 6.2831853 * r - tabL - 0.02; // łuk bez patki i odsłoniętego rzepu
  float n = max(1.0, 2.0 * floor((L / (lw * 1.25) - 1.0) * 0.5) + 1.0), sp = L / n;
  float s = mod(a - tabC, 6.2831853) * r - (0.5 * tabL + 0.02);
  if (s < 0.0 || s > L) return 0.0;
  float k = floor(s / sp), du = (s - (k + 0.5) * sp) / lw + 0.5, dv = (v - 0.5) * hB / lh + 0.5;
  if (du <= 0.0 || du >= 1.0 || dv <= 0.0 || dv >= 1.0) return 0.0;
  return textureGrad(uOpLogo, vec2(du, dv), vec2(gA.x / lw, gV.x / lh), vec2(gA.y / lw, gV.y / lh)).a * daleko;
}
vec3 opKolor(vec4 P, vec3 K, float zw, float y, float a, vec3 base, float logo, float r) {
  if (P.z < 0.5) return base;
  float e = opAA(y);
  float cien = (1.0 - smoothstep(0.0, 0.006, P.x - y)) * step(y, P.x) + 0.6 * (1.0 - smoothstep(0.0, 0.004, y - P.y)) * step(P.y, y);
  float m = opMaska(P, y, a);
  vec3 b = base * (1.0 - 0.45 * cien * cien * (1.0 - m)); // P20b: cień pod odstającą opaską (pod spodem szerszy, nad — wąski)
  if (m <= 0.0) return b;
  float hB = P.y - P.x, v = clamp((y - P.x) / hB, 0.0, 1.0);
  float lum = dot(K, vec3(0.299, 0.587, 0.114));
  float drob = 1.0 - smoothstep(0.0003, 0.0012, e); // drobne detale tylko z bliska (bez mory z daleka)
  vec3 c;
  if (P.z < 1.5 || P.z > 2.5) { // ——— opaska: gumka + lamówka + nadruk + rzep (rodzaj 3 — bez rzepu i patki) ———
    float bezRz = step(2.5, P.z);
    c = K * (lum > 0.6 ? 0.9 : 1.0);
    c *= 0.93 + 0.1 * smoothstep(0.5, 0.0, abs(v - 0.5)); // wypukły grzbiet gumki łapie światło
    c *= 1.0 - drob * 0.05 * (0.5 + 0.5 * sin((y - P.x) * 4200.0)); // gęsty splot gumki
    float lam = 1.0 - smoothstep(0.0016 - e, 0.0016 + e, min(y - P.x, P.y - y)); // lamówka 1,6 mm na obu brzegach
    c = mix(c, K * (lum > 0.6 ? 0.7 : 0.78) + (lum < 0.15 ? vec3(0.025) : vec3(0.0)), lam);
    float tabC = 3.14159265 + P.w * 0.08, tabL = 0.04, d = opWrap(a - tabC) * r; // patka rzepu 4 cm na środku tyłu
    vec3 druk = lum > 0.55 ? vec3(0.07) : vec3(0.96);
    if (logo > 0.5) { float l = opLogo(a, v, r, hB, tabC, tabL, bezRz > 0.5 ? 0.4 : 0.74); c = mix(c, druk, l * (1.0 - lam)); }
    // odsłonięty pas rzepu (2 cm za końcem patki): włochata, matowa faktura w kolorze opaski, wyraźnie ciemniejsza, z obwódką
    float rz = step(0.5 * tabL, d) * (1.0 - step(0.5 * tabL + 0.02, d)) * step(0.14, v) * (1.0 - step(0.86, v)) * (1.0 - bezRz);
    float fuzz = opHash(floor(vec2(a * r, y) * 1600.0));
    float rzB = rz * (1.0 - smoothstep(0.0007, 0.0007 + e, min(min(d - 0.5 * tabL, 0.5 * tabL + 0.02 - d), min(v - 0.14, 0.86 - v) * hB)));
    c = mix(c, K * (lum > 0.6 ? 0.58 : 0.62) * (0.8 + 0.35 * fuzz) + (lum < 0.15 ? vec3(0.035) : vec3(0.0)), rz);
    c *= 1.0 - 0.3 * rzB;
    // patka: zaokrąglony koniec (SDF prostokąta z promieniem), przeszycie w ramkę, cień pod końcem patki
    vec2 q = vec2(d, (v - 0.5) * hB), hb = vec2(0.5 * tabL, 0.5 * hB - 0.0008);
    vec2 qq = abs(q) - hb + 0.004; float sdf = length(max(qq, 0.0)) + min(max(qq.x, qq.y), 0.0) - 0.004;
    float pk = (1.0 - smoothstep(-e, e, sdf)) * (1.0 - bezRz);
    float cienPatki = (1.0 - smoothstep(0.0, 0.0028, sdf)) * step(0.0, sdf) * step(0.0, d) * (1.0 - bezRz);
    c *= 1.0 - 0.6 * cienPatki;
    vec3 pc = K * (lum > 0.6 ? 0.86 : 0.95) * (0.95 + 0.07 * smoothstep(0.5, 0.0, abs(v - 0.5)));
    float sz = abs(sdf + 0.0026); float nic = (1.0 - smoothstep(0.00025, 0.00025 + e, sz)) * step(0.5, fract((abs(q.x) + abs(q.y)) * 520.0));
    pc = mix(pc, lum > 0.55 ? K * 0.45 : min(K * 1.8 + 0.25, vec3(1.0)), nic * (lum > 0.55 ? 1.0 : 0.4)); // przeszycie w ramkę (na ciemnej opasce przygaszone — biała kreska wyglądała jak dziurkowanie)
    pc *= 1.0 - 0.4 * (1.0 - smoothstep(0.0, 0.0012, abs(sdf))); // brzeg patki
    c = mix(c, pc, pk);
  } else { // ——— taśma: równe poziome zwoje, prosta krawędź każdego zwoju, koniec prostym cięciem ———
    float hz = hB / zw, s = (y - P.x) / hz, f = fract(s), dz = f * hz; // dz — odległość (m) od dolnej krawędzi zwoju
    c = K * (lum > 0.6 ? 0.88 : 1.0) * (0.95 + 0.06 * smoothstep(0.0, 1.0, f));
    float kr = (1.0 - smoothstep(0.0005, 0.0005 + e, dz)) * step(0.5, s); // krawędź zakładki (zwój leży na poprzednim)
    float pod = (1.0 - smoothstep(0.0005, 0.0005 + e, hz - dz)) * step(s, zw - 0.5); // cień pod kolejnym zwojem
    float mk = step(5.0, P.w); // miękki bandaż na ręce
    c *= 1.0 - 0.24 * max(kr, pod * 0.5) * (1.0 - 0.6 * mk);
    c *= 1.0 - mk * (0.15 * pow(1.0 - smoothstep(0.0, 0.007, hz - dz), 1.6) * step(s, zw - 0.5) + drob * 0.035 * (0.5 + 0.5 * sin((y - P.x) * 5200.0)));
    c *= 1.0 + 0.06 * (smoothstep(0.0005, 0.0014, dz) * (1.0 - smoothstep(0.0014, 0.003, dz))) * step(0.5, s); // światło na grzbiecie zakładki
    float dE = opWrap(a - P.w) * r;
    float koniec = step(zw - 1.0, s) * (1.0 - smoothstep(0.00035, 0.00035 + e, abs(dE)));
    c *= 1.0 - (0.45 - 0.25 * mk) * koniec - 0.15 * step(zw - 1.0, s) * step(0.0, dE) * (1.0 - smoothstep(0.0, 0.0025, dE)); // cięcie i cień końca
  }
  return mix(b, c, m);
}
// połysk krawędzi w barwie opaski (biały dawał na granatowej jasną, rwaną obręcz); czarna i szara — jak dotąd
vec3 opBarwa(vec3 K) { float mx = max(K.r, max(K.g, K.b)), mn = min(K.r, min(K.g, K.b)), nas = mx > 0.01 ? (mx - mn) / mx : 0.0; return mix(vec3(1.0), 0.75 * K / max(mx, 0.01), smoothstep(0.15, 0.6, nas)); }
// połysk (światło, nie albedo): ciemne getry — kolor bazowy zostaje, czytelność z refleksów gumki/krawędzi zwojów taśmy
float opBlask(vec4 P, vec3 K, float zw, float y, float a) {
  float m = opMaska(P, y, a); if (m <= 0.0 || (P.w >= 5.0 && P.z > 1.5 && P.z < 2.5)) return 0.0;
  float ciem = 1.0 - smoothstep(0.12, 0.55, dot(K, vec3(0.299, 0.587, 0.114)));
  float brzeg = 1.0 - smoothstep(0.0, 0.0018, min(y - P.x, P.y - y));
  if (P.z < 1.5 || P.z > 2.5) return m * ciem * 0.05 * brzeg; // P20: bez stałego rozjaśnienia — opaska w kolorze getra (Przepis 4), nie szara
  float hz = (P.y - P.x) / zw, dz = fract((y - P.x) / hz) * hz;
  return m * ciem * (0.04 * (1.0 - smoothstep(0.0006, 0.002, dz)) + 0.05 * brzeg + 0.012);
}
`;

/** Uniformy rysunku opasek (podzbiór uniformów getra): N — pas pod kolanem (pierścień i = 0), K — pas na dole (i = 1); kolor,
 *  zwoje, nadruk marki (uOpLogo, uOpM.x/y) i promień (uOpM.z/w). Frotki i bandaże na rękach używają pasa K. */
export type UniformyOpaski = { uOpN: { value: THREE.Vector4 }; uOpK: { value: THREE.Vector4 }; uOpNK: { value: THREE.Color }; uOpKK: { value: THREE.Color }; uOpZ: { value: THREE.Vector2 }; uOpLogo: { value: THREE.Texture }; uOpM: { value: THREE.Vector4 } };
const matPierscieni = new WeakMap<UniformyOpaski, Map<string, THREE.Material>>();
/** Materiał pierścienia (P20b; 2.1.14: wspólny dla opasek na ochraniaczach, frotek na nadgarstkach i bandaży na rękach) — ten sam
 *  OPASKA_GLSL z tych samych uniformów, port WebGPU „opaska”. Jeden na zestaw uniformów i jakość. */
export function materialPierscienia(U: UniformyOpaski, lekka: boolean): THREE.Material {
  let m0 = matPierscieni.get(U); if (!m0) { m0 = new Map(); matPierscieni.set(U, m0); }
  const k = lekka ? "L" : "S"; const z = m0.get(k); if (z) return z;
  const m = lekka ? new THREE.MeshLambertMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0 });
  m.name = "OpaskiP20b";
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "attribute vec4 aOp; varying vec4 vOp;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vOp = aOp;");
    sh.fragmentShader = "varying vec4 vOp;\nuniform vec4 uOpN; uniform vec4 uOpK; uniform vec3 uOpNK; uniform vec3 uOpKK; uniform vec2 uOpZ; uniform sampler2D uOpLogo; uniform vec4 uOpM;\n" + OPASKA_GLSL + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
 bool opKol = vOp.z < 1.0; vec4 opP = opKol ? uOpN : uOpK; vec3 opC = opKol ? uOpNK : uOpKK; float opZw = opKol ? uOpZ.x : uOpZ.y;
 float opL = (opKol ? uOpM.x : uOpM.y) * (1.0 - step(1.5, opP.z) * step(opP.z, 2.5)); // nadruk marki tylko na opasce — taśma gładka
 float opY = clamp(vOp.x, opP.x + 0.0003, opP.y - 0.0003);
 diffuseColor.rgb = opKolor(opP, opC, opZw, opY, vOp.y, opC, opL, fract(vOp.z)) * vOp.w;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
 totalEmissiveRadiance += opBarwa(opC) * opBlask(opP, opC, opZw, opY, vOp.y);`);
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = (opP.z < 1.5 || opP.z > 2.5) ? 0.62 : opP.w >= 5.0 ? 0.95 : 0.5;");
  };
  m.customProgramCacheKey = () => `opaskiP20b${k}|230`;
  oznaczTSL(m, "opaska", U); // port WebGPU: portyPostaci.opaska (te same uniformy)
  m0.set(k, m); return m;
}
