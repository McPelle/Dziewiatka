// TWARZ ŻYWA — dopracowanie twarzy modeli 3D (mecz, ławka, sędziowie, trenerzy; też rozmowy i zdjęcie drużyny):
//  • LOD z wielkości głowy na ekranie: plan ogólny bez mimiki i bez morfów tożsamości (tańszy shader wierzchołków, zero pracy
//    procesora), plan średni z wzmocnioną mimiką, zbliżenie z pełnym detalem skóry (zmarszczki wiekowe i mimiczne, piegi,
//    pieprzyki, blizna — te same co na portrecie), potem, rumieńcem i bladością;
//  • oczy: mruganie z tempem osoby (rzadziej w skupieniu, częściej w zmęczeniu, z mrugnięciem przy sakkadzie), ruch gałek
//    za piłką (sakkady + śledzenie), w zbliżeniu lekki skręt głowy, gdy piłka ucieka z pola widzenia;
//  • emocje meczowe (emocjeMeczu.ts) rzutowane na 12 morfów modelu i na farbę skóry (mrużenie, lwia zmarszczka, kurze łapki);
//  • zadyszka: usta otwarte w rytmie oddechu z wysiłku i zmęczenia (rig.wysilek / rig.zmeczenie / rig.oddechF);
//  • E5: przebieg emocji w czasie (przebiegEmocji.ts) — gol, krzyk, pudło (frustracja), rozpacz, ból: narastanie, szczyt,
//    wygaszenie, mikroruchy; składowe spoza portretu (ból, wydech, nozdrza, szyja) na morfach postaci 4K (warstwaZywa).
// Bez nowych atrybutów wierzchołków (iOS: limit 16) — tylko uniformy i gałęzie shadera zależne od uniformu „detal”.
// Podpięcie: twarzModelu.ustawTwarz (hak: uniformy + GLSL_ZYWA + klatka), zawodnik3d.stworzPostac (polaczRig),
// Mecz3D (ustawCelWzroku — piłka; zbliżenia kamery TV: zblizeniaTwarzy.ts).
import { DOMKNIECIE, domkniecieUst } from "./ksztaltTwarzy4k";
import * as THREE from "three";
import type { ParametryTwarzy } from "../twarzParametry";
import { morfyMimiki } from "../twarzParametry";
import type { Rig } from "../pilkarzModel";
import {
  EMOCJE_MECZU, MORFY_MIMIKI_MODELU, krokMrugania, krokWzroku, nowyMruganie, nowyWzrok, oddechUst, pikseleGlowy, poziomLod, przesuniecieTeczowki, rzutMimiki,
  skoraWysilku, wzmocnienieLod, ZAKRES_OKA, type EmocjaZywa, type LodTwarzy, type MimikaSkory,
} from "./emocjeMeczu";
import { minaPrzebiegu, nowyPrzebieg, PRZEBIEGI, warstwaZywa } from "./przebiegEmocji";

export { EMOCJE_MECZU, type EmocjaZywa, type LodTwarzy } from "./emocjeMeczu";

