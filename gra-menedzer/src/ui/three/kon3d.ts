// Łatka 2.1.20 — KOŃ SŁUŻBOWY POLICJI KONNEJ: model z Blendera (headless), w całości własna geometria — bez modeli zewnętrznych.
// Źródło: scripts/kon3d/ (rzezba.py — anatomia jako pole odległości: mięśnie szyi, piersi, łopatki, zadu i ud, stawy nóg
// z kopytami, łeb z ganaszami, chrapami i uszami → JEDNA gładka siatka; kon.py — siatka gry, mapy 4096 normalnych (rzeźba +
// włos) i AO, szkielet z wagami, grzywa, grzywka i ogon z pasm, oczy, rząd: czaprak, siodło, popręg, napierśnik, puśliska
// i strzemiona, ogłowie z odblaskowym naczółkiem, wędzidło, owijki; klipy: stoi, stoiOdciazona, step, glowa, ogon, uszy;
// buduj.sh — gltfpack: tekstury KTX2 (BasisU; normalne UASTC) + kompresja siatek meshopt → public3d/kon2k-*.glb).
// 2.4.0 (KON1): przeniesione z gałęzi 2.1.20; w grze tylko wersja 2048, ustawia je otoczenieMeczu/policjaKonna.ts.
// Gra: maść i odmiany z DNA jeźdźca (maski sierści w kolorach wierzchołków: podpalanie nóg, chrapy, wysokość na nogach,
// odmiany na łbie), ruch w miejscu (oddech, odciążanie tylnej nogi na zmianę, rozglądanie się, uszy, ogon), stęp, wodze do
// rąk jeźdźca liczone na bieżąco, LOD ruchu i detali. Tekstury rzędu (czaprak z napisem POLICJA, owijki) generowane tu
// w 512 / 1024 / 2048. Dopóki model się nie wczyta (pierwsze wejście bez pamięci podręcznej), koń i jeździec są niewidoczni
// — nigdy model zastępczy.
import * as THREE from "three";
import { oddajPlik } from "../mecz2/silnik/obraz/szybkieWczytanie";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import { bezNajwiekszegoPoziomu } from "./sredniPamiec";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone as klonujSzkielet } from "three/examples/jsm/utils/SkeletonUtils.js";
import { posadzOsobe, SIAD_KON } from "./posadzOsobe";
import { KON_2K, BASIS_SCIEZKA } from "./zasoby/konModel";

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

// ——— Tekstury rzędu (512 / 1024 / 2048) ———————————————————————————————————————————————————————————————————————————————————
export type RozdzielczoscKonia = 512 | 1024 | 2048;
export interface TeksturyKonia { czaprak: THREE.Texture; czaprakOdblask: THREE.Texture; skora: THREE.Texture; owijka: THREE.Texture; rozdz: number }
const PAMIEC_TEKSTUR = new Map<number, TeksturyKonia>();

/** Szum wartości okresowy (kafelek bez szwu): siatka gu × gv komórek. */
function szumOkresowy(gu0: number, gv0: number, ziarno: number) {
  const gu = Math.max(1, Math.round(gu0)), gv = Math.max(1, Math.round(gv0)), r = rng(ziarno), w = new Float32Array(gu * gv); for (let i = 0; i < w.length; i++) w[i] = r();
  return (u: number, v: number) => {
    const x = u * gu, y = v * gv, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), a = ((x0 % gu) + gu) % gu, b = ((y0 % gv) + gv) % gv, a1 = (a + 1) % gu, b1 = (b + 1) % gv;
    const p = w[b * gu + a], q = w[b * gu + a1], s = w[b1 * gu + a], t = w[b1 * gu + a1];
    return p + (q - p) * sx + (s - p) * sy + (p - q - s + t) * sx * sy;
  };
}
function plotno(sz: number, wy: number): [HTMLCanvasElement, CanvasRenderingContext2D] { const c = document.createElement("canvas"); c.width = sz; c.height = wy; return [c, c.getContext("2d")!]; }
function tekstura(c: HTMLCanvasElement, srgb: boolean, powtarzaj = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (powtarzaj) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.needsUpdate = true; return t;
}
/** Czaprak (UV modelu: u — od kłębu ku tyłowi, v — od dolnej krawędzi lewego boku przez grzbiet do dolnej krawędzi prawego):
 *  granatowe sukno, taśma odblaskowa żółto-zielona ze srebrnym paskiem wzdłuż krawędzi, napis POLICJA na obu bokach
 *  (każdy czytelny od strony patrzącego). Bez godła i logo. Druga tekstura: maska odblasku (emisja przy świetle reflektorów). */
