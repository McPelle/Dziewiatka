// Bielizna termoaktywna i brzegi stroju na modelu piłkarza (łatka 1.6.2, zgłoszenie gracza: „termo i lajkry są niewidoczne”).
//
// Przyczyna: (1) rękaw termo był zwykłym materiałem w kolorze rękawa koszulki, a siatka rękawa kończy się poszarpaną linią
// (zdziesiątkowana siatka) bez brzegu, bez cienia i tą samą fakturą — oba zlewały się w jeden długi rękaw; (2) siatka „Lajkry”
// (0,726–0,795 m) była ZAWSZE w kolorze spodenek, także bez lajkr — wyglądała jak dłuższe spodenki, a prawdziwe lajkry nie
// różniły się niczym (ten sam kolor, ten sam materiał, brak brzegu spodenek).
//
// Co robi moduł — proceduralnie w shaderach (zero tekstur, zero nowych siatek i atrybutów: limit iOS, wersja lekka Lambert):
//  • KOSZULKA: równy brzeg krótkiego rękawa (cięcie po gładkiej krzywej — bez schodków siatki), lamówka/mankiet w kolorze
//    wykończenia, nitka obszycia, zawinięcie (ciemniejszy brzeg = grubość materiału), rękaw lekko odstaje od ramienia (+3,5 mm);
//    w otworze dekoltu (V, polo, stójka) — termo zamiast skóry, gdy zawodnik ma termo;
//  • TERMO (przedramię): matowa, gęsta dzianina (o ton ciemniejsza, bez połysku poliestru), cień kontaktowy pod brzegiem rękawa,
//    płaski szew na spodzie ramienia, prążkowany mankiet przy nadgarstku;
//  • SPODENKI: lamówka na dole nogawki, nitka, zawinięcie i lekkie odstawanie nogawki;
//  • LAJKRY: kolor spodenek (IFAB 4), lekki połysk lycry, cień kontaktowy pod nogawką, elastyczny ściągacz z prążkami na dole;
//    długość z DNA (krótkie: 4–7 cm spod nogawki) albo z generatora ubioru (do połowy uda / nad kolano / do łydki);
//  • SZYJA: termo z okrągłym dekoltem (wystaje kilka mm nad ściągaczem kołnierza, wypełnia wycięcie V) albo z golfem (wysoki
//    kołnierz pod szyją, ~4 cm nad kołnierzem koszulki, lekko odsunięty od skóry, zawinięty brzeg) — w kolorze rękawa termo.
//
// Geometria (model w pozie spoczynkowej, m): oś prawego ramienia z PCA siatki „Przedramie” (lewe — lustro x), brzeg rękawa
// koszulki dopasowany do siatki (t od −0,149 do −0,218 wokół osi) minus 8 mm, szyja: środek z = 0,025, promień ≈ 5,5 cm;
// koszulka przy szyi: przód 1,598, tył 1,629; spodenki od 0,705 (2.1.11, krojStroju; siatka z modelu od 0,774); skóra uda do ~0,74
// (wyżej siatka „Lajkry” 0,726–0,795 — dziś cała pod nogawką).
// Pomiar i test: scripts/stroje3d/termo360.mjs (README), kolory: generatorUbioru.kolorBielizny (Przepis 4 IFAB).
import * as THREE from "three";
import { teksturaLogo } from "./teksturaLogo";
import { BRZEG_NOGAWKI_SIATKI, KROJ_SPODENEK } from "./krojStroju"; // 2.1.11: współczesna długość spodenek
import { dodatekTSL } from "./renderer/zgodnosc"; // P16

/** Dolna krawędź nogawki spodenek (m) — 2.1.11: współczesny krój, prosty brzeg (krojStroju; dawniej siatka 0,774–0,794 m). */
export const BRZEG_SPODENEK = KROJ_SPODENEK.brzeg;
/** Cięcie lajkr (dolna krawędź, m) wg długości. Krótkie — z DNA (ciecieLajkr). */
// 1.6.3 (zgłoszenie gracza: mróz, getry opuszczone — pod lajkrami „do połowy nogi” goła łydka): długie lajkry (kolano, łydka)
// i spodnie bramkarza to pełne legginsy do kostki — kończą się POD skarpetą antypoślizgową (siatka „Skarpety” 0,113–0,188 m).
// Kolejność warstw: długie lajkry → skarpeta → ochraniacz → getr cięty; po opuszczeniu getra widać lajkry, nigdy skórę.
// 1.6.6 (zgłoszenie: lajkry „do połowy uda” wystawały białym pasem spod nogawki): krótkie lajkry i lajkry do połowy uda kończą się
// na wysokości dołu nogawki spodenek (krawędź 3–4 mm niżej — dla oka równo) — bez pasa spod nogawki; obcisła warstwa widoczna
// w luźnym otworze nogawki (12–16 mm od uda).
export const CIECIE_LAJKR = { udo: BRZEG_SPODENEK, kolano: 0.135, lydka: 0.135, spodnie: 0.135 } as const;
/** Najniższe cięcie długich lajkr (kolano/łydka/spodnie) — wciąż wewnątrz skarpety (dół skarpety 0,113 m). */
export const KOSTKA_LAJKR = 0.135 - 6 * 0.003;
/** Cięcie lajkr: krótkie i do połowy uda — równo z dołem nogawki spodenek (1.6.6; wcześniej pasek 0,8–1,5 cm, a „udo” ~12 cm
 *  spod nogawki); długie (kolano, łydka, spodnie bramkarza) — legginsy do kostki pod skarpetą (z DNA, ±1,8 cm). */
export function ciecieLajkr(dlugosc: "krotkie" | "udo" | "kolano" | "lydka" | "spodnie", h: number): number {
  // 2.1.18 (decyzja gracza 22.12, WSPOLNE_ZASADY §2): lajkry NIGDY nie wystają spod spodenek — każda długość z DNA (krótkie,
  // udo, kolano, łydka) kończy się z brzegiem nogawki; do kostki tylko spodnie dresowe bramkarza (IFAB P4: odzież wierzchnia).
  if (dlugosc !== "spodnie") return BRZEG_SPODENEK;
  return CIECIE_LAJKR[dlugosc] - ((h >>> 5) % 7) * 0.003;
}
/** 1.6.6: dół nogawki jest SKOŚNY — 0,774 m od wewnątrz-tyłu uda, 0,794 m z boku-przodu (siatka „Spodenki”). Szereg Fouriera
 *  (4 harmoniczne) po kącie θ wokół osi uda (|x| − cx, z − cz), osobno lewa (x > 0) i prawa noga, dopasowany do krawędzi
 *  brzegowej siatki (błąd ≤ 0,3 mm). Krótkie lajkry (cięcie = BRZEG_SPODENEK) kończą się z tym brzegiem: `zapas` −3,5 mm
 *  → krawędź 3–4 mm pod nogawką (dla oka równo; z boku ≥ 6 px w kadrze udo_bok), w luźnym otworze nogawki — test_lajkry.ts. */
// 2.1.11: po wydłużeniu nogawki (krojStroju.krojSpodenekPunkt) brzeg jest PROSTY — szereg ma tylko wyraz stały (te same funkcje
// i GLSL, więc lajkry, lamówka i cień w szparze idą za brzegiem jak dotąd); dawny skośny brzeg siatki: BRZEG_NOGAWKI_SIATKI.
export const BRZEG_NOGAWKI = {
  lewa: { cx: BRZEG_NOGAWKI_SIATKI.lewa.cx, cz: BRZEG_NOGAWKI_SIATKI.lewa.cz, k: [KROJ_SPODENEK.brzeg, 0, 0, 0, 0, 0, 0, 0, 0] },
  prawa: { cx: BRZEG_NOGAWKI_SIATKI.prawa.cx, cz: BRZEG_NOGAWKI_SIATKI.prawa.cz, k: [KROJ_SPODENEK.brzeg, 0, 0, 0, 0, 0, 0, 0, 0] },
  zapas: -0.0035, // 1.6.6 (koordynator): krawędź lajkr ok. 3,5 mm pod brzegiem nogawki (z boku ≥ 6 px przy kadrze udo_bok) — dla oka ta sama wysokość, widoczna cienka obcisła warstwa w szerszym otworze nogawki
} as const;
/** Wysokość dołu nogawki nad punktem uda (x, z) w pozycji spoczynkowej (m) — bliźniak GLSL `bzBrzegNog`. */
export function brzegNogawki(x: number, z: number): number {
  const n = x > 0 ? BRZEG_NOGAWKI.lewa : BRZEG_NOGAWKI.prawa, t = Math.atan2(z - n.cz, Math.abs(x) - n.cx);
  let y = n.k[0]; for (let h = 1; h <= 4; h++) y += n.k[2 * h - 1] * Math.cos(h * t) + n.k[2 * h] * Math.sin(h * t);
  return y;
}
/** Cięcie lajkr w punkcie: krótkie (BRZEG_SPODENEK) — równo ze skośnym brzegiem nogawki (+ zapas), długie — stała wysokość. */
export function ciecieWPunkcie(ciecie: number, x: number, z: number): number {
  return ciecie > BRZEG_SPODENEK - 0.001 ? brzegNogawki(x, z) + BRZEG_NOGAWKI.zapas : ciecie;
}
const f6 = (v: number) => v.toFixed(6);
const GLSL_NOGA = (n: { cx: number; cz: number; k: readonly number[] }) => `{ float t = atan(p.z - ${f6(n.cz)}, abs(p.x) - ${f6(n.cx)}); return ${f6(n.k[0])}`
  + [1, 2, 3, 4].map((h) => ` + ${f6(n.k[2 * h - 1])} * cos(${h}.0 * t) + ${f6(n.k[2 * h])} * sin(${h}.0 * t)`).join("") + "; }";
