// Tkaniny strojów: nakłada na materiał koszulki / spodenek / getrów wygenerowane mapy (scripts/generatory/tkaniny.py):
// mikrostrukturę dzianiny (mapa normalnych + ORM: okluzja w splocie, szorstkość), miękkie fałdy rzutowane w przestrzeni modelu,
// szwy boczne i rękawów, nadruk sponsora na piersi (folia — gładsza, ze spękaniami, przykrywa splot) oraz stan w trakcie meczu:
// smugi trawy, błoto, przemoczenie w deszczu (ustawStanStroju — same uniformy, bez rekompilacji).
// Działa jako dodatek do istniejącego onBeforeCompile materiału (wzory pasy/rękawy i dekolt z pilkarzModel.ts zostają).
// Tylko MeshStandardMaterial (pełna grafika) — w trybie „lekkim” (Lambert) funkcja nic nie robi.
import * as THREE from "three";
import { dodatekTSL } from "../renderer/zgodnosc"; // P16
import { profilAktywny } from "../../jakosc4k/profil";
import { WILGOC_SKORY } from "../skoraJednolita"; // 2.1.20: deszcz moczy też skórę (wspólny stan pogody)
import { ladujTeksture } from "../../jakosc4k/ktx2"; // 2.1.18: tkaniny wysoki/4K z pliku (KTX2 lub WebP)
import { GLSL_FALDY_4K, mapaFald, OKNO_FALD } from "../strojFaldy4k"; // grafika 4K: fałdy z symulacji tkaniny (koszulka, spodenki)
import { GLSL_BRZEG_4K, GLSL_SPLOT_4K, GLSL_SPLOT_NORMALNA_4K } from "../strojGladki4k"; // grafika 4K: splot w układzie modelu i podwinięty brzeg
import { TK_BRUD, TK_FALDY_N, TK_GETRY_N, TK_GETRY_ORM, TK_KOSZULKA_N, TK_KOSZULKA_ORM, TK_SPODENKI_N, TK_SPODENKI_ORM } from "./tkaninyDane";

export type RodzajTkaniny = "koszulka" | "spodenki" | "getry";

/** Powtórzenia kafla na UV modelu (UV MakeHuman: cały człowiek w kwadracie 0..1, tułów ≈ 0,5 UV ≈ 1 m obwodu). */
const POWTORZENIA: Record<RodzajTkaniny, number> = { koszulka: 32, spodenki: 30, getry: 34 };
/** Siła mapy normalnych (dzianina wyraźniejsza niż gładki poliester spodenek). */
/** 2.1.18: koszulka = gładki poliester sublimowany (FILMY_ANALIZA §10.5: faktura niewidoczna; gracz: „nie sweter”) — 0,3. */
const SILA: Record<RodzajTkaniny, number> = { koszulka: 0.3, spodenki: 0.4, getry: 0.7 };
const ZRODLA: Record<RodzajTkaniny, [string, string]> = {
  koszulka: [TK_KOSZULKA_N, TK_KOSZULKA_ORM], spodenki: [TK_SPODENKI_N, TK_SPODENKI_ORM], getry: [TK_GETRY_N, TK_GETRY_ORM],
};

const _tex = new Map<string, THREE.Texture>();
/** 2.1.18: tkaniny z Blendera wg tieru — średni: 512 px wbudowane (tkaninyDane.ts); wysoki i 4K: 1024 px z pliku (public3d → 3d/):
 *  KTX2 (ASTC/BC7/ETC w GPU, ui/jakosc4k/ktx2.ts) albo WebP, wczytane leniwie przy pierwszej kompilacji materiału (renderer z onBeforeCompile)
 *  w miejsce wbudowanych; brak pliku (aplikacja bez serwera) → zostaje 512 px. Getry bez zmian (256 px). */