function teksturaCzapraka(R: number): [THREE.Texture, THREE.Texture] {
  const W = R, H = R, [c, x] = plotno(W, H), [cm, xm] = plotno(W, H), n = szumOkresowy(W / 8, H / 8, 91), im = x.createImageData(W, H), d = im.data, r = rng(93);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const g = 0.9 + 0.12 * (n(i / W, j / H) - 0.5) + (r() - 0.5) * 0.08, o = (j * W + i) * 4;
    d[o] = 19 * g; d[o + 1] = 34 * g; d[o + 2] = 74 * g; d[o + 3] = 255; }
  x.putImageData(im, 0, 0); xm.fillStyle = "#000"; xm.fillRect(0, 0, W, H);
  // v = 0 — dolna krawędź prawego boku (góra płótna), v = 0,5 — grzbiet, v = 1 — dolna krawędź lewego boku (dół płótna);
  // u = 0 — przód. Widoczny pas spod siodła: v < 0,16 i v > 0,84 — tam napis, na krawędziach taśma odblaskowa.
  const pas = H * 0.028, bok = W * 0.03;
  for (const [cx, kol, srebro, napis] of [[x, "#cfe83a", "#c8ccd2", "#d9dde2"], [xm, "#ffffff", "#ffffff", "#ffffff"]] as [CanvasRenderingContext2D, string, string, string][]) {
    cx.fillStyle = kol; cx.fillRect(0, 0, W, pas * 1.6); cx.fillRect(0, H - pas * 1.6, W, pas * 1.6); // dolne krawędzie obu boków
    cx.fillRect(0, 0, bok, H); cx.fillRect(W - bok, 0, bok, H);                                       // przód i tył
    cx.fillStyle = srebro; cx.fillRect(0, pas * 1.75, W, pas * 0.35); cx.fillRect(0, H - pas * 2.1, W, pas * 0.35);
    cx.fillStyle = napis; cx.font = `bold ${Math.round(H * 0.052)}px Arial, Helvetica, sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.save(); cx.translate(W * 0.62, H * 0.098); cx.rotate(Math.PI); cx.fillText("POLICJA", 0, 0); cx.restore(); // prawy bok (czytany z prawej strony konia)
    cx.fillText("POLICJA", W * 0.62, H * 0.902);                                                                       // lewy bok
  }
  x.strokeStyle = "rgba(200,205,215,0.35)"; x.lineWidth = Math.max(1, R / 900); x.setLineDash([R / 120, R / 160]);
  x.strokeRect(bok * 1.5, pas * 2.0, W - bok * 3, H - pas * 4.0);
  return [tekstura(c, true, false), tekstura(cm, true, false)];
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
/** Komplet tekstur rzędu w danej rozdzielczości (jedna kopia na rozdzielczość, wspólna dla wszystkich koni). */
export function teksturyKonia(rozdz: RozdzielczoscKonia = 2048): TeksturyKonia {
  const p = PAMIEC_TEKSTUR.get(rozdz); if (p) return p;
  if (typeof document === "undefined") {
    const d = () => { const t = new THREE.DataTexture(new Uint8Array([210, 210, 210, 255]), 1, 1); t.needsUpdate = true; return t; };
    const t: TeksturyKonia = { czaprak: d(), czaprakOdblask: d(), skora: d(), owijka: d(), rozdz: 1 }; PAMIEC_TEKSTUR.set(rozdz, t); return t; }
  const [czaprak, czaprakOdblask] = teksturaCzapraka(rozdz);
  const t: TeksturyKonia = { czaprak, czaprakOdblask, skora: teksturaSkory(rozdz), owijka: teksturaOwijki(Math.min(rozdz, 1024)), rozdz };
  PAMIEC_TEKSTUR.set(rozdz, t); return t;
}

/** Cechy konia z DNA jeźdźca (maść, odmiany, proporcje, temperament) — bez budowania siatek (testy, opisy). */
export function cechyKonia(dna: number) {
  const r = rng(dna ^ 0x9e3779b9), masc = wybierz(r, MASCI), odmiana = wybierz(r, [["brak", 45], ["gwiazdka", 25], ["strzałka", 18], ["łysina", 12]] as [string, number][]);
  const biale = [0, 1, 2, 3].map(() => r() < 0.22), sk = 0.985 + r() * 0.07, dl = 0.97 + r() * 0.06, sz = 0.96 + r() * 0.08, szy = 0.95 + r() * 0.1, temper = r();
  return { r, masc, odmiana, biale, sk, dl, sz, szy, temper };
}

export interface Kon3D {
  g: THREE.Group;
  /** punkt osadzenia jeźdźca (siedzisko siodła; śledzi kość grzbietu modelu) */
  siodlo: THREE.Object3D;
  /** `v` — prędkość (m/s, stęp > 0,05), `odl` — odległość od kamery (m, po mnożniku jakości): LOD ruchu i detali */
  aktualizuj: (dt: number, v: number, odl?: number) => void;
  /** dosiad po animacji jeźdźca: uda na kłodzie, łydki przy popręgu, miednica na siodle; wodze do rąk */
  dosiad: (korzen?: THREE.Object3D) => void;
  /** maść, odmiana, białe pęciny, wysokość w kłębie (m) */
  opis: { masc: string; odmiana: string; pecinyBiale: number; wysKlebu: number };
  /** true, gdy model z Blendera jest już w scenie (wcześniej koń jest niewidoczny) */
  gotowy: () => boolean;
}

// ——— Wczytanie modelu (raz; pamięć podręczna Cache API jak paczka ruchu — gra bez internetu) —————————————————————————
const WYS_KLEBU_MODELU = 1.645;
let ktx: KTX2Loader | null = null; let gotowyRenderer: () => void = () => undefined; const czekajRenderer = new Promise<void>((ok) => { gotowyRenderer = ok; });
const modele = new Map<string, Promise<GLTF | null>>();
/** Renderer sceny (KTX2: wykrycie formatów GPU). Wywołać raz po utworzeniu renderera meczu. 2.3.0 (pamięć): z renderera zostają tu tylko rozpoznane formaty. Zapamiętany w module trzymał po meczu z policją konną cały zamknięty mecz (ok. 470 MB). */
export function ustawRendererKoni(r: THREE.WebGLRenderer) { ktx ??= new KTX2Loader().detectSupport(r); gotowyRenderer(); }
async function pobierz(plik: string): Promise<ArrayBuffer | null> {
  if (typeof document === "undefined" || typeof fetch === "undefined") return null;
  const url = new URL(plik, document.baseURI).href;
  try {
    if (typeof caches !== "undefined") {
      const c = await caches.open("dz-kon3d"), jest = await c.match(url); if (jest) return await jest.arrayBuffer();
      const r = await fetch(url); if (!r.ok) return null;
      void c.put(url, r.clone()).then(async () => { for (const k of await c.keys()) if (k.url !== url && k.url.includes("kon2k")) await c.delete(k); }).catch(() => undefined);
      return await r.arrayBuffer();
    }
  } catch { /* Cache API niedostępne — zwykłe pobranie */ }
  try { const r = await fetch(url); return r.ok ? await r.arrayBuffer() : null; } catch { return null; }
}
/** Wczytuje model konia. Wynik wspólny dla wszystkich koni sceny. */
export function ladujModelKonia(): Promise<GLTF | null> {
  const plik = KON_2K; const jest = modele.get(plik); if (jest) return jest;
  const p = (async () => {
    await czekajRenderer; const buf = await pobierz(plik); if (!buf || !ktx) { modele.delete(plik); return null; } /* brak pliku teraz — następny mecz spróbuje znowu */
    const l = new GLTFLoader().setKTX2Loader(ktx.setTranscoderPath(new URL(BASIS_SCIEZKA, document.baseURI).href)).setMeshoptDecoder(MeshoptDecoder);
    return await new Promise<GLTF | null>((ok) => l.parse(buf, "", (g) => { oddajPlik(g); bezNajwiekszegoPoziomu(g.scene); ok(g); }, () => ok(null)));
  })();
  modele.set(plik, p); return p;
}

// ——— Materiały ————————————————————————————————————————————————————————————————————————————————————————————————————————————
/** Sierść z DNA (kolor × albedo 4096 z przebiegiem włosa z Blendera): maski w kolorach wierzchołków (R — ciemne nogi i uszy, G — chrapy i oczy, B — wysokość na nogach: kopyto,
 *  białe pęciny, A — odmiany na łbie), maść, jabłka u siwych (szum 3D w przestrzeni modelu), połysk sierści. */
function materialSiersci(zr: THREE.MeshStandardMaterial, c: ReturnType<typeof cechyKonia>, bb: THREE.Box3): THREE.MeshPhysicalMaterial {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.74, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new THREE.Color(c.masc.siersc).lerp(new THREE.Color("#ffffff"), 0.35),
    map: zr.map, normalMap: zr.normalMap, aoMap: zr.aoMap, aoMapIntensity: 1.25, vertexColors: true });
  if (m.normalMap) m.normalScale.set(1, 1);
  const prog = { brak: 9, gwiazdka: 0.86, "strzałka": 0.6, "łysina": 0.33 } as Record<string, number>;
  const biale = c.biale; // [LP, PP, LT, PT] — białe pęciny (do ok. 20 cm)
  const u = {
    uSiersc: { value: new THREE.Color(c.masc.siersc) }, uGrzbiet: { value: new THREE.Color(c.masc.grzbiet) }, uBrzuch: { value: new THREE.Color(c.masc.brzuch) },
    uKonczyny: { value: new THREE.Color(c.masc.konczyny) }, uPysk: { value: new THREE.Color(c.masc.pysk) }, uKopyto: { value: new THREE.Color(c.masc.kopyto) },
    uBialy: { value: new THREE.Color(BIALY) }, uRoz: { value: new THREE.Color(ROZ) }, uOdm: { value: prog[c.odmiana] ?? 9 }, uJablka: { value: c.masc.jablka ? 1 : 0 },
    uBiale: { value: new THREE.Vector4(biale[0] ? 0.36 : 0, biale[1] ? 0.36 : 0, biale[2] ? 0.36 : 0, biale[3] ? 0.36 : 0) },
    uMin: { value: bb.min.clone() }, uMax: { value: bb.max.clone() },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uMin; uniform vec3 uMax; varying vec3 vN01;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvN01 = (position - uMin) / max(uMax - uMin, vec3(1e-5));");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform vec3 uSiersc, uGrzbiet, uBrzuch, uKonczyny, uPysk, uKopyto, uBialy, uRoz; uniform float uOdm, uJablka; uniform vec4 uBiale; varying vec3 vN01;
float hK(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float szK(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hK(i), hK(i + vec3(1,0,0)), f.x), mix(hK(i + vec3(0,1,0)), hK(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hK(i + vec3(0,0,1)), hK(i + vec3(1,0,1)), f.x), mix(hK(i + vec3(0,1,1)), hK(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <color_fragment>", `
vec4 mk = vColor; vec3 q = vN01; // q: 0..1 w obrysie modelu (x — bok, y — wysokość, z — długość)
float wys = q.y;
vec3 c = mix(uBrzuch, uSiersc, smoothstep(0.36, 0.52, wys));        // jaśniejszy spód tułowia
c = mix(c, uGrzbiet, smoothstep(0.62, 0.74, wys) * 0.8);             // ciemniejszy grzbiet i szyja
if (uJablka > 0.5) { float j = szK(q * vec3(14.0, 30.0, 30.0)); c = mix(c * 0.78, c * 1.12, smoothstep(0.35, 0.62, j)); } // jabłka siwego
c = mix(c, uKonczyny, clamp(mk.r, 0.0, 1.0));                       // nogi i krawędzie uszu
c = mix(c, uPysk, clamp(mk.g, 0.0, 1.0) * 0.85);                    // chrapy, okolice oczu
// białe pęciny (noga z położenia: bok × przód/tył) i odmiany na łbie
float lewy = step(0.5, q.x), przod = step(0.5, q.z);
float wB = mix(mix(uBiale.y, uBiale.x, lewy), mix(uBiale.w, uBiale.z, lewy), 1.0 - przod);
float bialy = (1.0 - smoothstep(wB - 0.03, wB + 0.02, mk.b)) * step(0.12, mk.b);
bialy = max(bialy, smoothstep(uOdm - 0.04, uOdm + 0.02, mk.a));
c = mix(c, mix(uBialy, uRoz, clamp(mk.g, 0.0, 1.0) * 0.8), bialy);
// kopyto (róg: ciemny, pod białą pęciną jasny)
float kop = 1.0 - smoothstep(0.12, 0.135, mk.b);
c = mix(c, mix(uKopyto, vec3(0.45, 0.38, 0.3), step(0.01, wB)), kop);
diffuseColor.rgb = c * diffuseColor.rgb; // × albedo 4096 (przebieg włosa, odcień)`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.32, 1.0 - smoothstep(0.12, 0.135, vColor.b)); // kopyto gładsze");
  };
  m.customProgramCacheKey = () => "siersc-konia";
  return m;
}
const MAT: Record<string, THREE.Material> = {};
function materialyRzedu(T: TeksturyKonia) {
  if (MAT.skora) return MAT;
  MAT.skora = new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.38, metalness: 0, map: T.skora, bumpMap: T.skora, bumpScale: 0.6 });
  MAT.czaprak = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, map: T.czaprak, emissiveMap: T.czaprakOdblask, emissive: new THREE.Color("#2e3410") });
  MAT.odblask = new THREE.MeshStandardMaterial({ color: 0xd7f13c, roughness: 0.35, emissive: new THREE.Color("#4c5a0e") });
  MAT.owijka = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, map: T.owijka, emissive: new THREE.Color("#262d08") });
  MAT.metal = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, roughness: 0.22, metalness: 1 });
  MAT.oko = new THREE.MeshPhysicalMaterial({ color: 0x120b07, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03 });
  return MAT;
}

