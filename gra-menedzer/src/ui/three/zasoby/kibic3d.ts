// Kibic 3D (bliski poziom szczegółu tłumu): prosta bryła z ok. 200 trójkątów — buty, łydki, uda, biodra, tułów (kurtka/koszulka),
// ramiona, przedramiona, dłonie, szyja, głowa. Trzy pozy w jednej siatce (atrybuty): siedzi / stoi / ręce w górze — mieszane
// w shaderze tymi samymi sygnałami co sylwetki z atlasu (emocje, doping w takt, młyn, fala, latarki, sektor gości).
// Wygląd z DNA miejsca (hasz pozycji): karnacja, włosy (łysi, siwi…), czapka, spodnie, buty; góra = kolor instancji (barwy klubu,
// kurtki). Oświetlenie Lamberta z normalnymi bryły — koniec „kartonowych” sylwetek z bliska. Dalej od kamery: atlas (impostor).
import { GLSL_REAKCJA, GLSL_REAKCJA_DEKL, tablicaReakcji, type ReakcjaTrybun } from "../../../engine/generatorKibicow/reakcje";
import * as THREE from "three";
import { KIBIC_DALEKI } from "./kibicDalekiDane";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GLSL_STARZENIE_KIBICA } from "../../../engine/generatorStarzenia/tlo"; /** ST2: ile sezonów minęło (stadion3d ustawia z kariery) */ export const U_LATA = { value: 0 }; // generator starzenia: tłum — siwizna i łysina z wieku z DNA
import { TWARZE_TLUMU } from "./twarzeTlumuDane";
import { GLSL_LOS_MIEJSCA, GLSL_KROJ_CZAPKI, GLSL_DOL_KIBICA, GLSL_UBIOR, GLSL_UBIOR_DEKL, GLSL_WARSTWY, U_UBIOR, uniformyBarw } from "./ubiorKibicow";
import { skompresuj } from "../../jakosc4k/kompresjaNaKarcie";
import { TWARZE_ELITY } from "./twarzeElityDane";
import { ELITA_DALEKI, ELITA_DANE, ELITA_GLOWA, ELITA_N, ELITA_T } from "./kibicElitaDane";
import { KIBIC4K_DANE, KIBIC4K_GLOWA, KIBIC4K_N, KIBIC4K_T } from "./kibic4kDane"; // 2.1.20 (sesja 5): kibic z modelu postaci 4K // koszulka/kurtka/szalik/czapka — jak sylwetki z atlasu

type V3 = [number, number, number];
interface Czesc { cz: number; geo: () => THREE.BufferGeometry; pozy: [V3, V3, V3]; obr?: [V3, V3, V3] }
const SK = 0.84, PODLOGA = -0.56; // skala do wysokości ~1,5 m (zgodnie z sylwetkami atlasu) i poziom stóp względem punktu miejsca
/** Poziom stóp bryły względem punktu instancji (m) — sceny stawiające kibica na ziemi (menu) podnoszą instancję o −PODLOGA_KIBICA. */
export const PODLOGA_KIBICA = PODLOGA;
/** Miejsce kibica jest 0,5 m nad podłogą rzędu: przesunięcie osoby o skali wzrostu s, żeby podeszwy stały dokładnie na podłodze (dawniej cały tłum tkwił w betonie 11–13 cm — butów nie było widać). */
export const naPodlodze = (s: number): number => -PODLOGA * s - 0.5;
/** Niski siedzący (dziecko) ma siedzenie wyżej niż jego kolana: podnoszony na siedzisko, nogi nie sięgają podłogi [m w układzie osoby]. */
export const nadSiedzisko = (s: number): number => Math.max(0, 0.455 / s - 0.455);

const box = (w: number, h: number, d: number) => () => new THREE.BoxGeometry(w, h, d);
const L = (x: number, s: number): number => x * s;
/** części (współrzędne w metrach „prawdziwego” człowieka 1,8 m, podłoga = 0, +Z = przodem do boiska) */
function czesci(): Czesc[] {
  const c: Czesc[] = [];
  for (const s of [-1, 1]) {
    c.push({ cz: 3, geo: box(0.1, 0.08, 0.26), pozy: [[L(0.1, s), 0.04, 0.45], [L(0.1, s), 0.04, 0.05], [L(0.1, s), 0.04, 0.05]] }); // but
    c.push({ cz: 2, geo: box(0.11, 0.44, 0.12), pozy: [[L(0.1, s), 0.27, 0.38], [L(0.1, s), 0.3, 0], [L(0.1, s), 0.3, 0]] }); // łydka
    c.push({ cz: 2, geo: box(0.14, 0.42, 0.15), pozy: [[L(0.1, s), 0.5, 0.17], [L(0.1, s), 0.73, 0], [L(0.1, s), 0.73, 0]], obr: [[-Math.PI / 2, 0, 0], [0, 0, 0], [0, 0, 0]] }); // udo
    c.push({ cz: 1, geo: box(0.1, 0.3, 0.11), pozy: [[L(0.26, s), 0.93, -0.06], [L(0.27, s), 1.4, 0], [L(0.36, s), 1.72, 0]], obr: [[0.15, 0, 0], [0, 0, 0], [0, 0, L(-0.35, s) * -1]] }); // ramię
    c.push({ cz: 1.1, geo: box(0.09, 0.28, 0.1), pozy: [[L(0.25, s), 0.74, 0.1], [L(0.27, s), 1.12, 0.02], [L(0.44, s), 1.98, 0.02]], obr: [[-1.35, 0, 0], [0, 0, 0], [0, 0, L(-0.3, s) * -1]] }); // przedramię
    c.push({ cz: 5, geo: box(0.08, 0.1, 0.06), pozy: [[L(0.24, s), 0.71, 0.28], [L(0.27, s), 0.93, 0.03], [L(0.49, s), 2.17, 0.02]] }); // dłoń
  }
  c.push({ cz: 2, geo: box(0.34, 0.16, 0.22), pozy: [[0, 0.5, -0.04], [0, 0.98, 0], [0, 0.98, 0]] }); // biodra
  c.push({ cz: 1.25, geo: box(0.42, 0.52, 0.25), pozy: [[0, 0.83, -0.08], [0, 1.31, 0], [0, 1.31, 0]], obr: [[-0.1, 0, 0], [0, 0, 0], [0, 0, 0]] }); // tułów
  c.push({ cz: 0, geo: box(0.1, 0.07, 0.1), pozy: [[0, 1.11, -0.11], [0, 1.6, 0], [0, 1.6, 0]] }); // szyja
  c.push({ cz: 4, geo: () => new THREE.SphereGeometry(0.115, 8, 6).scale(0.95, 1.12, 1.05), pozy: [[0, 1.24, -0.11], [0, 1.73, 0], [0, 1.73, 0.01]] }); // głowa
  return c;
}

let _geo: THREE.BufferGeometry | null = null;
/** Wspólna geometria kibica (pozy w atrybutach: position = siedzi, aP1/aN1 = stoi, aP2/aN2 = ręce w górze, aCz = część —
 *  spakowane z aLok w jeden atrybut aCzL (x = część, yz = aLok; limit 16 atrybutów wierzchołka na iOS/Androidzie/SwiftShaderze):
 *  0 szyja, 1 ramię, 1.1 przedramię, 1.25 tułów, 2 nogi i biodra, 3 buty, 4 głowa, 5 dłonie; aLok = położenie w części −0,5..0,5 — szalik, pasy). */
/** Głowa tłumu sztywna: poza z uniesionymi rękami i siedząca miały w siatce własną mimikę (otwarte usta, wciągnięte policzki do 33%), więc twarz krzywiła się od ruchu rąk. Kształt zostaje z postaci stojącej,
 *  a z pozostałych póz tylko pochylenie i położenie (obrót w płaszczyźnie yz dopasowany do czaszki nad ustami). Usta i brwi maluje shader z emocji (vMina). */
export function usztywnijGlowe(g: THREE.BufferGeometry): { blad: number; kat: number }[] {
  const A = g.getAttribute("aP1"), N = g.getAttribute("aN1"), C = g.getAttribute("aCzL"), l: number[] = [], wyn: { blad: number; kat: number }[] = []; if (!A || !N || !C) return wyn; for (let i = 0; i < C.count; i++) { const c = Math.abs(C.getX(i)); if (c > 3.5 && c < 4.5) l.push(i); } if (!l.length) return wyn;
  const czaszka = l.filter((i) => C.getX(i) > 0 && C.getZ(i) > 0.05);
  for (const [pn, nn] of [["position", "normal"], ["aP2", "aN2"]]) { const Q = g.getAttribute(pn), M = g.getAttribute(nn), s = [0, 0, 0, 0, 0, 0]; for (const i of czaszka) { s[0] += A.getX(i); s[1] += A.getY(i); s[2] += A.getZ(i); s[3] += Q.getX(i); s[4] += Q.getY(i); s[5] += Q.getZ(i); } for (let k = 0; k < 6; k++) s[k] /= czaszka.length;
    let a = 0, b = 0; for (const i of czaszka) { const y = A.getY(i) - s[1], z = A.getZ(i) - s[2], y2 = Q.getY(i) - s[4], z2 = Q.getZ(i) - s[5]; a += y * y2 + z * z2; b += y * z2 - z * y2; } const kat = Math.atan2(b, a), c = Math.cos(kat), d = Math.sin(kat); let blad = 0;
    for (const i of l) { const x = A.getX(i) - s[0] + s[3], y = A.getY(i) - s[1], z = A.getZ(i) - s[2], y2 = s[4] + c * y - d * z, z2 = s[5] + d * y + c * z; if (C.getX(i) > 0 && C.getZ(i) > 0.05) blad = Math.max(blad, Math.hypot(Q.getX(i) - x, Q.getY(i) - y2, Q.getZ(i) - z2)); Q.setXYZ(i, x, y2, z2); const ny = N.getY(i), nz = N.getZ(i); M.setXYZ(i, N.getX(i), c * ny - d * nz, d * ny + c * nz); } wyn.push({ blad, kat }); }
  return wyn; }
