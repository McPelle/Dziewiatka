// 2.2.0 UBIÓR: strój na planie średnim i dalekim (kamera TV) z tymi samymi szczegółami co z bliska: fałdy koszulki i spodenek (te same mapy z symulacji tkaniny),
// getr opuszczony na tej samej wysokości (dotąd z daleka każdy miał getry pod kolano). Bez fałd koszulka w skręcie wyglądała jak naciągnięta guma.
import * as THREE from "three";
import { GLSL_FALDY_4K, mapaFald, OKNO_FALD, OSIE_TKANINY_DEKL, OSIE_TKANINY_VERT } from "./strojFaldy4k";

/** `getry` — materiał getrów planu bliskiego (te same uniformy progu i koloru skóry, więc zmiana na żywo działa też z daleka). */
export function szczegolyStrojuLod(m: THREE.Material, getry: THREE.Material | undefined): void {
  if (typeof document === "undefined") return; const pop = m.onBeforeCompile.bind(m), klucz = m.customProgramCacheKey(), G = (getry?.userData ?? {}) as { uProg?: { value: number }; kolorSkoryNogi?: { value: THREE.Color } };
  const uProg = G.uProg ?? { value: 9 }, uSk = G.kolorSkoryNogi ?? { value: new THREE.Color(0xc99a78) };
  m.onBeforeCompile = (sh, r) => { pop(sh, r);
    Object.assign(sh.uniforms, { uSdF: { value: mapaFald("koszulka") }, uSdFs: { value: mapaFald("spodenki") }, uSdO: { value: new THREE.Vector4(...OKNO_FALD.koszulka) }, uSdOs: { value: new THREE.Vector4(...OKNO_FALD.spodenki) }, uSdProg: uProg, uSdSk: uSk });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float _czesc; varying float vSdCz; varying vec3 vTkPoz; varying vec3 vTkNrm; " + OSIE_TKANINY_DEKL).replace("#include <begin_vertex>", "#include <begin_vertex>\nvSdCz = _czesc; vTkPoz = position; vTkNrm = normal;" + OSIE_TKANINY_VERT);
    const blok = (tex: string, okno: string, sila: string) => GLSL_FALDY_4K.replace(/uTkFaldy4/g, tex).replace(/uTkOkno/g, okno).replace(/uTkSila/g, sila).replace(/uTkRuch/g, "0.6");
    sh.fragmentShader = "varying float vSdCz; varying vec3 vTkPoz; varying vec3 vTkNrm; " + OSIE_TKANINY_DEKL + " float tkBruzda = 0.5; uniform sampler2D uSdF; uniform sampler2D uSdFs; uniform vec4 uSdO; uniform vec4 uSdOs; uniform float uSdProg; uniform vec3 uSdSk;\n" + sh.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\nif (abs(vSdCz - 6.0) < 0.2 && vTkPoz.y > uSdProg) diffuseColor.rgb = uSdSk; // getr opuszczony")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nif (abs(vSdCz - 4.0) < 0.2) ${blok("uSdF", "uSdO", "1.0")} else if (abs(vSdCz - 5.0) < 0.2 || abs(vSdCz - 11.0) < 0.2) ${blok("uSdFs", "uSdOs", "0.9")}`)
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\n{ float c = mix(1.0, smoothstep(-0.05, 0.62, tkBruzda), 0.75); reflectedLight.indirectDiffuse *= c; reflectedLight.directDiffuse *= mix(1.0, c, 0.5); }"); };
  m.customProgramCacheKey = () => klucz + "|sd2"; m.userData.uSdProg = uProg; m.userData.uSdSk = uSk;
}