// P6: każdy pomocnik GLSL ze STRAŻNIKIEM (#ifndef) — łańcuchy onBeforeCompile (koszulka, skóra, dłonie, spodenki) mogą wstrzyknąć
// ten sam pomocnik dwa razy do jednego programu (błąd kompilacji „redefinition” w wydaniu); strażnik czyni to nieszkodliwym.
const strzez = (nazwa: string, kod: string) => `\n#ifndef ${nazwa}\n#define ${nazwa}\n${kod}\n#endif\n`;
const GLSL_BRZEG_NOG = strzez("BZ_BRZEG_NOG", `
float bzBrzegNog(vec3 p) { if (p.x > 0.0) ${GLSL_NOGA(BRZEG_NOGAWKI.lewa)} else ${GLSL_NOGA(BRZEG_NOGAWKI.prawa)} }
float bzCiecie(float c, vec3 p) { return c > ${(BRZEG_SPODENEK - 0.001).toFixed(4)} ? bzBrzegNog(p) + ${BRZEG_NOGAWKI.zapas.toFixed(4)} : c; }`);
/** Odstawanie dołu nogawki spodenek od uda/lajkr (m) — lajkry przylegają do skóry, spodenki na nich lekko odstają. */
export const ODSTEP_NOGAWKI = 0.004; // 2.1.11: dłuższa nogawka sięga węższej części uda — sama siatka odstaje 10–24 mm, shader dokłada 4 mm (luźny, współczesny otwór)
/** Odstawanie brzegu krótkiego rękawa koszulki od ramienia/termo (m) — termo przylega, rękaw lekko odstaje. */
export const ODSTEP_REKAWA = 0.003;

/** 2.1.11 (przegląd strojów — „lamówka w kawałkach” na rękawie): brzeg krótkiego rękawa (t na osi ramienia, m) w funkcji kąta a
 *  wokół osi — szereg Fouriera (6 harmonicznych) dopasowany do PRAWDZIWEGO brzegu siatki „Koszulka” (krawędzie brzegowe,
 *  błąd ≤ 1 mm), przesunięty 1–2,7 mm ZA koniec siatki. Dawny wzór −0,203 + 0,045·cos(a − 0,785) mijał się z siatką o −19…+24 mm:
 *  tam, gdzie siatka kończyła się wcześniej, 8,5-mm lamówka nie miała na czym się narysować (mankiet w kawałkach), a tam, gdzie
 *  sięgała dalej, shader ucinał rękaw przed jego końcem. Teraz nic nie jest ucinane (cięcie poza siatką), a lamówka 6–7,5 mm
 *  i nitka obszycia idą równo dookoła rękawa, przy samym brzegu siatki (styk z przedramieniem bez szpary). */
export const BRZEG_REKAWA = [-0.174959, 0.022740, 0.023983, 0.002380, 0.013216, 0.000155, 0.003283, 0.000066, 0.000545, 0.000164, -0.000644, 0.000415, -0.000461] as const; // 2.1.20: dopasowane do brzegu rękawa siatki postaci 4K (+2 mm; generuj.py)
/** Brzeg krótkiego rękawa (t, m) dla kąta a — bliźniak GLSL `bzBrzeg`. */
export function brzegRekawa(a: number): number { let t = BRZEG_REKAWA[0]; for (let h = 1; h <= 6; h++) t += BRZEG_REKAWA[2 * h - 1] * Math.cos(h * a) + BRZEG_REKAWA[2 * h] * Math.sin(h * a); return t; }
const GLSL_BRZEG_REKAWA = `float bzBrzeg(float a) { return ${BRZEG_REKAWA[0].toFixed(6)}${[1, 2, 3, 4, 5, 6].map((h) => ` + ${BRZEG_REKAWA[2 * h - 1].toFixed(6)} * cos(${h}.0 * a) + ${BRZEG_REKAWA[2 * h].toFixed(6)} * sin(${h}.0 * a)`).join("")}; }`;
/** 2.1.18 (gracz: opaska dociśnięta, zero szpary i przebić w ruchu): maska strefy opaski na koszulce — atrybut `aOpaska` (x lewe,
 *  y prawe ramię; 0..1) liczony raz dla siatki koszulki (wyglad3d2110.maskaOpaski) × uniform `uOpaska` (opaska założona na danym
 *  ramieniu). Pod opaską elastyczna taśma dociska rękaw: shader NIE odsuwa tam rękawa (odstęp rękawa, falowanie). */
export const GLSL_OPASKA_MASKA = strzez("BZ_OPASKA", `attribute vec2 aOpaska; uniform vec2 uOpaska; float bzOpMaska() { return clamp(dot(aOpaska, uOpaska), 0.0, 1.0); }`);
/** Uniform maski opaski materiału koszulki (wspólny dla wszystkich łańcuchów onBeforeCompile tego materiału). */
export function uniformOpaski(m: THREE.Material): { value: THREE.Vector2 } { const ud = m.userData as { uOpaska?: { value: THREE.Vector2 } }; return (ud.uOpaska ??= { value: new THREE.Vector2() }); }
/** 2.1.18 (koordynator: „opaska — oś ramienia ze szkieletu zamiast stałej w GLSL_RAMIE”): układ RAMIENIA z pozy spoczynkowej
 *  szkieletu koszulki (bark → łokieć, lewa strona; prawa — lustro |x|) i brzeg rękawa dopasowany do siatki w TYM układzie (szereg
 *  Fouriera, 6 harmonicznych, +2 mm za koniec siatki). Stała oś GLSL_RAMIE (przedramię dawnego modelu) jest skośna o ~36° do
 *  ramienia postaci 4K: lamówka, odstęp brzegu i strefa opaski szły ukosem do opaski (opaska nierównoległa do mankietu). */