// ——— Wodze: taśma liczona co klatkę (od kółek wędzidła do rąk jeźdźca, z lekkim zwisem) ————————————————————————————————————
class Wodza {
  readonly mesh: THREE.Mesh; private pos: Float32Array; private nor: Float32Array; private static N = 14; private static K = 6;
  constructor(m: THREE.Material) {
    const N = Wodza.N, K = Wodza.K, g = new THREE.BufferGeometry(); this.pos = new Float32Array((N + 1) * K * 3); this.nor = new Float32Array(this.pos.length);
    const idx: number[] = []; for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * K + k, b = i * K + ((k + 1) % K), c = a + K, d = b + K; idx.push(a, c, b, b, c, d); }
    g.setIndex(idx); g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(this.nor, 3));
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.name = "wodze";
  }
  private static t = new THREE.Vector3(); private static n = new THREE.Vector3(); private static b = new THREE.Vector3(); private static p = new THREE.Vector3();
  ustaw(a: THREE.Vector3, b: THREE.Vector3, zwis: number) {
    const { N, K } = Wodza, T = Wodza.t, Nn = Wodza.n, B = Wodza.b, P = Wodza.p, sz = 0.011, gr = 0.0035;
    T.subVectors(b, a).normalize(); Nn.set(0, 1, 0).addScaledVector(T, -T.y).normalize(); B.crossVectors(T, Nn);
    for (let i = 0; i <= N; i++) { const s = i / N; P.lerpVectors(a, b, s); P.y -= Math.sin(s * Math.PI) * zwis;
      for (let k = 0; k < K; k++) { const f = (k / K) * Math.PI * 2, cx = Math.cos(f), cy = Math.sin(f), o = (i * K + k) * 3;
        this.pos[o] = P.x + B.x * cx * sz + Nn.x * cy * gr; this.pos[o + 1] = P.y + B.y * cx * sz + Nn.y * cy * gr; this.pos[o + 2] = P.z + B.z * cx * sz + Nn.z * cy * gr;
        this.nor[o] = B.x * cx + Nn.x * cy; this.nor[o + 1] = B.y * cx + Nn.y * cy; this.nor[o + 2] = B.z * cx + Nn.z * cy; } }
    (this.mesh.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true; (this.mesh.geometry.getAttribute("normal") as THREE.BufferAttribute).needsUpdate = true;
  }
}

