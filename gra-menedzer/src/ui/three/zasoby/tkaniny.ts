// Tkaniny strojów: nakłada na materiał koszulki / spodenek / getrów wygenerowane mapy (scripts/generatory/tkaniny.py):
// mikrostrukturę dzianiny (mapa normalnych + ORM: okluzja w splocie, szorstkość), miękkie fałdy rzutowane w przestrzeni modelu,
// szwy boczne i rękawów oraz nadruk sponsora na piersi (folia — gładsza, ze spękaniami, przykrywa splot).
// Działa jako dodatek do istniejącego onBeforeCompile materiału (wzory pasy/rękawy i dekolt z pilkarzModel.ts zostają).
// Tylko MeshStandardMaterial (pełna grafika) — w trybie „lekkim” (Lambert) funkcja nic nie robi.
import * as THREE from "three";
import { TK_FALDY_N, TK_GETRY_N, TK_GETRY_ORM, TK_KOSZULKA_N, TK_KOSZULKA_ORM, TK_SPODENKI_N, TK_SPODENKI_ORM } from "./tkaninyDane";

export type RodzajTkaniny = "koszulka" | "spodenki" | "getry";

/** Powtórzenia kafla na UV modelu (UV MakeHuman: cały człowiek w kwadracie 0..1, tułów ≈ 0,5 UV ≈ 1 m obwodu). */
const POWTORZENIA: Record<RodzajTkaniny, number> = { koszulka: 22, spodenki: 26, getry: 30 };
/** Siła mapy normalnych (dzianina wyraźniejsza niż gładki poliester spodenek). */
const SILA: Record<RodzajTkaniny, number> = { koszulka: 0.7, spodenki: 0.45, getry: 0.8 };
const ZRODLA: Record<RodzajTkaniny, [string, string]> = {
  koszulka: [TK_KOSZULKA_N, TK_KOSZULKA_ORM], spodenki: [TK_SPODENKI_N, TK_SPODENKI_ORM], getry: [TK_GETRY_N, TK_GETRY_ORM],
};

