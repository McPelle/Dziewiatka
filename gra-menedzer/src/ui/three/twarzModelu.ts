// Twarz modeli postaci w scenach 3D (PILKARZ_GLB / CYWIL_GLB): te same parametry co portret 3D (twarzParametry.ts, z DNA osoby)
// → morfy głowy (kształt twarzy, wiek, pochodzenie, mimika), karnacja, kolor i siwienie włosów, brwi i zarost malowane w shaderze.
// Mimika w czasie: ustawEmocje (radość po golu, złość przy kartce, zmęczenie…), samoczynne mruganie z tempem osoby.
//
// Użycie (po stworzModel):
//   const t = ustawTwarz(model.g, { dna: z.dna, seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, rola: "zawodnik" });
//   t?.ustawEmocje({ radosc: 1 }, 0.25);   // np. po golu; t?.ustawEmocje({}) — powrót do neutralnej miny osoby
// Aktualizacja (mruganie, płynne przejścia) dzieje się sama w onBeforeRender głowy — nie trzeba nic wołać co klatkę.
import * as THREE from "three";
import { morfyMimiki, parametryTwarzy, uzupelnijOsobe, type EmocjaTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "./twarzParametry";

export type { EmocjaTwarzy, OsobaTwarzy } from "./twarzParametry";

/** Morfy obecne w glb modeli (dodaj_morfy.py). Pozostałe z portretu są pomijane. */
const MORFY_MODELU = ["nos_dl", "nos_szer", "nos_garb", "szczeka", "broda_wysun", "broda_dl", "broda_szer", "kosci_pol", "policzki", "brwi_luk", "czolo_poch", "uszy_odst",
  "usta_szer", "glowa_szer", "glowa_dl", "tusza", "afryka", "azja", "stary", "kobieta"];
const MIMIKA_MODELU = ["e_usmL", "e_usmP", "e_szczeka", "e_brwiDL", "e_brwiDP", "e_brwiWew", "e_smutek", "e_mrugL", "e_mrugP", "e_szerOczy", "e_rozciag", "e_zacisk"];
/** Dopasowanie głowy modelu do układu głowy portretowej: x_portret = (x_model − T) · S (z dodaj_morfy.py). */
const DOPAS_S = 0.8568, DOPAS_T = new THREE.Vector3(0.0005, 1.7764, 0.1336);

export interface TwarzModelu {
  parametry: ParametryTwarzy;
  /** Płynne przejście do emocji (0..1 każda składowa); czas w sekundach. Pusty obiekt = neutralna mina osoby. */
  ustawEmocje(e: EmocjaTwarzy, czas?: number): void;
  /** Jednorazowe mrugnięcie. */
  mrugnij(): void;
  /** Zwolnienie materiałów utworzonych dla twarzy (geometrie są współdzielone — nie są zwalniane). */
  zwolnij(): void;
}

/** Gotowe emocje dla zdarzeń meczowych. */
export const EMOCJE: Record<string, EmocjaTwarzy> = {
  neutralna: {}, gol: { radosc: 1, krzyk: 0.6 }, radosc: { radosc: 0.85 }, kartka: { zlosc: 0.9 }, krzyk: { zlosc: 0.6, krzyk: 1 },
  porazka: { smutek: 0.9, zmeczenie: 0.3 }, zmeczenie: { zmeczenie: 1 }, zdziwienie: { zdziwienie: 1 }, skupienie: { skupienie: 1 }, bol: { zlosc: 0.4, smutek: 0.5, krzyk: 0.4 },
};

const oczyszczone = new WeakSet<THREE.BufferGeometry>();

const GLSL_TWARZ = /* glsl */ `
uniform vec3 uWlosyT; uniform float uSiwT;
uniform vec4 uZarT;  // styl, gęstość, cień po goleniu, -
uniform vec4 uBrwiT; // grubość, łuk, kąt, przerwa
uniform vec3 uOkoT;
varying vec3 vTw;
float h13t(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float szumT(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13t(i), h13t(i + vec3(1,0,0)), f.x), mix(h13t(i + vec3(0,1,0)), h13t(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h13t(i + vec3(0,0,1)), h13t(i + vec3(1,0,1)), f.x), mix(h13t(i + vec3(0,1,1)), h13t(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 twarzKolor(vec3 alb){
  vec3 p = vTw; float ax = abs(p.x);
  if (p.y < -0.2 || p.y > 0.15 || ax > 0.11) return alb;
  vec3 kW = mix(uWlosyT * uWlosyT, vec3(0.3), uSiwT);
  // brwi
  float u = (ax - 0.0075 - uBrwiT.w) / 0.046;
  float yb = 0.0165 + 0.0055 * sin(clamp(u, 0.0, 1.2) * 2.5) * (1.0 + uBrwiT.y) + uBrwiT.z * 0.006 * (u - 0.4);
  float gr = (0.0034 + 0.0026 * uBrwiT.x) * (1.15 - 0.55 * clamp(u, 0.0, 1.0));
  float br = smoothstep(gr * 1.2, gr * 0.3, abs(p.y - yb)) * smoothstep(-0.08, 0.06, u) * smoothstep(1.12, 0.92, u) * step(-0.02, p.z);
  alb = mix(alb, kW * 0.8, br * 0.7);
  // oczy (oczodoły zdecymowanego modelu są zamknięte — oko malowane: białko, tęczówka, źrenica, cień powieki)
  vec2 qo = vec2(ax - 0.0293, p.y + 0.0032);
  float bial = smoothstep(1.0, 0.8, length(qo / vec2(0.0128, 0.0058))) * step(0.0, p.z + 0.01);
  float tecz = smoothstep(0.0062, 0.0052, length(qo));
  float zr = smoothstep(0.0026, 0.0019, length(qo));
  vec3 oko = mix(vec3(0.62, 0.58, 0.54), uOkoT * uOkoT * 0.8, tecz); oko = mix(oko, vec3(0.02), zr);
  oko *= 1.0 - smoothstep(-0.001, 0.0055, qo.y) * 0.5;
  float linia = smoothstep(0.0, 0.0012, abs(length(qo / vec2(0.0128, 0.0058)) - 1.0)); alb *= mix(0.55, 1.0, linia * 0.5 + 0.5 * (1.0 - step(0.0, qo.y))); // linia rzęs nad okiem
  alb = mix(alb, oko, bial);
  // zarost
  float zs = uZarT.x;
  float gora = -0.058 + 0.038 * smoothstep(0.03, 0.068, ax) - p.y;
  float region = smoothstep(-0.003, 0.012, min(min(gora, p.y + 0.135), p.z + 0.068));
  float usta = length(vec2(ax / 0.028, (p.y + 0.071) / 0.0095));
  region *= smoothstep(1.0, 1.3, usta);
  float wasy = smoothstep(0.034, 0.022, ax + (szumT(p * 300.0) - 0.5) * 0.006) * smoothstep(-0.067, -0.061, p.y) * smoothstep(-0.045, -0.053, p.y);
  float brodka = smoothstep(0.031, 0.016, ax + (szumT(p * 300.0) - 0.5) * 0.008) * smoothstep(-0.072, -0.085, p.y) * step(-0.14, p.y);
  float z = zs < 0.5 ? 0.0 : zs < 3.5 ? region : zs < 4.5 ? max(brodka, wasy) : zs < 5.5 ? max(region * 0.45, wasy) : wasy;
  float g = zs < 1.5 ? 0.3 : zs < 2.5 ? 0.75 : 0.95;
  float n = mix(0.6, 1.0, szumT(p * 420.0));
  alb *= mix(vec3(1.0), vec3(0.9, 0.91, 0.93), region * uZarT.z * 0.5);
  vec3 kz = mix(alb * vec3(0.62, 0.64, 0.68), kW, smoothstep(0.35, 0.9, g)) * n;
  return mix(alb, kz, z * mix(0.55, 0.95, smoothstep(0.5, 0.9, g)));
}
`;

function przygotujMaterial(m: THREE.Material, p: ParametryTwarzy): THREE.Material {
  const mat = m.clone() as THREE.MeshStandardMaterial;
  const uni = {
    uWlosyT: { value: new THREE.Color(p.wlosy[0], p.wlosy[1], p.wlosy[2]) }, uSiwT: { value: p.siwizna },
    uZarT: { value: new THREE.Vector4(p.zarost, p.zarostDl, p.zarostCien, 0) }, uBrwiT: { value: new THREE.Vector4(p.brwiGrub, p.brwiLuk, p.brwiKat, p.brwiPrzerwa) },
    uTwS: { value: DOPAS_S }, uOkoT: { value: new THREE.Color(p.oczy[0], p.oczy[1], p.oczy[2]) }, uTwT: { value: DOPAS_T.clone() },
  };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = "uniform float uTwS; uniform vec3 uTwT; varying vec3 vTw;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vTw = (position - uTwT) * uTwS;");
    sh.fragmentShader = GLSL_TWARZ + sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb = twarzKolor(diffuseColor.rgb);");
  };
  mat.customProgramCacheKey = () => "twarzModelu1";
  mat.userData.twarz = uni;
  return mat;
}