export interface RamieRekawa { O: THREE.Vector3; A: THREE.Vector3; X1: THREE.Vector3; X2: THREE.Vector3; F: number[]; /** błąd dopasowania brzegu (mm, maks.) */ bladMm: number }
const ramiona = new WeakMap<THREE.BufferGeometry, RamieRekawa | null>();
export function ramieRekawa(geo: THREE.BufferGeometry, sk: THREE.Skeleton): RamieRekawa | null {
  if (ramiona.has(geo)) return ramiona.get(geo)!;
  const wynik = ((): RamieRekawa | null => {
    const poz = (re: RegExp) => { const i = sk.bones.findIndex((b) => re.test(b.name)); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
    const O = poz(/^upperarm_l$/i), E = poz(/^lowerarm_l$/i), ix = geo.getIndex(), P = geo.getAttribute("position"); if (!O || !E || !ix || !P) return null;
    const A = E.clone().sub(O).normalize(), X2 = new THREE.Vector3().crossVectors(A, new THREE.Vector3(0, 0, 1)).normalize(), X1 = new THREE.Vector3().crossVectors(X2, A).normalize();
    // krawędzie brzegowe (po spawaniu położeń — szwy UV to nie brzeg)
    const id = new Int32Array(P.count), mp = new Map<string, number>();
    for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 1e5)},${Math.round(P.getY(i) * 1e5)},${Math.round(P.getZ(i) * 1e5)}`; const v = mp.get(k); id[i] = v ?? i; if (v === undefined) mp.set(k, i); }
    const kr = new Map<string, number>(); for (let t = 0; t < ix.count; t += 3) for (let e = 0; e < 3; e++) { const a = id[ix.getX(t + e)], b = id[ix.getX(t + (e + 1) % 3)], k = a < b ? `${a},${b}` : `${b},${a}`; kr.set(k, (kr.get(k) ?? 0) + 1); }
    const pkt: [number, number][] = [], d = new THREE.Vector3(), uzyte = new Set<number>();
    for (const [k, c] of kr) if (c === 1) for (const v of k.split(",").map(Number)) { if (uzyte.has(v)) continue; uzyte.add(v); const x = P.getX(v); if (x < 0.2) continue;
      d.set(x, P.getY(v), P.getZ(v)).sub(O); const t = d.dot(A), x1 = d.dot(X1), x2 = d.dot(X2); if (Math.hypot(x1, x2) > 0.11 || t < -0.05 || t > 0.3) continue; pkt.push([Math.atan2(x2, x1), t]); }
    if (pkt.length < 24) return null;
    const NF = 13, M = Array.from({ length: NF }, () => new Float64Array(NF + 1)), baza = (a: number) => [1, ...[1, 2, 3, 4, 5, 6].flatMap((h) => [Math.cos(h * a), Math.sin(h * a)])];
    for (const [a, t] of pkt) { const f = baza(a); for (let i = 0; i < NF; i++) { for (let j = 0; j < NF; j++) M[i][j] += f[i] * f[j]; M[i][NF] += f[i] * t; } }
    for (let i = 0; i < NF; i++) M[i][i] += 1e-6 * pkt.length; // regularyzacja (luki w kącie)
    for (let c = 0; c < NF; c++) { let pv = c; for (let r = c + 1; r < NF; r++) if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r; [M[c], M[pv]] = [M[pv], M[c]];
      for (let r = 0; r < NF; r++) if (r !== c) { const k = M[r][c] / M[c][c]; for (let j = c; j <= NF; j++) M[r][j] -= k * M[c][j]; } }
    const F = Array.from({ length: NF }, (_, i) => M[i][NF] / M[i][i]); F[0] += 0.002;
    let blad = 0; for (const [a, t] of pkt) { const f = baza(a); blad = Math.max(blad, Math.abs(f.reduce((s2, v, i) => s2 + v * F[i], 0) - 0.002 - t)); }
    return blad < 0.006 ? { O, A, X1, X2, F, bladMm: +(blad * 1000).toFixed(1) } : null;
  })();
  ramiona.set(geo, wynik); return wynik;
}
/** GLSL układu ramienia z uniformów (rama rękawa koszulki) — bliźniak ramieRekawa. */
const GLSL_RAMIE_K = strzez("BZ_RAMIE_K", /* glsl */ `
uniform vec3 uBzRO; uniform vec3 uBzRA; uniform vec3 uBzRX1; uniform vec3 uBzRX2; uniform float uBzRF[13];
float bzRamieK(vec3 q, out float r, out float a) {
  vec3 d = vec3(abs(q.x), q.y, q.z) - uBzRO; float t = dot(d, uBzRA);
  float x1 = dot(d, uBzRX1), x2 = dot(d, uBzRX2); r = length(vec2(x1, x2)); a = atan(x2, x1); return t;
}
float bzBrzegK(float a) { float t = uBzRF[0]; for (int h = 1; h <= 6; h++) { float fh = float(h); t += uBzRF[2 * h - 1] * cos(fh * a) + uBzRF[2 * h] * sin(fh * a); } return t; }
`);
/** Wspólny GLSL: współrzędne ramienia (t wzdłuż osi, r od osi, kąt a) i gładki brzeg rękawa. */
const GLSL_RAMIE = strzez("BZ_RAMIE", /* glsl */ `
float bzRamie(vec3 q, out float r, out float a) {
  vec3 d = vec3(abs(q.x), q.y, q.z) - vec3(0.417, 1.278, 0.088);
  float t = dot(d, vec3(0.587, -0.567, 0.578));
  float x1 = dot(d, vec3(0.404, 0.824, 0.398)), x2 = dot(d, vec3(-0.702, 0.0, 0.713));
  r = length(vec2(x1, x2)); a = atan(x2, x1); return t;
}
${GLSL_BRZEG_REKAWA}
// 1.6.3: domknięcie nadgarstka. Siatki „Przedramie” i „Dlonie” stykają się postrzępionym szwem (t od 0,193 do 0,249 — te same
// wierzchołki po obu stronach). Wierzchołki pasa szwu (blisko osi) zsunięte wzdłuż osi ramienia na płaszczyznę t = 0,193:
// szew staje się równym pierścieniem — termo, rękawica i dłoń kończą/zaczynają się w tym samym miejscu, bez „zębów”.
vec3 bzNadgarstek(vec3 p) {
  if (abs(p.x) < 0.2) return p;
  float rr, aa; float t = bzRamie(p, rr, aa);
  return (t > 0.193 && t < 0.2495 && rr < 0.06) ? p - vec3(sign(p.x) * 0.587, -0.567, 0.578) * (t - 0.193) : p;
}
`);
/** Górna krawędź termo przy szyi: 1 — okrągły dekolt (tuż nad ściągaczem koszulki), 2 — golf. */
const GLSL_SZYJA = strzez("BZ_SZYJA", /* glsl */ `
float bzGoraTermo(vec3 q, float typ) {
  float tyl = smoothstep(0.075, -0.03, q.z);
  return typ > 1.5 ? mix(1.634, 1.668, tyl) : mix(1.599, 1.634, tyl);
}
float bzRSzyi(vec3 q) { return length(vec2(q.x, q.z - 0.025)); }
// 2.1.26 [postac] (G50): golf termo — promień szyi od osi, do którego sięga dzianina nad 1,6 m. Szyja ciała 4K jest z przodu grubsza
// (krtań: 0,079–0,084 m od osi na 1,60–1,62 m), a dawny próg 0,075 zostawiał z przodu pionową szczelinę skóry w golfie. Podbródek
// zaczyna się od ~0,106 m (pomiar 3 osób, ciało 4K po morfach) — próg 0,092 go nie obejmuje.
#define BZ_R_GOLFU 0.092
`);
/** P6 (tester): pomocniki GLSL modułu — każdy musi mieć strażnika, żeby podwójne wstrzyknięcie nie psuło programu. */
export const GLSL_POMOCNIKI_BIELIZNY = { GLSL_RAMIE, GLSL_SZYJA, GLSL_BRZEG_NOG } as const;

type U<T> = { value: T };
const lancuch = (m: THREE.Material, klucz: string, f: (sh: THREE.WebGLProgramParametersWithUniforms) => void) => {
  dodatekTSL(m); // P16: w WebGPU bez bielizny pod strojem
  const prev = m.onBeforeCompile.bind(m), prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => { prev(sh, r); f(sh); };
  m.customProgramCacheKey = () => `${prevKey()}|${klucz}`;
  m.needsUpdate = true;
};
const vert = (sh: THREE.WebGLProgramParametersWithUniforms, nazwa: string, extra = "") => {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 ${nazwa};`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${nazwa} = position;${extra}`);
};

/** Kolor wykończenia (lamówka) części w kolorze `kolor`: drugi kolor kompletu, a gdy zbyt podobny — przyciemniony/rozjaśniony ton
 *  (test: scripts/lowca-bledow/test_lataka162.ts — ≥ 12% dla wszystkich kompletów klubów). */
export function kolorLamowki(kolor: string, ...kandydaci: (string | undefined)[]): THREE.Color {
  const c = new THREE.Color(kolor);
  // drugi kolor kompletu tylko, gdy wyraźnie inny (≥ 15% w którymś kanale) — podobne odcienie (granat/czarny) zlewałyby brzeg
  for (const k of kandydaci) { if (!k) continue; const d = new THREE.Color(k); if (Math.max(Math.abs(d.r - c.r), Math.abs(d.g - c.g), Math.abs(d.b - c.b)) >= 0.15) return d; }
  const j = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return j > 0.5 ? c.multiplyScalar(0.72) : c.lerp(new THREE.Color(1, 1, 1), 0.35);
}

/** KOSZULKA: brzeg krótkiego rękawa (cięcie, lamówka, nitka, zawinięcie, odstawanie) i termo w otworze dekoltu. */
export function hakKoszulki(m: THREE.Material, o: { krotki: boolean; lamowka: THREE.Color; termo?: string; termoTyp: number; /** 2.1.18: indeksy kości ramion (upperarm/lowerarm l/r) w szkielecie koszulki */ kosciRamion?: [number, number, number, number]; /** 2.1.18: układ ramienia ze szkieletu (brak — stała oś GLSL_RAMIE) */ ramie?: RamieRekawa | null }) {
  if (m.userData.bzKosz) { const u = m.userData.bzKosz as { k: U<number>; l: U<THREE.Color>; t: U<THREE.Color>; tt: U<number> }; u.k.value = o.krotki ? 1 : 0; u.l.value.copy(o.lamowka); if (o.termo) u.t.value.set(o.termo); u.tt.value = o.termo ? o.termoTyp : 0; return; }
  const uKR = { value: new THREE.Vector4(...(o.kosciRamion ?? [-1, -1, -1, -1])) };
  const rr0 = o.ramie, uR = { uBzRO: { value: rr0 ? rr0.O.clone() : new THREE.Vector3(0.417, 1.278, 0.088) }, uBzRA: { value: rr0 ? rr0.A.clone() : new THREE.Vector3(0.587, -0.567, 0.578) },
    uBzRX1: { value: rr0 ? rr0.X1.clone() : new THREE.Vector3(0.404, 0.824, 0.398) }, uBzRX2: { value: rr0 ? rr0.X2.clone() : new THREE.Vector3(-0.702, 0, 0.713) }, uBzRF: { value: rr0 ? rr0.F.slice() : [...BRZEG_REKAWA] } };
  const uK = { value: o.krotki ? 1 : 0 }, uL = { value: o.lamowka.clone() }, uT = { value: new THREE.Color(o.termo ?? "#000000") }, uTT = { value: o.termo ? o.termoTyp : 0 };
  m.userData.bzKosz = { k: uK, l: uL, t: uT, tt: uTT };
  const maKolnierz = !!m.userData.uWzor; // materialStroju (kołnierz kolnierz3d w shaderze)
  lancuch(m, "bzKosz1", (sh) => {
    Object.assign(sh.uniforms, { uBzK: uK, uBzL: uL, uBzT: uT, uBzTT: uTT, uBzKR: uKR }, uR);
    // 2.1.18 (biały klin przy pasze): lamówka/cięcie rękawa tylko na wierzchołkach RĘKAWA (waga kości ramienia > 0,93; złącze z tułowiem ma 0,6–0,85) — tułów przy
    // pasze leży blisko osi ramienia i linii brzegu, więc dawniej dostawał pas lamówki w drugim kolorze stroju
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec4 uBzKR; varying float vBzRam;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBzRam = 1.0;\n#ifdef USE_SKINNING\nif (uBzKR.x >= 0.0) { vBzRam = 0.0; for (int c = 0; c < 4; c++) { float bi = skinIndex[c]; if (abs(bi - uBzKR.x) < 0.5 || abs(bi - uBzKR.y) < 0.5 || abs(bi - uBzKR.z) < 0.5 || abs(bi - uBzKR.w) < 0.5) vBzRam += skinWeight[c]; } }\n#endif");
    // rękaw odstaje od ramienia przy brzegu (grubość, luz) — tylko na rękawie, przy krótkim rękawie
    vert(sh, "vBzP", `\nif (uBzK > 0.5 && abs(position.x) > 0.2) { float rr, aa; float tt = bzRamieK(position, rr, aa); if (rr < 0.11) transformed += objectNormal * ${ODSTEP_REKAWA} * smoothstep(-0.06, 0.0, tt - bzBrzegK(aa)) * (1.0 - bzOpMaska()); }`); // 1.6.6: 3 mm — rękaw odstaje od przylegającego termo (1.6.3: 2 mm; wnętrze rękawa = lamówka, bez czarnej szpary)
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uBzK;\n${sh.vertexShader.includes("float bzRamie(") ? "" : GLSL_RAMIE}${GLSL_RAMIE_K}`);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + GLSL_OPASKA_MASKA); sh.uniforms.uOpaska = uniformOpaski(m); // 2.1.18
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzP; varying float vBzRam; uniform float uBzK; uniform vec3 uBzL; uniform vec3 uBzT; uniform float uBzTT;\n${GLSL_RAMIE}${GLSL_RAMIE_K}${GLSL_SZYJA}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
float bzD = 1.0;
if (uBzK > 0.5 && abs(vBzP.x) > 0.2) { float rr, aa; float tt = bzRamieK(vBzP, rr, aa); if (rr < 0.11 && vBzRam > 0.93) { bzD = bzBrzegK(aa) - tt; if (bzD < 0.0) discard; } }`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (bzD < 0.045 && !gl_FrontFacing && uBzK > 0.5 && abs(vBzP.x) > 0.2) totalEmissiveRadiance += diffuseColor.rgb * 0.38;")
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
if (bzD < 0.02 && gl_FrontFacing) {
  // lamówka/mankiet 9 mm, nitka obszycia, zawinięty brzeg (1,8 mm ciemniej — grubość podwójnej warstwy)
  diffuseColor.rgb = mix(diffuseColor.rgb, uBzL, 1.0 - smoothstep(0.0085, 0.0098, bzD));
  diffuseColor.rgb *= 1.0 - 0.28 * smoothstep(0.0098, 0.0106, bzD) * (1.0 - smoothstep(0.0112, 0.0122, bzD));
  diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 0.0018, bzD));
}
// 1.6.3 (zgłoszenie: czarna/fioletowa szpara pod krótkim rękawem): wnętrze rękawu przy brzegu = podwinięta lamówka, nie ciemne tło
if (bzD < 0.045 && !gl_FrontFacing && uBzK > 0.5 && abs(vBzP.x) > 0.2) diffuseColor.rgb = mix(uBzL * 0.82, diffuseColor.rgb * 0.55, smoothstep(0.010, 0.014, bzD)); // 2.1.18: podwinięcie tylko 10–14 mm; głębiej wnętrze w kolorze koszulki (dawniej przy pasze widać było biały „płat” wnętrza rękawa)
${maKolnierz ? `if (uBzTT > 0.5 && vBzP.y > 1.47 && abs(vBzP.x) < 0.2) { // termo w otworze dekoltu (V, polo, stójka) zamiast skóry
  vec4 kkB = kolnierz3dP(vBzP, uKol, uKolP); float otB = 1.0 - smoothstep(-0.0008, 0.0008, kkB.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, uBzT * 0.93, otB * (1.0 - step(bzGoraTermo(vBzP, uBzTT), vBzP.y)));
}` : ""}`);
  });
}