/** GLSL wstawiany do shadera twarzy (twarzModelu: przed twarzKolor; korzysta z szumT i vTw). */
export const GLSL_ZYWA = /* glsl */ `
uniform vec4 uZOko;   // otwarcie oka L, P (1 — zwykłe), przesunięcie tęczówki x, y [m, układ głowy portretu]
uniform vec4 uZMim;   // mimika na skórze: czoło, lwia zmarszczka, kurze łapki, bruzdy nosowo-wargowe
uniform vec4 uZSkora; // detal (0/1 — zbliżenie), rumieniec, pot, bladość
uniform vec4 uZStarz; // wiek (generator starzenia): czoło, kurze łapki, bruzdy, lwia zmarszczka
uniform vec4 uZDet;   // piegi, ziarno, rumieniec stały, mrużenie (dolna powieka w górę)
uniform vec4 uZPiep0, uZPiep1, uZPiep2, uZPiep3; // pieprzyki (osobne uniformy — indeksowanie tablic uniformów zawodzi w części sterowników)
uniform vec4 uZBlizna;
uniform vec4 uZUsta;  // otwarcie ust (e_szczeka po mowie i oddechu), odsłonięcie zębów (uśmiech, uniesione wargi), -, -
float zOtw(float x){ return max(x > 0.0 ? uZOko.x : uZOko.y, 0.0); }
vec2 zWzrok(float x){ return vec2(uZOko.z * sign(x), uZOko.w); }
// wnętrze ust: pas styku warg (w spoczynku 5 mm) rozciągany przy otwarciu — ciemny jak jama ustna, nie różowa „warga-język”
float zUsta(vec3 p, float ax){ return uZUsta.x <= 0.02 ? 0.0 : 
#ifdef SKORA_4K
  smoothstep(0.35, -0.05, vTwN.z) * // tylko strona wewnętrzna: czerwień górnej wargi zostaje różowa (wnętrze ust 4K ma własny kolor: usta4k)
#endif
  smoothstep(0.0022, 0.001, abs(p.y + 0.0712) - (p.y < -0.0712 ? 0.0006 : 0.0)) * smoothstep(0.024, 0.016, ax) * step(0.008, p.z) * smoothstep(0.04, 0.3, uZUsta.x); }
float zDolna(){ return 1.0 - uZDet.w * 0.45; }
float zPiegi(vec3 q) { vec3 i = floor(q), f = fract(q) - 0.5, h = fract(sin(vec3(dot(i, vec3(127.1, 311.7, 74.7)), dot(i, vec3(269.5, 183.3, 246.1)), dot(i, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float r = mix(0.2, 0.46, h.x * h.x); return (1.0 - smoothstep(r * 0.5, r, length(f - (h - 0.5) * 0.4))) * step(0.24, h.z) * (0.55 + 0.45 * h.y); }
float zPieprz(vec4 m, vec2 q){ return m.w > 0.0 ? 1.0 - smoothstep(m.w * 0.4, m.w, length(q - m.xy)) : 0.0; }
vec3 zywaPodklad(vec3 alb, vec3 p, float ax){
  float tw = smoothstep(-0.04, 0.0, p.z);
  float pol = exp(-pow(length(vec2(ax - 0.04, p.y + 0.03)) / 0.024, 2.0)) * tw;
  float nos = exp(-pow(length(vec2(ax, p.y + 0.035)) / 0.014, 2.0)) * tw;
  float czol = smoothstep(-0.01, 0.05, p.y) * smoothstep(0.065, 0.03, ax) * tw;
  // rumieniec (stały z portretu + wysiłek/złość) i bladość (ból) — także w planie średnim (widać z daleka)
  alb *= mix(vec3(1.0), vec3(1.17, 0.86, 0.84), clamp((pol + nos * 0.25) * (uZDet.z * 0.5 + uZSkora.y) + czol * uZSkora.y * 0.4, 0.0, 1.0));
  alb = mix(alb, vec3(dot(alb, vec3(0.3, 0.55, 0.15))) * vec3(0.97, 1.0, 1.03) * 1.05, uZSkora.w * 0.5 * tw);
  if (uZSkora.x < 0.5) return alb;
  // ——— zbliżenie: zmarszczki (wiek + mimika), piegi, pieprzyki, blizna — wzory jak w portrecie 3D (twarz3d.ts, FS_SKORA) ———
  float q = p.y + 0.004; // górna część twarzy modelu leży ~4 mm niżej niż na głowie portretowej (oko, brwi)
  // czoło: miękkie fałdy (bez twardych krawędzi), wygaszane ku brwiom, skroniom i linii włosów; siła z wieku i z uniesienia brwi
  float czolo = smoothstep(0.026, 0.046, q) * smoothstep(0.082, 0.056, q) * smoothstep(0.058, 0.02, ax) * tw;
  float fz = (q + szumT(p * 60.0) * 0.004) * 6.2832 / 0.0085;
  float linieCz = pow(abs(sin(fz)), 3.0) * (0.6 + 0.4 * szumT(p * vec3(90.0, 30.0, 90.0))), grzbiet = pow(abs(cos(fz)), 4.0);
  float kurze = smoothstep(0.016, 0.0, abs(length(vec2(ax - 0.05, q)) - 0.009)) * pow(abs(sin(atan(q, ax - 0.05) * 7.0 + szumT(p * 200.0))), 4.0) * smoothstep(0.044, 0.05, ax) * tw;
  vec2 b0 = vec2(0.018, -0.038), b1 = vec2(0.033, -0.078); vec2 pa = vec2(ax, p.y) - b0, ba = b1 - b0; float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  float bruzda = smoothstep(0.0045, 0.0, length(pa - ba * hh)) * tw;
  float lwia = smoothstep(0.0045, 0.0, abs(ax - 0.0045 - 0.0015 * sin(p.y * 300.0))) * smoothstep(0.006, 0.014, q) * smoothstep(0.038, 0.024, q) * tw;
  float aCz = clamp(uZStarz.x * 0.7 + uZMim.x * 0.8, 0.0, 1.1), aKu = clamp(uZStarz.y * 0.9 + uZMim.z, 0.0, 1.3);
  float aBr = clamp(0.12 + uZStarz.z * 0.85 + uZMim.w * 0.8, 0.0, 1.4), aLw = clamp(uZStarz.w * 0.8 + uZMim.y, 0.0, 1.3);
#ifndef SKORA_4K
  alb *= 1.0 - (czolo * (linieCz * 0.075 - grzbiet * 0.02) * aCz + kurze * 0.24 * aKu + bruzda * 0.22 * aBr + lwia * 0.2 * aLw);
#endif
  float piegiR = smoothstep(0.0, 0.05, p.z + 0.02) * (exp(-pow(length(vec2(ax - 0.027, p.y + 0.024)) / 0.041, 2.0)) + 0.26);
  float pg = (zPiegi(p * 300.0 + uZDet.y * 50.0) + 0.75 * zPiegi(p * 470.0 + 17.3 + uZDet.y * 31.0)) * (0.5 + 0.8 * szumT(p * 60.0 + 5.0)) * piegiR * sqrt(uZDet.x); // okrągłe plamki 1–3 mm o różnej sile, gęściej na nosie i policzkach (dawniej 0,5–1 mm i 10% ciemniejsze — na postaci nie było ich widać)
  alb *= mix(vec3(1.0), vec3(0.66, 0.47, 0.35), min(1.0, pg) * 0.86);
  alb *= mix(vec3(1.0), vec3(0.4, 0.28, 0.22), (zPieprz(uZPiep0, p.xy) + zPieprz(uZPiep1, p.xy) + zPieprz(uZPiep2, p.xy) + zPieprz(uZPiep3, p.xy)) * 0.85 * tw);
  if (uZBlizna.w > 0.0) { vec2 qb = p.xy - uZBlizna.xy; float a = uZBlizna.z; vec2 r = vec2(cos(a) * qb.x + sin(a) * qb.y, -sin(a) * qb.x + cos(a) * qb.y);
    float bl = smoothstep(0.0011, 0.0003, abs(r.y)) * smoothstep(uZBlizna.w, uZBlizna.w * 0.7, abs(r.x)) * tw; alb = mix(alb, alb * vec3(1.25, 1.05, 1.02), bl * 0.8); }
  return alb;
}
// G50: wilgotny brzeg dolnej powieki (menisk łzowy) postaci 4K — pas skóry stykający się z gałką (pozycja spoczynkowa: ≤ ~1 mm od
// powierzchni gałki, poniżej jej środka), więc idzie z powieką przy mruganiu i mrużeniu. Tylko zbliżenie. Lustro TSL: portyPostaci.
float zMenisk(vec3 p){
  if (uZSkora.x < 0.5) return 0.0;
  float ax = abs(p.x); vec3 q = vec3(ax, p.y, p.z) - vec3(0.0284, -0.00315, 0.0064);
  return smoothstep(0.0124, 0.0111, length(q)) * smoothstep(-0.0048, -0.0066, p.y) * smoothstep(0.0115, 0.0065, abs(ax - 0.0268)) * step(0.0, q.z);
}
// pot: połysk czoła, nosa i policzków (mniejsza szorstkość) — tylko materiały PBR
float zPolysk(float r){
  vec3 p = vTw; float ax = abs(p.x);
  if (uZSkora.z <= 0.01 || p.y < -0.13 || p.y > 0.11 || ax > 0.09 || p.z < -0.03) return r;
  float tw = smoothstep(-0.03, 0.0, p.z);
  float strefa = (smoothstep(-0.005, 0.045, p.y) * smoothstep(0.065, 0.035, ax) + exp(-pow(length(vec2(ax, p.y + 0.03)) / 0.012, 2.0)) + 0.35) * tw;
  float kropl = uZSkora.x > 0.5 ? smoothstep(0.55, 0.85, szumT(p * 260.0)) : 0.5;
  return mix(r, r * 0.35, clamp(uZSkora.z * strefa * (0.6 + 0.5 * kropl), 0.0, 0.85)) * (1.0 - 0.3 * smoothstep(0.45, 1.0, uZSkora.z) * tw); // po 60. minucie cała twarz lekko mokra, czoło i nos najmocniej
}
`;