const _tex = new Map<string, THREE.Texture>();
function tekstura(klucz: string, url: string, powt: number): THREE.Texture {
  let t = _tex.get(klucz);
  if (!t) {
    t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(powt, powt); t.anisotropy = 4;
    t.colorSpace = THREE.NoColorSpace; _tex.set(klucz, t);
  }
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

export interface OpcjeTkaniny { /** nazwa sponsora na piersi (tylko koszulka) */ sponsor?: string; /** siła fałd 0..1.5 (domyślnie 1) */ faldy?: number }

/** Nakłada tkaninę na materiał stroju. Bezpieczne do wielokrotnego wywołania (drugi raz tylko podmienia sponsora). */
export function nalozTkanine(m: THREE.Material, rodzaj: RodzajTkaniny, o: OpcjeTkaniny = {}): void {
  if (!(m instanceof THREE.MeshStandardMaterial)) return;
  const ud = m.userData as { tkanina?: { napis: { value: THREE.Texture | null }; napisOn: { value: number } } };
  if (ud.tkanina) { ustawSponsora(m, o.sponsor); return; }
  const [srcN, srcO] = ZRODLA[rodzaj], powt = POWTORZENIA[rodzaj];
  m.normalMap = tekstura(rodzaj + ":n", srcN, powt);
  m.normalScale = new THREE.Vector2(SILA[rodzaj], SILA[rodzaj]);
  const orm = tekstura(rodzaj + ":orm", srcO, powt);
  m.roughnessMap = orm; m.roughness = 1; m.metalness = 0;
  m.aoMap = orm; m.aoMapIntensity = 0.8;
  const faldy = tekstura("faldy", TK_FALDY_N, 1);
  const napis = { value: null as THREE.Texture | null }, napisOn = { value: 0 };
  ud.tkanina = { napis, napisOn };
  const sila = { value: (o.faldy ?? 1) * (rodzaj === "getry" ? 0.35 : 1) };
  const kosz = rodzaj === "koszulka" ? 1 : 0, spod = rodzaj === "spodenki" ? 1 : 0;
  const poprz = m.onBeforeCompile.bind(m), poprzKlucz = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    poprz(sh, r);
    sh.uniforms.uTkFaldy = { value: faldy }; sh.uniforms.uTkNapis = napis; sh.uniforms.uTkNapisOn = napisOn; sh.uniforms.uTkSila = sila;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTkPoz; varying vec3 vTkNrm;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTkPoz = position; vTkNrm = normal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTkPoz; varying vec3 vTkNrm;\nuniform sampler2D uTkFaldy; uniform sampler2D uTkNapis; uniform float uTkNapisOn; uniform float uTkSila;")
      // kolor: szwy (lekkie zagłębienie — ciemniejsza linia) i nadruk sponsora — PO wzorze stroju (pasy/rękawy)
      .replace("#include <alphamap_fragment>", `#include <alphamap_fragment>
float tkSzew = 0.0, tkNadr = 0.0, tkTors = step(abs(vTkPoz.x), 0.24) * step(vTkPoz.y, 1.47);
if (${kosz + spod}.0 > 0.5) {
  vec3 nm = normalize(vTkNrm);
  tkSzew = (1.0 - smoothstep(0.02, 0.09, abs(nm.z))) * smoothstep(0.55, 0.8, abs(nm.x)) * (${spod}.0 > 0.5 ? 1.0 : tkTors); // szew boczny
  if (${kosz}.0 > 0.5) tkSzew = max(tkSzew, (1.0 - smoothstep(0.0015, 0.005, abs(abs(vTkPoz.x) - 0.215))) * step(1.2, vTkPoz.y)); // wszycie rękawa
}
if (${kosz}.0 > 0.5 && uTkNapisOn > 0.5 && vTkPoz.z > 0.02 && vTkNrm.z > 0.3) {
  vec2 pu = vec2(vTkPoz.x / 0.25 + 0.5, (vTkPoz.y - 1.318) / 0.0625 + 0.5);
  if (pu.x > 0.0 && pu.x < 1.0 && pu.y > 0.0 && pu.y < 1.0) tkNadr = texture2D(uTkNapis, pu).a * 0.96;
  float lum = dot(diffuse, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(diffuseColor.rgb, lum > 0.3 ? vec3(0.025) : vec3(0.9), tkNadr);
}
diffuseColor.rgb *= 1.0 - 0.22 * tkSzew;`)
      // szorstkość: nadruk (folia) gładszy, ze spękaniami z kanału B mapy ORM
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
#ifdef USE_ROUGHNESSMAP
roughnessFactor = mix(roughnessFactor, 0.38 + 0.4 * (1.0 - texture2D(roughnessMap, vRoughnessMapUv).b), tkNadr);
#endif
roughnessFactor = min(1.0, roughnessFactor + tkSzew * 0.08);`)
      // normalne: nadruk przykrywa splot; fałdy rzutowane z przodu/boku modelu (ciągłe UV — bez szwu rzutu)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
normal = normalize(mix(normal, nonPerturbedNormal, tkNadr * 0.85));
{
  float ax = smoothstep(0.35, 0.85, abs(normalize(vTkNrm).x));
  vec2 fUv = vec2(mix(vTkPoz.x, vTkPoz.z, ax) * 2.6, vTkPoz.y * 2.1);
  float w = uTkSila * (${kosz}.0 > 0.5 ? 0.55 + 0.75 * smoothstep(1.22, 1.04, vTkPoz.y) : 0.8);
  mat3 tbnF = getTangentFrame(-vViewPosition, normal, fUv);
  vec3 fN = texture2D(uTkFaldy, fUv).xyz * 2.0 - 1.0; fN.xy *= w;
  normal = normalize(tbnF * fN);
}`);
  };
  m.customProgramCacheKey = () => poprzKlucz() + "|tk-" + rodzaj;
  m.needsUpdate = true;
  ustawSponsora(m, o.sponsor);
}

/** Zmienia (lub usuwa) nadruk sponsora na koszulce z nałożoną tkaniną — bez rekompilacji shadera. */
export function ustawSponsora(m: THREE.Material, sponsor: string | undefined): void {
  const t = (m.userData as { tkanina?: { napis: { value: THREE.Texture | null }; napisOn: { value: number } } }).tkanina;
  if (!t) return;
  const tex = sponsor ? teksturaNapisu(sponsor) : null;
  t.napis.value = tex; t.napisOn.value = tex ? 1 : 0;
}