/** Koniec mankietu termo na osi ramienia (t, m) — równe cięcie przed końcem siatki przedramienia (0,249). Siatka „Dlonie” zaczyna
 *  się postrzępionym brzegiem od t = 0,193 (pełny pierścień od ~0,22): termo jest tam 1,5 mm grubsze, więc ją przykrywa. */
const TERMO_KONIEC = "0.193";
/** RĘKAWICE (siatka „Dlonie”): zimowe zawodnika/sędziego — dzianina z prążkowanym ściągaczem w kontrastowym tonie;
 *  bramkarskie — wyraźnie grubsze od dłoni, lateksowe wnętrze w innym kolorze, grzbiet z panelami, szeroki mankiet z paskiem
 *  na rzep i kontrastową lamówką, równa krawędź na nadgarstku (rękawica NA mankiecie termo). Ten sam shader w meczu 3D,
 *  podglądzie 360, studiu i zdjęciach (pilkarzModel), Lambert i Standard. */
export interface RekawiceModelu { /** 2.2.0: detale pary z rejestru (generatorKorkow/akcesoria) */ detale?: import("../../engine/generatorKorkow/akcesoria").DetaleRekawic; /** 2.1.10: krój bramkarskich — 1 płaski, 2 negatyw, 3 roll finger, 4 hybryda */ kroj?: number; kolor: string; bramkarskie?: boolean; akcent?: string; dlon?: string; /** napis na rzepie (1.6.3) */ napis?: string; /** marka — znak bez tła na grzbiecie (i na rzepie bez napisu) */ marka?: string }
/** Napis na rzepie: tekstura alfa 256×64 (biały tekst, bez tła) — kolor kontrastowy nadaje shader. */
const texNapisu = new Map<string, THREE.Texture>();
function teksturaNapisu(t?: string): THREE.Texture {
  const k = t ?? ""; let x = texNapisu.get(k); if (x) return x;
  if (!t || typeof document === "undefined") { x = new THREE.DataTexture(new Uint8Array(4), 1, 1); x.needsUpdate = true; texNapisu.set(k, x); return x; }
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d")!;
  const F = (n: number) => `italic 900 ${n}px "Arial Black", Impact, "Helvetica Neue", sans-serif`; // sportowy krój: gruby, pochyły
  // 2.2.0: długie nazwisko zwężone w poziomie (nie ucięte): najpierw mniejszy krój, potem ściśnięcie do 60%
  let fs = 46; g.font = F(fs); while (g.measureText(t).width > 340 && fs > 30) { fs -= 2; g.font = F(fs); }
  const sk = Math.min(1, 240 / g.measureText(t).width); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(128, 34); g.scale(sk, 1); g.fillText(t, 0, 0); g.restore();
  x = new THREE.CanvasTexture(c); x.anisotropy = 4; texNapisu.set(k, x); return x;
}
export function materialRekawic(r: RekawiceModelu, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: r.kolor }) as THREE.MeshStandardMaterial;
  const br = !!r.bramkarskie;
  if ("roughness" in m) { m.roughness = br ? 0.62 : 0.9; m.metalness = 0; }
  const baza = new THREE.Color(r.kolor), jas = baza.r * 0.3 + baza.g * 0.59 + baza.b * 0.11;
  const akc = new THREE.Color(r.akcent ?? (jas > 0.5 ? "#1a1a1a" : "#f2f2f2"));
  // P6 (punkt 11): rękawiczki zawodnika z pola DWUKOLOROWE — wnętrze dłoni z silikonowym chwytem w drugim kolorze (szary na
  // czarnych, grafit na jasnych), ściągacz w akcencie; bramkarskie jak dotąd (lateks wnętrza z generatora)
  const dlon = new THREE.Color(r.dlon ?? (br ? "#e6e1d3" : jas > 0.5 ? "#4a5059" : "#8b939e"));
  const ja = akc.r * 0.3 + akc.g * 0.59 + akc.b * 0.11;
  const U = { uRkK: { value: r.kroj ?? 0 }, uRkA: { value: akc }, uRkD: { value: dlon }, uRkB: { value: br ? 1 : 0 }, uRkJ: { value: jas }, uRkT: { value: teksturaNapisu(br ? r.napis : undefined) }, uRkTK: { value: new THREE.Color(ja > 0.5 ? "#141414" : "#f4f4f4") }, uRkTN: { value: br && r.napis ? 1 : 0 },
    // 2.2.0: detale pary — W: wzór wierzchu, piąstka, usztywnienia, włączone; M: koniec mankietu (t), kształt brzegu
    uRkW: { value: new THREE.Vector4(r.detale?.wzor ?? 0, r.detale?.piastka ?? 0, r.detale?.usztywnienia ? 1 : 0, br && r.detale ? 1 : 0) }, uRkMk: { value: new THREE.Vector2([0.236, 0.247, 0.258][r.detale?.dlMankietu ?? 0], r.detale?.ksztalt ?? 0) },
    uRkKM: { value: new THREE.Color(r.detale?.mankiet ?? r.akcent ?? r.kolor) }, uRkKC: { value: new THREE.Color(r.detale?.czubki ?? r.kolor) }, uRkKS: { value: new THREE.Color(r.detale?.szew ?? r.kolor) },
    uRkL: { value: teksturaLogo(r.marka) }, uRkLK: { value: new THREE.Color(jas > 0.5 ? "#141414" : "#f4f4f4") }, uRkLN: { value: r.marka ? 1 : 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    // grubość: bramkarskie +4,5 mm (piana lateksu), zimowe +2,2 mm — zawsze NA mankiecie termo (koniec termo pod rękawicą)
    vert(sh, "vBzP", `\nvBzN = objectNormal; transformed = bzNadgarstek(transformed); vBzP = transformed;
{ float rr, aa; float tt = bzRamie(transformed, rr, aa);
  // mankiet przylega do nadgarstka: 3,2 → 2,6 mm nad skórą (termo ma 1,5 mm), lekko zwężony ku dłoni; dalej grubsza dłoń bramkarska
  float mank = mix(0.0032, 0.0026, smoothstep(0.193, 0.24, tt));
  transformed += objectNormal * (uRkB > 0.5 ? mix(mank, 0.0045, smoothstep(0.24, 0.27, tt)) : mix(mank, 0.0018, smoothstep(0.22, 0.24, tt)));
  // 2.1.10: krój — roll finger: grubsze, okrągłe palce (lateks owinięty wokół palca); płaski: płaskie, szersze palce z klinami
  if (uRkB > 0.5 && tt > 0.3) { float pf = smoothstep(0.3, 0.33, tt);
    if (uRkK > 2.5 && uRkK < 3.5) transformed += objectNormal * 0.0026 * pf;
    else if (uRkK > 0.5 && uRkK < 1.5) transformed += objectNormal * 0.0012 * pf; } }`);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzN; uniform float uRkB; uniform float uRkK;\n${GLSL_RAMIE}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzP; varying vec3 vBzN; uniform float uRkK; uniform vec4 uRkW; uniform vec2 uRkMk; uniform vec3 uRkKM; uniform vec3 uRkKC; uniform vec3 uRkKS; uniform vec3 uRkA; uniform vec3 uRkD; uniform float uRkB; uniform float uRkJ; uniform sampler2D uRkT; uniform vec3 uRkTK; uniform float uRkTN; uniform sampler2D uRkL; uniform vec3 uRkLK; uniform float uRkLN;\n${GLSL_RAMIE}`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
{
  float rr, aa; float tt = bzRamie(vBzP, rr, aa);
  // równa krawędź mankietu: szew nadgarstka domknięty w shaderze wierzchołków (bzNadgarstek, t = 0,193)
  // P6 (zgłoszenie: „poszarpany dół rękawicy bramkarza”): zewnętrzne wierzchołki pasa szwu (r ≥ 6 cm od osi) nie są dociągane
  // do pierścienia, więc brzeg schodził zębami. Cięcie na płaszczyźnie t = 0,1965 liczone PER PIKSEL (pozycja interpolowana
  // liniowo) — krawędź prosta jak nożem, pod nią przedramię (skóra / termo do t = 0,249). Bez wpływu na resztę dłoni.
  if (tt < 0.1965) discard;
  vec3 c = diffuseColor.rgb;
  float sx = vBzP.x > 0.0 ? 1.0 : -1.0;
  if (uRkB > 0.5) {
    // wnętrze dłoni (strona przyśrodkowa w pozie spoczynkowej) — lateks w kolorze wnętrza, drobna faktura
    float wn = smoothstep(-0.05, -0.35, vBzN.x * sx) * smoothstep(0.24, 0.255, tt);
    float faktura = 0.94 + 0.06 * fract(sin(dot(floor(vBzP.xz * 900.0), vec2(12.9898, 78.233))) * 43758.5453);
    // 2.1.10: krój na palcach (t > 0,3): roll finger — lateks wnętrza owinięty na boki palców; negatyw — szew do środka (ciemna
    // linia na granicy wnętrza i grzbietu); płaski — boczne kliny w kolorze akcentu; hybryda — negatyw z owiniętymi czubkami
    float pal = smoothstep(0.3, 0.32, tt), bokP = smoothstep(-0.55, -0.05, vBzN.x * sx) * (1.0 - smoothstep(0.05, 0.55, vBzN.x * sx));
    if (uRkK > 2.5 && uRkK < 3.5) wn = max(wn, pal * smoothstep(0.45, -0.05, vBzN.x * sx));
    else if (uRkK > 3.5) wn = max(wn, smoothstep(0.38, 0.4, tt) * smoothstep(0.45, -0.05, vBzN.x * sx));
    c = mix(c, uRkD * faktura, wn);
    if (uRkK > 0.5 && uRkK < 1.5) c = mix(c, uRkA * 0.9, pal * bokP * 0.85);
    if (uRkK > 1.5 && uRkK < 2.5 || uRkK > 3.5) c *= 1.0 - 0.55 * pal * (1.0 - smoothstep(0.03, 0.09, abs(vBzN.x * sx + 0.2)));
    // grzbiet: panele (przeszycia co ~1,6 cm wzdłuż dłoni)
    float pan = (1.0 - wn) * step(0.25, tt) * (1.0 - smoothstep(0.0006, 0.0014, abs(fract(tt * 62.0) - 0.5) / 62.0));
    c *= 1.0 - 0.22 * pan;
    if (uRkW.w > 0.5) { // 2.2.0: wierzch z rejestru par — wzór, strefa piąstkowania, czubki palców, przeszycia, usztywnienia
      float g = 1.0 - wn, ug = sx * atan(sin(aa + 1.049), cos(aa + 1.049)) * rr - 0.014, tg = tt - 0.25, px = fwidth(tt) + 1e-5, w = uRkW.x, m = 0.0;
      if (w < 0.5) m = 1.0 - smoothstep(0.008, 0.008 + px, abs(ug));
      else if (w < 1.5) m = smoothstep(-px * 60.0, px * 60.0, sin((ug + tg) * 330.0));
      else if (w < 2.5) m = smoothstep(-px * 60.0, px * 60.0, sin((tg + abs(ug) * 0.9) * 390.0));
      else if (w < 3.5) { vec2 h = vec2(ug, tg) * 110.0; h.x += 0.5 * mod(floor(h.y), 2.0); vec2 f = abs(fract(h) - 0.5); m = smoothstep(0.36, 0.43, max(f.x, f.y)); }
      else if (w < 4.5) m = smoothstep(0.017, 0.017 + px, abs(ug));
      else if (w < 5.5) m = smoothstep(0.02, 0.11, tg);
      else if (w < 6.5) m = step(0.74, fract(sin(dot(floor(vec2(ug, tg) * 420.0), vec2(12.9898, 78.233))) * 43758.5453));
      else m = pal * smoothstep(-px * 60.0, px * 60.0, sin(tg * 480.0));
      c = mix(c, uRkA, m * g * step(0.0, tg) * 0.9);
      c = mix(c, uRkKC, smoothstep(0.385, 0.385 + 2.0 * px, tt) * max(g, bokP)); // czubki palców w trzecim kolorze
      float ps = uRkW.y, st = smoothstep(0.292, 0.292 + px, tt) * (1.0 - smoothstep(0.327, 0.327 + px, tt)) * g, q = 0.0; vec2 pp = vec2(ug, tt - 0.31);
      if (ps > 0.5 && ps < 1.5) q = smoothstep(0.0, 0.3, sin(pp.y * 1100.0));
      else if (ps < 2.5 && ps > 1.5) q = 1.0 - smoothstep(0.26, 0.34, length(fract(pp * 150.0) - 0.5));
      else if (ps > 2.5 && ps < 3.5) q = 1.0;
      else if (ps > 3.5 && ps < 4.5) q = 1.0 - smoothstep(0.85, 1.0, length(vec2((fract(pp.x / 0.019) - 0.5) * 2.4, pp.y / 0.014)));
      else if (ps > 4.5) q = 1.0 - smoothstep(0.38, 0.46, abs(fract(pp.x * 90.0) - 0.5) + abs(fract(pp.y * 90.0) - 0.5));
      c = mix(c, uRkKS, q * st * 0.9); c *= 1.0 - 0.3 * st * (1.0 - smoothstep(0.0, 0.0016, abs(abs(pp.y) - 0.017)));
      float szw = (1.0 - smoothstep(0.0004, 0.0004 + px, abs(abs(ug) - 0.026))) * step(0.0, sin(tt * 2600.0)) * step(tt, 0.3); c = mix(c, uRkKS, szw * g); // przerywany ścieg po bokach
      if (uRkW.z > 0.5) c = mix(c, uRkKS, pal * smoothstep(0.93, 0.97, vBzN.x * sx) * 0.8); // listwy usztywniające na palcach
    }
    // mankiet: szeroki pasek na rzep (t 0,228–0,262) w kolorze akcentu z kontrastową lamówką i ściągacz pod nim
    float pas = smoothstep(0.1975, 0.199, tt) * (1.0 - smoothstep(0.2385, 0.24, tt));
    float lam = (1.0 - smoothstep(0.0009, 0.0016, abs(tt - 0.197))) + (1.0 - smoothstep(0.0009, 0.0016, abs(tt - 0.2405)));
    if (uRkW.w > 0.5) { float um = sx * atan(sin(aa + 1.049), cos(aa + 1.049)) * rr, ks = uRkMk.y, kon = uRkMk.x + (ks < 0.5 ? 0.0 : ks < 1.5 ? 0.012 - 0.55 * abs(um) : ks < 2.5 ? 0.0096 * sin(clamp(um, -0.03, 0.03) * 52.4) * (1.0 - smoothstep(0.038, 0.058, abs(um))) : 0.008 - 11.0 * um * um), pk = fwidth(tt) + 1e-5; kon = max(kon, 0.226);
      float mk = smoothstep(0.1975, 0.199, tt) * (1.0 - smoothstep(kon, kon + pk, tt)); c = mix(c, uRkKM, mk); // mankiet: własny kolor, długość i kształt brzegu
      pas = smoothstep(0.1995, 0.2005, tt) * (1.0 - smoothstep(0.2215, 0.2225, tt)); lam = (1.0 - smoothstep(0.0009, 0.0016, abs(tt - 0.197))) + mk * (1.0 - smoothstep(0.0007, 0.0014, abs(tt - kon + 0.001)));
      c = mix(c, uRkA, pas); c *= 1.0 - 0.35 * mk * (1.0 - smoothstep(0.0, 0.0012, abs(abs(tt - 0.211) - 0.0118))); } // pasek rzepu ze szwem
    else c = mix(c, uRkA, pas * 0.92);
    // personalizacja na rzepie (z DNA): napis na grzbiecie nadgarstka, kolor kontrastowy do paska
    if (uRkTN > 0.5) { float a0 = -1.049, da = atan(sin(aa - a0), cos(aa - a0));
      vec2 uvN = uRkW.w > 0.5 ? vec2(0.5 + (sx * da * rr - 0.017) / 0.056, (tt - 0.2015) / 0.0195) : vec2(0.5 + sx * da * rr / 0.042, (tt - 0.2) / (0.238 - 0.2));
      float wnN = step(0.0, uvN.x) * step(uvN.x, 1.0) * step(0.0, uvN.y) * step(uvN.y, 1.0);
      c = mix(c, uRkTK, texture2D(uRkT, vec2(uvN.x, uvN.y)).a * wnN * pas); }
    else if (uRkLN > 0.5) { float da = atan(sin(aa + 1.049), cos(aa + 1.049)); vec2 uvL = vec2(0.5 + sx * da * rr / 0.034, (tt - 0.202) / 0.034);
      c = mix(c, uRkTK, texture2D(uRkL, vec2(uvL.x, 1.0 - uvL.y)).a * step(0.0, uvL.x) * step(uvL.x, 1.0) * step(0.0, uvL.y) * step(uvL.y, 1.0) * pas); } // bez napisu: znak marki na rzepie
    c = mix(c, uRkJ > 0.5 ? vec3(0.08) : vec3(0.95), clamp(lam, 0.0, 1.0));
    c *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.0025, tt - 0.1965)); // grubość brzegu mankietu (P6: od równego cięcia)
  } else {
    // zimowe: dzianina (drobny splot) i prążkowany ściągacz 2,2 cm w kontrastowym tonie
    float spl = 0.93 + 0.07 * (0.5 + 0.5 * sin(aa * rr * 3600.0) * sin(tt * 2400.0));
    float sc = 1.0 - smoothstep(0.216, 0.218, tt);
    c = mix(c * spl, mix(c, uRkA, 0.8) * (0.9 + 0.1 * (0.5 + 0.5 * sin(aa * rr * 2513.0))), sc);
    // P6: chwyt silikonowy na wnętrzu dłoni (drugi kolor) — kropki w siatce ~4 mm na tle drugiego koloru
    float wnZ = smoothstep(-0.05, -0.35, vBzN.x * sx) * smoothstep(0.222, 0.235, tt);
    float kr = 1.0 - smoothstep(0.28, 0.36, length(fract(vec2(aa * rr, tt) * 250.0) - 0.5));
    c = mix(c, uRkD * (0.85 + 0.25 * kr), wnZ);
    c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.002, tt - 0.1965));
  }
  // znak marki na grzbiecie dłoni (zawsze; bramkarskie i zimowe) — kontrastowy do koloru rękawicy
  if (uRkLN > 0.5) { float da = atan(sin(aa + 1.049), cos(aa + 1.049)); vec2 uvG = vec2(0.5 + (sx * da * rr + (uRkW.w > 0.5 ? -0.014 : 0.0)) / 0.042, (tt - 0.252) / 0.042);
    float gr = smoothstep(0.1, 0.35, vBzN.x * sx);
    c = mix(c, uRkLK, texture2D(uRkL, vec2(uvG.x, 1.0 - uvG.y)).a * step(0.0, uvG.x) * step(uvG.x, 1.0) * step(0.0, uvG.y) * step(uvG.y, 1.0) * gr); }
  diffuseColor.rgb = c;
}`);
  };
  m.customProgramCacheKey = () => `rekawice12${lekka ? "L" : ""}`;
  m.userData.rekawice = true;
  return m;
}