/** Uniformy twarzy żywej (wspólne dla skóry i czapki włosów jednej osoby — te same obiekty { value }). */
export interface UniformyZywe {
  uZOko: { value: THREE.Vector4 }; uZMim: { value: THREE.Vector4 }; uZSkora: { value: THREE.Vector4 }; uZStarz: { value: THREE.Vector4 };
  uZDet: { value: THREE.Vector4 }; uZUsta: { value: THREE.Vector4 }; uZPiep0: { value: THREE.Vector4 }; uZPiep1: { value: THREE.Vector4 }; uZPiep2: { value: THREE.Vector4 }; uZPiep3: { value: THREE.Vector4 }; uZBlizna: { value: THREE.Vector4 };
  /** G50: kąty wzroku [rad] (x yaw, y pitch) — obrót prawdziwych gałek postaci 4K (galkiOczne.ts); z, w wolne */ uZWzrok: { value: THREE.Vector4 };
}

/** Losowanie jak w portrecie 3D (twarz3d.losowyZ) — pieprzyki w tych samych miejscach co na portrecie. */
function losowyZ(z: number) { let a = Math.floor(z * 1e6) >>> 0; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; }

/** Uniformy osoby: stałe (wiek, piegi, pieprzyki, blizna — z parametrów portretu) i zmienne (oczy, mimika, skóra). */
export function uniformyZywe(p: ParametryTwarzy): UniformyZywe {
  const a = p.starzenie, z = p.zmarszczki;
  const piep = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)); // w = 0 — brak pieprzyka (Vector4 domyślnie ma w = 1!)
  const R = losowyZ(p.ziarno);
  for (let i = 0; i < Math.min(4, p.pieprzyki); i++) { const x = (R() * 2 - 1) * 0.06, y = -0.1 + R() * 0.17; R; piep[i].set(x, y, 0, 0.0012 + R() * 0.0012); }
  const bl = p.blizna;
  return {
    uZOko: { value: new THREE.Vector4(1, 1, 0, 0) }, uZMim: { value: new THREE.Vector4() }, uZSkora: { value: new THREE.Vector4(1, 0, 0, 0) },
    uZStarz: { value: new THREE.Vector4(a?.czolo ?? z * 0.7, a?.kurze ?? z * 0.6, a?.bruzdy ?? z * 0.7, a?.lwia ?? z * 0.4) },
    uZDet: { value: new THREE.Vector4(p.piegi, p.ziarno, p.rumieniec, 0) }, uZUsta: { value: new THREE.Vector4(0, 0, 0, 0) }, uZPiep0: { value: piep[0] }, uZPiep1: { value: piep[1] }, uZPiep2: { value: piep[2] }, uZPiep3: { value: piep[3] },
    uZWzrok: { value: new THREE.Vector4() },
    uZBlizna: { value: new THREE.Vector4(...((bl === 1 ? [0.036, 0.02, 1.2, 0.008] : bl === 2 ? [-0.045, -0.04, 0.5, 0.01] : bl === 4 ? [0.008, -0.11, 0.2, 0.007] : [0, 0, 0, 0]) as [number, number, number, number])) },
  };
}