export function geometriaKibica3D(): THREE.BufferGeometry {
  if (_geo) return _geo;
  _geo = geometriaKibica4K() ?? geometriaKibicaBryly(); // 2.1.20 (sesja 5): kibic z modelu postaci 4K; bryły — awaryjnie
  usztywnijGlowe(_geo);
  // stopy dokładnie na podłodze rzędu w każdej pozie (siedzący wchodził w nią 3 cm): podudzia i buty dociągnięte liniowo
  for (const a of ["position", "aP1", "aP2"]) { const Q = _geo.getAttribute(a); if (!Q) continue; let m = 9; for (let i = 0; i < Q.count; i++) m = Math.min(m, Q.getY(i)); const g0 = -0.25; if (Math.abs(m - PODLOGA) < 0.05) for (let i = 0; i < Q.count; i++) { const y = Q.getY(i); if (y < g0) Q.setY(i, g0 - ((g0 - y) * (g0 - PODLOGA)) / (g0 - m)); } }
  { // siedzący z pierwszego rzędu: stopy cofnięte pod kolana (czubki butów wchodziły 20 cm w pas bezpieczeństwa za bramką)
    const Q = _geo.getAttribute("position"), C = _geo.getAttribute("aCzL"); let p = -9; for (let i = 0; i < Q.count; i++) p = Math.max(p, Q.getZ(i));
    if (C && p > 0.46) for (let i = 0; i < Q.count; i++) { const c = C.getX(i); if (c < 1.5 || c > 3.5) continue; const t = Math.min(1, Math.max(0, (-0.1 - Q.getY(i)) / 0.35)); Q.setZ(i, Q.getZ(i) - (p - 0.448) * t * t * (3 - 2 * t)); } }
  { // 2.2.0: wspólna normalna w zdublowanych wierzchołkach (szwy) — luźne ubranie odsuwa je w tę samą stronę, bez szczelin na barkach i w pasie
    const P = _geo.getAttribute("position"), gr = new Map<string, number[]>(); for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 500)}|${Math.round(P.getY(i) * 500)}|${Math.round(P.getZ(i) * 500)}`, l = gr.get(k); if (l) l.push(i); else gr.set(k, [i]); }
    for (const n of ["normal", "aN1", "aN2"]) { const N = _geo.getAttribute(n); if (!N) continue; for (const l of gr.values()) { if (l.length < 2) continue; let x = 0, y = 0, q = 0; for (const i of l) { x += N.getX(i); y += N.getY(i); q += N.getZ(i); } const d = Math.hypot(x, y, q) || 1; for (const i of l) N.setXYZ(i, x / d, y / d, q / d); } } }
  return _geo;
}

/** Światło rozproszone na widowni ma kierunek: jaśniej od góry i od boiska, ciemniej pod brodą, w oczodołach i z boku — płaska emisja robiła z twarzy
 *  jednobarwne maski. Średnia ok. 1, więc jasność trybuny ta sama. Wspólne dla bryły tłumu i kibica z bliska. */
export const GLSL_SWIATLO_ROZPROSZONE = (u: string) => `{ vec3 nR = inverseTransformDirection(normalize(normal), viewMatrix); float bok = dot(normalize(normal), normalize(vec3(-0.75, 0.2, 0.5))); totalEmissiveRadiance += diffuseColor.rgb * ${u} * clamp(0.62 + 0.42 * nR.y + 0.62 * bok, 0.16, 1.5); }\n`;

/** Atlas twarzy tłumu (24 osoby × przód, bok, tył; 12 × 6 pól) — wspólny, wczytany raz. */
const _tw: { value: THREE.Texture | null } = { value: null };
const _twE: { value: THREE.Texture | null } = { value: null };
function teksturaTwarzyElity(): { value: THREE.Texture | null } { if (!_twE.value && typeof document !== "undefined") { const t = new THREE.TextureLoader().load(TWARZE_ELITY, (q) => { void skompresuj(q); } /* 12 → 3 MB na telefonie */); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.wspolna = true; _twE.value = t; } return _twE; }
function teksturaTwarzy(): { value: THREE.Texture | null } { if (!_tw.value && typeof document !== "undefined") { const t = new THREE.TextureLoader().load(TWARZE_TLUMU); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.wspolna = true; _tw.value = t; } return _tw; }
/** Osoba z atlasu wg wieku i płci (kolejność: scripts/kibice3d/twarze.ts). Ogoleni i łysi: 12% mężczyzn 30–52 lat, ok. 28% starszych, młodsi wcale (MODEL na
 *  podstawie badań: łysienie szczytu albo pełne ma 31% mężczyzn 40–55 i 53% w wieku 65–69 lat; część z nich ma jeszcze włosy na bokach). */
export function osobaAtlasu(ind: number, d: number, kobieta: boolean, wiek: number): number { const x = ind * 173.3 + d * 9.7, r = x - Math.floor(x); return wiek < 15 ? (kobieta ? 2 : 0) + (wiek >= 11 ? 1 : 0) : kobieta ? (wiek < 58 ? 4 + Math.floor(r * 4.999) : 9 + Math.floor(r * 1.999)) : wiek < 30 ? 11 + Math.floor(r * 3.999) : wiek < 60 ? (r < 0.09 ? 18 : r < 0.35 ? 15 : r < 0.65 ? 16 : r < 0.96 ? 17 : 19) : r < 0.45 ? 20 : r < 0.57 ? 21 : r < 0.92 ? 22 : 23; }
const GLSL_OSOBA_ATLASU = "\nfloat osobaAtlasu(float ind, float d, float kob, float w) { float r = fract(ind * 173.3 + d * 9.7); return w < 15.0 ? (kob > 0.5 ? 2.0 : 0.0) + step(11.0, w) : kob > 0.5 ? (w < 58.0 ? 4.0 + floor(r * 4.999) : 9.0 + floor(r * 1.999)) : w < 30.0 ? 11.0 + floor(r * 3.999) : w < 60.0 ? (r < 0.09 ? 18.0 : r < 0.35 ? 15.0 : r < 0.65 ? 16.0 : r < 0.96 ? 17.0 : 19.0) : r < 0.45 ? 20.0 : r < 0.57 ? 21.0 : r < 0.92 ? 22.0 : 23.0; }\n";
/** SW1: „elita” młyna i sektora gości (aProg ≤ −1): twarz z atlasu — z własnego gęstszego atlasu (twarzeElityDane: 16 mężczyzn 25–50 lat, głowy ogolone i strzyżone maszynką, brody), tatuaże — własny czarno-szary ornament, u każdego inny układ i miejsca. Bez znaków i napisów. */
const GLSL_ELITA = `
float osobaElity(float ind, float os) { float n = floor(fract(ind * 61.7 + 0.09) * 15.999), hE = fract(ind * 211.7); if (hE < 0.16) n = hE < 0.04 ? 5.0 : hE < 0.08 ? 6.0 : hE < 0.12 ? 13.0 : 14.0; /* trochę więcej gładkich twarzy; reszta równo z całego atlasu, żeby ta sama twarz nie wracała */ return 100.0 + (n == 2.0 ? 10.0 : n); }`;
export const GLSL_TUSZ = `
// pola atlasu tatuaży (u0, u1, v0, v1): herb, rok w dwóch krojach, nazwa w ośmiu, 16 motywów
vec4 pHerb(float g) { float V = 1.0 - g * 0.5; return vec4(0.0, 0.125, V - 0.25, V); }
vec4 pRok(float g, float h) { float V = 0.75 - g * 0.5 - 0.125 * step(0.5, h); return vec4(0.0, 0.125, V - 0.125, V); }
vec4 pNaz(float g, float h) { float n = min(7.0, floor(h * 8.0)), k = mod(n, 2.0), V = 1.0 - g * 0.5 - 0.125 * floor(n * 0.5); return vec4(0.125 + 0.1875 * k, 0.3125 + 0.1875 * k, V - 0.125, V); }
vec4 pMot(float h) { float n = min(15.0, floor(h * 16.0)), k = mod(n, 4.0), V = 1.0 - 0.25 * floor(n * 0.25); return vec4(0.5 + 0.125 * k, 0.625 + 0.125 * k, V - 0.25, V); }
/* bok wzoru klatki i pleców: przechodzi na bark i ramię, brzeg nierówny, u każdego gdzie indziej (prosty na barku wyglądał jak ramiączko koszulki) */
float tuszBok(float ax, float y, float s, float b) { float e = 0.215 + 0.075 * fract(s * 37.9) + 0.02 * sin(y * 47.0 + s * 60.0) + 0.012 * sin(y * 113.0 + s * 20.0); return 1.0 - smoothstep(e - 0.012, e + 0.012, ax); }
vec3 tuszE(vec3 sk, vec2 q, float s, float udzial) { // q w metrach; motywy (lew, orzeł, róża, czaszka, wieża, ornament…) gęsto obok siebie, między nimi cieniowanie i paski czystej skóry; z daleka równy, ciemny rękaw
  if (fract(s * 87.3 + 0.21) > udzial) return sk; float a = (fract(s * 41.7) - 0.5) * 0.9; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q + vec2(s * 3.1, s * 1.7); bool rekT = udzial > 0.7 && udzial < 0.9; float ob = rekT ? 0.105 + 0.045 * fract(s * 23.7) : 0.08 + 0.03 * fract(s * 23.7), aa = (fwidth(q.x) + fwidth(q.y)) * 0.5;
  vec2 k = q / ob, c0; k.x += 0.5 * mod(floor(k.y), 2.0) + 0.3 * sin(floor(k.y) * 2.3 + s * 40.0); c0 = floor(k); vec2 f = fract(k) - 0.5; float h = fract(sin(dot(c0, vec2(12.7, 78.2)) + s * 91.0) * 437.5), h2 = fract(h * 57.3), ro = (h2 - 0.5) * 0.7, sk2 = 0.98 + 0.26 * fract(h * 91.7); f.x *= fract(h * 23.1) < 0.5 ? 1.0 : -1.0; vec2 d = vec2(cos(ro) * f.x + sin(ro) * f.y, cos(ro) * f.y - sin(ro) * f.x) / sk2 + 0.5;
  float lod = clamp(log2(max(1.0, aa / ob * 256.0)), 0.0, 7.0), wn = step(0.0, d.x) * step(d.x, 1.0) * step(0.0, d.y) * step(d.y, 1.0); vec4 P = pMot(fract(h + s * 7.7)); vec2 uv = vec2(mix(P.x, P.y, clamp(d.x, 0.01, 0.99)), mix(P.z, P.w, clamp(d.y, 0.01, 0.99))); vec4 t = textureLod(uTatu, uv, min(lod, 4.0)); float r = textureLod(uTatu, uv, min(lod + 3.0, 4.5)).a * wn; t.a *= wn;
  float dym = 0.5 + 0.28 * sin(q.x * 71.0 + 2.2 * sin(q.y * 53.0 + s * 9.0)) + 0.22 * sin(q.y * 97.0 + 1.7 * sin(q.x * 61.0)), gest = 0.04 + 0.2 * fract(s * 63.7) * fract(s * 63.7) + 0.0, tlo = gest * (0.35 + 0.65 * dym) * (1.0 - 0.85 * smoothstep(0.03, 0.35, r)), kr = t.a * (1.0 - 0.92 * smoothstep(0.02, 0.8, dot(t.rgb, vec3(0.3, 0.6, 0.1))));
  float w = clamp(mix(max(tlo, min(1.0, kr * 1.15)), 0.34 + 0.4 * gest, smoothstep(3.5, 6.0, lod)), 0.0, 0.97), ja = dot(sk, vec3(0.3, 0.6, 0.1)); w *= 1.0 - 0.94 * step(fract(h * 71.3), 0.36) * (1.0 - smoothstep(4.0, 6.0, lod)); /* co trzecie pole puste: na ręce 2–3 duże motywy i skóra między nimi */ return mix(sk, vec3(ja) * vec3(0.085, 0.095, 0.115), w); }`;
/** SW1: tatuaże klubowe — herb, rok założenia i nazwa z teksturaTatuazy. Każda osoba ma inny zestaw, miejsca, wielkość i pochylenie; co czwarta w barwach, reszta czarno-szara. g: 1 = kibic gości (jego klub). */
export const GLSL_KOMP = `
vec3 znakT(vec3 c, vec3 sk, vec2 q, vec2 sr, vec2 w, float rot, vec4 P, float kol) { vec2 d = q - sr; d = vec2(cos(rot) * d.x + sin(rot) * d.y, cos(rot) * d.y - sin(rot) * d.x) / w + 0.5; if (d.x < 0.0 || d.x > 1.0 || d.y < 0.0 || d.y > 1.0) return c; vec2 uv = vec2(mix(P.x, P.y, clamp(d.x, 0.01, 0.99)), mix(P.z, P.w, clamp(d.y, 0.01, 0.99))); vec4 t = texture2D(uTatu, uv), r = texture2D(uTatu, uv, 3.5); float l = dot(t.rgb, vec3(0.3, 0.6, 0.1)), a = t.a * (1.0 - smoothstep(0.5, 0.85, l)); c = mix(c, sk, 0.8 * smoothstep(0.05, 0.5, r.a)); /* wokół znaku czysta skóra: czytelny także na gęstym wzorze */ vec3 ink = mix(vec3(l), t.rgb, 0.15 + 0.6 * kol); return mix(c, sk * (0.05 + 0.75 * ink), a * 0.96); }
vec3 kompT(vec3 c, vec3 sk, float s, float prz, vec2 q, float g) { // q: położenie w spoczynku (m), x rośnie w lewą stronę osoby
  float h1 = fract(s * 51.3), h2 = fract(s * 77.7), h3 = fract(s * 31.9), h4 = fract(s * 93.1), h5 = fract(s * 23.3), h6 = fract(s * 129.7), h7 = fract(s * 143.9), kol = step(0.75, fract(s * 17.9)), wl = 1.1 + 0.4 * fract(s * 41.7), ro = (fract(s * 67.1) - 0.5) * 0.3, ax = abs(q.x); vec2 j = (vec2(fract(s * 11.3), fract(s * 13.7)) - 0.5) * 0.03; vec4 H = pHerb(g), R = pRok(g, h6);
  if (ax > 0.2) { float b = q.x > 0.0 ? 1.0 : -1.0; if (prz > 0.5) { if (h2 > 0.45 == q.x > 0.0) return znakT(c, sk, q, vec2(b * 0.285, 1.44) + j, vec2(0.1) * wl, b * 0.9 + ro, H, kol); if (h3 > 0.5) return znakT(c, sk, q, vec2(b * 0.29, 1.435) + j, vec2(0.12, 0.06) * wl, b * 0.9 + ro, R, kol); if (h5 > 0.4) return znakT(c, sk, q, vec2(b * 0.285, 1.44) + j, vec2(0.105) * wl, b * 0.9 + ro, pMot(h7), 0.0); } return c; }
  if (prz > 0.5) { // klatka: herb na sercu, duży na środku albo po prawej; potem rok, motyw, a nazwa rzadziej i w różnych miejscach
    if (h1 < 0.5) c = znakT(c, sk, q, vec2(0.088, 1.42) + j, vec2(0.115) * wl, ro, H, kol); else if (h1 < 0.78) c = znakT(c, sk, q, vec2(0.0, 1.4) + j, vec2(0.18) * wl, ro * 0.3, H, kol); else if (h1 < 0.9) c = znakT(c, sk, q, vec2(-0.085, 1.415) + j, vec2(0.12) * wl, ro, H, kol);
    if (h1 < 0.5) { if (h3 < 0.35) c = znakT(c, sk, q, vec2(-0.09, 1.425) + j, vec2(0.13, 0.065) * wl, ro, R, kol); else if (h3 < 0.75) c = znakT(c, sk, q, vec2(-0.088, 1.415) + j, vec2(0.12) * wl, ro, pMot(h7), 0.0); }
    if (h2 < 0.36) { vec4 N = pNaz(g, h6); float dl = 0.15 + 0.16 * h5; if (h4 < 0.3) c = znakT(c, sk, q, vec2(0.0, 1.17 + 0.1 * h7), vec2(dl, dl * 0.34), ro * 0.2, N, kol); else if (h4 < 0.55) c = znakT(c, sk, q, vec2(0.0, 1.505), vec2(dl, dl * 0.34), 0.0, N, kol); else if (h4 < 0.78) c = znakT(c, sk, q, vec2(h7 < 0.5 ? 0.115 : -0.115, 1.22), vec2(dl, dl * 0.34), h7 < 0.5 ? 1.45 : -1.45, N, kol); /* wzdłuż żeber */ else c = znakT(c, sk, q, vec2(h7 < 0.5 ? 0.07 : -0.07, 1.09), vec2(dl * 0.7, dl * 0.24), ro, N, kol); }
    else if (h2 < 0.6) c = znakT(c, sk, q, vec2(h4 < 0.5 ? 0.0 : 0.09 * (h7 < 0.5 ? 1.0 : -1.0), 1.2) + j, vec2(0.17 + 0.09 * h5), ro, pMot(fract(h7 + 0.37)), 0.0); }
  else { q.x = -q.x; if (h4 < 0.82) c = znakT(c, sk, q, vec2(0.0, 1.34) + j * 0.6, vec2(0.23) * wl, ro * 0.3, H, kol); else c = znakT(c, sk, q, vec2(0.0, 1.34) + j, vec2(0.25) * wl, ro * 0.3, pMot(h7), 0.0);
    if (h5 < 0.5) { float dl = 0.2 + 0.12 * h6; c = znakT(c, sk, q, vec2(0.0, h6 < 0.6 ? 1.5 : 1.14) + j * 0.3, vec2(dl, dl * 0.34), ro * 0.1, pNaz(g, fract(h6 + 0.41)), kol); } if (h3 < 0.5) c = znakT(c, sk, q, vec2(0.0, 1.19) + j * 0.5, vec2(0.17, 0.085) * wl, ro * 0.3, R, kol); }
  return c; }`;
/** SW1: rzeźba tułowia jako cień na skórze i na obcisłej koszulce. */
const GLSL_HERB_TUSZ = `
float gE(float x, float s) { return exp(-x * x / (s * s)); }
float okE(float a, float b, float c, float d, float x) { return smoothstep(a, b, x) * (1.0 - smoothstep(c, d, x)); }
float rzE(float ax, float y, float prz) { // rzeźba tułowia (podKoszulka3d.rzezbaTorsu) jako cień: brzuch, klatka, obojczyki, najszerszy grzbietu
  if (prz > 0.5) { float kr = 1.342 - 0.012 * gE(ax - 0.075, 0.045) + 0.06 * smoothstep(0.115, 0.18, ax), sz = okE(0.01, 0.04, 0.155, 0.19, ax), b = okE(1.0, 1.06, 1.315, 1.345, y); float h = 0.2 * smoothstep(kr, kr + 0.035, y) * (1.0 - smoothstep(1.44, 1.5, y)) * sz - 0.34 * gE(y - kr + 0.004, 0.016) * sz - 0.4 * gE(ax, 0.012) * okE(1.33, 1.36, 1.48, 1.51, y) - 0.34 * b * gE(ax, 0.01) - 0.2 * b * gE(ax - 0.08, 0.013); h -= 0.34 * b * (1.0 - smoothstep(0.062, 0.078, ax)) * (gE(y - 1.294 - 0.1 * ax, 0.009) + gE(y - 1.246 - 0.1 * ax, 0.009) + gE(y - 1.2 - 0.1 * ax, 0.009)); return h + (0.4 * gE(y - 1.527 - 0.06 * (ax - 0.09), 0.01) - 0.3 * gE(y - 1.548 - 0.06 * (ax - 0.09), 0.012)) * okE(0.02, 0.045, 0.14, 0.18, ax) - 0.35 * gE(ax - 0.19, 0.014) * okE(1.34, 1.4, 1.5, 1.56, y); }
  float lo = 0.074 + 0.22 * (1.46 - y); return -0.42 * gE(ax, 0.013) * okE(1.07, 1.12, 1.48, 1.53, y) + 0.24 * gE(ax - 0.036, 0.02) * okE(1.05, 1.1, 1.3, 1.38, y) + (0.32 * gE(ax - lo, 0.022) - 0.28 * gE(ax - lo + 0.032, 0.018)) * okE(1.32, 1.38, 1.47, 1.52, y) - 0.3 * gE(y - 1.342 + 0.1 * (ax - 0.1), 0.014) * okE(0.05, 0.08, 0.14, 0.17, ax); }`;
const GLSL_TWARZE = `
vec2 poleA(float os, float rzut, vec2 q) { q = clamp(q, 0.03, 0.97); if (os > 99.5) { os -= 100.0; return vec2((mod(os, 4.0) * 3.0 + rzut + q.x) / 12.0, 1.0 - (floor(os / 4.0) + 1.0 - q.y) / 4.0); } return vec2((mod(os, 4.0) * 3.0 + rzut + q.x) / 12.0, 1.0 - (floor(os / 4.0) + 1.0 - q.y) / 6.0); }
vec3 twarzA(float os, float rzut, vec2 q) { vec2 p = poleA(os, rzut, q); return os > 99.5 ? texture2D(uTwarzeE, p).rgb : texture2D(uTwarze, p).rgb; }
/* środek linii warg w polu przodu (odczytany z atlasów, kolejność osób jak w atlasie) */
const vec2 USTA_T[24] = vec2[24](vec2(0.490, 0.140), vec2(0.550, 0.185), vec2(0.400, 0.185), vec2(0.460, 0.220), vec2(0.440, 0.205), vec2(0.510, 0.157), vec2(0.435, 0.230), vec2(0.400, 0.216), vec2(0.430, 0.240), vec2(0.500, 0.200), vec2(0.470, 0.203), vec2(0.440, 0.193), vec2(0.510, 0.182), vec2(0.490, 0.199), vec2(0.540, 0.184), vec2(0.555, 0.132), vec2(0.540, 0.185), vec2(0.635, 0.155), vec2(0.610, 0.130), vec2(0.450, 0.174), vec2(0.570, 0.189), vec2(0.450, 0.084), vec2(0.590, 0.168), vec2(0.520, 0.113));
const vec2 USTA_E[16] = vec2[16](vec2(0.385, 0.126), vec2(0.550, 0.155), vec2(0.580, 0.134), vec2(0.545, 0.200), vec2(0.630, 0.189), vec2(0.620, 0.143), vec2(0.465, 0.147), vec2(0.420, 0.132), vec2(0.505, 0.157), vec2(0.495, 0.193), vec2(0.540, 0.203), vec2(0.435, 0.147), vec2(0.510, 0.130), vec2(0.550, 0.132), vec2(0.520, 0.136), vec2(0.550, 0.176));
/* mina na rysunku twarzy: m > 0 okrzyk i uśmiech (usta otwarte, kąciki i brwi w górę), m < 0 zawód (kąciki w dół, brwi uniesione ku środkowi). Wargi, broda i brwi rozsuwane, nie domalowane; wnętrze ust z zębami i językiem */
vec3 twarzMina(float os, vec2 q, float m) { vec2 u = os > 99.5 ? USTA_E[int(os - 99.5)] : USTA_T[int(os + 0.5)], d = q - u; float a = abs(m), sx = clamp(1.0 - d.x * d.x / 0.0182, 0.0, 1.0), ot = m > 0.0 ? 0.25 + 0.75 * m : max(0.0, a - 0.85) * 1.8, sz = min(0.145, u.y * 0.95) * ot * smoothstep(0.03, 0.2, a) * sx, g = sz * 0.28, s = sz - g, bx = abs(d.x);
  float kat = (m > 0.0 ? 0.03 : -0.05) * a * smoothstep(0.03, 0.14, bx) * smoothstep(0.26, 0.15, bx) * exp(-70.0 * d.y * d.y); d.y -= kat; q.y -= kat;
  if (d.y < g && d.y > -s && sz > 0.006) { float w = (g - d.y) / sz; vec3 j = mix(vec3(0.05, 0.012, 0.012), vec3(0.3, 0.085, 0.08), smoothstep(0.55, 0.85, w) * smoothstep(0.0, 0.4, sx)); return mix(j, vec3(0.5, 0.46, 0.4), smoothstep(0.34, 0.26, w) * smoothstep(0.03, 0.06, sz) * smoothstep(0.15, 0.45, sx)); }
  q.y += d.y >= g ? -g * exp(-16.0 * (d.y - g)) : s * exp(8.0 * (d.y + s)); q.y -= (m > 0.0 ? 0.028 : 0.05 * smoothstep(0.19, 0.06, bx) - 0.012) * a * smoothstep(0.545, 0.585, q.y) * smoothstep(0.76, 0.66, q.y); return twarzA(os, 0.0, q); }