// ——— Klipy: grupy kości (każdy klip steruje tylko swoimi kośćmi — warstwy łączą się bez nadpisywania) ————————————————
const KOSCI_GLOWY = /^(szyja[123]|glowa)\./, KOSCI_OGONA = /^ogon\d\./, KOSCI_USZU = /^ucho_[LP]\./;
const KOSCI_PODST = /^(grzbiet|klatka|miednica|korzen|lopatka|ramie|przedramie|nadpecie|pecina|kopyto|udo|podudzie)/;
function przytnij(k: THREE.AnimationClip, wz: RegExp): THREE.AnimationClip { const c = k.clone(); c.tracks = c.tracks.filter((t) => wz.test(t.name)); return c; }

/** Koń służbowy (ok. 1,62–1,74 m w kłębie). `dna` — maść, odmiany, wielkość i charakter ruchu (DNA jeźdźca — ta sama para
 *  na każdym meczu); `rozdzielczosc` — tekstury rzędu (czaprak, skóra, owijki). */
export function zbudujKonia(dna: number, o: { rozdzielczosc?: RozdzielczoscKonia } = {}): Kon3D {
  const c = cechyKonia(dna), rozdz: RozdzielczoscKonia = o.rozdzielczosc ?? 1024;
  const g = new THREE.Group(); g.name = "kon"; g.scale.setScalar(c.sk); g.visible = false;
  const siodlo = new THREE.Object3D(); siodlo.name = "siodlo"; siodlo.position.set(0, 1.66, 0.08); g.add(siodlo);
  let mixer: THREE.AnimationMixer | null = null, akcje: Record<string, THREE.AnimationAction> = {}, pktSiodla: THREE.Object3D | null = null;
  const pktW: THREE.Object3D[] = [], pktWS: THREE.Object3D[] = []; let wodze: Wodza[] = [], gotowy = false;
  let rece: (THREE.Object3D | undefined)[] = [];
  const r = c.r; let tPozy = 4 + r() * 8, odciazona = r() < 0.5, klatka = 0, zbiorDt = 0, tOgon = r() * 10, tUszy = r() * 10;
  const wstaw = (gl: GLTF) => {
    const sc = klonujSzkielet(gl.scene) as THREE.Group; const T = teksturyKonia(rozdz), M = materialyRzedu(T);
    sc.traverse((x) => {
      const m = x as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
      const zr = m.material as THREE.MeshStandardMaterial, n = zr.name;
      if (n === "siersc") { m.geometry.computeBoundingBox(); m.material = materialSiersci(zr, c, m.geometry.boundingBox!); }
      else if (n === "wlos") m.material = new THREE.MeshStandardMaterial({ color: new THREE.Color(c.masc.grzywa), roughness: 0.42, side: THREE.DoubleSide });
      else if (M[n]) m.material = M[n];
    });
    g.add(sc); pktSiodla = sc.getObjectByName("siodlo_pkt") ?? null;
    for (const L of ["_L", "_P"]) { const a = sc.getObjectByName("wodze" + L), b = sc.getObjectByName("wodzeSiodlo" + L); if (a && b) { pktW.push(a); pktWS.push(b); } }
    wodze = pktW.map(() => new Wodza(M.skora)); for (const w of wodze) g.add(w.mesh);
    mixer = new THREE.AnimationMixer(sc);
    const klipy = Object.fromEntries(gl.animations.map((k) => [k.name, k]));
    const dodaj = (n: string, wz: RegExp, waga: number, ts: number) => { const k = klipy[n]; if (!k) return; const a = mixer!.clipAction(przytnij(k, wz)); a.setEffectiveWeight(waga); a.timeScale = ts; a.time = r() * k.duration; a.play(); akcje[n] = a; };
    dodaj("stoi", KOSCI_PODST, odciazona ? 0 : 1, 0.9 + r() * 0.2); dodaj("stoiOdciazona", KOSCI_PODST, odciazona ? 1 : 0, 0.9 + r() * 0.2); dodaj("step", KOSCI_PODST, 0, 1);
    dodaj("glowa", KOSCI_GLOWY, 1, 0.75 + c.temper * 0.5); dodaj("ogon", KOSCI_OGONA, 0, 0.9 + r() * 0.3); dodaj("uszy", KOSCI_USZU, 1, 0.8 + c.temper * 0.5);
    // jeździec przechodzi do punktu siodła modelu
    gotowy = true; g.visible = true;
  };
  if (typeof document !== "undefined") void ladujModelKonia().then((gl) => { if (gl) wstaw(gl); });
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
  const aktualizuj = (dt: number, v: number, odl = 0) => {
    if (!mixer) return;
    klatka++; zbiorDt += dt; const co = odl > 75 ? 4 : odl > 32 ? 2 : 1; if (klatka % co) return; const d = zbiorDt; zbiorDt = 0;
    // zmiana nogi odciążonej co kilka–kilkanaście sekund (przenikanie 1,5 s); stęp przy ruchu
    tPozy -= d; if (tPozy <= 0) { odciazona = !odciazona; tPozy = 6 + r() * 10; }
    const idzie = v > 0.05 ? 1 : 0, w = (n: string) => akcje[n]?.getEffectiveWeight() ?? 0;
    const doW = (n: string, cel: number, sz: number) => { const a = akcje[n]; if (a) a.setEffectiveWeight(w(n) + (cel - w(n)) * Math.min(1, d * sz)); };
    doW("step", idzie, 3); doW("stoi", (1 - idzie) * (odciazona ? 0 : 1), 0.7); doW("stoiOdciazona", (1 - idzie) * (odciazona ? 1 : 0), 0.7);
    if (akcje.step) akcje.step.timeScale = Math.max(0.6, Math.min(1.4, v / 1.4));
    tOgon += d; doW("ogon", Math.max(0, Math.sin(tOgon * 0.35) * 1.6 - 0.4) > 0 ? 1 : 0, 1.5);   // ogon macha okresami (muchy)
    tUszy += d;
    mixer.update(d);
    if (pktSiodla) { pktSiodla.getWorldPosition(v1); g.worldToLocal(v1); siodlo.position.copy(v1); }
    const wid = odl < 75; for (const w_ of wodze) w_.mesh.visible = wid;
  };
  const dosiad = (korzen?: THREE.Object3D) => {
    if (!gotowy) return;
    posadzOsobe(korzen, siodlo, SIAD_KON(siodlo.position.y + 0.09));
    if (korzen && !rece.length) rece = ["hand_l", "hand_r"].map((n) => korzen.getObjectByName(n) ?? undefined);
    wodze.forEach((w_, i) => { if (!w_.mesh.visible) return; pktW[i].getWorldPosition(v1); const h = rece[i] ?? rece[1 - i]; if (h) h.getWorldPosition(v2); else pktWS[i].getWorldPosition(v2);
      g.worldToLocal(v1); g.worldToLocal(v2); w_.ustaw(v1, v2, 0.05); });
  };
  return { g, siodlo, aktualizuj, dosiad, gotowy: () => gotowy,
    opis: { masc: c.masc.nazwa, odmiana: c.odmiana, pecinyBiale: c.biale.filter(Boolean).length, wysKlebu: Math.round(WYS_KLEBU_MODELU * c.sk * 100) / 100 } };
}
