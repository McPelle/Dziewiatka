// ŚWIATŁO ODBITE NA LUDZIACH: słońce oświetla murawę, piasek i trybuny, a one oddają część światła na zawodnika od strony cienia. Bez tego osoba stojąca tyłem do słońca
// była prawie czarna przy jasnej trawie. Liczy się tylko na postaciach (murawa, trybuny i niebo zostają takie, jak były) i tylko w scenie meczu — w szatni i na portretach nic się nie zmienia.
// Siła z bilansu światła, MODEL: E pionowej ściany w cieniu ≈ ½ · (odbicie podłoża · E poziome) + światło trybun; odbicie trawy ok. 0,2–0,25, suchego jasnego piasku ok. 0,4, śniegu ok. 0,8.
import * as THREE from "three";
import { swiatloMeczu as swiatloGry, type OpcjeSwiatla, type RodzajObrazu, type SwiatloMeczu } from "../../../../src/ui/mecz3d/swiatloMeczu";

const ODBITE: Record<RodzajObrazu, [number, number, number]> = { dzien: [0.56, 0.58, 0.47], zlota: [0.48, 0.45, 0.36], noc: [0.16, 0.17, 0.14], snieg: [0.42, 0.44, 0.47], deszcz: [0.13, 0.14, 0.13], mgla: [0.12, 0.13, 0.12], futsal: [0, 0, 0], plaza: [0.74, 0.68, 0.55] };
const uOdbite = { value: new THREE.Color(0, 0, 0) }, zrobione = new WeakSet<THREE.Material>();
/** Światła meczu z gry + światło odbite, włączone tylko na czas rysowania tej sceny. */
export function swiatloMeczu(scena: THREE.Scene, renderer: { toneMappingExposure: number }, o: OpcjeSwiatla): SwiatloMeczu {
  const w = swiatloGry(scena, renderer, o), c = ODBITE[w.rodzaj]; if (w.rodzaj === "futsal") { w.sw.hemi.intensity = 0.62; w.sw.hemi.color.set(0xcfd8e2); w.sw.hemi.groundColor.set(0xe2bd92); } /* hala: jasny parkiet oddaje ok. 40% światła opraw na ściany, dach i ludzi (dotąd ściany były prawie czarne) — MODEL */
  const przed = scena.onBeforeRender, po = scena.onAfterRender;
  scena.onBeforeRender = function (this: THREE.Object3D, ...a) { uOdbite.value.setRGB(c[0], c[1], c[2]); przed.apply(this, a); }; scena.onAfterRender = function (this: THREE.Object3D, ...a) { uOdbite.value.setRGB(0, 0, 0); po.apply(this, a); };
  if (typeof window !== "undefined") (window as unknown as { __odbite?: number[] }).__odbite = c; return w;
}
const KOD = "#include <lights_fragment_begin>\n#if defined( RE_IndirectDiffuse )\n  irradiance += uOdbite * (0.6 - 0.4 * dot(geometryNormal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)));\n#endif";
/** Dokłada światło odbite do materiałów osoby (skóra, strój, włosy, buty). Można wołać wielokrotnie — nowe materiały dojdą, stare zostają. */
export function doswietl(korzen: THREE.Object3D): void {
  korzen.traverse((x) => { const mm = (x as THREE.Mesh).material; if (!mm) return; for (const m of Array.isArray(mm) ? mm : [mm]) {
    if (zrobione.has(m) || !((m as THREE.MeshStandardMaterial).isMeshStandardMaterial || (m as THREE.MeshLambertMaterial).isMeshLambertMaterial)) continue; zrobione.add(m); const hak = m.onBeforeCompile, klucz = m.customProgramCacheKey;
    const nowy = (sh: THREE.WebGLProgramParametersWithUniforms, r: THREE.WebGLRenderer) => { hak.call(m, sh, r); if (sh.fragmentShader.includes("uOdbite") || !sh.fragmentShader.includes("#include <lights_fragment_begin>")) return; sh.uniforms.uOdbite = uOdbite; sh.fragmentShader = `uniform vec3 uOdbite;\n${sh.fragmentShader.replace("#include <lights_fragment_begin>", KOD)}`; };
    m.onBeforeCompile = nowy; m.customProgramCacheKey = () => { const t = m.onBeforeCompile; m.onBeforeCompile = hak; const k = klucz.call(m); m.onBeforeCompile = t; return `${k}|odbite`; }; m.needsUpdate = true; } });
}