vec3 twarzaSkora(float os) { return os > 99.5 ? textureLod(uTwarzeE, poleA(os, 0.0, vec2(0.36, 0.72)), 3.0).rgb : textureLod(uTwarze, poleA(os, 0.0, vec2(0.32, 0.36)), 2.0).rgb; } // policzek: ta sama karnacja szyi i rąk
`;

/** Jeden indeks z dwiema listami trójkątów kibica: pełna (`setDrawRange(0, blisko)`) i daleka, ok. 0,4 trójkątów (`setDrawRange(blisko, daleko)`); `daleko` = 0, gdy dane nie pasują do bryły. */
export interface IndeksKibica { indeks: THREE.BufferAttribute; blisko: number; daleko: number; najdalej: number }
let _lod: IndeksKibica | null = null;
export function indeksKibicaLod(): IndeksKibica {
  if (_lod) return _lod; const wzor = geometriaKibica3D(), wsp = wzor.getIndex()!, blisko = wsp.count, pas = wzor.getAttribute("position").count === KIBIC_DALEKI.wierzcholkow, daleko = pas ? KIBIC_DALEKI.trojkatow * 3 : 0, najdalej = pas ? KIBIC_DALEKI.trojkatow2 * 3 : 0;
  const lista = new Uint16Array(blisko + daleko + najdalej); lista.set(wsp.array as ArrayLike<number>); const z = (b64: string, od: number) => { const t = atob(b64), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); lista.set(new Uint16Array(b.buffer), od); }; if (pas) { z(KIBIC_DALEKI.indeksy, blisko); z(KIBIC_DALEKI.indeksy2, blisko + daleko); }
  return (_lod = { indeks: new THREE.BufferAttribute(lista, 1), blisko, daleko, najdalej });
}
/** Lista trójkątów kafla tłumu wg odległości `d` (m, przeliczonej na obiektyw 41°): bliska, daleka od `prog`, najdalsza od 2 × `prog`. */
export function wybierzListe(g: THREE.BufferGeometry, l: IndeksKibica, d: number, prog: number): void {
  if (!l.daleko || d <= prog) g.setDrawRange(0, l.blisko); else if (d > prog * 2 && l.najdalej) g.setDrawRange(l.blisko + l.daleko, l.najdalej); else g.setDrawRange(l.blisko, l.daleko);
}
/** Dawna bryła kibica (~200 trójkątów z pudełek) — awaryjna, gdy dane 4K się nie wczytają; też do porównań przed/po. */
export function geometriaKibicaBryly(): THREE.BufferGeometry {
  const czesciGeo: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), skala = new THREE.Vector3(SK, SK, SK);
  for (const c of czesci()) {
    const pozy = [0, 1, 2].map((k) => {
      const g = c.geo(); if (k === 0) { g.computeBoundingBox(); const bb = g.boundingBox!, ps = g.getAttribute("position"), lok = new Float32Array(ps.count * 2);
        for (let i = 0; i < ps.count; i++) { lok[i * 2] = (ps.getX(i) - bb.min.x) / Math.max(1e-6, bb.max.x - bb.min.x) - 0.5; lok[i * 2 + 1] = (ps.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y) - 0.5; }
        const czl = new Float32Array(ps.count * 3); for (let i = 0; i < ps.count; i++) { czl[i * 3] = c.cz; czl[i * 3 + 1] = lok[i * 2]; czl[i * 3 + 2] = lok[i * 2 + 1]; }
        g.setAttribute("aCzL", new THREE.BufferAttribute(czl, 3)); }
      const [x, y, z] = c.pozy[k]; const o = c.obr?.[k] ?? [0, 0, 0]; // indeksowane (pudełka: 24 wierzchołki, głowa: sfera)
      q.setFromEuler(e.set(o[0], o[1], o[2])); m.compose(new THREE.Vector3(x * SK, y * SK + PODLOGA, z * SK), q, skala); g.applyMatrix4(m); return g;
    });
    const g = pozy[0]; const n = g.getAttribute("position").count;
    g.setAttribute("aP1", pozy[1].getAttribute("position").clone()); g.setAttribute("aN1", pozy[1].getAttribute("normal").clone());
    g.setAttribute("aP2", pozy[2].getAttribute("position").clone()); g.setAttribute("aN2", pozy[2].getAttribute("normal").clone());
    void n;
    g.deleteAttribute("uv");
    czesciGeo.push(g);
  }
  const g = mergeGeometries(czesciGeo)!;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
  return g;
}

/** 2.1.20 (sesja 5, G5.18): kibic z bliska z modelu postaci 4K (scripts/postac4k/kibic4k.mts — ta sama anatomia co zawodnik,
 *  ~900 trójkątów, pozy z klipów gry: siedzi / stoi / ręce z szalikiem w górze). Te same atrybuty i ten sam shader co bryły. */
/** SW1: potężny kibic młyna i sektora gości — własna gęstsza siatka z gołym torsem (na niej malowana koszulka albo skóra) i czapką. Te same atrybuty co zwykły kibic. */
let _elita: ReturnType<typeof kibicElity> | null | undefined;
/** Arkusz 116: szyja w jednym układzie z tułowiem (x i wysokość jak klatka: kołnierz rysuje się przez obie części, skóra przechodzi bez brzegu), wspólne normalne na styku; but sportowy z podeszwą zamiast stożka. */
function szyjaIButy(g: THREE.BufferGeometry): void {
  const A = (n: string) => g.getAttribute(n) as THREE.BufferAttribute, P = A("aP1"), C = A("aCzL"), n = P.count, gr = new Map<string, number[]>(); for (let i = 0; i < n; i++) { const c = C.getX(i); if (c < 0.5) { C.setY(i, P.getX(i) / 0.37); C.setZ(i, (P.getY(i) - 0.294) / 0.509 - 0.5); } if (c < 1.5) { const k = `${Math.round(P.getX(i) * 400)}|${Math.round(P.getY(i) * 400)}|${Math.round(P.getZ(i) * 400)}`; gr.set(k, [...(gr.get(k) ?? []), i]); } }
  for (const l of gr.values()) if (l.length > 1) for (const nz of ["normal", "aN1", "aN2"]) { const N = A(nz), v = new THREE.Vector3(), w = new THREE.Vector3(); for (const i of l) v.add(w.fromBufferAttribute(N, i)); v.normalize(); for (const i of l) N.setXYZ(i, v.x, v.y, v.z); }
  { // tułów ma u góry otwarty brzeg (kołnierz koszulki) 1–2 cm od szyi — bez koszulki wyglądał jak rozcięta skóra; brzeg przyszyty do najbliższego miejsca szyi we wszystkich trzech pozach
    const I = g.getIndex()!.array, kl = (i: number) => `${Math.round(P.getX(i) * 500)}|${Math.round(P.getY(i) * 500)}|${Math.round(P.getZ(i) * 500)}`, kr = new Map<string, number[]>(); for (let k = 0; k < I.length; k += 3) for (let j = 0; j < 3; j++) { const p = I[k + j], r = I[k + ((j + 1) % 3)]; if (C.getX(p) > 1.5 || C.getX(r) > 1.5 || C.getX(p) < 0.5 || C.getX(r) < 0.5) continue; const q = [kl(p), kl(r)].sort().join("#"), l = kr.get(q); if (l) l.push(p, r); else kr.set(q, [p, r]); }
    const brzeg = new Set<string>(); for (const l of kr.values()) if (l.length === 2) for (const i of l) if (P.getY(i) > 0.7) brzeg.add(kl(i)); const sz: number[] = []; for (let i = 0; i < n; i++) if (C.getX(i) < 0.5 && P.getY(i) < 0.85) sz.push(i);
    for (let i = 0; i < n; i++) { if (C.getX(i) > 1.5 || C.getX(i) < 0.5 || !brzeg.has(kl(i))) continue; let b = -1, d0 = 0.05 ** 2; for (const j of sz) { const d = (P.getX(j) - P.getX(i)) ** 2 + (P.getY(j) - P.getY(i)) ** 2 + (P.getZ(j) - P.getZ(i)) ** 2; if (d < d0) { d0 = d; b = j; } } if (b < 0) continue; for (const nz of ["position", "aP1", "aP2", "normal", "aN1", "aN2"]) { const a = A(nz); if (/^(normal|aN)/.test(nz)) { const v = new THREE.Vector3().fromBufferAttribute(a, i).add(new THREE.Vector3().fromBufferAttribute(a, b)).normalize(); a.setXYZ(i, v.x, v.y, v.z); a.setXYZ(b, v.x, v.y, v.z); } else a.setXYZ(i, a.getX(b), a.getY(b), a.getZ(b)); } C.setY(i, C.getY(b)); C.setZ(i, C.getZ(b)); } }
  // but: obrys podeszwy (9 punktów) na trzech wysokościach — podeszwa, rant, kostka
  const t = Array.from(g.getIndex()!.array), nowe = t.filter((_, k) => C.getX(t[k - (k % 3)]) < 2.9 || C.getX(t[k - (k % 3)]) > 3.5), D = Object.keys(g.attributes).map((nz) => ({ nz, k: A(nz).itemSize, d: Array.from(A(nz).array as Float32Array) })), q = D.find((x) => x.nz === "aP1")!; let m = n;
  for (const b of [-1, 1]) { const il: number[] = []; for (let i = 0; i < n; i++) if (C.getX(i) > 2.9 && C.getX(i) < 3.5 && (P.getX(i) > -0.01 ? 1 : -1) === b) il.push(i); const sr = (nz: string, o: number) => il.reduce((a, i) => a + A(nz).getComponent(i, o), 0) / il.length, cx = sr("aP1", 0), W = 9, obr = Array.from({ length: W }, (_, i) => { const a = (i / W) * 6.28318, pot = (v: number, k: number) => Math.sign(v) * Math.pow(Math.abs(v), k), z = pot(Math.cos(a), 0.75), x = pot(Math.sin(a), 0.55) /* tępy nosek */; return [x * (0.036 + 0.01 * (z + 0.35)), 0.062 + z * 0.108 + 0.006 * Math.abs(x)]; });
    const poz: [number, number, number][] = [[1, -0.56, 1], [1.02, -0.53, 1], [0.74, -0.488, 0.52]], start = m; for (const [sx, y, sz] of poz) for (const [x, z] of obr) { const zz = 0.062 + (z - 0.062) * sz - (sz < 0.6 ? 0.055 : 0), yy = y === -0.488 ? y + 0.012 * (z < 0.06 ? 1 : -0.4) : y, no = new THREE.Vector3(x * 9, y < -0.55 ? -0.4 : y > -0.53 ? 0.8 : 0.1, (z - 0.062) * 4).normalize(); for (const a of D) { const wart = a.nz === "aCzL" ? [3, (z - 0.062) / 0.24, (y + 0.56) / 0.07 - 0.5] : a.nz === "aP1" ? [cx + x * sx, yy, zz] : a.nz === "position" || a.nz === "aP2" ? [cx + x * sx + sr(a.nz, 0) - cx, yy + sr(a.nz, 1) - sr("aP1", 1), zz + sr(a.nz, 2) - sr("aP1", 2)] : [no.x, no.y, no.z]; a.d.push(...wart); } m++; }
    for (let h = 0; h < 2; h++) for (let i = 0; i < W; i++) { const a = start + h * W + i, c2 = start + h * W + ((i + 1) % W); nowe.push(a, c2, a + W, c2, c2 + W, a + W); } for (let i = 1; i < W - 1; i++) nowe.push(start, start + i + 1, start + i); }
  { // rdzeń szyi: prosty walec od obojczyków pod żuchwę — między brzegiem szyi a uniesioną głową nie prześwituje tło
    const il: number[] = []; for (let i = 0; i < n; i++) if (C.getX(i) < 0.5) il.push(i); const sr = (nz: string, o: number) => il.reduce((a, i) => a + A(nz).getComponent(i, o), 0) / il.length, W = 8, start = m;
    for (const [y, zc, rx, rz] of [[0.7, 0.105, 0.068, 0.066], [0.9, 0.118, 0.066, 0.062]]) for (let i = 0; i < W; i++) { const a = (i / W) * 6.28318, nx = Math.sin(a), nz0 = Math.cos(a), p = [nx * rx, y, zc + nz0 * rz]; for (const x of D) x.d.push(...(x.nz === "aCzL" ? [0.3, p[0] / 0.37, (y - 0.294) / 0.509 - 0.5] : x.nz === "aP1" ? p : x.nz === "position" || x.nz === "aP2" ? p.map((v, o) => v + sr(x.nz, o) - sr("aP1", o)) : [nx, 0, nz0])); m++; } for (let i = 0; i < W; i++) { const a = start + i, b2 = start + ((i + 1) % W); nowe.push(a, b2, a + W, b2, b2 + W, a + W); } g.userData.rdzen = nowe.slice(-W * 6); }
  void q; for (const a of D) g.setAttribute(a.nz, new THREE.BufferAttribute(new Float32Array(a.d), a.k)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(nowe), 1));
}
/** SW3: nogi, które da się zgiąć w kolanie i biodrze bez płaskich płacht. Uproszczona siatka ma między udem a kostką pojedyncze długie trójkąty — dostają dodatkowe pierścienie (cięcie poziome w staniu,
 *  wszystkie cechy liniowo, więc w każdej innej pozie wygląda tak samo). Numer części prawej nogi +0,02 (2,02 i 3,02): w staniu łydki się stykają i znak x nie mówi, czyja to noga. Zwraca nową listę trójkątów. */
function nogiDoZginania(g: THREE.BufferGeometry): Uint16Array {
  const nz = Object.keys(g.attributes), D = nz.map((n) => { const a = g.getAttribute(n) as THREE.BufferAttribute; return { n, k: a.itemSize, d: Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize)) }; }), P = D.find((x) => x.n === "aP1")!.d, C = D.find((x) => x.n === "aCzL")!.d; let n = P.length / 3, t = Array.from(g.getIndex()!.array);
  const noga = (i: number) => C[i * 3] > 1.5 && C[i * 3] < 3.5, par = Array.from({ length: n }, (_, i) => i), f = (i: number) => { while (par[i] !== i) i = par[i]; return i; }; for (let k = 0; k < t.length; k += 3) { const v = [t[k], t[k + 1], t[k + 2]]; if (v.every((i) => noga(i) && P[i * 3 + 1] < 0.1)) { par[f(v[0])] = f(v[1]); par[f(v[1])] = f(v[2]); } }
  const sr = new Map<number, [number, number]>(); for (let i = 0; i < n; i++) if (noga(i) && P[i * 3 + 1] < 0.1) { const q = sr.get(f(i)) ?? [0, 0]; q[0] += P[i * 3]; q[1]++; sr.set(f(i), q); } for (let i = 0; i < n; i++) if (noga(i)) { const q = sr.get(f(i)); if ((q && P[i * 3 + 1] < 0.1 ? q[0] / q[1] : P[i * 3]) > -0.01) C[i * 3] += 0.02; }
  for (const y of [0.3, 0.22, 0.14, 0.05, -0.05, -0.1, -0.14, -0.18, -0.22, -0.27, -0.36]) { const nowe: number[] = [], kr = new Map<string, number>(), tnij = (a: number, b: number) => { const kl = a < b ? `${a}|${b}` : `${b}|${a}`; let v = kr.get(kl); if (v === undefined) { const u = (y - P[a * 3 + 1]) / (P[b * 3 + 1] - P[a * 3 + 1]); v = n++; for (const q of D) for (let j = 0; j < q.k; j++) q.d.push(q.n === "aCzL" && j === 0 ? q.d[a * q.k] : q.d[a * q.k + j] * (1 - u) + q.d[b * q.k + j] * u); kr.set(kl, v); } return v; };
    for (let k = 0; k < t.length; k += 3) { const v = [t[k], t[k + 1], t[k + 2]], nad = v.map((i) => P[i * 3 + 1] > y), ile = nad.filter(Boolean).length, wys = Math.max(...v.map((i) => P[i * 3 + 1])) - Math.min(...v.map((i) => P[i * 3 + 1])); if (!v.every(noga) || ile === 0 || ile === 3 || wys < 0.05) { nowe.push(...v); continue; } const j = nad.indexOf(ile === 1), a = v[j], b = v[(j + 1) % 3], c = v[(j + 2) % 3], ab = tnij(a, b), ac = tnij(a, c); nowe.push(a, ab, ac, ab, b, c, ab, c, ac); } t = nowe; }
  for (let i = 0; i < n; i++) if (C[i * 3] > 1.5 && C[i * 3] < 2.1) C[i * 3 + 2] = (P[i * 3 + 1] + 0.1) * 1.25; /* wysokość na nodze liniowo: równy rąbek nogawki */
  for (const q of D) if (/^(normal|aN)/.test(q.n)) for (let i = 0; i < n; i++) { const l = Math.hypot(q.d[i * 3], q.d[i * 3 + 1], q.d[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) q.d[i * 3 + j] /= l; }
  for (const q of D) g.setAttribute(q.n, new THREE.BufferAttribute(new Float32Array(q.d), q.k)); return new Uint16Array(t);
}
export function kibicElity(): { geo: THREE.BufferGeometry; indeks: IndeksKibica; /** osoby na płocie: gęstsze nogi */ plot: { geo: THREE.BufferGeometry; indeks: IndeksKibica } } | null {
  if (_elita !== undefined) return _elita; const g = geometriaKibica4K({ dane: ELITA_DANE, n: ELITA_N, t: ELITA_T }); if (!g) return (_elita = null);
  for (const a of ["position", "aP1", "aP2"]) { const Q = g.getAttribute(a); let m = 9; for (let i = 0; i < Q.count; i++) m = Math.min(m, Q.getY(i)); for (let i = 0; i < Q.count; i++) { const y = Q.getY(i); if (y < -0.25) Q.setY(i, -0.25 - ((-0.25 - y) * (-0.25 - PODLOGA)) / (-0.25 - m)); } } // stopy na podłodze rzędu, jak u zwykłego kibica
  { const Q = g.getAttribute("position"), C = g.getAttribute("aCzL"); for (let i = 0; i < Q.count; i++) { const c = C.getX(i), z = Q.getZ(i); if (c > 4.9) Q.setZ(i, z - 0.18); else if (c > 0.99 && c < 1.15) Q.setZ(i, z - 0.18 * Math.min(1, Math.max(0, (z - 0.29) / 0.2))); } } // siedzący: dłonie bliżej kolan — w pierwszym rzędzie za bramką sięgały w pas bezpieczeństwa (audyt 3D)
  usztywnijGlowe(g); szyjaIButy(g); const gesty = nogiDoZginania(g) /* tylko dla osób na płocie (osobna siatka) — reszta elity rysuje dawną, krótszą listę */, b = g.getIndex()!.array as Uint16Array, d = atob(ELITA_DALEKI), u = new Uint8Array(d.length); for (let i = 0; i < u.length; i++) u[i] = d.charCodeAt(i); const dal = Uint16Array.from([...new Uint16Array(u.buffer), ...(g.userData.rdzen as number[])]) /* rdzeń szyi także z daleka */, l = new Uint16Array(b.length + dal.length); l.set(b); l.set(dal, b.length); const ind = new THREE.BufferAttribute(l, 1); g.setIndex(ind); g.setDrawRange(0, b.length);
  const geoP = new THREE.BufferGeometry(), lp = new Uint16Array(gesty.length + dal.length); lp.set(gesty); lp.set(dal, gesty.length); for (const [n, a] of Object.entries(g.attributes)) geoP.setAttribute(n, a); geoP.setIndex(new THREE.BufferAttribute(gesty, 1));
  return (_elita = { plot: { geo: geoP, indeks: { indeks: new THREE.BufferAttribute(lp, 1), blisko: gesty.length, daleko: dal.length, najdalej: 0 } }, geo: g, indeks: { indeks: ind, blisko: b.length, daleko: dal.length, najdalej: 0 } });
}
function geometriaKibica4K(z: { dane: string; n: number; t: number } = { dane: KIBIC4K_DANE, n: KIBIC4K_N, t: KIBIC4K_T }): THREE.BufferGeometry | null {
  try {
    const bin = typeof atob === "function" ? Uint8Array.from(atob(z.dane), (c) => c.charCodeAt(0)) : new Uint8Array((globalThis as unknown as { Buffer: { from(s: string, e: string): Uint8Array } }).Buffer.from(z.dane, "base64"));
    const n = z.n, t = z.t, I16 = new Int16Array(bin.buffer, bin.byteOffset, n * 3 * 7), IX = new Uint16Array(bin.buffer, bin.byteOffset + n * 3 * 7 * 2, t * 3);
    const blok = (k: number, s: number) => { const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = (I16[k * n * 3 + i] / 32767) * s; return a; };
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(blok(0, 2.5), 3)); g.setAttribute("normal", new THREE.BufferAttribute(blok(1, 1), 3));
    g.setAttribute("aP1", new THREE.BufferAttribute(blok(2, 2.5), 3)); g.setAttribute("aN1", new THREE.BufferAttribute(blok(3, 1), 3));
    g.setAttribute("aP2", new THREE.BufferAttribute(blok(4, 2.5), 3)); g.setAttribute("aN2", new THREE.BufferAttribute(blok(5, 1), 3));
    g.setAttribute("aCzL", new THREE.BufferAttribute(blok(6, 6), 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(IX), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); g.userData.kibic4k = true;
    return g;
  } catch { return null; }
}

/** Wspólny ruch kibica (siedzi/wstaje, skoki, kołysanie, doping, fala) — ten sam co sylwetek z atlasu. Wejście: aProg (próg wstawania, < 0 = młyn), aGosc, aDna, uniformy U_KIB. */
/** 2.2.0: DOPING CAŁEGO MŁYNA w takt bębna. Młyn robi to samo naraz — skacze, klaszcze nad głową albo śpiewa z szalikami — prowadzi go gniazdowy, a rytm
 *  podaje bęben (`uTakt`, 2,1 uderzenia/s; w badaniach obciążenia trybun ludzie skaczą razem najrówniej przy 2–2,5 Hz). Każdy trafia w takt po swojemu:
 *  opóźnienie 0,03–0,18 s, inna wysokość (6–14 cm, tyle da się przy tym tempie), co czwarty skacze co drugie uderzenie i wyżej (do 18 cm), część w ogóle nie skacze.
 *  Udziały, opóźnienia i kolejność — MODEL. `t` — czas tłumu; okres jak u szalików (stadion3d: cos(t / 10)). CPU: kibiceZBliska. */
const okno = (u: number, a: number, b: number) => { const g = (x: number, y: number, v: number) => { const k = Math.min(1, Math.max(0, (v - x) / (y - x))); return k * k * (3 - 2 * k); }; return g(a, a + 0.015, u) * (1 - g(b - 0.015, b, u)); };
export function dopingOsoby(t: number, takt: number, ind: number, ner: number, /** 0…1: pierwsze rzędy młyna dopingują najmocniej */ zapal = 0, /** oprawa z szalików: cały młyn trzyma je nad głową */ szaliki = false): { skacze: number; klaszcze: number; szalik: number; skok: number; dlonie: number; spiew: number; opoznienie: number } {
  const f = (x: number) => x - Math.floor(x), u = szaliki ? 0 : f((t * 0.1) / 6.28318), opo = 0.03 + 0.15 * f(ind * 19.7), fB = f(takt * (t - opo)), f2 = f(takt * 0.5 * (t - opo)), luk = (x: number) => { const k = Math.min(1, x); return 4 * k * (1 - k); };
  const skacze = okno(u, 0.16, 0.42) * (f(ind * 43.1) <= 0.82 + 0.15 * zapal ? 1 : 0), klaszcze = okno(u, 0.47, 0.73) * (f(ind * 27.9 + 0.3) <= 0.86 + 0.12 * zapal ? 1 : 0), szalik = Math.max(okno(u, -0.02, 0.09), okno(u, 0.91, 1.02));
  return { skacze, klaszcze, szalik, opoznienie: opo, skok: skacze * (f(ind * 81.3) <= 0.25 ? luk(f2 / 0.34) * 1.3 : luk(fB / 0.56)) * (0.06 + 0.05 * f(ind * 7.7) + 0.03 * Math.min(1, ner)), dlonie: Math.pow(0.5 + 0.5 * Math.cos(6.28318 * fB), 2), spiew: Math.max(0, Math.sin(6.28318 * (takt * 0.5 * (t - opo) + f(ind * 5.1) * 0.2))) * (0.55 + 0.45 * f(ind * 33.7)) };
}
/** SW3: kto i kiedy jest na płocie: 0 stoi na swoim miejscu … 1 siedzi albo stoi na górze; pomiędzy — wchodzi i schodzi (2,6 s). Każdy ma własny rytm (co 110–200 s), po golu swoich
 *  wchodzi prawie każdy, kto umie. `k` — udział w spokojnym meczu (uPlotK). Ta sama funkcja w shaderze (GLSL_RUCH). Czasy i udziały: MODEL. */
/** o ile podnosi się siedzący (m, w układzie osoby), żeby pośladki leżały na poręczy / na górnej rurze siatki gości; zgięcia bioder i kolan jak w zegnij() */ export const SIAD_PLOT = { porecz: 0.245, siatka: 1.45, biodro: [0.392, 0], kolano: [-0.096, 0.03] } as const;
export function naPlocie(t: number, ind: number, gol: number, k: number): number {
  const f = (x: number) => x - Math.floor(x), c = (x: number) => Math.min(1, Math.max(0, x)), h1 = f(ind * 97.3), h2 = f(ind * 151.7), okr = 110 + 90 * h2, x = t / okr + h1 * 7, tu = f(x) * okr, kon = (0.35 + 0.25 * f(h1 * 13)) * okr, po = gol > 0 ? t - gol : -1;
  let p = f(Math.floor(x) * 0.618 + ind * 71) < k ? Math.min(c(tu / 2.6), c((kon - tu) / 2.6)) : 0; if (po > 0 && h1 < 0.92) p = Math.max(p, Math.min(c((po - 1.5 - 7 * h2) / 2.6), c((45 + 50 * h1 - po) / 2.6))); return p;
}
/** SW3: układ całej grupy (otoczenieMeczu/zachowaniaKibicow): po trzy wektory na młyn i sektor gości — (okres, na rząd, na metr, połowy), (ręce, skok, siad, obrót), (kołysanie, szerokość, środek, moc). Zera = bez układu (hala, plaża, menu). */
export const U_UKLAD: { value: THREE.Vector4[] } = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) /* domyślne w to 1 */ };
/** O ile stojący kibic stoi przed swoim krzesełkiem [m]: łydki przed siedziskiem, czubki butów nie dalej niż u siedzącego. WZÓR: krzesełko stadionowe otwarte ma 37 cm głębokości
 *  (karta Ferco RailSeat: 60 mm po złożeniu, 370 mm otwarte), rząd 80 cm — stojący ma miejsce przed siedziskiem. */
export const PRZED_KRZESLEM = 0.33;
/** SW5: punkt, za którym wodzą głowy trybun (pilot). w: 0 — nic, do 1 — patrzą i nagrywają, +2 — biją brawo, +4 — śmiech i gwizdy */
export const U_WZROK: { value: THREE.Vector4 } = { value: new THREE.Vector4(0, 0, 0, 0) };
/** to samo co w shaderze (wzM…) dla kibiców z bliska: ręce w górze, klaskanie i kąt, o jaki osoba obraca się ku pilotowi */
export function wzrokKibica(ind: number): { rece: number; dlonie: number; moc: number; sila: number } | null { const w = U_WZROK.value.w; if (w <= 0) return null; const f = (x: number) => x - Math.floor(x), moc = f(w * 0.5) * 2, t = Math.floor(w * 0.5 + 1e-4), a = f(ind * 83.7), b = f(ind * 19.3 + 0.4); if (a < 0.07) return null; const tel = a > 0.84, br = !tel && (t === 1 ? b < 0.62 : t > 1 && b < 0.3); return { moc, rece: tel || br ? moc : 0, dlonie: br && t === 1 ? 1 : 0, sila: 13 + 5 * a }; }
export const GLSL_UKLAD_DEKL = "uniform vec4 uUklad[6]; uniform vec4 uWzrok; " + GLSL_REAKCJA_DEKL;
/** EM1: reakcja trybun (engine/generatorKibicow/reakcje): dla gospodarzy [0..1] i gości [2..3] — (początek, czas, siła, rodzaj + 1) i trzy ziarna. */
export const U_REAK: { value: THREE.Vector4[] } = { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) };
/** to samo dla kibica z bliska: 0 gospodarze, 1 goście */ export const REAKCJE_TERAZ: ({ od: number; r: ReakcjaTrybun } | null)[] = [null, null];
let _tabR: THREE.DataTexture | null = null; const tablicaReakcjiGpu = (): THREE.DataTexture => { if (!_tabR) { const t = tablicaReakcji(); _tabR = new THREE.DataTexture(t.dane as Float32Array<ArrayBuffer>, t.w, t.h, THREE.RGBAFormat, THREE.FloatType); _tabR.needsUpdate = true; } return _tabR; };
/** uniformy układów grupy i reakcji: te same dla bryły tłumu i sylwetek z atlasu */ export function podlaczRuchTlumu(u: Record<string, THREE.IUniform>): void { u.uUklad = U_UKLAD; u.uWzrok = U_WZROK; u.uReak = U_REAK; u.uReakT = { value: tablicaReakcjiGpu() }; }
/** To samo w CPU dla osób z bliska (kibiceZBliska). `w` — położenie w świecie. */
export function ukladOsoby(t: number, ind: number, w: { x: number; y: number; z: number }, gosc: boolean): { moc: number; rece: number; skok: number; siad: number; obrot: number; kol: number } {
  const g = gosc ? 3 : 0, [a, b, c] = [U_UKLAD.value[g], U_UKLAD.value[g + 1], U_UKLAD.value[g + 2]], f = (x: number) => x - Math.floor(x); if (c.w <= 0.001 || f(ind * 57.1) > 0.93) return { moc: 0, rece: 0, skok: 0, siad: 0, obrot: 0, kol: 0 };
  const k = Math.abs(w.x) > Math.abs(w.z) * 1.4 ? w.z : w.x, rz = Math.floor((w.y - 1.6) / 0.4 + 0.5), x = t / Math.max(0.1, a.x) - rz * a.y - (Math.abs(a.z) > 0.9 ? Math.floor(k / 0.55) * 0.5 : (k - c.z) * a.z) - (k > c.z ? a.w : 0) - 0.03 * f(ind * 19.7), u = f(x), s = (p: number, q: number, v: number) => { const m = Math.min(1, Math.max(0, (v - p) / (q - p))); return m * m * (3 - 2 * m); }, br = Math.min(0.1, c.y * 0.4), p = s(0, br, u) * (1 - s(c.y, c.y + br, u)), q = Math.min(1, u / c.y);
  return { moc: c.w, rece: b.x > 2.5 ? 0 : b.x > 1.5 ? 1 : b.x * p, skok: b.y * 4 * q * (1 - q), siad: b.z * p, obrot: b.w * (Math.abs(a.z) > 0.9 ? p : 1), kol: c.x * Math.sin(6.28318 * u) };
}
export const GLSL_RUCH = /* glsl */ `
float mlyn = aProg < 0.0 ? 1.0 : 0.0; vGosc = aGosc;
float em = mix(uEmocje, uEmocjeG, aGosc);
float dop = mix(uDoping, uDopingG, aGosc);
float wstal = max(max(mlyn, aGosc * step(0.15, dop)), step(abs(aProg), min(1.0, em * 1.7 + uOch * 0.9) - 0.0001));
// aDna (z profilWygladu kibica): x = wygląd/odcień, y = tempo ruchu, z = nerwowość (amplituda, mikroruchy), w = styl reakcji
float ind = aDna.x; vInd = ind;
float fz = aDna.x * 37.0 + aDna.w * 11.0;
float amp = 0.45 + aDna.z * 1.0, tem = mod(aDna.y, 10.0); /* dziesiątki: klasa miejsca (reakcje.klasySasiadow) */
float rytm = max(0.0, sin(6.28318 * uTakt * uCzas + aGosc * 1.3 + aDna.w * 0.5 - 0.25)); // każdy trochę inaczej trafia w takt
// 2.2.0: poza stojącego — losowana dla osoby co kilkanaście sekund, każdy we własnym czasie: 1 obie ręce w górze, 2 klaskanie nad głową, 3 jedna ręka (pokazuje / pięść), 4 dłonie przy ustach, 0 śpiewa z opuszczonymi
float okrP = 9.0 + 8.0 * fract(ind * 13.3), nrP = uCzas / okrP + fract(ind * 53.7) * 7.0, fP = fract(nrP), zapal = aProg < 0.0 && aProg > -1.0 ? 1.0 - smoothstep(0.12, 0.6, -aProg) : 0.0 /* pierwsze rzędy młyna */, losP = fract(sin(floor(nrP) * 7.13 + ind * 61.0) * 437.5) * (1.0 - 0.32 * zapal), obwP = smoothstep(0.0, 0.05, fP) * smoothstep(1.0, 0.95, fP) * max(mlyn, aGosc * step(0.15, dop));
float pozaK = losP < 0.12 ? 1.0 : losP < 0.26 ? 2.0 : losP < 0.44 ? 3.0 : losP < 0.52 ? 4.0 : losP < 0.63 ? 5.0 : losP < 0.7 ? 6.0 : 0.0; /* 5 klaskanie przed piersią, 6 telefon w dłoni */ float klask = 0.5 + 0.5 * sin(uCzas * 6.28318 * uTakt * 0.5 + aDna.w);
// wspólny doping w takt bębna (dopingOsoby)
float udP = uSzal > 0.5 ? 0.0 /* oprawa z szalików */ : fract(uCzas * 0.1 / 6.28318), aktP = max(mlyn, aGosc) * smoothstep(0.1, 0.2, dop), opoP = 0.03 + 0.15 * fract(ind * 19.7), fB = fract(uTakt * (uCzas - opoP)), fB2 = fract(uTakt * 0.5 * (uCzas - opoP));
float okSk = aktP * smoothstep(0.16, 0.175, udP) * (1.0 - smoothstep(0.405, 0.42, udP)) * step(fract(ind * 43.1), 0.82 + 0.15 * zapal), okKl = aktP * smoothstep(0.47, 0.485, udP) * (1.0 - smoothstep(0.715, 0.73, udP)) * step(fract(ind * 27.9 + 0.3), 0.86 + 0.12 * zapal), okSz = aktP * max(1.0 - smoothstep(0.075, 0.09, udP), smoothstep(0.91, 0.925, udP));
if (okKl > 0.0) { pozaK = 2.0; obwP = okKl; klask = pow(0.5 + 0.5 * cos(6.28318 * fB), 2.0); } else if (okSz > 0.0 && fract(ind * 27.9) < 0.4 + 0.45 * zapal) { pozaK = 1.0; obwP = okSz; }
float lkA = min(1.0, fB / 0.56), lkB = min(1.0, fB2 / 0.34), lukP = fract(ind * 81.3) <= 0.25 ? 5.2 * lkB * (1.0 - lkB) : 4.0 * lkA * (1.0 - lkA);
float skok = okSk * lukP * (0.06 + 0.05 * fract(ind * 7.7) + 0.03 * min(1.0, aDna.z)) + (mlyn + wstal * 0.5) * dop * rytm * 0.035 * amp * (1.0 - okSk)
  + wstal * step(0.6, em) * max(0.0, sin(uCzas * 9.0 * tem + fz * 1.7)) * 0.3 * em * amp;