const PLIK_TIERU: Partial<Record<string, string>> = { "koszulka:n": "koszulka-n", "koszulka:orm": "koszulka-orm", "spodenki:n": "spodenki-n", "spodenki:orm": "spodenki-orm" };
const _uzycia = new Map<string, Set<THREE.MeshStandardMaterial>>();
let _ulepszone = false;
function ulepszTier(r: THREE.WebGLRenderer): void {
  const prof = profilAktywny().profil;
  if (_ulepszone || !r || (prof !== "wysoki" && prof !== "ultra") || typeof location === "undefined" || !/^https?:/.test(location.protocol)) return;
  _ulepszone = true;
  for (const [klucz, pl] of Object.entries(PLIK_TIERU)) {
    const stara = _tex.get(klucz); if (!stara || !pl) continue;
    void ladujTeksture({ ktx2: `3d/tekstury/tkaniny/${pl}-1024.ktx2`, zapas: `3d/tekstury/tkaniny/${pl}-1024.webp` }, r, { srgb: false, scena: "stroj", nazwa: pl }).then((t) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(stara.repeat); t.needsUpdate = true; _tex.set(klucz, t);
      for (const m of _uzycia.get(klucz) ?? []) { if (m.normalMap === stara) m.normalMap = t; if (m.roughnessMap === stara) m.roughnessMap = t; if (m.aoMap === stara) m.aoMap = t; }
    }).catch(() => { /* zostaje 512 px */ });
  }
}
function tekstura(klucz: string, url: string, powt: number, m?: THREE.MeshStandardMaterial): THREE.Texture {
  let t = _tex.get(klucz);
  if (!t) {
    t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(powt, powt); t.anisotropy = 8;
    t.colorSpace = THREE.NoColorSpace; _tex.set(klucz, t);
  }
  if (m && PLIK_TIERU[klucz]) { let z = _uzycia.get(klucz); if (!z) _uzycia.set(klucz, (z = new Set())); z.add(m); m.addEventListener("dispose", () => z!.delete(m)); }
  return t;
}

const _napisy = new Map<string, THREE.CanvasTexture>();
/** Maska nadruku sponsora (biały napis na przezroczystym tle; kolor dobiera shader — kontrast do koszulki). */
function teksturaNapisu(napis: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const k = napis.toUpperCase().slice(0, 18);
  let t = _napisy.get(k);
  if (t) return t;
  if (_napisy.size > 48) { for (const x of _napisy.values()) x.dispose(); _napisy.clear(); }
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; const g = c.getContext("2d")!;
  g.clearRect(0, 0, 512, 128); g.fillStyle = "#ffffff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 84px Arial, Helvetica, sans-serif";
  const w = g.measureText(k).width, sk = Math.min(1, 480 / Math.max(1, w));
  g.save(); g.translate(256, 66); g.scale(sk, 1); g.fillText(k, 0, 0); g.restore();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; _napisy.set(k, t);
  return t;
}

export interface OpcjeTkaniny extends StanStroju { /** nazwa sponsora na piersi (tylko koszulka) */ sponsor?: string; /** siła fałd 0..1.5 (domyślnie 1) */ faldy?: number }

