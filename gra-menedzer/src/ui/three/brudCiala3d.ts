// 2.2.0 UBIÓR (G4 / LZ1, reszta): brud, krew i pot NA CIELE — skóra (kolano, łokieć, dłoń, twarz), rękawice bramkarza i włosy. Te same plamy
// i ta sama tekstura co na stroju (zasoby/tkaniny), osobna lista na osobę, bo zmiana kompletu nie myje skóry.
// WZÓR: mokre włosy ciemnieją i sklejają się w kosmyki — film wody odbija światło z powrotem do włosa (ece.ncsu.edu/2024/why-do-things-look-darker-when-theyre-wet,
// sciencefocus.com/science/why-does-hair-get-darker-when-wet). Krew na stroju — zawodnik schodzi i zmienia rzecz (IFAB, Przepisy 4 i 5; opis: community.thefa.com „Treatment of Injured Players”).
// NIEPOTWIERDZONE (MODEL): siła ściemnienia włosów od potu, kształt i wielkość plam krwi.
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import { WILGOC_SKORY } from "./skoraJednolita";
import { oznaczTSL } from "./renderer/zgodnosc";
import { nowePlamy, wstawPlame, teksturaBrudu, GLSL_PLAMA, type Plama } from "./zasoby/tkaniny";

export interface StanCiala { /** strój na dalszych planach (jedna bryła StrojLod — koszulka, spodenki i getry razem) */ strojLod: { plamy: { value: THREE.Vector4[] }; plamyR: { value: THREE.Vector4[] } }; plamy: { value: THREE.Vector4[] }; plamyR: { value: THREE.Vector4[] }; brudTex: THREE.Texture; /** pot na włosach 0..1 */ wlosy: { value: number } }
const CIALO = new Set(["Skora", "Przedramie", "Dlonie", "Stopy", "NadgarstekRekawic", "MankietRekawic", "SkoraLod"]);
const stanCiala = (r: Rig | undefined) => r?.korzen.userData.brudCiala as StanCiala | undefined;