/** TERMO na przedramieniu: matowa dzianina, cień pod brzegiem rękawa, szew, prążkowany mankiet. */
/** 2.1.11: małe logo marki (producent strojów klubu) bez tła, w kolorze kontrastowym do dzianiny — jak znak na rękawicach (teksturaLogo).
 *  Termo: na grzbiecie przedramienia tuż nad ściągaczem mankietu (t 0,135–0,159 na osi ramienia; ściągacz od 0,17, tejp nadgarstka
 *  przy 0,19 — bez kolizji; naszywki ligi są na rękawie koszulki, t < −0,15). Lajkry: na zewnętrznej stronie lewego uda, 1–3,2 cm pod
 *  brzegiem nogawki spodenek — tylko długie lajkry i spodnie bramkarza (krótkie kończą się z brzegiem, więc logo byłoby pod spodenkami). */
export const LOGO_BIELIZNY = { termo: { od: 0.135, rozmiar: 0.024 }, lajkry: { podBrzegiem: 0.01, rozmiar: 0.022 } } as const;
const kontrastLogo = (kolor: string) => { const c = new THREE.Color(kolor); return new THREE.Color(c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.5 ? "#141414" : "#f4f4f4"); };
export function materialTermo(kolor: string, lekka: boolean, marka?: string): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: kolor }) as THREE.MeshStandardMaterial;
  if ("roughness" in m) { m.roughness = 0.94; m.metalness = 0; }
  m.userData.termo = true;
  const uTmL = { value: teksturaLogo(marka) }, uTmLK = { value: kontrastLogo(kolor) }, uTmLN = { value: marka ? 1 : 0 };
  m.userData.termoMarka = marka;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uTmL, uTmLK, uTmLN });
    // 1.6.3: mankiet termo kończy się równo (TERMO_KONIEC); wcześniej z-fighting z postrzępionym brzegiem siatki dłoni = „zęby”;
    // od t 0,17 termo 1,5 mm grubsze — przykrywa początek dłoni bez migotania
    vert(sh, "vBzP", `\nif (abs(position.x) > 0.2) { transformed = bzNadgarstek(transformed); vBzP = transformed; float rr, aa; float tt = bzRamie(position, rr, aa); transformed += objectNormal * 0.0015 * smoothstep(0.15, 0.17, tt); }`);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${GLSL_RAMIE}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzP; uniform sampler2D uTmL; uniform vec3 uTmLK; uniform float uTmLN;\n${GLSL_RAMIE}`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
{
  float rr, aa; float tt = bzRamie(vBzP, rr, aa); float d = tt - bzBrzeg(aa);
  diffuseColor.rgb *= 0.93; // gęsta, matowa dzianina: o ton ciemniej niż poliester koszulki
  // równy brzeg mankietu: szew nadgarstka domknięty w shaderze wierzchołków (bzNadgarstek) — dalej dłoń / rękawica
  diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(-0.001, 0.004, d)); // cień kontaktowy pod brzegiem rękawa: wąski (4 mm), miękki, przyciemnia kolor termo — nie czerń
  float s = abs(atan(sin(aa - 3.1416), cos(aa - 3.1416))) * rr; // płaski szew (flatlock) na spodzie ramienia
  diffuseColor.rgb *= 1.0 - 0.2 * (1.0 - smoothstep(0.0008, 0.0014, s)) + 0.07 * smoothstep(0.0014, 0.0018, s) * (1.0 - smoothstep(0.0024, 0.0028, s));
  float mk = smoothstep(0.17, 0.173, tt); // mankiet ściągaczowy przy nadgarstku (2,4 cm): prążki co 2,5 mm, szew na górze, zawinięty brzeg
  diffuseColor.rgb *= 1.0 - mk * (0.05 + 0.07 * (0.5 + 0.5 * sin(aa * rr * 2513.0))) - 0.18 * smoothstep(0.167, 0.17, tt) * (1.0 - mk);
  diffuseColor.rgb *= mix(1.0, 0.8, smoothstep(${TERMO_KONIEC} - 0.0015, ${TERMO_KONIEC}, tt));
  if (uTmLN > 0.5) { // 2.1.11: logo producenta na grzbiecie przedramienia nad mankietem
    float da = atan(sin(aa + 1.049), cos(aa + 1.049)); vec2 uvT = vec2(0.5 + sign(vBzP.x) * da * rr / ${LOGO_BIELIZNY.termo.rozmiar}, (tt - ${LOGO_BIELIZNY.termo.od}) / ${LOGO_BIELIZNY.termo.rozmiar});
    diffuseColor.rgb = mix(diffuseColor.rgb, uTmLK, texture2D(uTmL, vec2(uvT.x, 1.0 - uvT.y)).a * step(0.0, uvT.x) * step(uvT.x, 1.0) * step(0.0, uvT.y) * step(uvT.y, 1.0));
  }
}`);
  };
  m.customProgramCacheKey = () => `termoRamie5${lekka ? "L" : ""}`;
  return m;
}