/** Doklejka do onBeforeCompile materiału twarzy: połysk potu w szorstkości (tylko MeshStandardMaterial). */
export function doklejPolysk(fragmentShader: string): string {
  return fragmentShader.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n  roughnessFactor = zPolysk(roughnessFactor);");
}

// ——— cel wzroku sceny (piłka) ———
const celeWzroku = new WeakMap<THREE.Object3D, THREE.Object3D | THREE.Vector3>();
/** Cel spojrzeń wszystkich postaci sceny (mecz: piłka). null — każdy patrzy przed siebie i się rozgląda. */
export function ustawCelWzroku(scena: THREE.Object3D, cel: THREE.Object3D | THREE.Vector3 | null) { if (cel) celeWzroku.set(scena, cel); else celeWzroku.delete(scena); }

/** Statystyka LOD (studio: ile twarzy na którym poziomie w ostatniej klatce) i licznik czasu pracy klatek twarzy. */
export const statTwarzy = { lod: [0, 0, 0] as [number, number, number], ms: 0, klatki: 0, ramka: -1 };
if (typeof window !== "undefined") (window as unknown as { __twarze?: typeof statTwarzy }).__twarze = statTwarzy; // studio: scripts/twarze-mecz/mecz.mjs

const _M = new THREE.Matrix4(), _Mi = new THREE.Matrix4(), _v = new THREE.Vector3(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, "YXZ");
/** Morfy, które zostają w planie ogólnym (sylwetka głowy: objętość włosów, tusza, kształt czaszki). */
const MORFY_DALEKO = ["lysy", "tusza", "glowa_szer", "glowa_dl", "kobieta"];
/** E5: morfy mimiki postaci 4K spoza 12 morfów dawnego modelu (generuj.py: morfy_mimiki) — zerowane w planie ogólnym; warstwa 4K
 *  zapisywana co klatkę także zerem (ustaw() zmienia tylko podane wagi). */
const MORFY_4K = ["e_mruzL", "e_mruzP", "e_nosZmarszcz", "e_policzkiUn", "e_wargaGora", "e_brodaUn", "e_warDolDol", "e_brwiZewL", "e_brwiZewP", "e_ustaSciag", "e_ustaDziob", "e_nozdrza", "e_szyjaNap"];
const MORFY_WARSTWY = ["e_ustaSciag", "e_ustaDziob", "e_nozdrza", "e_szyjaNap"] as const;
const POLA_WARSTWY = ["bol", "wydech", "krzyk", "radosc", "zdziwienie"] as const;

export interface OpcjeZywej {
  p: ParametryTwarzy;
  /** siatka skóry (głowa) — położenie i kość głowy do wzroku */ skora: THREE.Mesh;
  /** wagi morfów tożsamości (ustawiane przy powrocie z planu ogólnego) */ baza: Record<string, number>;
  /** ustawia wagi morfów na wszystkich siatkach twarzy */ ustaw: (w: Record<string, number>) => void;
  uni: UniformyZywe;
  /** układ głowy portretu → geometria modelu: x_model = x_portret / S + T */ S: number; T: THREE.Vector3;
  /** zmiana poziomu szczegółu (twarzModelu: gęstsze karty włosów w zbliżeniu) */
  naLod?: (l: LodTwarzy, poprz: LodTwarzy) => void;
  /** pot na rękach i nogach tej osoby (skoraJednolita.StanSkory.pot) */ potCiala?: { value: number };
}

export interface TwarzZywa {
  lod: LodTwarzy;
  /** Mina (EMOCJE_MECZU albo obiekt). Ustawienie emocji z polem `przebieg` uruchamia jej przebieg w czasie od t = 0. */
  emocja: EmocjaZywa;
  rig?: Rig;
  /** E5: krok przebiegu emocji (twarzModelu.krok, przed mimiką) — mina w tej chwili albo null (stała mina). */
  krokPrzebiegu(dt: number): EmocjaZywa | null;
  /** Poziom szczegółu w tej klatce (przy zmianie przestawia morfy: plan ogólny bez mimiki i morfów tożsamości). */
  sprawdzLod(r: THREE.WebGLRenderer, cam: THREE.Camera): LodTwarzy;
  /** Klatka (poziom ≥ 1): `w` — wagi mimiki (morfyMimiki + mowa) do zmiany w miejscu; ustawia uniformy oczu i skóry. */
  klatka(w: Record<string, number>, dt: number, r: THREE.WebGLRenderer, scena: THREE.Object3D): void;
  /** Wymusza poziom szczegółu (studio, zdjęcia; null — automatycznie). */
  wymusLod(l: LodTwarzy | null): void;
  /** Ustawia bieżące spojrzenie (studio): kąty [rad] względem twarzy albo null. */
  wymusWzrok(k: { yaw: number; pitch: number } | null): void;
  mrugnij(): void;
  /** Zdjęcie (awatar, arkusz): bez mrugania — oczy otwarte w chwili zdjęcia. */
  nieruchoma?: boolean;
}

