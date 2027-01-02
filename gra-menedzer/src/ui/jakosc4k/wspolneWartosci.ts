// Wartości materiałów dla karty raz na rodzaj materiału, a nie osobno w każdym (2.4.0, JL1). three.js daje każdemu materiałowi własną kopię wszystkich wbudowanych wartości shadera (kolor, mapy, szorstkość, mgła…):
// ok. 100 małych obiektów, 5–11 kB w pamięci strony. W meczu materiałów jest ponad 4 tys. (każda osoba ma własne: twarz, dłonie, strój, oczy), razem ok. 25 MB. A i tak przy każdej zmianie materiału wpisuje
// je od nowa z samego materiału (WebGLMaterials.refreshMaterialUniforms) i zaraz wysyła na kartę, więc jeden wspólny komplet wystarcza. Osobne zostają światła (three.js podpina je raz, przy tworzeniu
// materiału, do świateł jego sceny) i wszystko, co dokładają nasze shadery. Sprawdzian: scripts/grafika4k/wspolne-wartosci.mjs (te same piksele z tym i bez tego).
import * as THREE from "three";

type Wartosci = Record<string, THREE.IUniform>;
const RODZAJE = ["basic", "lambert", "phong", "toon", "matcap", "physical", "standard", "depth", "distanceRGBA", "normal", "dashed", "points", "shadow", "sprite"] as const;
const SWIATLA = Object.keys(THREE.UniformsLib.lights), WSPOLNE: Wartosci[] = []; let wlaczone = false;
interface Swiatla { ambientLightColor: unknown; lightProbe: unknown; directionalLights: unknown; directionalLightShadows: unknown; directionalShadowMap: unknown; directionalShadowMatrix: unknown; spotLights: unknown; spotLightShadows: unknown; spotLightMap: unknown; spotShadowMap: unknown; spotLightMatrix: unknown; pointLights: unknown; pointLightShadows: unknown; pointShadowMap: unknown; pointShadowMatrix: unknown; hemisphereLights: unknown; rectAreaLights: unknown; ltc_1: unknown; ltc_2: unknown }
const w = () => ({ value: null, needsUpdate: undefined });
/** Nazwy wpisane wprost: silnik JS trzyma taki obiekt ciasno (0,5 kB), a dopisywany w pętli rozrasta się do tablicy haszującej. */
function wpiszSwiatla(t: Swiatla): void {
  t.ambientLightColor = w(); t.lightProbe = w(); t.directionalLights = w(); t.directionalLightShadows = w(); t.directionalShadowMap = w(); t.directionalShadowMatrix = w(); t.spotLights = w(); t.spotLightShadows = w(); t.spotLightMap = w(); t.spotShadowMap = w();
  t.spotLightMatrix = w(); t.pointLights = w(); t.pointLightShadows = w(); t.pointShadowMap = w(); t.pointShadowMatrix = w(); t.hemisphereLights = w(); t.rectAreaLights = w(); t.ltc_1 = w(); t.ltc_2 = w();
}
/** Włącza się raz na stronę; kolejne wywołania nic nie robią. `__osobneWartosci` przed startem — po staremu (porównanie). */
export function wspolneWartosci(): void {
  if (wlaczone || (globalThis as { __osobneWartosci?: boolean }).__osobneWartosci) return; const U = THREE.UniformsUtils as unknown as { clone: (s: object) => Wartosci }, stare = U.clone, K = new Map<object, () => Wartosci>(), proba = {} as unknown as Swiatla;
  wpiszSwiatla(proba); if (SWIATLA.length !== Object.keys(proba).length || SWIATLA.some((n) => !(n in proba))) return; /* inna wersja three.js: zostaje po staremu */ wlaczone = true;
  for (const r of RODZAJE) {
    const src = THREE.ShaderLib[r]?.uniforms as Wartosci | undefined; if (!src || K.has(src)) continue; const komplet = stare(src), P: object = {}, zeSwiatlem = "ambientLightColor" in src; WSPOLNE.push(komplet);
    for (const n of Object.keys(komplet)) if (!zeSwiatlem || !SWIATLA.includes(n)) Object.defineProperty(P, n, { value: komplet[n], writable: true, configurable: true, enumerable: false }); // niewyliczane: kto przegląda wartości materiału, widzi tylko jego własne
    const Nowe = function (this: Swiatla) { if (zeSwiatlem) wpiszSwiatla(this); } as unknown as new () => Wartosci; Nowe.prototype = P; K.set(src, () => new Nowe());
  }
  U.clone = (s) => { const k = K.get(s); return k ? k() : stare(s); };
}
/** Koniec sceny: wspólny komplet nie trzyma w pamięci obrazu, który wpisał jako ostatni. */
export function zapomnijObrazy(): void { for (const W of WSPOLNE) for (const q of Object.values(W)) if ((q.value as THREE.Texture | null)?.isTexture) q.value = null; }