/** SPODENKI: lamówka na dole nogawki, nitka, zawinięcie, lekkie odstawanie nogawki od uda. */
export function hakSpodenek(m: THREE.Material, lamowka: THREE.Color) {
  if (m.userData.bzSpod) { (m.userData.bzSpod as U<THREE.Color>).value.copy(lamowka); return; }
  const uL = { value: lamowka.clone() }; m.userData.bzSpod = uL;
  lancuch(m, "bzSpod1", (sh) => {
    sh.uniforms.uBzLS = uL;
    vert(sh, "vBzS", `\nif (position.y < ${(BRZEG_SPODENEK + 0.056).toFixed(3)} && length(objectNormal.xz) > 0.05) transformed += vec3(normalize(objectNormal.xz), 0.0).xzy * ${ODSTEP_NOGAWKI} * (1.0 - smoothstep(bzBrzegNog(position), bzBrzegNog(position) + 0.05, position.y));`); // 1.6.6: 12,5 mm od SKOŚNEGO brzegu, zwęża się w 5 cm, tylko w poziomie (normalne zawiniętego brzegu patrzą w dół — przesunięcie po normalnej obniżało brzeg o kilka mm i chowało lajkry)
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${GLSL_BRZEG_NOG}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vBzS; uniform vec3 uBzLS;")
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
{ float d = vBzS.y - ${BRZEG_SPODENEK};
  if (d < 0.02 && gl_FrontFacing) {
    diffuseColor.rgb = mix(diffuseColor.rgb, uBzLS, 1.0 - smoothstep(0.0075, 0.0088, d));
    diffuseColor.rgb *= 1.0 - 0.25 * smoothstep(0.0088, 0.0096, d) * (1.0 - smoothstep(0.0102, 0.0112, d));
    diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(0.0, 0.0016, d));
  }
  if (!gl_FrontFacing) diffuseColor.rgb *= 0.35; }`);
  });
}

/** Fragment GLSL lajkr (kolor, cień pod nogawką, ściągacz) — wspólny dla siatki „Lajkry” i skóry uda. `y` — wysokość. */
const GLSL_LAJKRY = (y: string, x: string, z: string) => `
  bzR = 0.34; // lycra: gładka, z połyskiem (spodenki 0,75)
  diffuseColor.rgb = uLajk * 0.93; // lycra o odcień głębsza od tkaniny spodenek i z połyskiem — widać drugą warstwę także przy tym samym kolorze
  { float dB = ${y} - bzBrzegNog(vec3(${x}, ${y}, ${z})); // 1.6.6: nad brzegiem nogawki — cień w szparze narasta w głąb; pod brzegiem (długie) — wąski cień kontaktowy
    diffuseColor.rgb *= dB > 0.0 ? 1.0 - 0.4 * smoothstep(0.003, 0.014, dB) : (bzC < 0.5 ? 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.005, -dB)) : 0.86 * mix(0.6, 1.0, smoothstep(0.0, 0.0012, -dB))); } // krótkie: pod nogawką wąski cień szpary, niżej pas lajkr o odcień głębszy od spodenek (czytelny także przy tym samym kolorze)
  float sci = 1.0 - smoothstep(bzC + 0.014, bzC + 0.016, ${y}); // elastyczny ściągacz 1,5 cm: prążki pionowe, szew u góry
  float kat = atan(${z} - 0.035, abs(${x}) - 0.135);
  diffuseColor.rgb *= 1.0 - sci * (0.06 + 0.06 * (0.5 + 0.5 * sin(kat * 190.0))) - 0.2 * smoothstep(bzC + 0.0145, bzC + 0.016, ${y}) * (1.0 - smoothstep(bzC + 0.0165, bzC + 0.0185, ${y}));
  diffuseColor.rgb *= bzC < 0.5 ? mix(0.85, 1.0, smoothstep(bzC, bzC + 0.0008, ${y})) : 1.0 + 0.08 * (1.0 - smoothstep(bzC, bzC + 0.002, ${y})); // zawinięty dolny brzeg; krótkie — jaśniejszy szew na krawędzi przy nogawce