float kol = okSz * 0.05 * sin(1.5708 * uTakt * (uCzas - opoP)) + sin(uCzas * (0.7 + ind) + fz) * (0.02 + 0.05 * wstal * em + 0.04 * mlyn) * (0.5 + ind) + dop * 0.05 * sin(3.14159 * uTakt * uCzas + aGosc) * (mlyn + wstal)
  + uGwizdy * 0.02 * sin(uCzas * 17.0 + fz) + aDna.z * 0.012 * sin(uCzas * (2.0 + tem * 3.0) + fz); // nerwowi się wiercą
float ukM = 0.0, ukR = 0.0, ukO = 0.0; // SW3: układ całej grupy (ukladOsoby)
#ifdef USE_INSTANCING
if (max(mlyn, aGosc) > 0.5 && aProg > -3.0) { int gU = aGosc > 0.5 ? 3 : 0; vec4 aU = uUklad[gU], bU = uUklad[gU + 1], cU = uUklad[gU + 2]; if (cU.w > 0.001 && fract(ind * 57.1) <= 0.93) { vec3 wU = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz; float kU = abs(wU.x) > abs(wU.z) * 1.4 ? wU.z : wU.x, rU = floor((wU.y - 1.6) / 0.4 + 0.5);
  float fU = fract(uCzas / max(0.1, aU.x) - rU * aU.y - (abs(aU.z) > 0.9 ? floor(kU / 0.55) * 0.5 : (kU - cU.z) * aU.z) - (kU > cU.z ? aU.w : 0.0) - 0.03 * fract(ind * 19.7)), brU = min(0.1, cU.y * 0.4), pU = smoothstep(0.0, brU, fU) * (1.0 - smoothstep(cU.y, cU.y + brU, fU)), qU = min(1.0, fU / cU.y);
  ukM = cU.w; ukR = bU.x > 2.5 ? 3.0 : bU.x > 1.5 ? 1.001 + pow(0.5 + 0.5 * cos(6.28318 * fU), 2.0) : bU.x * pU; ukO = bU.w * (abs(aU.z) > 0.9 ? pU : 1.0); wstal *= 1.0 - ukM * bU.z * pU; skok = mix(skok, bU.y * 4.0 * qU * (1.0 - qU), ukM); kol = mix(kol, kol * 0.3 + cU.x * sin(6.28318 * fU), ukM); } }