/**
 * Ustawia twarz modelu (obiekt z stworzModel: model.g albo rig.korzen) według osoby.
 * Zwraca uchwyt do mimiki albo null, gdy model nie ma morfów twarzy.
 */
export function ustawTwarz(obiekt: THREE.Object3D | { g: THREE.Object3D } | { korzen: THREE.Object3D }, osoba: OsobaTwarzy, emocja?: EmocjaTwarzy): TwarzModelu | null {
  const root: THREE.Object3D = (obiekt as { g?: THREE.Object3D }).g ?? (obiekt as { korzen?: THREE.Object3D }).korzen ?? (obiekt as THREE.Object3D);
  const p = parametryTwarzy({ ...uzupelnijOsobe(osoba), nastroj: 0 }); // ta sama osoba co na portrecie (imię, wiek, kraj z rejestru portretów)
  const glowy: THREE.Mesh[] = [];
  const nowe: THREE.Material[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.morphTargetDictionary) return;
    if (m.morphTargetDictionary.nos_dl == null) return;
    const geo = m.geometry;
    const nazwa = (m.material as THREE.Material).name;
    // siatki bez danych twarzy (koszulka, buty…): zerowe morfy usuwamy raz (geometria wspólna dla klonów) — tańszy shader
    const ma = geo.morphAttributes.position;
    if (ma && !oczyszczone.has(geo)) {
      oczyszczone.add(geo);
      const pusta = ma.every((a) => { const arr = a.array as Float32Array; for (let i = 0; i < arr.length; i += 7) if (arr[i] !== 0) return false; return true; });
      if (pusta) { geo.morphAttributes = {}; }
    }
    if (!geo.morphAttributes.position) { m.morphTargetInfluences = undefined; m.morphTargetDictionary = undefined; return; }
    glowy.push(m);
    void nazwa;
  });
  if (!glowy.length) return null;
  // kolory: skóra (materiał „Skora” — jeden na postać) i włosy
  // materiał skóry ma teksturę MakeHuman (twarz ≈ BAZA_TWARZY) — kolor materiału jest MNOŻNIKIEM tekstury, nie kolorem skóry
  // (wcześniej kolor skóry × tekstura = skóra ciemna i pomarańczowo-czerwona, inna niż na portrecie)
  const skoraKol = mnoznikSkory(p);
  const wl = kolorWlosow3D(p);
  const lysy = lysyModel(p);
  // część rozpoznawana po userData.czesc (pilkarzModel.ts — materiały są tam podmieniane, nazwy z glb giną)
  const czesc = (m: THREE.Mesh) => (m.userData.czesc as string | undefined) ?? (m.material as THREE.Material).name;
  let matSkory: THREE.Material | null = null;
  const skoraM = glowy.find((m) => czesc(m) === "Skora") ?? glowy.find((m) => czesc(m) !== "Wlosy");
  if (skoraM) {
    const mm = skoraM.material as THREE.MeshStandardMaterial;
    if (!mm.userData.twarz) { if ("color" in mm) mm.color.copy(skoraKol); /* dłonie/przedramiona tej postaci */ const nm = przygotujMaterial(mm, p) as THREE.MeshStandardMaterial; nm.color.copy(skoraKol); nowe.push(nm); skoraM.material = nm; matSkory = nm; }
    else { mm.color.copy(skoraKol); matSkory = mm; }
  }
  // pozostałe części w materiale skóry (dłonie, przedramiona, nogi przy opuszczonych getrach) — ta sama karnacja
  root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m === skoraM) return; const c = czesc(m); if (c === "Dlonie" || c === "Przedramie") { const mm = m.material as THREE.MeshStandardMaterial; if (mm.map && "color" in mm) mm.color.copy(skoraKol); } });
  for (const m of glowy) {
    if (m === skoraM || czesc(m) !== "Wlosy") continue;
    if (lysy && matSkory) { m.material = matSkory; continue; } // czaszka modelu jest pod włosami — „łysa” fryzura to włosy w kolorze skóry
    // krótko przy skórze (maszynka, zakola): przez włosy prześwituje skóra — kolor między skórą a włosami, jak na portrecie
    const src = m.material as THREE.MeshStandardMaterial;
    const nm = (src.map ? new (src.constructor as typeof THREE.MeshStandardMaterial)() : src.clone()) as THREE.MeshStandardMaterial; nm.color.copy(wl); if ("roughness" in nm) { nm.roughness = 0.85; nm.metalness = 0; }
    const przez = p.fryzura === 1 ? 0.45 : p.dlugosc < 0.8 ? 0.3 : p.gestosc < 0.7 ? 0.2 : 0;
    if (przez > 0) nm.color.lerp(kolorSkory3D(p), przez);
    nowe.push(nm); m.material = nm;
  }
  // morfy tożsamości
  const baza: Record<string, number> = {};
  for (const n of MORFY_MODELU) baza[n] = p.morfy[n] ?? 0;
  const ustaw = (w: Record<string, number>) => {
    for (const m of glowy) { const d = m.morphTargetDictionary!, inf = m.morphTargetInfluences!; for (const [k, v] of Object.entries(w)) { const i = d[k]; if (i != null) inf[i] = v; } }
  };
  baza.grzywka = 0; // morf „grzywka” (podniesienie włosów) — po naprawie modelu niepotrzebny
  baza.lysy = lysy ? 1 : p.fryzura === 1 ? 0.6 : p.dlugosc < 1.2 ? 0.3 : 0; // skorupa włosów przy czaszce (łysi, krótko ostrzyżeni)
  ustaw(baza);
  // mimika w czasie
  let cel = morfyMimiki(p.mimika, emocja ?? {}), akt: Record<string, number> = { ...cel }, tempo = 6;
  let doMrug = 1 + Math.random() * 3, mrug = 0, ost = performance.now();
  const krok = () => {
    const t = performance.now(), dt = Math.min(0.1, (t - ost) / 1000); ost = t;
    const a = 1 - Math.exp(-tempo * dt);
    for (const k of MIMIKA_MODELU) akt[k] = (akt[k] ?? 0) + ((cel[k] ?? 0) - (akt[k] ?? 0)) * a;
    doMrug -= dt; if (doMrug <= 0) { mrug = 0.16; doMrug = (60 / p.mimika.mruganie) * (0.5 + Math.random()); }
    const m = mrug > 0 ? Math.sin((1 - mrug / 0.16) * Math.PI) : 0; mrug = Math.max(0, mrug - dt);
    const w: Record<string, number> = {};
    for (const k of MIMIKA_MODELU) w[k] = akt[k] ?? 0;
    w.e_mrugL = Math.max(w.e_mrugL, m); w.e_mrugP = Math.max(w.e_mrugP, m);
    ustaw(w);
  };
  const glowna = glowy[0], stary = glowna.onBeforeRender;
  let klatka = -1;
  glowna.onBeforeRender = function (r, s, c, g, mt, gr) { const f = r.info.render.frame; if (f !== klatka) { klatka = f; krok(); } stary.call(this, r, s, c, g, mt, gr); };
  krok();
  return {
    parametry: p,
    ustawEmocje(e: EmocjaTwarzy, czas = 0.3) { cel = morfyMimiki(p.mimika, e); tempo = 3 / Math.max(0.05, czas); },
    mrugnij() { mrug = 0.16; },
    zwolnij() { glowna.onBeforeRender = stary; for (const m of nowe) m.dispose(); },
  };
}