/** Sterownik twarzy żywej jednej osoby. */
/** Uśmiech w kąciku ust spokojnej twarzy: `dna` — ile daje mimika osoby, `as` — różnica stron. Dawne 0,1 dla każdego unosiło kąciki wszystkim o 1 mm i prawie cała drużyna miała ten sam półuśmiech; z DNA zostaje ślad. */
export const kacikSpoczynku = (dna: number, as: number): number => Math.max(0, dna * 0.35 + 0.02 + as);
/** Różnica stron ust w spoczynku (z ziarna osoby). */
export const asymetriaUst = (ziarno: number): number => (((ziarno * 13.1) % 1) - 0.5) * 0.06;
export function twarzZywa(o: OpcjeZywej): TwarzZywa {
  const { p, uni } = o;
  const sm = o.skora as THREE.SkinnedMesh;
  const glowa = sm.isSkinnedMesh ? sm.skeleton.bones.find((b) => b.name === "head") ?? null : null;
  const ik = glowa ? sm.skeleton.bones.indexOf(glowa) : -1;
  const okoG = new THREE.Vector3(0, -0.0032, 0.02).divideScalar(o.S).add(o.T); // środek między oczami w geometrii modelu
  const mrug = nowyMruganie(p.ziarno), wz = nowyWzrok(p.ziarno);
  const mim: MimikaSkory = { czolo: 0, lwia: 0, kurze: 0, bruzdy: 0, mruz: 0, szer: 0 };
  const daleko: Record<string, number> = {}; for (const k of Object.keys(o.baza)) daleko[k] = MORFY_DALEKO.includes(k) ? o.baza[k] : 0;
  for (const k of MORFY_MIMIKI_MODELU) daleko[k] = 0;
  for (const k of MORFY_4K) daleko[k] = 0;
  const g4k = !!o.skora.geometry.userData.postac4k; // postać 4K: zęby, język i pełne morfy mimiki
  // E5: przebieg emocji (czas od zdarzenia; po przerwie w klatkach — np. plan ogólny bez mimiki — czas z zegara) i wygładzone
  // składowe warstwy 4K (stała mina bez przebiegu nie przeskakuje)
  const prz = nowyPrzebieg(p.ziarno); let emo: EmocjaZywa = {}, t0 = 0, ostP = 0;
  const wS = { bol: 0, wydech: 0, krzyk: 0, radosc: 0, zdziwienie: 0 }, eW: EmocjaZywa = {};
  let pierwszy = true, lod: LodTwarzy = 1 /* pierwsza klatka mierzy poziom; 1 — bez gęstych włosów na starcie */, wymus: LodTwarzy | null = null, wzrokW: { yaw: number; pitch: number } | null = null, nr = 0;
  let domkUst: [number, number, number] | null = null; /* domknięcie ust tej osoby (rysy warg) — liczone raz */
  let otw = 1, glowaYaw = 0, glowaPitch = 0, glowaWpis: { q: THREE.Quaternion; baza: THREE.Quaternion } | null | undefined;
  const ciemna = Math.max(0, Math.min(1, (0.55 - (p.skora[0] * 0.3 + p.skora[1] * 0.55 + p.skora[2] * 0.15)) / 0.3));
  const ziel: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 }; let dalWzroku = 0; // odległość do punktu, na który patrzy (zbieżność oczu — galkiOczne)
  // G50: miękka mina spoczynkowa postaci 4K. Model w zerze mimiki ma lekko opuszczone
  // kąciki i zwarte wargi, a DNA osoby dokłada „zaciętość” (neutralUsta < 0, neutralBrwi > 0) — razem mina jak z kamienia. Gdy osoba
  // jest spokojna: rozluźnienie (kąciki w poziomie, wargi lekko rozchylone, brwi odpuszczone — charakter z DNA zostaje, słabszy o ~45%),
  // oddech spoczynkowy w wargach i nozdrzach i powolny dryf brwi (twarz nigdy nie stoi). Wygasza się przy każdej emocji.
  // Deterministycznie z ziarna osoby (faza i tempo), bez Math.random.
  const fazaS = (p.ziarno * 7.31) % 1, tempoS = 0.22 + ((p.ziarno * 3.77) % 1) * 0.1, asymS = asymetriaUst(p.ziarno);
  let tS = fazaS * 40, spokS = 1;
  /** uśmiech tej osoby w spoczynku (DNA i rozluźnienie z minaSpoczynkowa): dla niego liczy się domknięcie warg */ const minaSp = (() => { const m = morfyMimiki(p.mimika, {}); return { e_usmL: kacikSpoczynku(m.e_usmL ?? 0, asymS), e_usmP: kacikSpoczynku(m.e_usmP ?? 0, -asymS) }; })(), usmSp = Math.max(minaSp.e_usmL, minaSp.e_usmP);
  const minaSpoczynkowa = (w: Record<string, number>, e: EmocjaZywa, dt: number) => {
    tS += dt;
    const sila = (e.radosc ?? 0) * 1.5 + (e.zlosc ?? 0) + (e.smutek ?? 0) + (e.krzyk ?? 0) + (e.bol ?? 0) + (e.zdziwienie ?? 0) + (e.skupienie ?? 0) * 0.6 + (e.zmeczenie ?? 0) * 0.5;
    spokS += (Math.max(0, 1 - sila * 1.6) - spokS) * (1 - Math.exp(-dt * 3));
    const k = spokS; if (k < 0.01) return;
    const odd = 0.5 + 0.5 * Math.sin(tS * Math.PI * 2 * tempoS), dryf = Math.sin(tS * 0.53 + fazaS * 6.3) * 0.5 + Math.sin(tS * 0.21 + 1.7) * 0.5;
    const g = (n: string) => w[n] ?? 0;
    w.e_smutek = g("e_smutek") * (1 - 0.55 * k);
    w.e_zacisk = g("e_zacisk") * (1 - 0.45 * k); for (const n of ["e_brwiDL", "e_brwiDP"]) w[n] = g(n) * (1 - 0.7 * k); // brwi spokojnej twarzy bez gniewu (portrety: opadają na zewnątrz o 10°, u nas było 5°)
    w.e_usmL = g("e_usmL") * (1 - k) + kacikSpoczynku(g("e_usmL"), asymS) * k; w.e_usmP = g("e_usmP") * (1 - k) + kacikSpoczynku(g("e_usmP"), -asymS) * k; // spokojna twarz jest neutralna, uśmiech wraca z emocją
    w.e_szczeka = g("e_szczeka") + (g4k ? 0.003 + 0.006 * odd : 0.035 + 0.02 * odd) * k; // w spoczynku oddech nosem, wargi zamknięte (szczęka modelu 4K opuszcza wargę o 30 mm na jednostkę: dawne 0,045 rozchylało usta każdemu o 1,4 mm)
    w.e_nozdrza = g("e_nozdrza") + 0.08 * odd * k;
    w.e_mruzL = g("e_mruzL") + 0.07 * k; w.e_mruzP = g("e_mruzP") + 0.07 * k; // miękkie spojrzenie: dolna powieka odrobinę w górę (bez „wytrzeszczu”)
    w.e_brwiWew = g("e_brwiWew") + Math.max(0, dryf) * 0.06 * k; w.e_brwiZewL = g("e_brwiZewL") + Math.max(0, -dryf) * 0.05 * k; w.e_brwiZewP = g("e_brwiZewP") + Math.max(0, -dryf) * 0.04 * k;
  };
  const api: TwarzZywa = {
    lod,
    get emocja() { return emo; },
    set emocja(e: EmocjaZywa) {
      if (e === emo) return; emo = e;
      prz.klucze = (e.przebieg && PRZEBIEGI[e.przebieg]) || null; prz.t = 0; t0 = ostP = performance.now();
    },
    krokPrzebiegu(dt) {
      if (!prz.klucze) return null;
      const t = performance.now();
      prz.t = t - ostP > 300 ? (t - t0) / 1000 : prz.t + dt; ostP = t;
      return minaPrzebiegu(prz);
    },
    wymusLod(l) { wymus = l; },
    wymusWzrok(k) { wzrokW = k; },
    mrugnij() { if (mrug.faza < 0) mrug.faza = 0; },
    sprawdzLod(r, cam) {
      nr++;
      // poziom szczegółu z wielkości głowy na ekranie (co 4. klatkę; głowa z macierzy kości — bez przeliczeń)
      if (nr % 4 === 1 || wymus != null) {
        let l: LodTwarzy;
        if (wymus != null) l = wymus;
        else {
          const m = (glowa ?? sm).matrixWorld.elements; _v.set(m[12], m[13], m[14]);
          const odl = _v.distanceTo(cam.position);
          const fov = (cam as THREE.PerspectiveCamera).isPerspectiveCamera ? (cam as THREE.PerspectiveCamera).fov / Math.max(0.01, (cam as THREE.PerspectiveCamera).zoom) : 30;
          l = poziomLod(pikseleGlowy(odl, fov, r.domElement.height || 800), lod);
        }
        if (pierwszy) { pierwszy = false; if (l === lod) o.naLod?.(l, 0); } // osoba od pierwszej klatki na planie średnim: włosy startowały (i zostawały) w gęstości planu dalekiego — szerokie kępki jak liście
        if (l !== lod) {
          if (l === 0) { o.ustaw(daleko); uni.uZSkora.value.x = 0; }
          else if (lod === 0) o.ustaw(o.baza);
          const poprz = lod; lod = l; api.lod = l; o.naLod?.(l, poprz);
        }
      }
      const f = r.info.render.frame; if (statTwarzy.ramka !== f) { statTwarzy.ramka = f; statTwarzy.lod[0] = statTwarzy.lod[1] = statTwarzy.lod[2] = 0; }
      statTwarzy.lod[lod]++;
      return lod;
    },
    klatka(w, dt, _r, scena) {
      const t0 = performance.now();
      const e = prz.klucze ? prz.wynik : emo, rig = api.rig;
      // E5: warstwa 4K (ból, wydech, krzyk: powieki, nos, warga, nozdrza, szyja) z wygładzonych składowych miny
      const aW = 1 - Math.exp(-dt * 9);
      for (const k of POLA_WARSTWY) { wS[k] += ((e[k] ?? 0) - wS[k]) * aW; eW[k] = wS[k]; }
      for (const k of MORFY_WARSTWY) w[k] = w[k] ?? 0;
      warstwaZywa(w, eW);
      if (g4k && lod >= 1) minaSpoczynkowa(w, e, dt);
      // rzut mimiki na morfy modelu i skórę (mrużenie, nos, policzki); w planie średnim wzmocniona
      rzutMimiki(w, wzmocnienieLod(lod), mim, g4k);
      const bol = wS.bol, zm = e.zmeczenie ?? 0;
      // zadyszka: usta w rytmie oddechu (wysiłek z biegu, zmęczenie z kondycji i minuty)
      const wys = rig?.wysilek ?? 0, zmR = Math.max(rig?.zmeczenie ?? 0, rig?.zmeczenieTwarzy ?? 0);
      const odd = oddechUst(wys, Math.max(zmR, zm * 0.7), rig?.oddechF ?? 0); if (odd > 0) w.e_szczeka = Math.min(1, Math.max(w.e_szczeka ?? 0, odd + (w.e_szczeka ?? 0) * 0.5));
      // wzrok za piłką (gałki), w zbliżeniu też głowa; w planie średnim co drugą klatkę
      let cel: { yaw: number; pitch: number } | null = wzrokW; if (wzrokW) dalWzroku = 0;
      const celS = !wzrokW && !e.bezPilki ? celeWzroku.get(scena) : undefined;
      if (celS && glowa && ik >= 0 && (lod === 2 || nr % 2 === 0)) {
        _M.multiplyMatrices(sm.matrixWorld, sm.bindMatrixInverse).multiply(glowa.matrixWorld).multiply(sm.skeleton.boneInverses[ik]).multiply(sm.bindMatrix);
        _Mi.copy(_M).invert();
        if ((celS as THREE.Object3D).isObject3D) (celS as THREE.Object3D).getWorldPosition(_c); else _c.copy(celS as THREE.Vector3);
        _c.applyMatrix4(_Mi).sub(okoG);
        dalWzroku = _c.length(); ziel.yaw = Math.atan2(_c.x, _c.z); ziel.pitch = Math.atan2(_c.y, Math.hypot(_c.x, _c.z));
        // piłka za plecami — patrzy przed siebie (nie wykręca oczu)
        cel = Math.abs(ziel.yaw) < 1.6 ? ziel : null;
      } else if (celS && lod === 1) cel = { yaw: wz.celYaw, pitch: wz.celPitch };
      if ((rig?.wSkan ?? 0) > 0.3) cel = null; // 2.1.20 (pkt 37): spojrzenie przez ramię — oczy idą z głową (nie zostają na piłce)
      const skok = krokWzroku(wz, dt, cel, e);
      // głowa dogania wzrok w zbliżeniu (lekko, tylko gdy cel poza wygodnym zakresem oka)
      if (lod === 2 && rig) {
        const yH = cel ? Math.max(-0.45, Math.min(0.45, (cel.yaw - Math.sign(cel.yaw) * ZAKRES_OKA.yaw * 0.6) * 0.6)) * (Math.abs(cel.yaw) > ZAKRES_OKA.yaw * 0.6 ? 1 : 0) : 0;
        const pH = -(e.wzrokDol ?? 0) * 0.3 + (cel ? Math.max(-0.25, Math.min(0.2, (cel.pitch - Math.sign(cel.pitch) * ZAKRES_OKA.pitch * 0.6) * 0.5)) * (Math.abs(cel.pitch) > ZAKRES_OKA.pitch * 0.6 ? 1 : 0) : 0);
        const a = 1 - Math.exp(-dt * 4); glowaYaw += (yH - glowaYaw) * a; glowaPitch += (pH - glowaPitch) * a;
        if (glowaWpis === undefined) { const wp = rig.postawa.find(([k]) => k.name === "head"); glowaWpis = wp ? { q: wp[1], baza: wp[1].clone() } : null; }
        if (glowaWpis) { _e.set(-glowaPitch, glowaYaw, 0); glowaWpis.q.copy(glowaWpis.baza).multiply(_q.setFromEuler(_e)); }
      } else if (glowaWpis && (Math.abs(glowaYaw) > 1e-3 || Math.abs(glowaPitch) > 1e-3)) {
        glowaYaw *= 0.9; glowaPitch *= 0.9; _e.set(-glowaPitch, glowaYaw, 0); glowaWpis.q.copy(glowaWpis.baza).multiply(_q.setFromEuler(_e));
      }
      // mruganie (tempo osoby; skupienie rzadziej, zmęczenie i złość częściej; z dużą sakkadą)
      const zamk = api.nieruchoma ? 0 : krokMrugania(mrug, dt, p.mimika.mruganie, { wpatrzenie: e.wpatrzenie, zmeczenie: Math.max(zm, zmR), zlosc: e.zlosc }, skok);
      // powieki malowanego oka: mrużenie, ciężkie powieki, zaciśnięte przy bólu, szeroko w zdziwieniu
      const otwCel = Math.max(0.05, 1 - mim.mruz * 0.42 - Math.max(zm, zmR * 0.6) * 0.22 - bol * 0.85 + mim.szer * 0.38);
      otw += (otwCel - otw) * (1 - Math.exp(-dt * 10));
      const o2 = otw * (1 - zamk);
      const [tx, ty] = przesuniecieTeczowki(wz.yaw, wz.pitch);
      uni.uZOko.value.set(o2, o2, tx, ty);
      uni.uZWzrok.value.set(wz.yaw, wz.pitch, cel ? dalWzroku : 0, 0); // G50: gałki 4K obracają się za wzrokiem (sakkady, mikrosakkady, śledzenie)
      // G50: powieka górna idzie za gałką (wzrok w dół — powieka opada, w górę — unosi się), jak u żywego oka
      // grafika 4K: zmrużone oko (uśmiech, krzyk) nie domyka się od patrzenia w dół — źrenica zostaje widoczna
      const luzP = Math.max(0, 0.46 - Math.max(w.e_mruzL ?? 0, w.e_mruzP ?? 0) * 0.8 - (w.e_policzkiUn ?? 0) * 0.12), pd = g4k ? Math.min(luzP, Math.max(0, -wz.pitch) * 0.9) : 0, pg = g4k ? Math.max(0, wz.pitch) * 0.8 : 0;
      w.e_mrugL = Math.max(w.e_mrugL ?? 0, zamk * 0.9, bol * 0.5) + pd * (1 - zamk); w.e_mrugP = Math.max(w.e_mrugP ?? 0, zamk * 0.9, bol * 0.5) + pd * (1 - zamk);
      if (pg > 0) w.e_szerOczy = Math.min(1, (w.e_szerOczy ?? 0) + pg);
      // skóra: mimika, rumieniec, pot, bladość; detal tylko w zbliżeniu
      const sk = skoraWysilku(e, wys, zmR, ciemna); sk.bladosc *= 1 - ciemna * 0.75; // ciemna karnacja nie „szarzeje”
      uni.uZMim.value.set(mim.czolo, Math.max(mim.lwia, bol * 0.7), Math.max(mim.kurze, bol * 0.8), mim.bruzdy);
      uni.uZSkora.value.set(lod === 2 ? 1 : 0, sk.rumieniec, sk.pot, sk.bladosc); if (o.potCiala) o.potCiala.value = sk.pot;
      uni.uZDet.value.w = Math.max(mim.mruz, bol * 0.8);
      // usta: dawny model nie ma zębów ani języka — w zbliżeniu otwarcie umiarkowane (krzyk czytelny, bez „wywalonej” wargi);
      // E5: postać 4K ma zęby i język — krzyk radości po golu z szeroko otwartymi ustami
      if (lod === 2) w.e_szczeka = Math.min(w.e_szczeka ?? 0, g4k ? 0.8 : 0.45);
      // grafika 4K: uśmiech bez krzyku — górna warga odsłania górne zęby, dolna zasłania dolne, szczęka zamknięta (liczone na siatce ust: 5–6 mm górnych, 0 dolnych)
      if (g4k) { const us = Math.max(w.e_usmL ?? 0, w.e_usmP ?? 0), ci = Math.max(0, Math.min(1, (us - Math.max(0.2, usmSp + 0.05)) / 0.3)) /* zęby dopiero przy uśmiechu większym niż spokojna mina tej osoby */ * Math.max(0, Math.min(1, (0.45 - (w.e_szczeka ?? 0)) / 0.2)); if (ci > 0) { w.e_szczeka = (w.e_szczeka ?? 0) * (1 - 0.92 * ci); w.e_warDolDol = (w.e_warDolDol ?? 0) * (1 - ci); w.e_wargaGora = Math.max(w.e_wargaGora ?? 0, 0.57 * us * ci); }
        // mały uśmiech (żart na ławce, cień radości przy prowadzeniu) jest zamkniętymi ustami: kąciki i policzki w górę, a zęby dopiero przy szerszym (JL1: uniesiona warga bez uśmiechu wyglądała jak skrzywienie z bólu)
        const cicho = Math.min(1, wS.radosc / 0.05) * (1 - ci) * Math.max(0, 1 - Math.max(e.zlosc ?? 0, wS.krzyk, wS.bol) / 0.15); if (cicho > 0) { w.e_wargaGora = (w.e_wargaGora ?? 0) * (1 - cicho); w.e_warDolDol = (w.e_warDolDol ?? 0) * (1 - cicho); w.e_szczeka = Math.max(Math.min(odd, w.e_szczeka ?? 0), (w.e_szczeka ?? 0) * (1 - cicho)); } }
      // usta w spoczynku domknięte: na siatce zostawała między wargami szczelina 1–3 mm (pełna dolna warga, rysy) i słońce świeciło na wnętrze wargi jasnym paskiem — wargi schodzą się w trzech strefach (liczone na siatce)
      if (g4k && rig?.gwizdanie) { const gw = rig.gwizdanie; w.e_szczeka = Math.max(w.e_szczeka ?? 0, 0.2 * gw); w.e_ustaDziob = Math.max(w.e_ustaDziob ?? 0, 0.4 * gw); } // gwizdek: wargi rozchylone na grubość ustnika i lekko wysunięte
      if (g4k) { domkUst ??= domkniecieUst(sm, undefined, minaSp); const zam = Math.max(0, 1 - Math.max(0, (w.e_szczeka ?? 0) - 0.012) / 0.05) * Math.max(0, 1 - Math.max(0, Math.max(w.e_usmL ?? 0, w.e_usmP ?? 0) - Math.max(0.25, usmSp + 0.06)) / 0.3) /* lekki uśmiech spoczynkowy nie rozchyla warg */ * Math.max(0, 1 - (w.e_wargaGora ?? 0) / 0.12); DOMKNIECIE.forEach((n, k) => { w[n] = domkUst![k] * zam; }); }
      uni.uZUsta.value.x = w.e_szczeka ?? 0; uni.uZUsta.value.y = Math.max(w.e_usmL ?? 0, w.e_usmP ?? 0) * 0.6 + Math.max(w.e_wargaGora ?? 0, w.e_warDolDol ?? 0) * 0.8; // światło w ustach (usta4k)
      statTwarzy.ms += performance.now() - t0; statTwarzy.klatki++;
    },
  };
  return api;
}

/** Emocja meczowa po nazwie (EMOCJE_MECZU) albo obiekt (zgodność z EMOCJE z twarzModelu). */
export const emocjaMeczu = (n: string): EmocjaZywa | undefined => EMOCJE_MECZU[n];