#endif
${GLSL_REAKCJA}
vLat = uLatarki * step(fract(ind * 5.3), 0.33);
`;

const U_LOD = { value: 0 };
/** 2.2.0: światło odbite od murawy pod dachem trybuny w dzień (0 nocą) — bez niego widownia w cieniu była prawie czarna; wspólne dla kibica z bliska, bryły
 *  tłumu i sylwetki z atlasu. MODEL. */
export const U_CIEN = { value: 0 };
/** 2.2.0: dane materiału dla kibiców z bliska (three/kibiceZBliska): uniformy ruchu, nocne światło i promień, w którym rysuje ich model zawodnika. */
export interface DaneMaterialuKibica { U: Record<string, { value: number }>; uBlisko: { value: number }; uNocWys: { value: number }; uRozbl: { value: number }; /** barwy gospodarzy (ubiorKibicow.uniformyBarw) */ barwy: Record<string, THREE.IUniform> }
/**
 * Materiał kibica 3D. `U` = wspólne uniformy ruchu tłumu (U_KIB ze stadionu). Instancje dalej niż `uLod` m od kamery są
 * zwijane (rysuje je impostor z atlasu). Uniform `lod` ustawiać w onBeforeRender siatki.
 */
/** `noc` (stadion, sesja 7): nocne rozproszone światło jupiterów na trybunie — te same uniformy co sylwetki z atlasu (stadion3d:
 *  U_NOC_WYS, U_ROZBLASK), żeby bliski kibic 3D i daleka sylwetka tej samej osoby miały nocą tę samą jasność. */
export function materialKibica3D(U: Record<string, { value: number }>, barwy: Record<string, THREE.IUniform> = uniformyBarw("#c8102e", "#ffffff"), noc?: { uNocWys: { value: number }; uRozbl: { value: number }; realny?: boolean }): { mat: THREE.MeshLambertMaterial; lod: { value: number } } {
  U.uSzal ??= { value: 0 }; U.uGolD ??= { value: 0 }; U.uGolG ??= { value: 0 }; U.uWagaD ??= { value: 0.8 }; U.uWagaG ??= { value: 0.8 }; U.uPlotK ??= { value: 0 }; // hala, menu i podglądy mają własne uniformy ruchu
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide /* 2.2.0: pod pachą i na barku widać wnętrze rękawa, nie tło (trójkątne dziury) */ }), uBlisko = { value: 0 };
  m.userData.kibic3d = { U, uBlisko, uNocWys: noc?.uNocWys ?? { value: 0 }, uRozbl: noc?.uRozbl ?? { value: 0 }, barwy } satisfies DaneMaterialuKibica;
  m.onBeforeCompile = (sh) => {
    podlaczRuchTlumu(sh.uniforms); sh.uniforms.uTwarze = teksturaTwarzy(); sh.uniforms.uTwarzeE = teksturaTwarzyElity(); sh.uniforms.uBlisko = uBlisko; sh.uniforms.uCienK = U_CIEN; for (const k of Object.keys(U)) sh.uniforms[k] = U[k];
    sh.uniforms.uNocWys3 = noc?.uNocWys ?? { value: 0 }; sh.uniforms.uRozbl3 = noc?.uRozbl ?? { value: 0 };
    sh.uniforms.uLod = U_LOD; sh.uniforms.uLata = U_LATA; sh.uniforms.uZima = U_UBIOR.uZima; sh.uniforms.uCzapki = U_UBIOR.uCzapki; sh.uniforms.uLato = U_UBIOR.uLato; sh.uniforms.uSiatka = U_UBIOR.uSiatka; Object.assign(sh.uniforms, barwy);
    const un = Object.keys(U).map((k) => `uniform float ${k};`).join(" ");
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
// limit 16 atrybutów wierzchołka (iPhone, część Androidów, SwiftShader): position, normal, instanceMatrix ×4, instanceColor,
// aPG (próg + sektor gości), aDna, aP1, aN1, aP2, aN2, aCzL (część + położenie w części), aKurtka = 15
attribute vec2 aPG; attribute vec4 aDna; attribute vec3 aP1; attribute vec3 aN1; attribute vec3 aP2; attribute vec3 aN2; attribute vec3 aCzL; attribute vec3 aKurtka; float vKrec = 0.0; float czapE() { return step(aCzL.x, -3.0); } float szmatE() { return step(-2.5, aCzL.x) * step(aCzL.x, -1.5); } /* SW1: czapka z daszkiem elity ma numer głowy ze znakiem minus */
#define aCzL vec3(abs(aCzL.x), aCzL.yz)

${GLSL_STARZENIE_KIBICA}
${GLSL_LOS_MIEJSCA}
${GLSL_KROJ_CZAPKI}
${GLSL_OSOBA_ATLASU}
${GLSL_ELITA}
#define aProg aPG.x
#define aGosc mod(aPG.y, 2.0)
#define aPlot (step(aPG.x, -3.0) * step(-5.0, aPG.x)) /* −5…−6: wchodzi na płot (wsp) */ /* SW1: elita w pierwszym rzędzie oparta łokciami o płot */
#define aKob step(1.5, mod(aPG.y, 4.0)) // 2.2.0: płeć osoby z DNA (aPG.y = sektor gości + 2 × kobieta + 4 × trzyma flagę na kiju)
#define aKij step(3.5, aPG.y)
${un} ${GLSL_UKLAD_DEKL} uniform float uLod; uniform float uBlisko; uniform float uZima; uniform float uCzapki; uniform float uLato; uniform float uSiatka; flat varying float vMina; varying float vBok; varying float vKob; varying float vYw3; varying float vInd; varying float vLat; varying float vGosc; flat varying float vCz; varying vec3 vNl; varying float vDna; varying float vYl; varying float vMlyn; varying vec3 vKurtka; varying vec2 vLok; varying float vXs; varying float vZd; vec2 obrX(vec2 yz, float a) { return vec2(cos(a) * yz.x - sin(a) * yz.y, sin(a) * yz.x + cos(a) * yz.y); }
vec3 zegnij(vec3 p, float poz, float y0, float b, vec3 k) { /* k: biodro, kolano, odwiedzenie; poz 1 = punkt, 0 = normalna */ float wk = smoothstep(-0.09, -0.24, y0) * k.y, wh = smoothstep(0.32, 0.14, y0); vec2 K = vec2(-0.096, 0.03) * poz; p.yz = obrX(p.yz - K, wk) + K; vec2 H = vec2(0.392, 0.0) * poz; p.yz = obrX(p.yz - H, -k.x * wh) + H; vec2 Q = vec2(b * 0.07, 0.392) * poz; p.xy -= Q; float a = k.z * b * wh; p.xy = vec2(cos(a) * p.x - sin(a) * p.y, sin(a) * p.x + cos(a) * p.y) + Q; return p; }
// vCz bez przejść (flat): na styku szyi z głową przejście 0 → 4 malowało trójkąty kolorem spodni i butów`)
      .replace("#include <beginnormal_vertex>", `${GLSL_RUCH}
// noga i ręka siedzącego na płocie liczone ze STOJĄCEJ sylwetki: obrót w kolanie, biodrze i łokciu zachowuje pełną objętość (poza siedząca z krzesełka miała uda ściśnięte w płaskie płachty)
// SW3: kibic na płocie — wsp 0…1 (wejście, pobyt, zejście), wspT rodzaj: 0 siedzi przodem do boiska, 1 okrakiem, 2 tyłem do boiska (prowadzi swoich), 3 stoi na poręczy i trzyma się siatki
float wsp = 0.0, wspT = 0.0, wspU = 0.0, wspO = 0.0, wspR = 0.0, szalP = 0.0; if (aProg <= -5.0) { float golW = mix(uGolD, uGolG, aGosc), poW = golW > 0.0 ? uCzas - golW : -1.0, h1 = fract(ind * 97.3), h2 = fract(ind * 151.7), okrW = 110.0 + 90.0 * h2, xW = uCzas / okrW + h1 * 7.0, tuW = fract(xW) * okrW, konW = (0.35 + 0.25 * fract(h1 * 13.0)) * okrW;
  if (fract(floor(xW) * 0.618 + ind * 71.0) < uPlotK) wsp = min(clamp(tuW / 2.6, 0.0, 1.0), clamp((konW - tuW) / 2.6, 0.0, 1.0)); if (poW > 0.0 && h1 < 0.92) wsp = max(wsp, min(clamp((poW - 1.5 - 7.0 * h2) / 2.6, 0.0, 1.0), clamp((45.0 + 50.0 * h1 - poW) / 2.6, 0.0, 1.0)));
  float hT = fract(ind * 173.9); wspT = uSiatka * aGosc > 0.5 && hT < 0.4 ? 3.0 : hT < 0.72 ? 0.0 : hT < 0.88 ? 1.0 : 2.0; wspO = wsp * (wspT > 2.5 ? 0.0 : wspT > 1.5 ? 3.0416 : wspT > 0.5 ? (fract(ind * 11.7) < 0.5 ? 1.4 : -1.4) : 0.35 * (h2 - 0.5)); wspU = wsp > 0.02 ? smoothstep(-0.2, 0.25, sin(uCzas * (0.21 + 0.2 * h2) + ind * 90.0)) * smoothstep(0.9, 1.0, wsp) : 0.0; bool racaW = fract(ind * 203.3) < 0.42; if (racaW && wspT < 2.5) { wspT = 0.0; wspO = wsp * 0.35 * (h2 - 0.5); } /* z racą zawsze przodem do boiska: płomień przed płotem, z dala od sąsiadów */ bool szalW = !racaW && wspT < 2.5 && fract(ind * 411.3) < 0.62; if (racaW || szalW) wspU = smoothstep(0.9, 1.0, wsp); szalP = szalW ? 1.0 : 0.0; /* ten rozciąga szalik nad głową (kibiceNaPlocie.zSzalikiem) */ /* ten trzyma racę (kibiceNaPlocie.zRaca): prawa ręka stale w górze */ wspR = racaW ? 1.0 : 0.0; }
// ręce w górze: przy wielkich emocjach (gol), w młynie w takt dopingu, przy latarkach telefonów (nie wszyscy)
float wzM = fract(uWzrok.w * 0.5) * 2.0, wzT = floor(uWzrok.w * 0.5 + 0.0001), wzYaw = 0.0, wzPit = 0.0, wzMa = 0.0; if (uWzrok.w > 0.0) { // SW5: głowy za pilotem; część wstaje i nagrywa telefonem, po lądowaniu brawa albo śmiech i gwizdy
  mat4 wzMM = modelMatrix * instanceMatrix; vec3 wzD = uWzrok.xyz - (wzMM * vec4(0.0, 0.7, 0.0, 1.0)).xyz; vec3 wzL = transpose(mat3(wzMM)) * wzD; float wzL1 = fract(ind * 83.7), wzL2 = fract(ind * 19.3 + 0.4); wzM *= step(0.07, wzL1); wzYaw = clamp(atan(wzL.x, wzL.z), -1.15, 1.15) * wzM; wzPit = clamp(atan(wzL.y, length(wzL.xz)), -0.25, 0.75) * wzM;
  if (aKij < 0.5 && aPlot < 0.5 && wzM > 0.0 && abs(atan(wzL.x, wzL.z)) < 1.9) { float wzS = smoothstep(wzL2 * 0.5, wzL2 * 0.5 + 0.4, wzM); if (wzL1 > 0.84) { pozaK = 3.0; obwP = wzS; wzMa = wzL1 > 0.91 ? wzS : 0.0; /* ci machają, pozostali nagrywają telefonem */ wstal = max(wstal, wzS); } else if (wzT > 0.5 && wzL2 < (wzT > 1.5 ? 0.3 : 0.62)) { pozaK = wzT > 1.5 ? (wzL2 < 0.15 ? 1.0 : 3.0) : 2.0; klask = 0.5 + 0.5 * sin(uCzas * (13.0 + 5.0 * wzL1) + wzL2 * 40.0); obwP = wzS; wstal = max(wstal, wzS); } else if (wzL2 > 0.72) wstal = max(wstal, wzS); } }
if (aProg > -1.0) pozaK = pozaK > 5.5 ? 3.0 : pozaK > 4.5 ? 2.0 : pozaK > 3.5 ? 1.0 : pozaK; /* zwykły kibic ma tylko pozy „ręce w dole” i „w górze”: w połowie drogi ramiona zapadały się w tułów, zostawały cienkie kikuty */
float rece = clamp(wstal * smoothstep(0.55, 0.85, em) * step(0.3, aDna.w) + (mlyn + wstal * 0.4) * dop * rytm * step(0.45, fract(ind * 3.7)) * (1.0 - obwP * step(0.5, pozaK)) * (1.0 - max(okSk, max(okKl, okSz))) + (pozaK > 0.5 ? (pozaK > 3.5 ? 0.55 : 1.0) * obwP : 0.0) + vLat + 2.0 * aKij, 0.0, 1.0); if (aKij > 0.5) wstal = 1.0; vZd = 0.0; if (aProg <= -1.0) { float golE = mix(uGolD, uGolG, aGosc), po = golE > 0.0 ? uCzas - golE : -1.0, stE = 1.0 + 6.0 * fract(ind * 12.9), enE = 70.0 + 30.0 * fract(ind * 7.3), z = smoothstep(stE, stE + 1.3, po) * (1.0 - smoothstep(enE, enE + 1.3, po)); if (aPlot < 0.5 && fract(ind * 33.1 + 0.17) < mix(uWagaD, uWagaG, aGosc) * (1.0 - smoothstep(0.05, 0.6, uZima))) { vZd = z; rece = max(rece, 4.0 * z * (1.0 - z)); if (fract(ind * 63.1) < 0.6) { float kr0 = po - stE - 1.3, kr1 = 6.0 + 9.0 * fract(ind * 31.3); vKrec = smoothstep(-0.7, 0.0, kr0) * (1.0 - smoothstep(kr1, kr1 + 0.6, kr0)); if (aP1.x > 0.0 || fract(ind * 29.7) < 0.3) rece = max(rece, vKrec); } } if (aPlot > 0.5) rece = 0.0; } /* SW1: po golu część zdejmuje koszulki — materiał idzie od pasa w górę, po ok. 1,5 minuty wraca */ // młyn: ponad połowa co pewien czas z rękami w górze (każdy we własnym rytmie), reszta śpiewa z opuszczonymi
float objW = 0.0; if (ukM > 0.0 && ukR > 2.5) { objW = aKij > 0.5 || wsp > 0.02 ? 0.0 : ukM; pozaK = 0.0; obwP *= 1.0 - ukM; rece = mix(rece, 0.0, ukM); } /* objęci: ramiona na barkach sąsiadów */ else if (ukM > 0.0 && aKij < 0.5 && ukR > 1.0) { /* klaskanie nad głową: dłonie schodzą się na szczycie ruchu */ pozaK = 2.0; obwP = ukM; klask = ukR - 1.0; rece = mix(rece, 1.0, ukM); } else if (ukM > 0.0 && aKij < 0.5) { pozaK = 0.0; obwP *= 1.0 - ukM; rece = mix(rece, ukR < 0.0 ? -ukR * mix(0.5, (aP1.x > 0.0) == (fract(ind * 71.3) > 0.5) ? 1.0 : 0.0, aCzL.x < 0.5 || (aCzL.x > 1.5 && aCzL.x < 4.5) ? 0.0 : smoothstep(0.02, 0.16, abs(aP1.x))) : ukR, ukM); }
float glT = aCzL.x < 0.5 || (aCzL.x > 1.5 && aCzL.x < 4.5) ? 0.0 : smoothstep(0.02, 0.16, abs(aP1.x)); /* jedna ręka w górze: głowa i środek tułowia biorą połowę z obu stron — liczone stroną ciała łamały twarz na pół */ float rkBok = (aP1.x > 0.0) == (fract(ind * 71.3) > 0.5) ? 1.0 : 0.0, rkD = 0.0, rkS = mix(0.5, rkBok, glT); /* EM1: ręce z części */ if (rkW > 0.0 && aKij < 0.5 && wsp < 0.02 && aPlot < 0.5) { rkD = rkW * (rkJ.x > 0.5 ? rkBok : 1.0); float rkC = rkJ.w * (rkJ.x > 0.5 ? rkS : 1.0); if (abs(rkA.x - 2.0) < 0.5) { pozaK = 2.0; obwP = rkW; klask = rkJ.z; } else { pozaK = 0.0; obwP *= 1.0 - rkW; } rece = mix(rece, rkC, rkW); objW = mix(objW, abs(rkA.x - 4.0) < 0.5 ? 1.0 : 0.0, rkW); } else if (rkW > 0.0) { rkP *= 0.0; rkG.xy *= 0.5; }
float ramK = (aCzL.x > 4.9 || (aCzL.x > 0.99 && aCzL.x < 1.2)) ? 1.0 : 0.0, ramG = ramK; if (aProg <= -1.0 && aCzL.x > 0.9 && aCzL.x < 1.5 && !(aCzL.x > 1.05 && aCzL.x < 1.2)) { ramK = smoothstep(0.03, 0.13, abs(aCzL.y) * 0.37); ramG = 0.0; } if (aProg <= -1.0 && aCzL.x > 1.05 && aCzL.x < 1.2) ramG = clamp(0.5 - aCzL.z, 0.0, 1.0); /* łokieć zostaje z boku, do środka idzie dopiero dłoń */ /* elita: bark przechodzi w ramię płynnie, bez zębów na granicy części */ float bokJ = (aP1.x > 0.0) == (fract(ind * 71.3) > 0.5) ? 1.0 : 0.0; if (((pozaK > 2.5 && pozaK < 3.5) || pozaK > 5.5) && aKij < 0.5 && ramK * bokJ > 0.0) rece *= 1.0 - obwP * ramK; /* jedna ręka */ if (pozaK < 0.5 && rkW < 0.01 && fract(ind * 3.7) < 0.8 && em < 0.55 && okSk < 0.5 && okSz < 0.5 && aKij < 0.5 && vLat < 0.5 && ramK * bokJ > 0.0) rece *= 1.0 - 0.88 * ramK; // w takt bębna większość podnosi jedną rękę
if (vKrec > 0.0) { ramG *= 1.0 - vKrec; if (aP1.x > 0.0) rece = max(rece, vKrec); } // ręka z koszulką zostaje w górze w każdej pozie
float obrK = (fract(ind * 29.7) - 0.5) * 0.4 * wstal + 0.1 * sin(uCzas * 0.23 + fz) * wstal + 3.1416 * ukO * ukM + rkP.z; if (rkA.x < 0.5 && rkA.z > 0.63 && rkA.y < 0.2) rkG.yz *= 0.15; /* dłonie na głowie albo twarzy: głowa nie skręca się pod nimi */ wzYaw += rkG.z; wzPit -= rkG.y; if (wsp > 0.02) { vKrec = 0.0; rece = wspT > 2.5 ? max(rece, 0.0) * ((aP1.x > 0.0) == (fract(ind * 71.3) > 0.5) ? 1.0 : 0.2) : rece * (1.0 - step(0.3, wsp)); } float rekW = (aCzL.x > 4.9 || (aCzL.x > 1.05 && aCzL.x < 1.2)) ? 1.0 : aCzL.x > 0.9 && aCzL.x < 1.5 ? smoothstep(0.17, 0.25, abs(aP1.x)) : 0.0; float gorW = rekW * wspU * (1.0 - step(2.5, wspT)) * (wspR > 0.5 ? (aP1.x > 0.0 ? 1.0 : 0.0) : szalP > 0.5 || fract(ind * 37.7) < 0.55 ? 1.0 : (aP1.x > 0.0) == (fract(ind * 71.3) > 0.5) ? 1.0 : 0.0); /* na płocie: jedna albo obie ręce w górze */
// EM1 i poza spokojna stojącego: nadgarstek idzie do zadanego miejsca, przedramię z dłonią OBRACA SIĘ w łokciu (dawniej było rozciągane i wyglądało jak deska), ramię podąża za łokciem
float rekS = smoothstep(0.17, 0.25, abs(aP1.x)); { /* rękaw a bok koszulki: w siatce stykają się pod pachą i mają jeden numer części; rękaw od strony tułowia patrzy do środka, bok koszulki na zewnątrz */ float nB = aN1.x * (aP1.x > 0.0 ? 1.0 : -1.0), ax = abs(aP1.x); rekS = mix(rekS, step(0.46, aP1.y) * (aCzL.x < 1.05 && ax > 0.14 && nB < -0.15 ? 1.0 : step(0.198, ax)), smoothstep(0.66, 0.57, aP1.y)); }
vec3 zlE = vec3(0.0), zlK = vec3(0.0), zlP = vec3(0.0); float zlC = 1.0, zlW = 0.0, zlR = (aCzL.x > 1.05 && aCzL.x < 1.2) || aCzL.x > 4.9 ? 1.0 : 0.0, zlA = aCzL.x > 0.99 && aCzL.x <= 1.05 ? smoothstep(0.7, 0.55, aP1.y) * rekS : 0.0; /* część „ramię” ma też boki koszulki pod pachą */
if ((zlR > 0.0 || zlA > 0.0) && aKij < 0.5 && wsp < 0.02 && aPlot < 0.5 && objW < 0.5 && vKrec <= 0.0) { float bs = aP1.x > 0.0 ? 1.0 : -1.0, el = step(aProg, -1.0), unB = rece * wstal; vec3 E1 = mix(vec3(0.201, 0.531, 0.064), vec3(0.221, 0.538, 0.093), el), W1 = mix(vec3(0.228, 0.216, 0.058), vec3(0.242, 0.248, 0.07), el), E2 = mix(vec3(0.284, 0.723, 0.066), vec3(0.283, 0.741, 0.089), el), W2 = mix(vec3(0.331, 1.0, 0.13), vec3(0.31, 1.0, 0.127), el), E0 = mix(vec3(0.225, 0.163, 0.091), vec3(0.246, 0.168, 0.22), el), W0 = mix(vec3(0.158, 0.007, 0.278), vec3(0.273, 0.026, 0.307), el);
  vec3 eZ = mix(mix(E0, E1, wstal), E2, unB), wZ = mix(mix(W0, W1, wstal), W2, unB), cel = wZ; float moc = 0.0;
  if (aProg > -1.0 && wstal > 0.5) { // stojący bez dopingu: kieszenie, założone ręce, splecione z przodu, za plecami, oparty, jedna dłoń przy piersi
    float miejS = ind * 40.0, rzadS = 0.0;
#ifdef USE_INSTANCING
    { vec4 wpS = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); miejS = floor((abs(wpS.x) > abs(wpS.z) * 1.4 ? wpS.z : wpS.x) / 0.5 + 0.5); rzadS = floor(wpS.y / 0.38 + 0.5); }
#endif
    float nT = uCzas / 41.0 + fract(ind * 23.1), fT = fract(nT), lT = fract(floor(nT) * 0.2 + miejS * 0.4 + rzadS * 0.236 + 0.03 * fract(ind * 57.0)); /* skok 0,4 na miejsce i 0,2 na czas: sąsiad zawsze w innym układzie */ float st1 = step(0.0, bs * (fract(ind * 71.3) - 0.5)), sT = (1.0 - clamp(rece * 4.0, 0.0, 1.0)) * smoothstep(0.0, 0.03, fT) * smoothstep(1.0, 0.97, fT);
    vec3 cT = lT < 0.2 ? vec3(0.17, 0.25, 0.06) : lT < 0.4 ? vec3(-0.07, 0.49 + 0.025 * bs, 0.2 + 0.03 * bs) : lT < 0.54 ? vec3(0.03, 0.25 + 0.012 * bs, 0.18 + 0.02 * bs) : lT < 0.66 ? vec3(0.05, 0.27, -0.15) : lT < 0.82 ? vec3(0.2, 0.4, 0.3) : vec3(0.05, 0.53, 0.22); float mT = lT < 0.82 ? 1.0 : lT < 0.94 ? st1 : 0.0; cel = mix(wZ, cT, sT * mT); moc = sT * mT; }
  if (rkD > 0.0) { vec3 cR = rkA.x > 0.5 && rkA.x < 3.5 ? W2 + rkA.yzw : rkA.yzw; if (abs(rkA.x - 5.0) < 0.5) cR.x = mix(0.15, rkA.y, rkJ.z); if (rkA.y < 0.0 && rkA.x < 0.5) cR += vec3(0.0, 0.025, 0.03) * bs; /* skrzyżowane: jedno przedramię nad drugim */ cR.y += rkJ.y - 0.33 * (1.0 - wstal); cR.z += 0.03 * (1.0 - wstal); cel = mix(cel, cR, rkD); moc = max(moc, rkD); }
  if (moc > 0.0) { // brzuch i kurtka: dłoń zawsze przed tkaniną
    float tu = smoothstep(0.55, 0.8, fract(ind * 41.3)) * (1.0 - 0.55 * aKob), yT = cel.y - 0.3 * wstal, prz = smoothstep(0.1, 0.16, cel.z) * smoothstep(0.3, 0.2, abs(cel.x)); cel.z += moc * prz * (0.03 * step(fract(ind * 11.17 + 0.37), min(1.0, uZima * 1.06)) + (0.12 * tu + 0.05 * smoothstep(30.0, 60.0, wiekKibica(ind)) * fract(ind * 41.3)) * exp(-pow((yT - 0.13) / 0.2, 2.0)));
    vec3 a = wZ - eZ, b = cel - eZ; float La = length(a), Lb = length(b); zlP = Lb > La ? b * ((Lb - La) / Lb) * 0.92 : vec3(0.45, -0.35, -0.75) * (La - Lb) * 0.75; /* za daleko: łokieć idzie za dłonią; za blisko: łokieć na bok i do tyłu */ b = normalize(cel - eZ - zlP); a /= La; eZ.x *= bs; zlP.x *= bs; a.x *= bs; b.x *= bs; zlK = cross(a, b); zlC = max(-0.96, dot(a, b)); zlE = eZ; zlW = 1.0; } }
#define ZGNIJ(v) ((v) * zlC + cross(zlK, v) + zlK * (dot(zlK, v) / (1.0 + zlC)))
vec3 objectNormal = normalize(mix(mix(mix(normal, aN1, wstal), aN2, rece * wstal), aN2, gorW));
if (zlW > 0.5 && zlR > 0.5) objectNormal = normalize(ZGNIJ(objectNormal));
if (aCzL.x > 4.9 || (aCzL.x > 1.05 && aCzL.x < 1.2)) objectNormal = normalize(objectNormal + vec3(0.0, 0.85, 0.55)); // skóra rąk oświetlona jak twarz tej osoby: spód uniesionego przedramienia był dwa razy ciemniejszy od twarzy
float sS = wspT < 2.5 ? smoothstep(0.55, 1.0, wsp) : 0.0, bN = aCzL.x > 1.5 && aCzL.x < 3.5 ? (fract(aCzL.x * 10.0) > 0.1 && fract(aCzL.x * 10.0) < 0.3 ? 1.0 : -1.0) : 0.0, rN = fract(ind * (bN > 0.0 ? 61.9 : 47.3)); vec3 zgN = vec3(0.0); float zgR = 0.0;
if (wsp > 0.0 && wspT < 2.5) { float okr = wspT > 0.5 && wspT < 1.5 ? 1.0 : 0.0, wsN = 0.45 * sin(wsp * 26.0 + bN * 1.57) * smoothstep(0.1, 0.25, wsp) * (1.0 - smoothstep(0.45, 0.6, wsp)); /* wspina się: nogi na przemian */ zgN = vec3(mix(1.42 - 0.16 * rN, 0.85, okr) * sS + 0.5 * sin(3.1416 * sS) + max(0.0, wsN), (mix(1.3 + 0.35 * rN, 1.15, okr) + 0.12 * sin(uCzas * (0.7 + rN) + ind * 50.0)) * sS + max(0.0, wsN) * 1.3, mix(0.05 + 0.1 * rN, 0.42, okr) * sS);
  float dl0 = aCzL.x > 4.9 || (aCzL.x > 1.05 && aCzL.x < 1.2) ? 1.0 : 0.0, rR = fract(ind * (aP1.x > 0.0 ? 29.3 : 83.7)); zgR = dl0 * smoothstep(0.56, 0.45, aP1.y) * (0.75 + 0.75 * rR) * sS * (1.0 - wspU * step(0.001, gorW)); }
// szyja i spód żuchwy (siatka 4K): normalne w dół / w głąb — tylko światło otoczenia (sine) dawało poszarpaną ciemną plamę pod
// brodą; normalna odchylona ku górze i do przodu — szyja oświetlona jak twarz
if (aCzL.x < 0.5 || (aCzL.x > 3.5 && aCzL.x < 4.5 && aCzL.z < -0.15)) objectNormal = normalize(objectNormal + vec3(0.0, 0.9, 0.6));
if (aCzL.x > 3.5 && aCzL.x < 4.5 && czapE() < 0.5) objectNormal = normalize(mix(objectNormal, normalize(vec3((aCzL.x - 4.0) * 0.5 / 0.085, aCzL.z * 0.9 + 0.5, aCzL.y * 1.7) + vec3(0.0, 0.0, 0.0001)), 0.86)); // głowa cieniowana jak bryła: oczodoły uproszczonej siatki miały przypadkowe normalne — ciemne plamy przy oku
vCz = czapE() > 0.5 ? 9.0 : szmatE() > 0.5 ? 8.0 : aCzL.x; vNl = objectNormal; vMlyn = mlyn - 2.0 * step(aProg, -1.0) - step(aProg, -5.0) /* na płocie: brzeg nogawki w połowie uda — przy zgiętym kolanie siatka załamuje go w zęby */; /* aProg ≤ −1: bojówka — stoi jak młyn, ale bez szalików i barw */ vKurtka = aKurtka; vLok = aCzL.yz; vXs = aP1.x; // położenie w poprzek ciała w staniu: rękaw i tułów mają wspólną, równą granicę wzoru`)
      .replace("#include <defaultnormal_vertex>", `vec3 nProsta = objectNormal; /* obroty (noga, ramię, całe ciało) tylko do światła: pogrubianie sylwetki i wybór przód / tył liczą się w prostej pozie */ if (wsp > 0.0 && wspT < 2.5) { if (bN != 0.0) objectNormal = zegnij(objectNormal, 0.0, aP1.y, bN, zgN); objectNormal.yz = obrX(objectNormal.yz, 0.42 * wspR * gorW - zgR); } { float oN = wspO + 3.1416 * ukO * ukM; if (oN != 0.0) { float cW = cos(oN), sW = sin(oN); objectNormal.xz = vec2(cW * objectNormal.x + sW * objectNormal.z, cW * objectNormal.z - sW * objectNormal.x); } }
#include <defaultnormal_vertex>
objectNormal = nProsta;`)
      .replace("#include <begin_vertex>", `vec3 transformed = mix(mix(position, aP1, wstal), aP2, rece * wstal); if (gorW > 0.0) transformed = mix(transformed, aP2, gorW); if (zlW > 0.5) { if (zlR > 0.5) transformed = zlE + zlP + ZGNIJ(transformed - zlE); else transformed += zlP * zlA; } if (aCzL.x < 1.5 && (aCzL.x > 1.2 || aCzL.x < 1.05)) rekW = aCzL.x > 1.2 ? min(rekW, rekS) : rekS; /* bok koszulki zostaje przy ciele */ if (objW * rekW > 0.0) { float sO2 = aP1.x > 0.0 ? 1.0 : -1.0, aO = 1.3 * objW * rekW * sO2; vec2 Ob = vec2(0.2 * sO2, 0.69), pO = transformed.xy - Ob; transformed.xy = vec2(cos(aO) * pO.x - sin(aO) * pO.y, sin(aO) * pO.x + cos(aO) * pO.y) + Ob; transformed.z -= 0.13 * objW * rekW; }
if (aProg <= -1.0) {
  bool golaO = vZd > 0.95 || fract(ind * 33.1 + 0.17) < (0.34 + 0.18 * aGosc) * (1.0 - smoothstep(0.05, 0.6, uZima)); float gdzieK = fract(ind * 41.9); bool ukryta = szmatE() > 0.5 && !(vKrec > 0.01 || (golaO && gdzieK < 0.85)); if (ukryta) transformed = vec3(0.0, 0.2, 0.0);
  else if (szmatE() > 0.5) { float v = 0.5 - aCzL.z, u = aCzL.y; vec3 pas = transformed; if (fract(ind * 83.9) < 0.5) { vec2 pt = vec2(pas.x, pas.z - 0.01) * (pas.x < 0.0 ? 1.0 : -1.0); pas.x = -pt.y * 1.15 + 0.03; pas.z = 0.01 + pt.x * 0.78 - 0.012; } /* co druga za paskiem z tyłu */ vec3 ram = vec3(0.125 + u * 0.13, 0.735 - 0.9 * abs(v - 0.42) * abs(v - 0.42) - 0.42 * max(0.0, abs(v - 0.42) - 0.12), 0.05 + (v < 0.42 ? 1.0 : -1.0) * (min(1.0, abs(v - 0.42) * 6.0) * 0.105 + 0.008 * sin(u * 15.0))); /* przewieszona przez ramię: przód i tył */
    float kK = uCzas * (8.0 + 3.0 * fract(ind * 5.3)) + ind * 60.0 - v * 1.1; vec3 kie = vec3(cos(kK) * 0.85, -0.5 - 0.12 * sin(kK * 2.0), sin(kK) * 0.85), wK = vec3(0.281, 1.09, 0.17) + kie * v * 0.42 + vec3(-sin(kK), 0.35, cos(kK)) * (u * 0.42 * (0.35 + v)) + vec3(0.0, 0.02 * sin(u * 15.0 + v * 9.0), 0.0); // kręci nią nad głową: materiał ciągnie się za dłonią
    vec3 spok = gdzieK < 0.25 && aPlot < 0.5 ? ram : pas; transformed = mix(spok, wK, vKrec); if (gdzieK >= 0.85) transformed = mix(vec3(0.281, 1.0, 0.17), wK, vKrec); if (vKrec > 0.5) objectNormal = normalize(vec3(-sin(kK) * 0.4, 0.8, cos(kK) * 0.4)); }
  if (aCzL.x > 3.5 && aCzL.x < 4.5 && czapE() < 0.5) { float bokN = fract(ind * 91.7) < 0.5 ? -1.0 : 1.0, nos = exp(-pow((aCzL.z + 0.1) / 0.09, 2.0)) * smoothstep(0.4, 0.52, aCzL.y); if (fract(ind * 57.7) < 0.3) { transformed.x += bokN * 0.0075 * nos * (1.0 + 0.6 * sin((aCzL.z + 0.1) * 28.0)); transformed.z -= 0.006 * exp(-pow((aCzL.z + 0.05) / 0.04, 2.0)) * smoothstep(0.4, 0.5, aCzL.y); } /* złamany nos: skrzywiony i spłaszczony grzbiet (MODEL: co trzeci) */
    float uch = smoothstep(0.066, 0.074, abs(aCzL.x - 4.0) * 0.5) * exp(-pow((aCzL.z + 0.02) / 0.14, 2.0)); if (fract(ind * 71.9) < 0.22) transformed += normalize(aN1) * uch * (0.005 + 0.004 * sin(aCzL.z * 60.0 + ind * 40.0)); /* ucho zapaśnika: zgrubiałe */
    transformed.x *= 1.0 + (0.05 + 0.12 * fract(ind * 27.1)) * exp(-pow((aCzL.z + 0.3) / 0.13, 2.0)); /* kąty żuchwy */ transformed.z += 0.007 * exp(-pow((aCzL.z + 0.42) / 0.09, 2.0)) * smoothstep(0.1, 0.4, aCzL.y); /* broda przed szyją */ transformed.x *= 1.0 + 0.05 * (fract(ind * 37.3) - 0.5); } // żuchwa i szerokość twarzy każdego inne
  if (aPlot > 0.5 && !ukryta) { // oparty łokciami o poręcz: ramiona do przodu, przedramiona na rurze, plecy pochylone, ugięte kolana
    float bk = aP1.x > 0.0 ? 1.0 : -1.0, prE = aCzL.x > 4.9 || (aCzL.x > 1.05 && aCzL.x < 1.2) ? 1.0 : 0.0, raE = aCzL.x > 0.9 && aCzL.x < 1.5 && prE < 0.5 ? smoothstep(0.19, 0.29, abs(aCzL.y) * 0.37) : prE; transformed = aP1;
    vec2 q = vec2(transformed.y - 0.64, transformed.z - 0.08); float hP = fract(ind * 79.3) - 0.5, siat = uSiatka * aGosc, katR = mix(1.0, 1.3 + 0.5 * hP * bk, siat), katL = mix(0.95, 0.95 + 0.35 * hP, siat), t1 = mix(1.0 + 0.24 * hP, katR, siat) * raE; /* siat: dłonie na siatce nad poręczą, przedramiona w górę, jedna dłoń wyżej */ q = vec2(cos(t1) * q.x + sin(t1) * q.y, cos(t1) * q.y - sin(t1) * q.x); if (prE > 0.5) { vec2 e = vec2(-0.17 * cos(katR), 0.17 * sin(katR)); q -= e; float dl = length(q); q = vec2(cos(katL) * q.x + sin(katL) * q.y, cos(katL) * q.y - sin(katL) * q.x) + e; transformed.x -= bk * (1.0 - 0.85 * siat) * (0.42 + 0.7 * hP * (fract(ind * 7.9) < 0.5 ? bk : 1.0)) * max(0.0, dl - 0.04); } transformed.yz = q + vec2(0.64, 0.08); { vec3 nq = objectNormal; float t2 = t1 + katL * prE; objectNormal.y = cos(t2) * nq.y + sin(t2) * nq.z; objectNormal.z = cos(t2) * nq.z - sin(t2) * nq.y; }
    float py = max(0.0, transformed.y - 0.25), g0 = aCzL.x > 1.5 && aCzL.x < 3.5 ? 0.0 : 1.0; if (py > 0.0 && g0 > 0.5) { float zz = transformed.z; transformed.y = 0.25 + py * mix(0.88, 0.98, siat) - zz * mix(0.35, 0.12, siat); transformed.z = zz * 0.9 + py * mix(0.48, 0.16, siat); } if (aCzL.x > 3.5 && aCzL.x < 4.5) { vec2 k0 = mix(vec2(0.25 + 0.5 * 0.88 - 0.11 * 0.35, 0.1 + 0.24), vec2(0.25 + 0.5 * 0.98 - 0.11 * 0.12, 0.1 + 0.08), siat), kq = transformed.yz - k0; transformed.yz = k0 + mix(vec2(cos(0.5) * kq.x + sin(0.5) * kq.y * 1.25, cos(0.5) * kq.y - sin(0.5) * kq.x) + vec2(0.02, 0.0), vec2(kq.x, kq.y), siat); } /* głowa podniesiona: patrzy na boisko */ transformed.y = (transformed.y + 0.56) * 0.93 - 0.56; transformed.z += (0.27 + 0.17 * siat) * smoothstep(-0.5, 0.2, transformed.y) + (0.1 + 0.25 * siat) * (1.0 - smoothstep(-0.5, 0.2, transformed.y)); } }
// zimą ręka w rękawie kurtki: siatka 4K ma cienką rękę spod bufki krótkiego rękawa — w kurtce (ten sam próg co kurtkaKibica
// w ubiorKibicow) ręka grubsza o warstwę ocieplenia, równo od barku do nadgarstka
if (aCzL.x > 1.05 && aCzL.x < 1.2) { float kurtV = step(fract(ind * 11.17 + 0.37), min(1.0, uZima * 1.06) - 0.12 * mlyn * (1.0 - uZima)); transformed += objectNormal * 0.014 * kurtV; }
if (aKurtka.x < -0.5 && czapE() < 0.5 && szmatE() < 0.5) { /* kombinezon: kaptur z materiału wokół głowy i na karku, luźny tułów i rękawy — bez odsłoniętej szyi */ if (aCzL.x > 3.5 && aCzL.x < 4.5) transformed += objectNormal * 0.024 * smoothstep(0.24, 0.14, aCzL.y) + objectNormal * 0.012 * step(0.24, aCzL.z) * step(0.14, aCzL.y); else if (aCzL.x < 0.5) transformed += objectNormal * 0.022; else if (aCzL.x < 2.5) { transformed += objectNormal * 0.013; if (aCzL.x > 1.2 && aCzL.x < 1.5) transformed.x *= 1.0 + 0.2 * exp(-pow((aCzL.z + 0.3) / 0.24, 2.0)) * (1.0 - smoothstep(0.17, 0.22, abs(aP1.x))); /* luźny: bez wcięcia w pasie */ } }
{ // mina z emocji, nie z pozy rąk: okrzyk albo uśmiech, zawód, śpiew
  float sp = 0.75 * max(clamp(rece, 0.0, 1.0) * wstal, dop * max(mlyn, aGosc)) * (0.55 + 0.45 * sin(uCzas * (4.0 + 2.0 * fract(ind * 7.7)) + fz)); vMina = rkM > 0.0 ? max(sp * (1.0 - rkW), rkM * (0.5 + 0.5 * fract(ind * 97.3)) * (0.86 + 0.14 * sin(uCzas * 3.1 + fz))) : rkM < 0.0 ? mix(sp, rkM * (0.65 + 0.35 * fract(ind * 97.3)), rkW) : sp; }
float szK = 0.0; vYl = transformed.y; vBok = (aCzL.x - 4.0) * 0.5; vKob = aKob; // bok głowy (oczy, usta) zapisany w numerze części: 4 + 2 × x
// 2.2.0: czapka ma grubość materiału — wierzchołki głowy w strefie czapki odsunięte (włosy są pod nią, niżej tylko z boków i z tyłu);
// szalik — zwój na szyi i karku. Te same progi z DNA co kolory we fragmencie
#ifdef USE_INSTANCING
{ vec4 wpD = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); vDna = losMiejsca(wpD.xz, ind, aDna.w); // 2.2.0: też z DNA osoby — sąsiedzi z jednej kratki 0,5 m mieli te same włosy, karnację i spodnie
  float zimV = step(fract(ind * 7.31 + 0.13), uCzapki), krC = krojCzapki(ind), pomV = zimV * step(krC, 0.5), kapG = zimV * step(3.5, krC), nauV = zimV * step(2.5, krC) * step(krC, 3.5), czE = step(aProg, -1.0) * (1.0 - zimV) * step(fract(vDna * 100.01 + 0.263), 0.3), daszV = max((1.0 - zimV) * step(fract(vDna * 13.7 + 0.31), uLato > 0.5 ? 0.32 : 0.1) * (1.0 - step(aProg, -1.0)), zimV * step(1.5, krC) * step(krC, 2.5)); zimV *= 1.0 - daszV;
  // sylwetka: kobiety węższe w barkach i talii, dłuższe włosy; brzuch u części starszych; dziecko — większa głowa względem ciała
  float wkV = wiekKibica(ind), osV = aProg <= -1.0 ? osobaElity(ind, osobaAtlasu(ind, vDna, aKob, wkV)) : osobaAtlasu(ind, vDna, aKob, wkV), dlV = osV > 99.5 ? 0.0 : (osV > 2.5 && osV < 4.5) || (osV > 5.5 && osV < 8.5) ? 1.0 : 0.0, lysV = osV > 99.5 ? 1.0 : (osV > 17.5 && osV < 18.5) || (osV > 20.5 && osV < 21.5) || osV > 22.5 ? 1.0 : 0.0; vec3 glP = mix(mix(vec3(${KIBIC4K_GLOWA[0]}), vec3(${KIBIC4K_GLOWA[1]}), wstal), vec3(${KIBIC4K_GLOWA[2]}), rece * wstal); if (aProg <= -1.0) glP = mix(mix(vec3(${ELITA_GLOWA[0]}), vec3(${ELITA_GLOWA[1]}), wstal), vec3(${ELITA_GLOWA[2]}), rece * wstal);
  if (aCzL.x > 0.9 && aCzL.x < 1.5) { transformed.x *= aProg <= -1.0 ? 1.0 : 0.93 - 0.09 * aKob * (aCzL.x < 1.2 ? 1.0 : smoothstep(-0.45, 0.3, aCzL.z));
    if (aCzL.x > 1.2) { float brz = (1.0 - 0.6 * aKob) * smoothstep(30.0, 60.0, wkV) * fract(ind * 41.3) * 0.075 * (1.0 - smoothstep(0.0, 0.32, abs(aCzL.z + 0.2))); transformed.z += brz * max(0.0, objectNormal.z);
      // kaptur bluzy / kurtki: fałda na karku
      float kapV = step(fract(ind * 13.7 + 0.2), 0.45) * step(fract(ind * 11.17 + 0.37), min(1.0, uZima * 1.06)); transformed += vec3(0.0, 0.012, -0.05) * kapV * step(0.36, aCzL.z) * step(aCzL.z, 0.46) * step(objectNormal.z, -0.2); } }
  szK = aProg <= -1.0 && aCzL.x < 0.5 ? smoothstep(0.785, 0.87, aP1.y) : 0.0; /* 0 = pierścień wspólny z tułowiem, porusza się razem z nim */ if (szK > 0.0) { transformed.x = mix(transformed.x, glP.x + (transformed.x - glP.x) * 0.86, szK); transformed.z = mix(transformed.z, glP.z + (transformed.z - glP.z) * 0.84, szK); transformed.y += 0.026 * szK; } /* gruby kark, ale węższy od żuchwy */
  if (aCzL.x > 3.5 && aCzL.x < 4.5) { if (aCzL.y < -0.12) transformed += vec3(0.0, -0.055 * step(aCzL.z, -0.1), -0.012) * dlV * step(aCzL.z, 0.2);
    transformed = glP + (transformed - glP) * (aProg <= -1.0 ? 1.02 : 1.11 + 0.17 * (1.0 - smoothstep(8.0, 15.0, wkV)) - 0.03 * aKob); transformed.x = glP.x + (transformed.x - glP.x) * 1.05; transformed.y += aProg <= -1.0 ? 0.014 : -0.024; /* elita: głowa w proporcji do barków, nad nimi widoczna szyja — jak w pierwszym rzędzie */ if (aProg <= -1.0 && czapE() < 0.5) { float zu = smoothstep(-0.18, -0.46, aCzL.z); transformed -= objectNormal * 0.013 * zu * smoothstep(-0.1, 0.25, aCzL.y); } /* bez drugiego podbródka: siatka ma tam masę karku */
    if (czapE() > 0.5) { if (czE < 0.5) transformed = glP + vec3(0.0, 0.1, 0.0); else if (fract(ind * 113.3) < 0.36 && aPlot < 0.5) { float zC = glP.z + mix(0.012, -0.035, rece * wstal); transformed.x = 2.0 * glP.x - transformed.x; transformed.z = 2.0 * zC - transformed.z; transformed.y = max(transformed.y, glP.y + 0.1 * smoothstep(zC - 0.02, zC + 0.05, transformed.z)); } /* daszkiem do tyłu: brzeg z przodu nad brwiami */ } /* osoba bez czapki: schowana w głowie */ else transformed += objectNormal * (1.0 - czE * (1.0 + step(0.3, aCzL.z))) * (1.0 - lysV * (1.0 - czE)) * (1.0 - zimV) * 0.012 * max(smoothstep(0.24, 0.4, aCzL.z), smoothstep(0.0, -0.2, aCzL.y) * smoothstep(-0.1, 0.1, aCzL.z)); } // włosy mają objętość, szyja krótsza; głowa dorosłego 1/7,5 wzrostu, dziecka ok. 1/6
  if (aCzL.x > 3.5 && aCzL.x < 4.5) { float strefa = max(step(0.16, aCzL.z), step(aCzL.y, -0.1) * step(-0.02, aCzL.z));
    transformed += objectNormal * strefa * (0.013 * zimV + 0.007 * daszV) + vec3(0.0, 0.012, 0.0) * zimV * step(0.38, aCzL.z) + vec3(0.0, 0.03, 0.0) * pomV * smoothstep(0.44, 0.5, aCzL.z); // pompon
    { float brzD = step(0.12, aCzL.y) * step(0.14, aCzL.z) * step(aCzL.z, 0.26); transformed.z += 0.055 * daszV * brzD; } // daszek
    transformed += objectNormal * (0.022 * kapG * step(aCzL.y, 0.06) + 0.02 * nauV * step(0.03, abs((aCzL.x - 4.0) * 0.5)) * step(abs(aCzL.y + 0.02), 0.1)) * step(-0.3, aCzL.z) * (1.0 - strefa); }
  float szalV = step(fract(ind * 5.71 + 0.11), mix(0.12, 0.42, uZima) + mlyn * 0.3 - step(aProg, -1.0) * 0.7);
  if (aCzL.x < 0.5) transformed += objectNormal * 0.03 * smoothstep(0.42, 0.2, aCzL.z) * szalV; else if (aCzL.x > 1.2 && aCzL.x < 1.5) transformed += objectNormal * 0.012 * szalV * smoothstep(0.3, 0.42, aCzL.z) * smoothstep(0.3, 0.16, abs(aCzL.y)); }
#endif
${noc?.realny ? `// pokrycie trybun (sesja 7): model kibica ma 1,5 m (skala atlasu sprzed poprawki) — na krzesełku czubek głowy 0,57 m nad siedziskiem,
// barki poniżej oparcia (0,85 m); dorosły 1,79 m: siedzący ~0,75–0,9 m od siedziska do czubka głowy, barki ~0,5 m. Skala od siedziska
// (siedzi) / od stóp (stoi), żeby nie zapadał się w krzesełko ani stopień.
// 2.2.0: siedzący podniesiony o 15 cm (przed skalą) — pośladki na siedzisku, uda nad jego krawędzią (dotąd ok. 20 cm pod nią, a krawędź
// siedziska przecinała brzuch); wysokość 1,12 zamiast 1,28, głowa bez rozciągania w pionie
{ transformed.y += 0.085 * (1.0 - wstal); /* pośladki na siedzisku 45 cm nad podłogą, stopy na niej */ float pv = mix(-0.02, -0.56, wstal); float glK = (aCzL.x > 3.5 && aCzL.x < 4.5) || aCzL.x < 0.5 ? 1.0 : 0.0, elV = step(aProg, -1.0), bark = mix(0.87 + 0.13 * fract(ind * 67.9) - 0.05 * aKob - 0.1 * (1.0 - smoothstep(9.0, 16.0, wiekKibica(ind))), 1.0 + 0.05 * fract(ind * 67.9), elV); // zwykłe barki, każdy inne (model 4K to sportowiec); głowa i szyja bez zwężania
  if (glK < 0.5 && transformed.y > mix(0.05, 0.0, wstal)) transformed.x *= mix(bark, 1.0, 0.35 * (1.0 - smoothstep(0.05, 0.35, transformed.y)));
  { // sylwetka: chudy / zwykły / z brzuchem / barczysty; koszulka luźna — talia bez wcięcia sportowca, ręka grubsza o rękaw
    float ty = fract(ind * 41.3), tusz = smoothstep(0.55, 0.8, ty) * (1.0 - 0.55 * aKob) * (0.6 + 0.4 * smoothstep(20.0, 45.0, wiekKibica(ind))), chud = smoothstep(0.22, 0.0, ty) * (1.0 - elV); vec3 nT = objectNormal; float typE = fract(ind * 53.7), ciez = step(typE, 0.6); tusz = mix(tusz, ciez * (0.3 + 0.4 * fract(ind * 29.3)), elV);
    // tułów i rękaw liczone z tej samej funkcji położenia: wspólne wierzchołki idą razem, więc przy pasze nie ma szczelin
    if (elV > 0.5) { // SW1: „elita” ma własną siatkę potężnego mężczyzny (kibicElity) — tu tylko różnice między ludźmi: masa barków i rąk, u 60% brzuch (MODEL udziału)
      float typS = floor(fract(ind * 53.7) * 6.0); vec4 syl = typS < 1.0 ? vec4(0.014, 0.0, -0.05, 1.05) /* kulturysta: x masa mięśni (m), y brzuch, z pas, w szerokość */ : typS < 2.0 ? vec4(0.008, 0.0, 0.03, 1.01) /* mocny, prosty tułów */ : typS < 3.0 ? vec4(0.013, 0.08, 0.04, 1.04) /* zbity bokser */ : typS < 4.0 ? vec4(-0.002, 0.0, -0.02, 0.96) /* żylasty */ : typS < 5.0 ? vec4(0.01, 0.0, -0.07, 1.04) /* szeroki w barkach, wąski w pasie */ : vec4(0.015, 0.7, 0.12, 1.07) /* ciężki, ok. 1 na 6 */; tusz = syl.y * (0.75 + 0.5 * fract(ind * 29.3)); float tulE = aCzL.x < 0.5 ? 1.0 - szK : aCzL.x < 3.5 ? 1.0 : 0.0; float ramS = aCzL.x > 4.9 || (aCzL.x > 1.05 && aCzL.x < 1.2) ? 1.0 : aCzL.x < 1.5 && aCzL.x > 0.6 ? max(smoothstep(0.3, 0.55, aP1.y), smoothstep(0.2, 0.25, abs(aP1.x))) : aCzL.x < 0.5 ? tulE : 0.0; transformed.x *= mix(1.0, 0.88 * syl.w, ramS); /* barki ok. 3,2 szerokości głowy — jak u wytrenowanych kibiców na zdjęciach trybun, nie 3,7 */ float masa = syl.x / 0.012 + 0.5 * (fract(ind * 23.9) - 0.5), tE = mix((transformed.y + 0.04) / 0.57, (transformed.y - 0.22) / 0.53, wstal) - 0.5; transformed += nT * 0.006 * masa * tulE * (aCzL.x > 2.9 ? 0.0 : 1.0); { float rekE = aCzL.x > 1.05 && aCzL.x < 1.2 ? 1.0 : aCzL.x > 0.9 && aCzL.x < 1.5 ? smoothstep(0.2, 0.25, abs(aP1.x)) : 0.0; transformed += nT * rekE * (0.006 + 0.35 * max(0.0, syl.x)) * (1.0 - 0.4 * max(rece, 0.0) * step(1.05, aCzL.x) * step(aCzL.x, 1.2)); } /* ramiona i przedramiona do proporcji barków */ if (aCzL.x < 1.5 && tulE > 0.0) { if (aCzL.x > 0.6) { float piE = exp(-pow((aP1.y - 0.62) / 0.11, 2.0)) * (1.0 - smoothstep(0.17, 0.22, abs(aP1.x))); transformed.z -= max(0.0, nT.z) * 0.022 * piE; } /* klatka mniej wypukła */ transformed.y -= tulE * 0.034 * smoothstep(0.3, 0.5, tE) * (1.0 - smoothstep(0.06, 0.16, abs(aP1.x))); } /* szersze barki, kaptury niżej: widać kark */ if (aCzL.x > 0.9 && aCzL.x < 2.5) transformed.x *= 1.0 + syl.z * exp(-pow((tE + 0.16) / 0.24, 2.0)) * (1.0 - smoothstep(0.19, 0.23, abs(aP1.x))); /* pas bez wcięcia */ bool kosE = vZd < 0.5 && fract(ind * 33.1 + 0.17) >= (0.34 + 0.18 * aGosc) * (1.0 - smoothstep(0.05, 0.6, uZima)); if (kosE && aCzL.x < 2.5 && aCzL.x > 0.9) { float poK = exp(-pow((tE + 0.04) / 0.17, 2.0)) * (1.0 - smoothstep(0.17, 0.22, abs(aP1.x))); transformed.z += max(0.0, nT.z) * 0.045 * poK; transformed.x *= 1.0 + 0.05 * poK; } /* T-shirt zwisa prosto z klatki, nie opina się pod piersiami */ if (aCzL.x > 1.5 && aCzL.x < 2.1 && aP1.y > (aProg <= -5.0 ? -0.143 : -0.103) && fract(ind * 77.3) < 0.6) transformed += nT * 0.012 * smoothstep(0.2, 0.02, aP1.y); if (aProg <= -5.0 && aCzL.x > 1.5 && aCzL.x < 2.1) transformed -= nT * 0.011; /* uda siedzących bez zapasu na luźną nogawkę stojącego */ /* nogawka szersza od uda */
      if (aCzL.x > 2.1 && aCzL.x < 2.5) transformed += nT * 0.008; /* dół koszulki na biodrach */ if (aCzL.x > 0.9 && aCzL.x < 2.5) { float br = tusz * exp(-pow((tE + 0.27) / 0.2, 2.0)) * (1.0 - smoothstep(0.17, 0.22, abs(aP1.x))); transformed.z += max(0.0, nT.z) * 0.085 * br; transformed.x += nT.x * 0.03 * br; } }
    else if (aCzL.x > 1.2 && aCzL.x < 1.5 || aCzL.x > 0.9 && aCzL.x < 1.05) { float tY = mix((transformed.y + 0.04) / 0.57, (transformed.y - 0.22) / 0.53, wstal) - 0.5, rT = smoothstep(0.19, 0.29, abs(transformed.x)), tal = exp(-pow((tY + 0.16) / 0.24, 2.0)) * (1.0 - rT), dolT = (1.0 - smoothstep(-0.3, 0.42, tY)) * (1.0 - rT);
      transformed.x *= 1.0 + tal * (0.16 + 0.22 * tusz - 0.05 * chud - 0.05 * aKob); transformed.z += max(0.0, nT.z) * (tal * (0.035 + 0.13 * tusz) + 0.012) - max(0.0, -nT.z) * 0.012; transformed += nT * (0.008 + 0.012 * max(dolT, rT * (1.0 + 0.5 * tusz))) * (1.0 - 0.4 * chud); transformed.x += 0.006 * sin(transformed.y * 34.0 + ind * 40.0) * dolT; }
    else if (aCzL.x > 1.05 && aCzL.x < 1.2) transformed += nT * 0.007 * (1.0 + 0.5 * tusz - 0.4 * chud);
    else if (aCzL.x > 1.5 && aCzL.x < 2.5) transformed += nT * (0.007 + 0.014 * tusz) * (1.0 - 0.5 * chud); // luźniejsza nogawka
    if (aCzL.x < 0.5 && elV < 0.5) { transformed += nT * vec3(-0.002, 0.0, 0.004); transformed.y += aCzL.z > 0.0 ? 0.012 : -0.045; } } // szyja wchodzi pod kołnierz i pod brodę — bez szpary przy ruchu głowy
  vec3 skR = mix(vec3(1.05, 1.12, 1.05), vec3(1.03, 1.19, 1.03), wstal);
  transformed = vec3(transformed.x * skR.x, (transformed.y - pv) * skR.y + pv, transformed.z * skR.z); }` : ""}
{ // 2.2.0: pozy siedzących — trzynaście, los osoby zmienia się co ok. pół minuty
  float miejS = ind * 40.0, rzadS = 0.0;
#ifdef USE_INSTANCING
{ vec4 wpS = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); miejS = floor((abs(wpS.x) > abs(wpS.z) * 1.4 ? wpS.z : wpS.x) / 0.5 + 0.5); rzadS = floor(wpS.y / 0.38 + 0.5); }
#endif
  float sie = 1.0 - wstal, okS = 32.0, nS = uCzas / okS + fract(ind * 17.9), fS = fract(nS), lS = fract(floor(nS) * 0.2 + miejS * 0.382 + rzadS * 0.236 + 0.06 * fract(ind * 83.0)) /* sąsiad obok i rząd wyżej: zawsze inny układ rąk */, eS = sie * (1.0 - gorW) * (wsp > 0.02 && wspT > 0.5 && wspT < 1.5 ? 0.0 : 1.0) /* okrakiem: nogi po dwóch stronach poręczy, bez zakładania nogi na nogę */ * smoothstep(0.0, 0.05, fS) * smoothstep(1.0, 0.95, fS) * (1.0 - rkW), dl = step(4.9, aCzL.x), pr = (aCzL.x > 1.05 && aCzL.x < 1.2) ? smoothstep(0.1, 0.27, position.z) : 0.0 /* przedramię: 0 łokieć, 1 nadgarstek — z siatki, nie z wysokości */, rk = max(dl, pr), st1 = step(0.0, transformed.x * (fract(ind * 71.3) - 0.5));
  float dz = 0.0, ob = 0.0, przP = 0.0, bk = transformed.x > 0.0 ? 1.0 : -1.0, ry = dl > 0.5 ? 1.0 : 1.0; float e1 = rk * eS;
  if (lS < 0.07) { /* dłoń przesuwana, nie zwężana: ściśnięta wyglądała jak rozcięcie bluzy */ transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.7 * e1; transformed.z += 0.05 * e1; } // splecione dłonie
  else if (lS < 0.17) { transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.66 * e1; transformed.y += 0.2 * e1; transformed.z += 0.06 * e1; dz = 0.06; } // telefon
  else if (lS < 0.23) { dz = 0.26; transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.45 * e1; } // pochylony, łokcie na kolanach
  else if (lS < 0.32) { dz = -0.16; transformed.x *= 1.0 + 0.12 * e1; } // rozparty, dłonie na udach
  else if (lS < 0.43) { ob = (fract(ind * 71.3) > 0.5 ? 0.5 : -0.5) * smoothstep(0.35, 0.75, sin(uCzas * 0.45 + ind * 30.0)); dz = 0.05; } // rozmowa z sąsiadem: zerka na niego co chwilę, patrzy na boisko
  else if (lS < 0.52) { float r1 = e1 * st1; transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.75 * r1; transformed.y += 0.47 * r1 * ry; transformed.z += 0.02 * r1; dz = 0.1; } // ręka przy brodzie
  else if (lS < 0.6) { float kl = 0.5 + 0.5 * sin(uCzas * 15.0 + ind * 40.0); transformed.x -= mix(transformed.x, bk * 0.155, dl) * (0.55 + 0.35 * kl) * e1; transformed.y += 0.26 * e1; transformed.z += 0.08 * e1; } // klaszcze
  else if (lS < 0.72) { transformed.x = mix(transformed.x, dl > 0.5 ? transformed.x - bk * 0.25 : transformed.x * 0.6, e1); transformed.y += 0.2 * e1 * ry; transformed.z += 0.05 * e1 * dl; dz = -0.05; } // ręce założone na piersi
  else if (lS < 0.78) { float r1 = e1 * st1; transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.35 * r1; transformed.y += 0.42 * r1 * ry; transformed.z += 0.26 * r1 * dl + 0.1 * r1; dz = 0.08; } // wskazuje na boisko
  else if (lS < 0.85) { float r1 = e1 * st1; transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.2 * r1; transformed.y += (0.2 + 0.09 * smoothstep(0.55, 0.9, sin(uCzas * 0.5 + ind * 50.0))) * r1 * ry; transformed.z += 0.06 * r1; } // napój w dłoni przy piersi, co chwilę wyżej — nie zasłania twarzy
  else if (lS < 0.9) { transformed.x -= mix(transformed.x, bk * 0.155, dl) * 0.2 * e1; transformed.y += 0.31 * e1 * ry; transformed.z -= 0.04 * e1 * dl; dz = 0.12; } // pochylony, dłonie po bokach pod brodą — twarz odsłonięta (ręce za głową rozciągały przedramię w patyk)
  else if (lS < 0.96) { float r1 = e1 * st1; transformed.x *= 1.0 + 0.06 * r1; transformed.y += 0.2 * r1 * ry; transformed.z += 0.02 * r1; dz = -0.06; } // ręka na własnym oparciu
  transformed.z += 0.055 * rk * eS * step(-0.02, transformed.z); // przedramiona przed luźną koszulką
  if (dl < 0.5 && aCzL.x > 0.9 && aCzL.x < 1.2 && (lS < 0.23 || (lS > 0.52 && lS < 0.72))) { float lkP = eS * smoothstep(0.42, 0.2, transformed.y) * smoothstep(0.12, 0.2, abs(transformed.x)); transformed.z += 0.13 * lkP; transformed.x += bk * 0.02 * lkP; } // łokieć idzie do przodu razem z dłonią — przedramię leży na brzuchu, nie w nim
  if (rkW > 0.0) { transformed.z += rkG.x * smoothstep(-0.05, 0.6, transformed.y); transformed.y -= rkG.x * 0.25 * smoothstep(0.2, 0.6, transformed.y); } /* EM1: pochylenie */
  float eF = eS; /* ręce przed tułowiem: siedzi albo stoi */
  if (aProg > -1.0 && aKij < 0.5) { // stojący bez dopingu: kieszenie, założone ręce, splecione z przodu, za plecami, oparte o barierkę, napój; różny rozstaw nóg — dawniej wszyscy na baczność
    transformed.x += bk * 0.085 * fract(ind * 37.3) * smoothstep(0.25, -0.5, transformed.y) * step(1.4, aCzL.x) * step(aCzL.x, 3.6) * wstal; }
  { // dłonie i przedramiona zawsze przed tkaniną: przód tułowia siatki (0,165 m) + luz koszulki, brzuch osoby i kurtka — dawniej przebijały bluzę „dziurami”
    float tuP = smoothstep(0.55, 0.8, fract(ind * 41.3)) * (1.0 - 0.55 * aKob), yP = transformed.y - 0.25 * wstal, taP = exp(-pow((yP - 0.18) / 0.17, 2.0)), kuP = step(fract(ind * 11.17 + 0.37), min(1.0, uZima * 1.06));
    float zfP = 0.24 + 0.035 * taP + (0.13 * tuP + 0.06 * smoothstep(30.0, 60.0, wiekKibica(ind)) * fract(ind * 41.3)) * taP + 0.02 * kuP + (dl > 0.5 ? 0.035 : 0.02), wP = rk * smoothstep(0.02, 0.2, eF) * smoothstep(0.31, 0.23, abs(transformed.x)) * smoothstep(0.62, 0.5, yP) * smoothstep(-0.12, 0.0, yP) * step(-0.06, transformed.z);
    if (wstal < 0.5) transformed.z = dl > 0.5 ? transformed.z + max(0.0, zfP - 0.255) * wP : mix(transformed.z, max(transformed.z, zfP), smoothstep(0.0, 0.5, wP)); przP = wP; } // dłoń przesunięta w całości (bez spłaszczenia)
  float gT = smoothstep(0.02, 0.5, transformed.y) * eS; if (aCzL.x < 1.5 || aCzL.x > 3.5) { transformed.z += dz * gT * (aCzL.x > 4.9 ? mix(0.6, 1.0, przP) : 1.0); transformed.y -= abs(dz) * 0.18 * gT; }
  float gl = (aCzL.x > 3.5 && aCzL.x < 4.5) ? 1.0 : aCzL.x < 0.5 ? 0.5 : 0.0, kt = gl * (0.14 * sin(uCzas * (0.17 + 0.2 * fract(ind * 7.7)) + fz) * (0.4 + 0.6 * fract(ind * 3.3)) + ob * 0.7 * eS) + ob * gT * (aCzL.x < 1.5 ? 0.8 : 0.0) + ob * gT * gl * 0.3; // głowa ku boisku, wodzi za akcją; u każdego trochę inaczej
  float cG = cos(kt), sG = sin(kt), z0 = gl * (0.02 + dz * gT); transformed.xz = vec2(cG * transformed.x + sG * (transformed.z - z0), -sG * transformed.x + cG * (transformed.z - z0) + z0); }
if (aKij > 0.5) { kol = 0.0; skok = 0.0; if (aCzL.x > 4.9 || (aCzL.x > 1.05 && aCzL.x < 1.2)) { /* przedramię i dłoń PRZESUWANE do osi ciała, nie zwężane: ściśnięte do 14% szerokości wyglądały jak dwa cienkie rogi przed twarzą */ float ku = aCzL.x > 4.9 ? 1.0 : aProg <= -1.0 ? clamp(0.5 - aCzL.z, 0.0, 1.0) : smoothstep(0.1, 0.27, position.z), bkR = aP1.x > 0.0 ? 1.0 : -1.0; transformed.x -= bkR * (aProg <= -1.0 ? 0.26 : 0.29) * ku; transformed.z += 0.13 * ku; transformed.y -= bkR > 0.0 ? 0.0 : 0.1 * ku; } } // obie dłonie na kiju nad głową
else { if (aProg <= -1.0 && wstal > 0.5) transformed.z += ramG * 0.34 * rece * (1.0 - rece) * smoothstep(0.32, 0.2, abs(transformed.x)) + 0.05 * step(1.02, aCzL.x) * (1.0 - step(1.2, aCzL.x)) * rece * (1.0 - rece); /* szeroka klatka: ręce w połowie drogi idą przed nią, nie przez nią */ if (ramG > 0.0) { float gK = smoothstep(0.45, 1.1, transformed.y) * obwP * ramG; if (pozaK > 1.5 && pozaK < 2.5) { float fK = gK * (0.35 + 0.55 * klask); if (aProg <= -1.0) transformed.x -= (aP1.x > 0.0 ? 0.2 : -0.2) * fK; else transformed.x -= (aP1.x > 0.0 ? 0.235 : -0.235) * fK; /* ręka przesunięta, nie ściśnięta — zwężana robiła się cienka jak kij */ transformed.z += 0.1 * gK; } if (pozaK > 3.5) { float gU = smoothstep(0.0, 0.5, transformed.y) * obwP * ramG; float fU = (pozaK > 5.5 ? 0.35 : pozaK > 4.5 ? 0.45 + 0.42 * klask : 0.7) * gU; if (aProg <= -1.0) transformed.x -= (aP1.x > 0.0 ? 0.2 : -0.2) * fU; else transformed.x -= (aP1.x > 0.0 ? 0.235 : -0.235) * fU; transformed.z += (pozaK > 4.5 ? 0.24 : 0.16) * gU * (aProg <= -1.0 ? 1.6 : 1.0); if (pozaK > 4.5 && pozaK < 5.5) transformed.y -= 0.16 * gU; } }
  if (wzMa > 0.0 && ramG > 0.0) { float wzR = smoothstep(0.55, 1.1, transformed.y) * wzMa; transformed.x += 0.17 * wzR * sin(uCzas * (6.5 + 2.5 * fract(ind * 47.1)) + ind * 30.0); } if (abs(wzYaw) + abs(wzPit) > 0.001) { float wzG = (aCzL.x > 3.5 && aCzL.x < 4.95) || aCzL.x < 0.5 ? smoothstep(0.56, 0.68, transformed.y) : 0.0, wzB = smoothstep(0.0, 0.5, transformed.y); float wzA = wzYaw * (0.68 * wzG + 0.3 * wzB), wzp = -wzPit * 0.8 * wzG; transformed.yz = vec2(0.64 + cos(wzp) * (transformed.y - 0.64) - sin(wzp) * transformed.z, sin(wzp) * (transformed.y - 0.64) + cos(wzp) * transformed.z); float wzc = cos(wzA), wzs = sin(wzA); transformed.xz = vec2(wzc * transformed.x + wzs * transformed.z, -wzs * transformed.x + wzc * transformed.z); }
  transformed.z += (fract(ind * 91.3) - 0.45) * 0.12 * wstal * (transformed.y + 0.56); float cO = cos(obrK), sO = sin(obrK); transformed.xz = vec2(cO * transformed.x + sO * transformed.z, -sO * transformed.x + cO * transformed.z); } // różne obroty i pochylenia
transformed.y += (1.0 - wstal) * max(0.0, 0.455 / length(instanceMatrix[1].xyz) - 0.455); /* nadSiedzisko */
if (aProg > -3.0) transformed.z += ${PRZED_KRZESLEM.toFixed(2)} * wstal - 0.09 * smoothstep(-0.34, -0.56, transformed.y) * wstal; /* stopy bliżej krzesełka niż kolana: czubki butów pierwszego rzędu nie wystają z murku */ /* stoi przed krzesełkiem, nie w nim; osoby przy płocie mają własne miejsce */
if (aKij < 0.5 && objW < 0.5) { float gr = mix(0.31, 0.38, wstal), nad = abs(transformed.x) - gr; if (nad > 0.0) { transformed.x = sign(transformed.x) * (gr + nad * 0.3); transformed.z += nad * 0.4; } } // łokcie i dłonie zostają nad własnym miejscem
#ifdef USE_INSTANCING
if (rece > 0.05 && ((aCzL.x > 0.99 && aCzL.x < 1.2) || aCzL.x > 4.9)) { float odR = distance((modelMatrix * instanceMatrix * vec4(0.0, 0.4, 0.0, 1.0)).xyz, cameraPosition); transformed += normalize(aN2) * 0.03 * rece * smoothstep(9.0, 22.0, odR); } /* uniesione ręce dalekiego kibica: jego krótsza lista trójkątów robiła z nich kreski */
#endif
transformed.x += kol * (transformed.y + 0.5) * (1.0 - 0.6 * wsp);
transformed.y += skok * (1.0 - aPlot) * (1.0 - step(0.02, wsp));
if (wsp > 0.0) { // droga na płot: krok do przodu, w górę po przęśle, przełożenie nóg i siad; wysokości z plotnaMlyna (poręcz 1,13 m, siatka gości do 2,37 m nad podłogą)
  float siatW = uSiatka * aGosc, gora = mix(${SIAD_PLOT.porecz}, ${SIAD_PLOT.siatka}, siatW); /* pośladki na rurze (pomiar: test.ts) */ if (bN != 0.0) transformed = zegnij(transformed, 1.0, aP1.y, bN, zgN); if (zgR > 0.0) transformed.yz = obrX(transformed.yz - vec2(0.70, 0.09), -zgR) + vec2(0.70, 0.09); if (wspR * gorW > 0.0) transformed.yz = obrX(transformed.yz - vec2(0.87, 0.08), 0.42 * gorW) + vec2(0.87, 0.08); /* raca wysunięta przed płot */
  float cW = cos(wspO), sW = sin(wspO); transformed.xz = vec2(cW * transformed.x + sW * transformed.z, cW * transformed.z - sW * transformed.x);
  if (wspT > 2.5) { transformed.y += 1.19 * smoothstep(0.25, 0.95, wsp); transformed.z += 0.66 * smoothstep(0.0, 0.35, wsp) + 0.05 * smoothstep(0.4, 1.3, transformed.y); } else { transformed.y += gora * smoothstep(0.15, 0.7, wsp); transformed.z += 0.6 * smoothstep(0.0, 0.3, wsp) + 0.24 * smoothstep(0.55, 0.9, wsp); } }
#ifdef USE_INSTANCING
vec4 wpK = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
vYw3 = wpK.y;
float dK = abs(mod(atan(wpK.x, wpK.z) - uCzas * 1.1 + 3.14159, 6.28318) - 3.14159);
float fala = uFala * smoothstep(0.5, 0.0, dK); transformed.y += fala * (0.45 + 0.4 * (1.0 - wstal));
if (uLod > 0.0 && distance(wpK.xyz, cameraPosition) > uLod * (0.8 + 0.4 * aDna.x)) transformed = vec3(0.0); // dalej: impostor z atlasu (granica rozmyta per kibic — bez widocznego szwu)
if (uBlisko > 0.0 && aKij < 0.5 && aProg > -5.0 && distance(wpK.xyz, cameraPosition) < uBlisko) transformed = vec3(0.0); // 2.2.0: najbliżsi — model zawodnika (kibiceZBliska)
#endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uTwarze; uniform sampler2D uTwarzeE; varying float vZd; uniform float uCienK; uniform float uNocWys3; uniform float uRozbl3; uniform float uLato; flat varying float vMina; varying float vYw3; varying float vBok; varying float vKob;\nvarying float vInd; varying float vLat; varying float vGosc; flat varying float vCz; varying vec3 vNl; varying float vDna; varying float vYl; varying float vMlyn; varying vec3 vKurtka; varying vec2 vLok; varying float vXs;\nvec3 lin(vec3 c) { return pow(c, vec3(2.2)); }\n" + GLSL_STARZENIE_KIBICA + GLSL_UBIOR_DEKL + GLSL_UBIOR + GLSL_WARSTWY + GLSL_DOL_KIBICA + GLSL_OSOBA_ATLASU + GLSL_ELITA + "\nuniform sampler2D uTatu;" + GLSL_TUSZ + GLSL_KOMP + GLSL_HERB_TUSZ + GLSL_TWARZE)
      .replace("#include <color_fragment>", `#include <color_fragment>
// wygląd z DNA miejsca
float d1 = vDna, d2 = fract(vDna * 7.13 + vInd), d3 = fract(vDna * 13.7 + 0.31), d4 = fract(vInd * 5.9 + vDna * 3.1);
float wkK0 = wiekKibica(vInd), elK = step(vMlyn, -0.5), osA = elK > 0.5 ? osobaElity(vInd, osobaAtlasu(vInd, vDna, vKob, wkK0)) : osobaAtlasu(vInd, vDna, vKob, wkK0);
vec3 skora = twarzaSkora(osA) * vec3(1.16, 1.2, 1.24) /* jak skóra modelu z bliska: dalsze rzędy były wyraźnie brązowsze */, skora0 = lin(d1 < 0.36 ? vec3(0.86, 0.67, 0.55) : d1 < 0.74 ? vec3(0.8, 0.6, 0.48) : d1 < 0.97 ? vec3(0.71, 0.51, 0.39) : d1 < 0.99 ? vec3(0.62, 0.44, 0.32) : vec3(0.42, 0.29, 0.21)); // karnacja polskich trybun (engine/karnacja.ts): jasne, rzadko śniadsze, pojedynczo ciemne
float ktE = fract(vInd * 71.1); vec3 kaE = elK < 0.5 ? vec3(1.0) : ktE < 0.24 ? vec3(1.07, 1.03, 1.05) : ktE < 0.5 ? vec3(1.0, 0.96, 0.92) : ktE < 0.68 ? vec3(0.88, 0.78, 0.7) : ktE < 0.84 ? vec3(1.02, 0.84, 0.76) : vec3(0.76, 0.64, 0.54); skora *= kaE; /* karnacje: blada, zwykła, opalona, zaczerwieniona od słońca, ciemna opalenizna */
vec3 wlosy = lin(d2 < 0.28 ? vec3(0.08, 0.07, 0.06) : d2 < 0.55 ? vec3(0.22, 0.15, 0.1) : d2 < 0.7 ? vec3(0.42, 0.3, 0.18) : d2 < 0.8 ? vec3(0.75, 0.62, 0.4) : d2 < 0.9 ? vec3(0.62, 0.62, 0.6) : skora * 1.0);
// generator starzenia (engine/generatorStarzenia/tlo.ts): wiek z DNA kibica (vInd = ułamek DNA, ten sam co budowaGra.osobaTla) —
// siwienie i łysina rosną z wiekiem; dzieci i młodzież bez zmian
float wkK = wkK0; vec2 stK = starzenieKibica(wkK, d2);
if (d2 >= 0.8 && wkK < 40.0) wlosy = lin(d2 < 0.9 ? vec3(0.3, 0.2, 0.12) : vec3(0.14, 0.1, 0.07)); // siwe i łyse warianty palety tylko u starszych
wlosy = mix(wlosy, lin(vec3(0.66, 0.65, 0.63)), stK.x * 0.9);
if (stK.y > 0.5) wlosy = skora * 0.97;
// czapki: zimowe z mechanizmu pogody (U_UBIOR.uCzapki — ten sam próg z DNA co w atlasie) + przez cały rok czapki z daszkiem
bool zimowa = czapkaKibica(vInd) > 0.5;
float krC = krojCzapki(vInd); bool zPomponem = zimowa && krC < 0.5, wKapturze = zimowa && krC > 3.5, nausz = zimowa && krC > 2.5 && krC < 3.5; bool daszE = elK > 0.5 && fract(vDna * 100.01 + 0.263) < 0.5, czapka = zimowa || daszE || d3 < (uLato > 0.5 ? 0.32 : 0.1); // 2.1.27 (G58): latem na plaży czapki z daszkiem u ok. 1/3 (MODEL)
gSwoi = gSwoiC = max(step(0.5, vMlyn), vGosc);
vec3 kolCzapki = elK > 0.5 ? lin(vec3(0.09, 0.09, 0.1)) : zimowa ? kolorCzapki(vInd, vGosc) : d3 < 0.05 ? barwa1(vGosc) : lin(vec3(0.12, 0.13, 0.15));
gNadr = vGosc; float kurtka = kurtkaKibica(vInd, vMlyn), szal = szalikKibica(vInd, vMlyn);
float oswK = 0.9 + 0.2 * d4; vec3 tulow = mix(vColor, vKurtka, kurtka) * oswK;
vec3 spodnie = spodnieKibica(vInd, vDna, d4);
vec3 buty = (uLato > 0.5 && d3 > 0.55) ? skora * 0.95 : butyKibica(vInd, vDna, d2); // 2.1.27 (G58): latem część w klapkach / boso (MODEL); kolory z ciągłej palety (ubiorKibicow)
if (wKapturze) kolCzapki = tulow * 0.92;
// SW1: strój elity — czarny T-shirt z małym znakiem, koszulka bez rękawów albo goły tors (w cieple); spodenki, dżinsy, dres
float losE = fract(vInd * 33.1 + 0.17), cieplo = (1.0 - smoothstep(0.05, 0.6, uZima)) * (1.0 - kurtka); float golyU = (0.34 + 0.18 * vGosc) * cieplo; /* na wyjeździe częściej bez koszulki */ bool golyE = elK > 0.5 && losE < golyU, bezRek = elK > 0.5 && !golyE && losE < golyU + 0.2 * (1.0 - kurtka), szortyE = elK > 0.5 && fract(vInd * 77.3) < 0.6 * cieplo; float typF = floor(fract(vInd * 53.7) * 6.0), suchyE = typF < 1.0 ? 1.0 : typF == 3.0 ? 0.95 : typF == 4.0 ? 0.8 : typF == 5.0 ? -0.35 : 0.45 /* rzeźba mięśni wg sylwetki */;
if (elK > 0.5) { spodnie = lin(d4 < 0.55 ? vec3(0.075, 0.077, 0.085) : d4 < 0.8 ? vec3(0.12, 0.15, 0.22) : vec3(0.2, 0.21, 0.23)); buty = d2 < 0.4 ? lin(vec3(0.85)) : lin(vec3(0.1)); }
vec3 c = vColor; // góra: koszulka/kurtka (barwy klubu, sektor gości)
if (elK > 0.5) { float tE = fract(vInd * 13.9); tulow = lin(kurtka < 0.5 || tE < 0.6 ? vec3(0.13, 0.133, 0.142) : tE < 0.8 ? vec3(0.17, 0.18, 0.2) : vec3(0.1, 0.13, 0.2)); } // na czarno, bez barw
if (elK > 0.5 && vCz > 8.5) { float kE = fract(vInd * 73.3); c = kE < 0.45 ? lin(vec3(0.09, 0.09, 0.1)) : kE < 0.6 ? lin(vec3(0.1, 0.13, 0.22)) : kE < 0.72 ? lin(vec3(0.36, 0.37, 0.38)) : kE < 0.84 ? lin(vec3(0.82, 0.81, 0.78)) : kE < 0.93 ? lin(vec3(0.42, 0.38, 0.28)) : lin(vec3(0.2, 0.24, 0.17)); } // czapka z daszkiem
else if (elK > 0.5 && vCz > 7.5) c = tulow * (0.75 + 0.35 * sin(vLok.x * 15.0 + vLok.y * 9.0)) * (0.7 + 0.3 * smoothstep(-0.5, 0.4, vLok.y)); // koszulka za paskiem
else if (elK > 0.5 && vCz < 3.5) { gNadr = vGosc; vec3 sk = skora; float xR = vLok.x * 0.37, yR = 1.06 + (vLok.y + 0.5) * 0.62, ax = abs(xR), prz = smoothstep(-0.05, 0.05, vNl.z), wE = max(0.0008, fwidth(xR) + fwidth(yR)); // położenie w spoczynku (m)
  float hemE = vMlyn < -1.5 ? -0.05 : 0.004; /* siedzący: nogawka do kolana */ float rekP = vXs > 0.0 ? 1.0 : 0.0, sR = vInd + 0.13 + 0.31 * rekP; // rękaw z tuszu: ramię i przedramię jednej ręki razem
  if (vCz < 0.5) { float cienS = 0.3 * smoothstep(1.56, 1.66, yR) * smoothstep(-0.3, 0.4, vNl.z) + 0.16 * smoothstep(1.7, 1.78, yR); c = mix(sk * (1.0 + rzE(ax, 1.66, prz) * 0.3), tuszE(sk, vec2(xR * 1.3, yR * 0.6), vInd, 0.35), smoothstep(1.66, 1.7, yR)) * (1.0 - cienS); if (!golyE && vZd < 0.995 && !bezRek) { float kn = (prz > 0.5 ? 1.655 + 0.9 * xR * xR * 9.0 : 1.69) - yR; vec3 tk0 = tulow * (1.0 - 0.3 * smoothstep(0.018, 0.013, abs(kn - 0.014)) * step(0.0, kn)); c = mix(c, tk0, smoothstep(-wE, wE, kn)); } } /* skóra szyi przechodzi w bark bez brzegu; T-shirt: okrągły ściągacz tuż pod szyją */
  else if (vCz < 1.05 || (vCz > 1.2 && vCz < 1.5)) { // tułów i ramiona: jedna skóra, na niej krój koszulki
    float klE = fract(vInd * 14.9), brzeg = prz > 0.5 ? (klE < 0.4 ? 1.27 - 0.1 * step(0.2, klE) + 0.05 * sin(xR * 31.0 + vInd * 50.0) + 0.025 * sin(xR * 83.0) : 9.0) : (klE < 0.55 ? 1.12 + 0.02 * sin(xR * 50.0) : 9.0); // duża klatka albo całe plecy
    c = sk * (1.0 + rzE(ax, yR, prz) * (0.36 + 0.36 * suchyE)); c *= 1.0 - prz * 0.45 * smoothstep(0.007, 0.001, length(vec2(xR, (yR - 1.156) * 0.7))); c = mix(c, c * vec3(0.7, 0.48, 0.43), prz * smoothstep(0.014, 0.01, length(vec2(ax - 0.108, yR - 1.386))));
    c *= 1.0 - prz * 0.3 * step(0.55, fract(vInd * 61.3)) * exp(-xR * xR * 204.0 - (yR - 1.41) * (yR - 1.41) * 278.0); // owłosiona klatka
    vec3 cR = tuszE(sk * (1.0 - 0.22 * smoothstep(0.02, 0.0, abs(ax - 0.255))), vec2(yR, xR), sR, 0.72); /* tułów: tylko 2–3 duże motywy z kompT, między nimi czysta skóra (gęsta siatka motywów wyglądała jak wzorzysty materiał) */ c = mix(c, cR, smoothstep(0.185, 0.2, ax) * step(fract(sR * 87.3 + 0.21), 0.72));
    c *= 1.0 - 0.34 * exp(-pow((ax - 0.2) / 0.035, 2.0)) * smoothstep(1.24, 1.36, yR) * smoothstep(1.56, 1.44, yR); c *= 1.0 - 0.3 * prz * smoothstep(1.56, 1.66, yR) * smoothstep(0.1, 0.04, ax); c *= 1.0 - 0.16 * smoothstep(1.2, 1.08, yR); /* cień pod pachą, pod brodą i nad pasem */
    c = kompT(c, sk, vInd, prz, vec2(xR, yR), vGosc);
    float szyjaE = prz > 0.5 ? 1.0 - length(vec2(xR / (bezRek ? 0.078 : 0.074), (yR - (bezRek ? 1.6 : 1.69)) / (bezRek ? 0.1 : 0.055))) : 1.0 - length(vec2(xR / 0.085, (yR - (bezRek ? 1.63 : 1.73)) / 0.07)), kr = min(-szyjaE * 0.08, bezRek ? 0.158 + 0.1 * smoothstep(1.4, 1.27, yR) - ax : 0.335 + 0.03 * fract(vInd * 7.7) - ax); if (kurtka > 0.5) kr = max(kr, 0.02);
    if (!golyE && vZd < 0.995) { float hz = mix(1.0, 1.72, vZd), m = smoothstep(-wE, wE, kr) * (vZd > 0.001 ? (ax > 0.2 ? step(vZd, 0.6) : smoothstep(hz - 0.003, hz + 0.003, yR)) : 1.0); vec3 tk = tulow * (1.0 - 0.25 * smoothstep(0.004 + wE, 0.0, abs(kr - 0.012))) * (1.0 + 0.12 * rzE(ax, yR, prz)) * (vZd > 0.001 ? 1.0 - 0.4 * smoothstep(0.03, 0.0, abs(yR - hz - 0.012)) : 1.0); if (kurtka < 0.5 && prz > 0.5) tk = mix(tk, lin(vec3(0.8)), smoothstep(0.011 + wE, 0.011 - wE, length(vec2(xR - 0.085, (yR - 1.4) * 1.4)))); c = mix(c, tk, m); }
    if (fract(vInd * 45.7) < 0.3 && ax < 0.2 && abs(xR * 0.8 + (yR - 1.36) * 0.5 * (fract(vInd * 9.9) < 0.5 ? 1.0 : -1.0)) < 0.011) c = lin(vec3(0.05)); // pas saszetki
    else if (golyE || bezRek || fract(vInd * 19.1) < 0.5) { if (fract(vInd * 83.9) < 0.3 && prz > 0.5 && abs(length(vec2(xR / 0.085, (yR - 1.6) / 0.15)) - 1.0) < 0.022 && yR < 1.56) c = lin(vec3(0.78, 0.66, 0.36)); } } // cienki łańcuszek
  else if (vCz < 1.2) { c = kurtka > 0.5 && vZd < 0.6 ? tulow : tuszE(sk, vec2(vLok.y * 0.3, vLok.x * 0.37 + abs(vXs) * 0.9), sR, 0.72) /* w poprzek ręki także z przodu — bez tego wzór rozciągał się w paski */; if (kurtka < 0.5 && vXs > 0.0 && vLok.y < -0.36 && vLok.y > -0.47 && fract(vInd * 31.7) < 0.55) c = lin(vec3(0.06)); } // zegarek
  else if (vCz > 2.1 && vCz < 2.5 && !golyE && vZd < 0.04) { float yP = 0.88 + (vLok.y + 0.5) * 0.24, hem = 0.955 + 0.012 * sin(vNl.x * 3.0 + vInd * 40.0); c = mix(spodnie, tulow * (1.0 - 0.3 * smoothstep(0.012, 0.004, abs(yP - hem - 0.008))), smoothstep(hem - 0.002, hem + 0.002, yP)); } // koszulka wypuszczona na spodnie
  else if (vCz > 2.1 && vCz < 2.5) c = spodnie * (1.0 - 0.3 * step(0.3, vLok.y)); // guma w pasie
  else if (vCz < 2.5) { c = szortyE && vLok.y < hemE ? tuszE(sk, vec2(vNl.x * 0.07, vLok.y * 0.8), vInd + 0.57 + 0.19 * rekP, 0.45) : szortyE ? spodnie * (1.0 - 0.3 * smoothstep(0.041, 0.026, vLok.y - hemE) + 0.35 * smoothstep(0.006, 0.0, abs(vLok.y - hemE - 0.031))) : spodnie; /* rąbek nad kolanem */
  if (szortyE && vCz < 2.1 && vCz > 1.5 && vNl.z > 0.1 && fract(vInd * 39.1) < 0.4) { float yN = 0.05 + (vLok.y / 0.9 + 0.5) * 1.01; c = znakT(c, sk, vec2(vLok.x * 0.38, yN), vec2((fract(vInd * 29.3) < 0.5 ? 1.0 : -1.0) * 0.115, 0.36), vec2(0.1), 0.0, fract(vInd * 21.1) < 0.6 ? pHerb(vGosc) : pMot(fract(vInd * 47.3)), step(0.75, fract(vInd * 17.9))); } } // herb albo rok na goleni
  else { bool jasE = buty.r > 0.3; float roE = fract(vInd * 91.3); c = vLok.y < -0.16 ? (jasE ? lin(roE < 0.5 ? vec3(0.3, 0.31, 0.33) : vec3(0.72, 0.5, 0.3)) : roE < 0.6 ? lin(vec3(0.88)) : buty * 0.5) : buty * (1.0 - 0.3 * smoothstep(0.1, 0.5, vLok.y)); vec3 doE = jasE ? lin(roE < 0.5 ? vec3(0.12) : vec3(0.15, 0.25, 0.55)) : lin(vec3(0.85)); if (vLok.y > -0.16 && vLok.x > -0.12 && vLok.x < 0.3 && abs(fract(vLok.x * 9.0) - 0.5) < 0.16 && vNl.y > 0.35) c = doE; else if (vLok.y > -0.16 && abs(vNl.x) > 0.5 && abs(vLok.x + 0.1 - vLok.y * 0.25) < 0.045) c = doE; } } /* podeszwa, cholewka, sznurowanie */
else if (vCz < 0.5) c = szal > 0.5 && vLok.y < 0.3 ? szalikOsoby(0.6, vGosc, vInd) * 0.92 : skora; // szyja owinięta szalikiem — jednolity zwój (prążki na kilku trójkątach szyi dawały poszarpane ciemne plamy pod brodą)
else if (vCz < 1.05) c = goraKibica(tulow, barwa1(vGosc) * oswK, barwa2(vGosc) * oswK, kurtka, vec2(clamp(vXs / 0.36, -0.55, 0.55), vLok.y), vNl.z, progK(0.178, abs(vXs)), vInd, vDna); // ramię (rękaw)
else if (vCz < 1.2) c = kurtka > 0.5 ? goraKibica(tulow, barwa1(vGosc), barwa2(vGosc), 1.0, vec2(0.45, vLok.y - 0.3), vNl.z, 1.0, vInd, vDna) : skora; // przedramię: rękaw kurtki albo goła ręka w koszulce
else if (vCz < 1.5) { c = tulow; // tułów: koszulka/kurtka; szalik na szyi — pas u góry i u części zwisające końce
  float pas = progK(0.33 + 0.55 * max(0.0, abs(vLok.x) - 0.07), vLok.y) * progK(-0.26, -abs(vLok.x)), konce = step(0.5, fract(vInd * 2.31)) * progK(-0.052, -abs(vLok.x - 0.1 - 0.05 * (vLok.y - 0.4))) * progK(-0.1, vLok.y) * progK(0.1, vNl.z); // końce tylko z przodu
  c *= 1.0 - 0.22 * step(vLok.y, -0.46) * step(0.5, fract(vLok.x * 60.0)); c *= 1.0 - 0.16 * step(abs(abs(vNl.x) - 0.965), 0.012); // ściągacz, szwy boczne
  c = goraKibica(c, barwa1(vGosc) * oswK, barwa2(vGosc) * oswK, kurtka, vLok, vNl.z, progK(0.178, abs(vXs)), vInd, vDna);
  if (kurtka > 0.5 && fract(vInd * 13.7 + 0.2) < 0.45) c *= 1.0 - 0.28 * step(0.36, vLok.y) * step(vNl.z, -0.1); // kaptur na karku
  c *= 1.0 - 0.2 * step(0.465, vLok.y);
  if (szal > 0.5) c = mix(c, szalikOsoby(pas > 0.5 ? 0.6 : vLok.y * 6.0, vGosc, vInd) * (konce > 0.5 && pas < 0.5 ? 1.0 - 0.3 * progK(0.036, abs(vLok.x - 0.1 - 0.05 * (vLok.y - 0.4))) : 1.0), max(pas, konce)); } // gładkie brzegi i cień krawędzi szalika
else if (vCz < 2.5) c = (uLato > 0.5 && d4 < 0.7 && vLok.y < 0.02) ? skora : spodnie; // 2.1.27 (G58): latem szorty — goła łydka poniżej kolana u ok. 70% (MODEL)
else if (vCz < 3.5) c = buty;
else if (vCz < 4.5) { // głowa: włosy z tyłu i na czubku (albo czapka), twarz z przodu
  // 2.2.0: twarz, uszy, włosy i zarost z atlasu osób (twarzeTlumuDane: nasze modele, przód / bok / tył); rzut wybiera kierunek powierzchni głowy
  float hv = vLok.y + 0.5, pz = smoothstep(0.02, 0.24, vLok.x + 0.1 * vNl.z) /* przód twarzy zawsze z rzutu przodu: na oczodołach i nosie grube trójkąty brały bok i malowały drugie oko (ciemne plamy) */, ty = smoothstep(0.35, 0.7, -vNl.z); pz *= 1.0 - smoothstep(0.044, 0.06, abs(vBok)) * smoothstep(0.45, 0.8, abs(normalize(vNl).x)) * smoothstep(0.3, 0.2, vLok.x); /* skroń, policzek z boku i ucho z rzutu bocznego: rzut przodu rozciągał się tam w jasne i ciemne smugi od oka do ucha */
  vec3 tP = abs(vMina) > 0.03 && vLok.x > 0.05 ? twarzMina(osA, vec2(0.5 + vBok / 0.16, hv), vMina) : twarzA(osA, 0.0, vec2(0.5 + vBok / 0.16, hv)), tB = twarzA(osA, 1.0, vec2(0.5 - vLok.x / 1.2, hv)), tT = twarzA(osA, 2.0, vec2(0.5 - vBok / 0.16, hv));
  vec3 tw = mix(mix(tB, tP, pz), tT, ty); { float ja = dot(tw, vec3(0.3, 0.6, 0.1)) / max(0.01, dot(skora, vec3(0.255, 0.5, 0.08))); if (ja < 1.0) tw *= pow(max(ja, 0.02), 0.14); } // rysy lekko mocniejsze; więcej robiło z cienia pod okiem siniaki
  { float nosB = smoothstep(0.036, 0.028, abs(vBok)) * smoothstep(0.25, 0.3, hv) * smoothstep(0.5, 0.44, hv) * smoothstep(0.2, 0.3, vLok.x); tw = max(tw, skora / vec3(1.16, 1.2, 1.24) * 0.66 * nosB); } /* nos: nozdrze z rzutu przodu rozciągało się na jego bok w czarną plamę */
  { float gr = tw.g / max(tw.r, 0.02), bw = smoothstep(0.62, 0.72, gr) * smoothstep(0.12, 0.3, 1.0 - tw.b / max(tw.r, 0.02)) * smoothstep(0.2, 0.4, tw.r) * max(smoothstep(0.2, 0.28, vLok.y), smoothstep(-0.05, -0.15, vLok.x) * smoothstep(-0.25, -0.1, vLok.y)); tw *= mix(vec3(1.0), vec3(0.5, 0.43, 0.38), bw * (1.0 - 0.5 * fract(vInd * 67.7))); } // bardzo jasny blond z kilku metrów wyglądał jak łysa głowa: od ciemnego blondu do słomkowego
  c = tw * kaE * vec3(1.16, 1.2, 1.24) * (1.0 - 0.14 * smoothstep(0.1, -0.06, hv)); // cień pod żuchwą
  if (elK > 0.5 && fract(vInd * 87.9) < 0.3) { float bB = fract(vInd * 43.3) < 0.5 ? 1.0 : -1.0, bx = vBok * bB - 0.03 - 0.012 * (fract(vInd * 19.9) - 0.5), by = hv - 0.635, bl = abs(bx + by * (0.12 + 0.2 * fract(vInd * 53.9))); c = mix(c, c * 1.25 + vec3(0.07, 0.035, 0.03), smoothstep(0.0032, 0.001, bl) * smoothstep(0.075, 0.05, abs(by)) * pz * (0.5 + 0.5 * fract(vInd * 9.7))); } // blizna przez brew, u każdego gdzie indziej i innej długości
  // 2.2.0: czapka zachodzi na czoło i potylicę; pod nią włosy widać tylko z boków i z tyłu (nigdy przez materiał)
  if (czapka && max(step(0.16, vLok.y), step(vLok.x, -0.1) * step(-0.02, vLok.y)) > 0.5) c = kolCzapki * (zimowa && vLok.y < 0.24 && vLok.x > -0.1 ? 0.82 : 1.0); // wywinięty brzeg
  // czapka = ta sama strefa co włosy (z położenia w spoczynku: nad brwiami, z tyłu od linii uszu). Dawna reguła z normalnej
  // (vNl.y > −0,1 — półkula kuli z brył 2.1.8) na głowie 4K (G5.18) malowała w kolorze czapki trójkąty oczodołów, nosa i brody
  if (zPomponem && vLok.y > 0.455) c = barwa2(vGosc) * 0.5 + 0.45; // pompon
  if (wKapturze && vLok.x < 0.06 && vLok.y > -0.3) c = kolCzapki * (0.75 + 0.25 * step(vLok.x, 0.02)); // kaptur kurtki na głowie
  if (nausz && abs(vBok) > 0.03 && abs(vLok.x + 0.02) < 0.1 && vLok.y > -0.3 && vLok.y < 0.16) c = lin(vec3(0.36, 0.3, 0.25)) * (0.8 + 0.4 * fract(vInd * 7.0)); // nauszniki
} else { c = skora; if (fract(vInd * 37.7 + 0.31) < uCzapki * 0.75) { float rkK = fract(vInd * 77.3); c = rkK < 0.72 ? vec3(0.012 + 0.02 * rkK) : rkK < 0.86 ? barwa1(vGosc) * 0.8 : lin(vec3(0.4, 0.38, 0.36)); } } // dłonie; zimą rękawiczki (udział z tego samego progu pogody co czapki, trochę rzadsze — MODEL), przeważnie czarne
// PK40: osoba z racą w jednolitym kombinezonie z kapturem i czarnej kominiarce (aKurtka − 2, srodkiPirotechniczne3d.ubierzWKombinezony)
if (vKurtka.x < -0.5) { vec3 kK = (vKurtka + 2.0) * oswK, ciemny = lin(vec3(0.09, 0.09, 0.1));
  if (vCz < 2.5) c = kK * (vCz < 0.5 ? 0.8 : 1.0) * (vCz > 1.2 && vCz < 1.5 ? 1.0 - 0.2 * step(abs(vLok.x), 0.012) * step(0.1, vNl.z) : 1.0); // zamek z przodu
  else if (vCz > 3.5 && vCz < 4.5) c = vLok.x < 0.2 || vLok.y > 0.26 ? kK * (0.94 - 0.3 * smoothstep(0.05, 0.2, vLok.x) * step(vLok.y, 0.26)) : vNl.z > 0.1 && vLok.y > 0.0 && vLok.y < 0.15 ? c : ciemny; // kaptur (brzeg ściągnięty gumką), szpara na oczy
  else if (vCz >= 4.5) c = ciemny; } // rękawiczki
if (vMlyn < -1.5 && fract(vInd * 203.3) < 0.42) { vec3 cz0 = lin(vec3(0.075, 0.075, 0.085)); if (vCz > 4.9 && vCz < 5.5) c = cz0; else if (fract(vInd * 331.1) < 0.6 && ((vCz > 3.5 && vCz < 4.5) || vCz < 0.5)) c = vCz > 3.5 && vLok.x > 0.15 && vNl.z > 0.1 && vLok.y > 0.0 && vLok.y < 0.15 ? c : cz0 * (1.0 + 0.25 * smoothstep(0.02, 0.0, abs(vBok))); } // race na płocie: rękawice, a u ponad połowy kominiarka
if (vCz > 0.9 && vCz < 2.6) { float fal = sin(vYl * 46.0 + vInd * 30.0 + vNl.x * 5.0) * sin(vYl * 19.0 + vNl.z * 4.0 + vInd * 11.0); c *= 1.0 + 0.09 * fal; } // fałdy tkaniny
c *= (0.72 + 0.28 * clamp((vYl + 0.56) / 1.3, 0.0, 1.0)) * 1.12; // okluzja: nogi i dół sylwetki w cieniu rzędu przed nimi
diffuseColor.rgb = c;`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.97, 0.9) * vLat * step(4.5, vCz) * 3.0; // latarka telefonu w uniesionej dłoni\n" +
        // sesja 7: nocne światło trybuny jak u sylwetek z atlasu (stadion3d: dolne rzędy jaśniej, górny poziom ok. 0,45)
        GLSL_SWIATLO_ROZPROSZONE("uCienK") +
        "totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.96, 0.9) * uRozbl3 * uNocWys3 * mix(0.62, 1.0, 1.0 - smoothstep(3.0, 24.0, vYw3));");
  };
  m.customProgramCacheKey = () => "kibic3d" + (noc?.realny ? "R" : "");
  return { mat: m, lod: U_LOD };
}