/** Średni kolor twarzy na teksturze skóry modeli (policzki/czoło MakeHuman) — do przeliczenia karnacji na mnożnik tekstury. */
const BAZA_TWARZY = new THREE.Color("#d6a07c");
/** Karnacja osoby (sRGB → liniowy THREE.Color) z opalenizną — jak na portrecie 3D. */
export function kolorSkory3D(p: ParametryTwarzy): THREE.Color {
  const o = Math.max(0, p.opalenizna);
  return new THREE.Color().setRGB(p.skora[0] * (1 - o * 0.12), p.skora[1] * (1 - o * 0.18), p.skora[2] * (1 - o * 0.25), THREE.SRGBColorSpace);
}
/** Mnożnik dla materiału z teksturą skóry: tekstura × mnożnik ≈ karnacja osoby. */
export function mnoznikSkory(p: ParametryTwarzy): THREE.Color {
  const c = kolorSkory3D(p);
  return new THREE.Color(Math.min(1.35, c.r / BAZA_TWARZY.r), Math.min(1.35, c.g / BAZA_TWARZY.g), Math.min(1.35, c.b / BAZA_TWARZY.b));
}
/** Kolor włosów z siwizną (jak w portrecie: siwe pasma mieszane do jasnej szarości). */
export function kolorWlosow3D(p: ParametryTwarzy): THREE.Color {
  const sw = p.siwizna;
  return new THREE.Color().setRGB(p.wlosy[0] * (1 - sw) + 0.66 * sw, p.wlosy[1] * (1 - sw) + 0.65 * sw, p.wlosy[2] * (1 - sw) + 0.63 * sw, THREE.SRGBColorSpace);
}
/** Czy na modelu „czapka” włosów ma być w kolorze skóry (łysy, ogolony, mocno łysiejący) — ta sama reguła co portret. */
export function lysyModel(p: ParametryTwarzy): boolean { return p.fryzura === 3 || p.lysina > 0.55 || p.dlugosc < 0.3; }

/** Kolor skóry osoby (sRGB hex) — do materiałów, które nie są głową (np. dłonie, przedramiona). */
export function kolorSkory(osoba: OsobaTwarzy): string {
  return "#" + kolorSkory3D(parametryTwarzy(uzupelnijOsobe(osoba))).getHexString(THREE.SRGBColorSpace);
}
/** Kolor włosów osoby (z siwizną) i czy jest łysa/ogolona — dla starszego API stworzModel (opcje wlosy/lysy). */
export function wlosyOsoby(osoba: OsobaTwarzy): { wlosy: string; lysy: boolean } {
  const p = parametryTwarzy(uzupelnijOsobe(osoba));
  return { wlosy: "#" + kolorWlosow3D(p).getHexString(THREE.SRGBColorSpace), lysy: lysyModel(p) };
}