/** Nakłada tkaninę na materiał stroju. Bezpieczne do wielokrotnego wywołania (drugi raz tylko podmienia sponsora). */
export function nalozTkanine(m: THREE.Material, rodzaj: RodzajTkaniny, o: OpcjeTkaniny = {}): void {
  if (!(m instanceof THREE.MeshStandardMaterial)) return;
  const ud = m.userData as { tkanina?: StanTkaniny };
  if (ud.tkanina) { ustawSponsora(m, o.sponsor); return; }
  const [srcN, srcO] = ZRODLA[rodzaj], powt = POWTORZENIA[rodzaj];
  m.userData.rodzajTkaniny = rodzaj; // 2.1.20: port WebGPU (portyPostaci.tkaninaZOdlegloscia) — próg szorstkości koszulki i spodenek jak w GLSL
  m.normalMap = tekstura(rodzaj + ":n", srcN, powt, m);
  m.normalScale = new THREE.Vector2(SILA[rodzaj], SILA[rodzaj]);
  const orm = tekstura(rodzaj + ":orm", srcO, powt, m);
  m.roughnessMap = orm; m.roughness = 1; m.metalness = 0;
  m.aoMap = orm; m.aoMapIntensity = rodzaj === "koszulka" ? 0.35 : 0.8;
  const faldy = tekstura("faldy", TK_FALDY_N, 1);
  const napis = { value: null as THREE.Texture | null }, napisOn = { value: 0 };
  const stan: StanTkaniny = { napis, napisOn, brud: { value: 0 }, bloto: { value: 0 }, mokro: { value: 0 }, pot: { value: 0 } };
  ud.tkanina = stan;
  const brudTex = tekstura("brud", TK_BRUD, 1); stan.brudTex = brudTex; // też dla portu TSL (WebGPU)
  const sila = { value: (o.faldy ?? 1) * (rodzaj === "getry" ? 0.35 : rodzaj === "spodenki" ? 0.9 : 1) }; // 2.1.11: spodenki gładsze (nie „pomięta satyna”)
  const kosz = rodzaj === "koszulka" ? 1 : 0, spod = rodzaj === "spodenki" ? 1 : 0, f4 = rodzaj === "getry" ? null : rodzaj;
  dodatekTSL(m); // P16: w WebGPU bez fałd, szwów i nadruku tkaniny
  const poprz = m.onBeforeCompile.bind(m), poprzKlucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    poprz(sh, r); ulepszTier(r);
    sh.uniforms.uTkRuch = (m.userData.uTkRuch as { value: number } | undefined) ?? { value: 0.35 }; // ruch postaci 0–1: w staniu materiał prawie gładki, w biegu fałdy pełne
    if (f4) { sh.uniforms.uTkFaldy4 = { value: mapaFald(f4) }; sh.uniforms.uTkOkno = { value: new THREE.Vector4(...OKNO_FALD[f4]) }; }
    sh.uniforms.uTkFaldy = { value: faldy }; sh.uniforms.uTkNapis = napis; sh.uniforms.uTkNapisOn = napisOn; sh.uniforms.uTkSila = sila;
    sh.uniforms.uTkBrudTex = { value: brudTex }; sh.uniforms.uTkBrud = stan.brud; sh.uniforms.uTkBloto = stan.bloto; sh.uniforms.uTkMokro = stan.mokro; sh.uniforms.uTkPot = stan.pot;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTkPoz; varying vec3 vTkNrm; varying vec2 vTkUv;" + (f4 ? "\nattribute float aBrzeg; varying float vTkBrz;" : ""))
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTkPoz = position; vTkNrm = normal; vTkUv = uv;" + (f4 ? " vTkBrz = aBrzeg;" : ""));
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTkPoz; varying vec3 vTkNrm; varying vec2 vTkUv; varying float vTkBrz; float tkBruzda = 0.5;\nuniform sampler2D uTkFaldy4; uniform vec4 uTkOkno; uniform float uTkRuch; uniform sampler2D uTkFaldy; uniform sampler2D uTkNapis; uniform float uTkNapisOn; uniform float uTkSila;\nuniform sampler2D uTkBrudTex; uniform float uTkBrud; uniform float uTkBloto; uniform float uTkMokro; uniform float uTkPot;")
      // kolor: szwy (lekkie zagłębienie — ciemniejsza linia) i nadruk sponsora — PO wzorze stroju (pasy/rękawy)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
// 2.1.20 (E2, mora): dzianina (oczko ~2 mm) wygaszana z odległością — gdy na piksel przypada ≥ ~1 teksel mapy (256 px na kafel),
// splot aliasował w „mapę poziomicową” na całej koszulce i spodenkach; z daleka materiał gładki (średnia ORM), z bliska oczka
float tkBlisko = 1.0;
${f4 ? GLSL_SPLOT_4K : `#ifdef USE_NORMALMAP
{ vec2 tkG = max(abs(dFdx(vNormalMapUv)), abs(dFdy(vNormalMapUv))) * 256.0; tkBlisko = 1.0 - smoothstep(1.5, 3.0, max(tkG.x, tkG.y)); }
#endif`}
float tkSzew = 0.0, tkNadr = 0.0, tkTors = step(abs(vTkPoz.x), 0.24) * step(vTkPoz.y, 1.47);
if (${kosz + spod}.0 > 0.5) {
  vec3 nm = normalize(vTkNrm);
  tkSzew = (1.0 - smoothstep(0.02, 0.09, abs(nm.z))) * smoothstep(0.55, 0.8, abs(nm.x)) * (${spod}.0 > 0.5 ? 1.0 : tkTors); // szew boczny
  if (${kosz}.0 > 0.5) tkSzew = max(tkSzew, (1.0 - smoothstep(0.0015, 0.005, abs(abs(vTkPoz.x) - 0.215))) * step(1.2, vTkPoz.y)); // wszycie rękawa
}
if (${kosz}.0 > 0.5 && uTkNapisOn > 0.5 && vTkPoz.z > 0.02 && vTkNrm.z > 0.3) {
  vec2 pu = vec2(vTkPoz.x / 0.27 + 0.5, (vTkPoz.y - 1.33) / 0.075 + 0.5);
  if (pu.x > 0.0 && pu.x < 1.0 && pu.y > 0.0 && pu.y < 1.0) tkNadr = texture2D(uTkNapis, pu).a * 0.96;
  float lum = dot(diffuse, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(diffuseColor.rgb, lum > 0.3 ? vec3(0.025) : vec3(0.9), tkNadr);
}
diffuseColor.rgb *= 1.0 - 0.22 * tkSzew;
${f4 ? GLSL_BRZEG_4K(rodzaj === "koszulka") : ""}
// zabrudzenia (rzut w przestrzeni modelu, ciągły): smugi trawy po wślizgach, błoto (bryzgi od dołu), kurz; więcej nisko i z przodu
float tkBl = 0.0, tkPot = 0.0;
{
  float ax = smoothstep(0.35, 0.85, abs(normalize(vTkNrm).x));
  vec3 bm = texture2D(uTkBrudTex, vec2(mix(vTkPoz.x, vTkPoz.z, ax), vTkPoz.y) * 1.7).rgb;
  float nisko = smoothstep(1.45, 0.35, vTkPoz.y);
  float trawa = smoothstep(1.0 - uTkBrud * (0.35 + 0.65 * nisko), 1.08 - uTkBrud * (0.35 + 0.65 * nisko), bm.r) * uTkBrud;
  float prog = 1.0 - uTkBloto * (0.3 + 0.9 * nisko);
  tkBl = smoothstep(prog - 0.05, prog + 0.25, bm.g) * min(1.0, uTkBloto * 1.5);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.32, 0.45, 0.16) + vec3(0.02, 0.035, 0.008), trawa * 0.75);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.3, 0.24, 0.17) + vec3(0.07, 0.05, 0.03) * (0.7 + 0.6 * bm.b), tkBl * 0.85); // błoto: brąz, przebija kolor stroju na brzegach
  diffuseColor.rgb *= 1.0 - uTkBrud * 0.18 * bm.b * nisko; // szarzenie od kurzu
  // mokry materiał: ciemniejszy i bardziej nasycony (woda wypełnia splot)
  diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.25)) * 0.78, uTkMokro);
  // 2.1.20 (sesja 5, pkt 31): pot koszulki — ciemniejsze, wilgotne plamy na mostku, wzdłuż kręgosłupa i pod pachami; rośnie z minutą
  // (uTkPot), w deszczu znika w ogólnym przemoczeniu. Brzeg plamy nieregularny z tej samej tekstury brudu
  if (${kosz}.0 > 0.5) {
    float pAx = abs(vTkPoz.x);
    float most = exp(-pow(vTkPoz.x / 0.045, 2.0) - pow((vTkPoz.y - 1.34) / 0.12, 2.0)) * smoothstep(0.0, 0.06, vTkPoz.z);
    float kreg = exp(-pow(vTkPoz.x / 0.05, 2.0) - pow((vTkPoz.y - 1.3) / 0.18, 2.0)) * smoothstep(0.0, -0.06, vTkPoz.z);
    float pacha = exp(-pow((pAx - 0.17) / 0.04, 2.0) - pow((vTkPoz.y - 1.38) / 0.06, 2.0)) * ax; // pod pachą (bok), nie na plecach
    float sz = texture2D(uTkBrudTex, vTkPoz.xy * 5.3 + 0.37).b;
    float mP = (most + kreg + 0.9 * pacha) * (0.6 + 0.4 * bm.b + 0.35 * sz);
    tkPot = smoothstep(1.0 - uTkPot, 1.5 - uTkPot, mP) * min(1.0, uTkPot * 2.0) * (1.0 - uTkMokro);
    float pL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); // jasny materiał: mokry prześwituje skórą
    diffuseColor.rgb = mix(diffuseColor.rgb, pow(diffuseColor.rgb, vec3(1.3)) * 0.66 * mix(vec3(1.0), vec3(1.0, 0.9, 0.8), smoothstep(0.45, 0.85, pL)), tkPot * 0.8);
  }
}`)
      // szorstkość: nadruk sponsora MATOWY (FILMY_ANALIZA_zblizenia: „płaski, matowy, ostre krawędzie”, 2.1.18) — bez połysku folii,
      // lekka zmienność z kanału B mapy ORM (spękania druku widoczne tylko z bliska)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
#ifdef USE_ROUGHNESSMAP
${f4 ? "roughnessFactor = roughness * tkOrm.g;" : ""}
roughnessFactor = mix(textureLod(roughnessMap, vRoughnessMapUv, 9.0).g, roughnessFactor, tkBlisko); // z daleka średnia szorstkość splotu
roughnessFactor = mix(roughnessFactor, 0.8 + 0.12 * (1.0 - texture2D(roughnessMap, vRoughnessMapUv).b), tkNadr);
#endif
roughnessFactor = min(1.0, roughnessFactor + tkSzew * 0.08);
if (${spod}.0 > 0.5) roughnessFactor = max(roughnessFactor, 0.72); // 2.1.11: matowy poliester meczowy spodenek (bez satynowego połysku)
if (${kosz}.0 > 0.5) roughnessFactor = max(roughnessFactor, 0.68); // 2.1.20 (sesja 5, wg N10): dżersej matowy — ciemny komplet nie świeci jak plastik (połysk miękki, szeroki)
roughnessFactor *= mix(1.0, 0.78, uTkMokro) * (1.0 - 0.3 * tkPot); // mokry poliester (i pot) lśni — miękko, nie folia (2.1.20: było 0,58)
roughnessFactor = mix(roughnessFactor, mix(0.9, 0.35, uTkMokro), tkBl); // błoto: matowe suche, lśniące mokre`)
      // normalne: nadruk przykrywa splot; fałdy rzutowane z przodu/boku modelu (ciągłe UV — bez szwu rzutu)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
