// Generator wizerunku — zdjęcie gracza na głowie modelu 3D. Projekcja na przód głowy w układzie twarzy portretowej
// (vTw z twarzModelu: ten sam układ co portret 3D, położenie spoczynkowe — zdjęcie „trzyma się” skóry przy mimice i ruchu),
// owalna maska z miękkim wtopieniem w karnację modelu (karnacja modelu i tak jest już dopasowana do zdjęcia).
// Tekstura: jedna na zdjęcie (cache, wspólna dla wszystkich modeli tej osoby), mipmapy + filtr anizotropowy —
// w szerokim ujęciu meczu (mała głowa) GPU bierze niższy poziom mipmapy (niższy LOD), ale to nadal zdjęcie, nie zamiennik.
import * as THREE from "three";
import { KADR } from "./kolory";
import { OSOBA_TRENERA, wizerunekOsoby, wizerunekPoDna, type Wizerunek } from "./rejestr"; // czysty rejestr (bez react-native) — kod 3D nie dociąga UI

const tekstury = new Map<string, THREE.Texture>();
/** Tekstura zdjęcia (ładowana raz; wspólna). */
export function teksturaWizerunku(klucz: string, uri: string): THREE.Texture {
  let t = tekstury.get(klucz);
  if (t) return t;
  t = new THREE.Texture();
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const img = new Image();
  const tt = t;
  img.onload = () => { tt.image = img; tt.needsUpdate = true; };
  img.src = uri;
  tekstury.set(klucz, t);
  return t;
}

// Układ twarzy (jednostki vTw ≈ m): oczy y ≈ −0,003 (rozstaw 0,059), linia włosów ≈ +0,07, broda ≈ −0,11.
// Owal kadru (2·ry) = broda…linia włosów ≈ 0,18 → bok kadru ≈ 0,18 / (2·ry). Oczy w kadrze na wysokości KADR.oczy.
const WYS_TWARZY = 0.183;
const BOK = WYS_TWARZY / (2 * KADR.ry);
const Y_OCZU = -0.0032;
const Y_SRODKA = Y_OCZU - (KADR.cy - KADR.oczy) * BOK; // środek owalu w układzie twarzy

const GLSL_FOTO = /* glsl */ `
uniform sampler2D uFoto; uniform float uFotoSila; uniform vec3 uFotoSk;
vec3 fotoTwarzy(vec3 alb){
  vec3 p = vTw;
  vec2 uv = vec2(${(0.5).toFixed(4)} + p.x / ${BOK.toFixed(5)}, ${(1 - KADR.cy).toFixed(4)} + (p.y - (${Y_SRODKA.toFixed(5)})) / ${BOK.toFixed(5)});
  vec2 d = vec2((uv.x - ${KADR.cx.toFixed(3)}) / ${KADR.rx.toFixed(3)}, (uv.y - ${(1 - KADR.cy).toFixed(3)}) / ${KADR.ry.toFixed(3)});
  float owal = 1.0 - smoothstep(0.78, 1.0, length(d));
  vec3 q = p - vec3(0.0, 0.012, -0.072);
  float przod = 1.0 - smoothstep(1.0, 1.3, abs(atan(q.x, q.z))); // tylko przód głowy (bez uszu i potylicy)
  float w = owal * przod * uFotoSila;
  if (w <= 0.001) return alb;
  vec3 f = texture2D(uFoto, clamp(uv, 0.0, 1.0)).rgb;
  // miękkie wtopienie: przy brzegu owalu jasność zdjęcia zbliżona do skóry modelu (bez „wklejonej” krawędzi)
  float jf = dot(f, vec3(0.2126, 0.7152, 0.0722)), ja = dot(alb, vec3(0.2126, 0.7152, 0.0722));
  float brzeg = smoothstep(0.55, 1.0, length(d));
  // przy brzegu owalu tylko skóra ze zdjęcia: tło, kołnierz i włosy na skraju kadru ustępują skórze modelu (dopasowanej do zdjęcia)
  w *= mix(1.0, 1.0 - smoothstep(0.12, 0.35, distance(sqrt(max(f, 0.0)), sqrt(uFotoSk))), smoothstep(0.35, 0.8, length(d)));
  f = mix(f, f * (ja / max(jf, 1e-3)), brzeg * 0.6);
  return mix(alb, f, w);
}
`;

/** Czy osoba (po DNA) ma zdjęcie gracza. */
export function maZdjecie3D(dna?: number | null): boolean { return !!wizerunekPoDna(dna); }

/**
 * Nakłada zdjęcie osoby na głowę modelu (materiał skóry z twarzModelu.ustawTwarz — rozpoznawany po userData.twarz).
 * Zwraca true, gdy osoba ma zdjęcie (hak może wtedy pominąć okulary z DNA itp.). Bezpieczne wielokrotnie.
 */
export function nalozWizerunekNaModel(root: THREE.Object3D, osoba: { dna?: number; seed?: string }): boolean {
  let w: Wizerunek | null = wizerunekPoDna(osoba.dna);
  if (!w && osoba.dna == null && osoba.seed === "trener-moj") w = wizerunekOsoby(OSOBA_TRENERA); // scena bez DNA w opcjach (trener gracza)
  if (!w || w.rodzaj !== "zdjecie") return false;
  const tex = teksturaWizerunku(w.klucz, w.duze);
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const mat of mats) {
      if (!mat?.userData?.twarz || mat.userData.foto) continue;
      const uni = { uFoto: { value: tex }, uFotoSila: { value: 1 }, uFotoSk: { value: new THREE.Color(w.skora) } }; // Color(hex) → liniowy (jak tekstura sRGB po dekodowaniu)
      mat.userData.foto = uni;
      const stary = mat.onBeforeCompile, staryKlucz = mat.customProgramCacheKey;
      mat.onBeforeCompile = function (sh, r) {
        stary.call(this, sh, r);
        Object.assign(sh.uniforms, uni);
        sh.fragmentShader = sh.fragmentShader
          .replace("vec3 twarzKolor(vec3 alb){", GLSL_FOTO + "\nvec3 twarzKolor(vec3 alb){")
          .replace("diffuseColor.rgb = twarzKolor(diffuseColor.rgb);", "diffuseColor.rgb = fotoTwarzy(twarzKolor(diffuseColor.rgb));");
      };
      mat.customProgramCacheKey = function () { return staryKlucz.call(this) + "|foto"; };
      mat.needsUpdate = true;
    }
  });
  return true;
}