`;

/** 2.2.0 UBIÓR (plaża): suchy piasek przyklejony do skóry nóg — gęsto na stopach i palcach, plamami na goleni, więcej na kolanach (upadki);
 *  szum w przestrzeni modelu (nie pływa w ruchu), bez tekstur. Ilość rośnie z minutą meczu (mecz3d/ubiorPostaci). MODEL (wygląd z transmisji). */
const GLSL_PIASEK = `
float pzH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float pzSzum(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pzH(i), pzH(i + vec3(1, 0, 0)), f.x), mix(pzH(i + vec3(0, 1, 0)), pzH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(pzH(i + vec3(0, 0, 1)), pzH(i + vec3(1, 0, 1)), f.x), mix(pzH(i + vec3(0, 1, 1)), pzH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float piasekNaSkorze(vec3 p, float ile) {
  float stopa = 1.0 - smoothstep(0.05, 0.13, p.y), kolano = exp(-pow((p.y - 0.53) / 0.06, 2.0)) * smoothstep(-0.02, 0.05, p.z);
  float gest = ile * (0.18 + 0.75 * stopa + 0.5 * kolano + 0.2 * (1.0 - smoothstep(0.1, 0.4, p.y)));
  float plama = 0.65 * pzSzum(p * 38.0) + 0.35 * pzSzum(p * 120.0), ziarno = pzSzum(p * 520.0);
  return clamp(smoothstep(1.0 - gest, 1.25 - gest, plama + 0.35 * ziarno) * (0.55 + 0.45 * ziarno), 0.0, 0.9);
}
`;

/** Uniformy bielizny w materiale skóry (siatka „Skora”: uda, szyja). Te same nazwy co dawne lajkryWSkorze (ubior3d). */
export type UniformyBielizny = { uLajk: U<THREE.Color>; uCut: U<number>; /** 2.1.11: logo marki lajkr */ uLjL: U<THREE.Texture>; uLjLK: U<THREE.Color>; uLjLN: U<number>; uGetK: U<THREE.Color>; uGetOd: U<number>; uGetDo: U<number>; /** 2.1.27 (G135 cz. 5): 1 — skóra pod getrem z powierzchni nogi ukryta (zamiast malowania) */ uGetUkryj: U<number>; uTermo: U<THREE.Color>; uTermoTyp: U<number>; /** 2.2.0: piasek plaży na nogach 0..1 */ uPiasek: U<number>; /** 2.2.0: elastyczne opaski stóp na plaży — rgb kolor, w: 0 brak, 1 śródstopie, 2 śródstopie i kostka */ uOpStop: U<THREE.Vector4> };
/** Shader bielizny na skórze: lajkry (od nogawki do cięcia), getry nad kolano, termo przy szyi (okrągły dekolt / golf). Łańcuch
 *  onBeforeCompile (skóra jednolita, twarz zostają), jeden program dla wszystkich postaci. */
export function bieliznaWSkorze(mat: THREE.Material): UniformyBielizny {
  const ud = mat.userData as { lajkryU?: UniformyBielizny };
  if (ud.lajkryU) return ud.lajkryU;
  const U: UniformyBielizny = { uLajk: { value: new THREE.Color() }, uCut: { value: -1 }, uLjL: { value: teksturaLogo(undefined) }, uLjLK: { value: new THREE.Color() }, uLjLN: { value: 0 }, uGetK: { value: new THREE.Color() }, uGetOd: { value: 9 }, uGetDo: { value: 9 }, uGetUkryj: { value: 0 }, uTermo: { value: new THREE.Color() }, uTermoTyp: { value: 0 }, uPiasek: { value: 0 }, uOpStop: { value: new THREE.Vector4(1, 1, 1, 0) } };
  lancuch(mat, "bielizna4", (sh) => {
    Object.assign(sh.uniforms, U);
    // golf: kołnierz odsunięty od szyi o 3 mm (grubość dzianiny), przy górnym brzegu wraca do skóry — bez przenikania przez brodę
    vert(sh, "vBzK", `\nif (uTermoTyp > 1.5 && position.y > 1.57 && abs(position.x) < 0.12 && bzRSzyi(position) < BZ_R_GOLFU) { float gt = bzGoraTermo(position, uTermoTyp); transformed += objectNormal * 0.003 * smoothstep(1.57, 1.6, position.y) * (1.0 - smoothstep(gt - 0.008, gt, position.y)); }`);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform float uTermoTyp;\n${GLSL_SZYJA}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vBzK;\nuniform vec3 uLajk; uniform float uCut; uniform sampler2D uLjL; uniform vec3 uLjLK; uniform float uLjLN; uniform vec3 uGetK; uniform float uGetOd; uniform float uGetDo; uniform float uGetUkryj; uniform vec3 uTermo; uniform float uTermoTyp; uniform float uPiasek; uniform vec4 uOpStop;\n${GLSL_SZYJA}${GLSL_BRZEG_NOG}${GLSL_PIASEK}`)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
float bzR = -1.0;
float bzC = bzCiecie(uCut, vBzK);
if (uCut > -0.5 && vBzK.y < 0.8 && vBzK.y > bzC) {${GLSL_LAJKRY("vBzK.y", "vBzK.x", "vBzK.z")}
  if (uLjLN > 0.5 && vBzK.x > 0.0 && bzC < 0.5) { // 2.1.11: logo producenta na lewym udzie, pod brzegiem nogawki (tylko długie lajkry)
    float hB = bzBrzegNog(vBzK) - ${LOGO_BIELIZNY.lajkry.podBrzegiem}; float katL = atan(vBzK.z - 0.035, vBzK.x - 0.135);
    vec2 uvL = vec2(0.5 + katL * 0.075 / ${LOGO_BIELIZNY.lajkry.rozmiar}, (vBzK.y - (hB - ${LOGO_BIELIZNY.lajkry.rozmiar})) / ${LOGO_BIELIZNY.lajkry.rozmiar});
    diffuseColor.rgb = mix(diffuseColor.rgb, uLjLK, texture2D(uLjL, vec2(uvL.x, 1.0 - uvL.y)).a * step(0.0, uvL.x) * step(uvL.x, 1.0) * step(0.0, uvL.y) * step(uvL.y, 1.0));
  }
}
float bzG = 0.0, bzOp = 0.0;
if (uOpStop.w > 0.5 && vBzK.y < 0.16 && abs(vBzK.x) < 0.4) { // Beach Soccer Laws 2024/25, Law 4: „elastic foot bindings are permitted provided that they do not fully cover the heels or toes”
  float osZ = vBzK.z + 0.25 * (vBzK.y - 0.04), op = smoothstep(0.062, 0.0635, osZ) * (1.0 - smoothstep(0.1185, 0.12, osZ)) * step(vBzK.y, 0.105);
  if (uOpStop.w > 1.5) op = max(op, smoothstep(0.1, 0.1015, vBzK.y) * (1.0 - smoothstep(0.1385, 0.14, vBzK.y)));
  float sp = 0.5 + 0.5 * sin((vBzK.y > 0.1 ? vBzK.y : osZ) * 1250.0); bzOp = op; if (op > 0.0) { bzR = mix(bzR, 0.9, op); diffuseColor.rgb = mix(diffuseColor.rgb, uOpStop.rgb * (0.86 + 0.1 * sp), op); } }
if (uPiasek > 0.0 && vBzK.y < 0.72 && abs(vBzK.x) < 0.4) { float pk = piasekNaSkorze(vBzK, uPiasek * (1.0 - 0.45 * bzOp)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.385, 0.245) * (0.8 + 0.4 * pzSzum(vBzK * 900.0)), pk); bzR = mix(bzR < 0.0 ? 0.6 : bzR, 0.95, pk); }
if (uGetUkryj > 0.5 && vBzK.y > uGetOd && vBzK.y < uGetDo && abs(vBzK.x) < 0.3) discard; // G135 cz. 5: skóra pod getrem jednym kawałkiem — ukryta
if (uGetUkryj < 0.5 && vBzK.y > uGetOd && vBzK.y < uGetDo) { bzG = 1.0; bzR = 0.86; diffuseColor.rgb = uGetK * 0.86 * (1.0 - 0.16 * smoothstep(uGetDo - 0.017, uGetDo - 0.015, vBzK.y)); } // 2.1.11: ściągacz getra (1,5 cm) przy górnej krawędzi; 2.1.27 (G135): matowa dzianina, odcień jak siatka getra
if (uTermoTyp > 0.5 && abs(vBzK.x) < 0.2 && vBzK.y > 1.3) {
  float gt = bzGoraTermo(vBzK, uTermoTyp);
  float rs = bzRSzyi(vBzK);
  // termo okrywa cały tułów i barki: skóra widoczna nad koszulką na mięśniu czworobocznym (poza szyją) też jest termo
  if ((vBzK.y < gt && (vBzK.y < 1.6 || rs < BZ_R_GOLFU)) || (abs(vBzK.x) > 0.06 && rs > 0.072 && vBzK.y < 1.632)) {
    bzR = 0.94; diffuseColor.rgb = uTermo * 0.93;
    if (uTermoTyp > 1.5) { // golf: pionowy ściągacz, zawinięty górny brzeg 1,2 cm, cień przy kołnierzu koszulki
      float kat = atan(vBzK.x, vBzK.z - 0.025);
      diffuseColor.rgb *= 1.0 - 0.07 * (0.5 + 0.5 * sin(kat * 120.0));
      diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(gt - 0.013, gt - 0.011, vBzK.y) * (1.0 - smoothstep(gt - 0.010, gt - 0.007, vBzK.y));
      diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(gt, gt - 0.0025, vBzK.y));
      diffuseColor.rgb *= mix(0.6, 1.0, smoothstep(1.585, 1.605, vBzK.y + 0.03 * smoothstep(0.07, -0.03, vBzK.z)));
    } else diffuseColor.rgb *= 1.0 - 0.18 * smoothstep(gt - 0.007, gt - 0.005, vBzK.y) * (1.0 - smoothstep(gt - 0.004, gt - 0.002, vBzK.y)); // szew ściągacza dekoltu
  }
}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (bzR >= 0.0) roughnessFactor = bzR;")
      // 2.1.27 [postac] (G135): dzianina getra na skórze („nad kolano”) — zamiast porów i guzków skóry pionowy prążek dzianiny
      // (ok. 3 mm, wypukłość z pochodnych ekranu) na gładkiej normalnej siatki. Po normal_fragment_maps i mikrostrukturze skóry.
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
if (bzG > 0.5) {
  vec3 bzN = normalize(vNormal);
  #ifdef DOUBLE_SIDED
  bzN *= faceDirection;
  #endif
  float bzF = atan(vBzK.z - 0.01, abs(vBzK.x) - 0.1) * 110.0, bzH = 0.00025 * sin(bzF) * (1.0 - smoothstep(0.35, 0.9, fwidth(bzF))); // bez mory w oddaleniu
  vec3 bzDx = dFdx(-vViewPosition), bzDy = dFdy(-vViewPosition), bzR1 = cross(bzDy, bzN), bzR2 = cross(bzN, bzDx);
  float bzDet = dot(bzDx, bzR1); vec3 bzGr = sign(bzDet) * (dFdx(bzH) * bzR1 + dFdy(bzH) * bzR2);
  normal = normalize(abs(bzDet) * bzN - bzGr);
}`);
  });
  ud.lajkryU = U; return U;
}

/** Ustawienia bielizny postaci zapisane przez stworzModel (g.userData.bielizna) — nakładane na skórę po twarzy (stworzPostac). */
export interface BieliznaPostaci { lajkry?: string; /** 2.1.11: marka lajkr (logo na udzie) */ lajkryMarka?: string; ciecie: number; termo?: string; termoTyp: number; /** 1.19 C: rękawiczki/rękawice bez termo — szew nadgarstka też domknięty (skóra przedramienia nie wchodzi „zębami” w mankiet) */ rekawice?: boolean }
/** 1.6.3: domknięcie szwu nadgarstka na skórze (siatki „Dlonie”/„Przedramie” w kolorze skóry) — przy termo i rękawicach. */
export function domknijNadgarstek(mat: THREE.Material) {
  if (mat.userData.nadgarstek || mat.userData.termo || mat.userData.rekawice) return; mat.userData.nadgarstek = true;
  lancuch(mat, "nadg1", (sh) => {
    // 2.1.2: materiał rękawa (hakKoszulki) ma już funkcje ramienia — drugi raz = „function already has a body” i shader się nie kompiluje
    const ma = sh.vertexShader.includes("float bzRamie(");
    sh.vertexShader = sh.vertexShader.replace("#include <common>", ma ? "#include <common>" : `#include <common>\n${GLSL_RAMIE}`).replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed = bzNadgarstek(transformed);");
  });
}
/** Po nałożeniu twarzy i jednolitej skóry: lajkry (krótkie) i termo przy szyi na materiale siatki „Skora”. */
export function nalozBieliznePostaci(korzen: THREE.Object3D) {
  // 1.6.6: pas uda pod nogawką (siatka „Lajkry”) w TYM SAMYM materiale co skóra po twarzy (twarzModelu klonuje materiał „Skora”):
  // bez szwu koloru skóry na udzie, a lajkry maluje na nim shader bielizny (cięcie krótkich — skośny brzeg nogawki, długich — kostka)
  let matSkory: THREE.Material | undefined;
  korzen.traverse((o) => { const sm = o as THREE.Mesh; if (!matSkory && sm.isMesh && sm.userData.czesc === "Skora") matSkory = sm.material as THREE.Material; });
  if (matSkory) korzen.traverse((o) => { const sm = o as THREE.Mesh; if (sm.isMesh && sm.userData.czesc === "Lajkry") sm.material = matSkory!; });
  const b = korzen.userData.bielizna as BieliznaPostaci | undefined; if (!b || (!b.lajkry && !b.termo && !b.rekawice)) return;
  korzen.traverse((o) => {
    const sm = o as THREE.Mesh;
    if (sm.isMesh && (b.termo || b.rekawice) && (sm.userData.czesc === "Dlonie" || sm.userData.czesc === "Przedramie")) domknijNadgarstek(sm.material as THREE.Material);
    if (!sm.isMesh || sm.userData.czesc !== "Skora") return;
    if (!b.lajkry && !b.termo) return;
    const U = bieliznaWSkorze(sm.material as THREE.Material);
    if (b.lajkry) { U.uLajk.value.set(b.lajkry); U.uCut.value = b.ciecie; U.uLjLN.value = b.lajkryMarka ? 1 : 0; if (b.lajkryMarka) { U.uLjL.value = teksturaLogo(b.lajkryMarka); U.uLjLK.value.copy(kontrastLogo(b.lajkry)); } }
    if (b.termo) { U.uTermo.value.set(b.termo); U.uTermoTyp.value = b.termoTyp; }
  });
}