${f4 ? "normal = nonPerturbedNormal; /* przód stroju nie ma rozwinięcia UV — splot niżej, w układzie modelu */" : "normal = normalize(mix(nonPerturbedNormal, normal, tkBlisko));"} // mora: splot tylko z bliska
normal = normalize(mix(normal, nonPerturbedNormal, max(tkNadr * 0.85, tkBl * 0.7)));
${f4 ? "vec3 tkN0 = normal;" + GLSL_FALDY_4K + "\nif (vTkBrz > 0.5) normal = normalize(mix(tkN0, normal, smoothstep(0.012, 0.055, vTkBrz - 1.0))); /* pas podwinięcia jest sztywniejszy — bez drobnych fałd */" + GLSL_SPLOT_NORMALNA_4K : `{
  float ax = smoothstep(0.35, 0.85, abs(normalize(vTkNrm).x));
  vec2 fUv = vec2(mix(vTkPoz.x, vTkPoz.z, ax) * 2.6, vTkPoz.y * 2.1);
  // 2.1.18 (sesja 5: „bąble” na całym torsie ciała 4K): na koszulce fałdy TYLKO tam, gdzie robi je ciało (N1/N5/N9) —
  // pacha i boki (|x| 0,12–0,2, y 1,2–1,44), pas/dół wyłożony na spodenki (y < 1,16), wszycie rękawa i rękaw; płaski tors = gładki
  float ftAx = abs(vTkPoz.x);
  float ftPacha = smoothstep(0.12, 0.17, ftAx) * smoothstep(1.18, 1.26, vTkPoz.y) * (1.0 - smoothstep(1.40, 1.46, vTkPoz.y));
  float ftPas = smoothstep(1.16, 1.04, vTkPoz.y) * 0.35; // POWRÓT 1: dół koszulki gładszy (N3: bez marszczenia przy pasie)
  float ftRek = smoothstep(0.2, 0.235, ftAx) * smoothstep(1.2, 1.3, vTkPoz.y) * 0.6;
  float ftMaska = max(max(ftPacha * 0.75, ftPas), ftRek);
  float w = uTkSila * (${kosz}.0 > 0.5 ? ftMaska : 0.8);
  { vec2 fG = max(abs(dFdx(fUv)), abs(dFdy(fUv))) * vec2(textureSize(uTkFaldy, 0)); w *= 1.0 - smoothstep(1.5, 3.0, max(fG.x, fG.y)); } // POWRÓT 1: drobne fałdy (bark, wszycie rękawa) też wygaszane z odległością — resztki mory
  mat3 tbnF = getTangentFrame(-vViewPosition, normal, fUv);
  vec3 fN = texture2D(uTkFaldy, fUv).xyz * 2.0 - 1.0; fN.xy *= w;
  normal = normalize(tbnF * fN);
}`}`);
    // mora: okluzja splotu (ORM.r) też wygaszana z odległością
    sh.fragmentShader = sh.fragmentShader.replace("#include <aomap_fragment>", (f4 ? THREE.ShaderChunk.aomap_fragment.replace(/texture2D\(\s*aoMap,\s*vAoMapUv\s*\)/, "tkOrm") : THREE.ShaderChunk.aomap_fragment).replace(/aoMapIntensity/g, "(aoMapIntensity * tkBlisko)") + (f4 ? "\n{ float tkC = mix(1.0, smoothstep(-0.05, 0.62, tkBruzda), 0.75); reflectedLight.indirectDiffuse *= tkC; reflectedLight.directDiffuse *= mix(1.0, tkC, 0.55); }" : ""));
  };
  m.customProgramCacheKey = () => poprzKlucz() + "|tk9-" + rodzaj;
  m.needsUpdate = true;
  ustawSponsora(m, o.sponsor); ustawStanStroju(m, o);
}

interface StanTkaniny { napis: { value: THREE.Texture | null }; napisOn: { value: number }; brud: { value: number }; bloto: { value: number }; mokro: { value: number }; pot: { value: number }; brudTex?: THREE.Texture }
export interface StanStroju { /** smugi trawy i kurz 0..1 (rośnie w trakcie meczu, zwłaszcza po wślizgach) */ brud?: number; /** błoto 0..1 (deszcz, niższe ligi, łysiny) */ bloto?: number; /** przemoczenie 0..1 (deszcz) */ mokro?: number;
  /** pot koszulki 0..1; bez podania — z minuty, którą niesie brud (0,06 + t·0,45…0,6) */ pot?: number }
/** Stan stroju w trakcie meczu — tylko uniformy, bez rekompilacji (np. co minutę: brud += …, w deszczu mokro → 1). */
export function ustawStanStroju(m: THREE.Material, s: StanStroju): void {
  const t = (m.userData as { tkanina?: StanTkaniny }).tkanina; if (!t) return;
  if (s.brud != null) t.brud.value = Math.max(0, Math.min(1, s.brud));
  if (s.bloto != null) t.bloto.value = Math.max(0, Math.min(1, s.bloto));
  if (s.mokro != null) WILGOC_SKORY.value = t.mokro.value = Math.max(0, Math.min(1, s.mokro));
  const pot = s.pot ?? (s.brud != null ? (s.brud - 0.06) / 0.5 : null); if (pot != null) t.pot.value = Math.max(0, Math.min(1, pot));
}

/** Zmienia (lub usuwa) nadruk sponsora na koszulce z nałożoną tkaniną — bez rekompilacji shadera. */
export function ustawSponsora(m: THREE.Material, sponsor: string | undefined): void {
  const t = (m.userData as { tkanina?: StanTkaniny }).tkanina;
  if (!t) return;
  const tex = sponsor ? teksturaNapisu(sponsor) : null;
  t.napis.value = tex; t.napisOn.value = tex ? 1 : 0;
}