/** Podpina plamy do skóry i rękawic oraz wilgoć do włosów. Wołać raz, przy budowie postaci (przed pierwszym rysowaniem) — później to tylko uniformy. */
export function przygotujCialo(rig: Rig | undefined): number {
  if (!rig || stanCiala(rig) || typeof document === "undefined") return 0;
  const st: StanCiala = { strojLod: nowePlamy(), ...nowePlamy(), brudTex: teksturaBrudu(), wlosy: { value: 0 } }; rig.korzen.userData.brudCiala = st; const juz = new Set<THREE.Material>(); let n = 0;
  rig.korzen.traverse((o) => { const ms = o as THREE.Mesh, cz = String(ms.userData.czesc ?? ""), wl = cz.startsWith("Wlosy"), sl = cz === "StrojLod"; if (!ms.isMesh || Array.isArray(ms.material) || !(wl || sl || CIALO.has(cz))) return;
    const m = ms.material as THREE.Material; if (juz.has(m)) return; juz.add(m); n++;
    if (m.userData.brudCiala && m.userData.brudCiala !== st) return; // materiał wspólny z inną osobą — nie przejmować
    const zwykly = !m.userData.tsl && !Object.prototype.hasOwnProperty.call(m, "onBeforeCompile"); m.userData.brudCiala = st; if (sl) m.userData.brudStroju = st.strojLod; if (zwykly) oznaczTSL(m, "tkanina", {}); /* bez własnego shadera: port WebGPU = zwykły materiał + plamy */ const pop = m.onBeforeCompile.bind(m), wlasny = Object.prototype.hasOwnProperty.call(m, "customProgramCacheKey") ? m.customProgramCacheKey.bind(m) : null, zrodlo = m.onBeforeCompile.toString(), klucz = () => (wlasny ? wlasny() : zrodlo); // domyślny klucz to treść onBeforeCompile — zapamiętana sprzed podmiany, inaczej różne materiały dostałyby wspólny program
    const przed = (sh: THREE.WebGLProgramParametersWithUniforms, kod: string) => { sh.fragmentShader = sh.fragmentShader.replace(/#include <lights_(physical|lambert)_fragment>/, (t) => `${kod}\n${t}`); };
    m.onBeforeCompile = (sh, r) => { pop(sh, r);
      if (wl) { sh.uniforms.uBcWl = st.wlosy; sh.uniforms.uBcDeszcz = WILGOC_SKORY; const karty = sh.fragmentShader.includes("gKolW");
        sh.fragmentShader = "uniform float uBcWl; uniform float uBcDeszcz;\n" + sh.fragmentShader;
        przed(sh, `{ float mw = max(uBcWl * 0.9, uBcDeszcz); diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.0 + 0.25 * mw)) * (1.0 - 0.4 * mw);${karty ? " gKolW *= 1.0 - 0.4 * mw;" : ""}${"roughness" in m ? " roughnessFactor *= 1.0 - 0.4 * mw;" : ""} }`); return; }
      const pl = sl ? st.strojLod : st; sh.uniforms.uBcP = pl.plamy; sh.uniforms.uBcR = pl.plamyR; sh.uniforms.uBcTex = { value: st.brudTex };
      sh.vertexShader = "varying vec3 vBcPoz; varying float vBcNx;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvBcPoz = position; vBcNx = normal.x;");
      const glowa = sh.fragmentShader.includes("gTwWl"); if (glowa) { sh.uniforms.uBcWl = st.wlosy; sh.uniforms.uBcDeszcz = WILGOC_SKORY; } // krótkie włosy są namalowane na skórze głowy — też mokną (gTwWl istnieje tylko z SKORA_4K; słaby telefon bez tego)
      sh.fragmentShader = (glowa ? "uniform float uBcWl; uniform float uBcDeszcz;\n" : "") + "varying vec3 vBcPoz; varying float vBcNx; uniform sampler2D uBcTex; uniform vec4 uBcP[8]; uniform vec4 uBcR[8];\n" + sh.fragmentShader;
      przed(sh, `{ float bcBl = 0.0, bcKr = 0.0; float ax = smoothstep(0.35, 0.85, abs(vBcNx)); ${GLSL_PLAMA("vBcPoz", "uBcTex", "uBcP", "uBcR", "bcBl", "bcKr")}${"roughness" in m ? " roughnessFactor = mix(mix(roughnessFactor, 0.85, bcBl), 0.16, bcKr);" : ""}${glowa ? "\n#if defined(SKORA_4K) && defined(STANDARD)\n { float mw = max(uBcWl * 0.9, uBcDeszcz) * gTwWl; diffuseColor.rgb *= 1.0 - 0.45 * mw; roughnessFactor *= 1.0 - 0.3 * mw; }\n#endif\n" : ""} }`); };
    m.customProgramCacheKey = () => klucz() + (wl ? "|bcW2" : "|bc6"); m.needsUpdate = true; });
  return n;
}
export function plamaNaCiele(rig: Rig | undefined, p: Plama): void { const s = stanCiala(rig); if (s) wstawPlame(s.plamy.value, s.plamyR.value, p); }
export function plamaNaStrojuLod(rig: Rig | undefined, p: Plama): void { const s = stanCiala(rig)?.strojLod; if (s) wstawPlame(s.plamy.value, s.plamyR.value, p); }
export function czystyStrojLod(rig: Rig | undefined): void { const s = stanCiala(rig)?.strojLod; if (s) for (const r of s.plamyR.value) r.set(0, 0, 0, 0); }
export function potWlosow(rig: Rig | undefined, pot: number): void { const s = stanCiala(rig); if (s) s.wlosy.value = Math.min(1, Math.max(0, pot)); }
/** Po opatrzeniu rany krew zmyta ze skóry, brud zostaje. */
export function zmyjKrew(rig: Rig | undefined): void { const s = stanCiala(rig); if (s) for (const r of s.plamyR.value) if (r.x > 2.5) r.set(0, 0, 0, 0); }
