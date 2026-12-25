// Daleki tłum w obrazie TV (sesja 4 — właściciel światła i obrazu sceny meczu). Materiał kibica z atlasu (stadion3d, sesja 5/7)
// zostaje bez zmian; scena dokłada na końcu shadera jeden krok „optyki kamery”:
//  • z odległości (osoba ≤ ~8 px wysokości) sąsiedzi zlewają się w ton sektora — w transmisji (Gra B N1, N4) daleka trybuna to
//    miękka faktura, nie mozaika ostrych prostokątów w barwach koszulek (zgłoszenie: bloki pikseli nocą, W2);
//  • na kilka pikseli kafle domykają się w pionie (bez czarnych szczelin rzędów, które dawały „kratkę”);
//  • nocą misa ciemna (N4): jasność tłumu mnożona — boisko w świetle jupiterów, trybuny w półmroku.
// Bez nowych tekstur i wywołań rysowania; mechanika bez zmian. Liczby to MODEL dobrany pomiarem zrzutów W1/W2 (scripts/mecz3d).
import * as THREE from "three";
import { KIBICE_WIER } from "../three/zasoby/kibice";

/** udział barwy klubu w tonie dalekiego tłumu (reszta — neutralne kurtki). MODEL (S7: szaliki ~20–30%). */
export const DOMIESZKA_KLUBU = 0.25;
export interface UstawieniaTlumuTV { /** udział barwy klubu (domyślnie DOMIESZKA_KLUBU) */ domieszka?: number; /** 0…1 — siła zlewania dalekiego tłumu */ dal: number; /** mnożnik jasności tłumu (noc < 1) */ jasnosc: number; /** mnożnik końcowy (po świetle i emisji; noc < 1) */ koniec?: number; /** ton sektora (liniowy RGB) */ ton: THREE.Color }

/** Podpina krok „optyki TV” pod materiały kibiców z atlasu w grupie stadionu. Zwraca uniformy (zmiana w locie) i liczbę materiałów. */
export function tlumTV(grupa: THREE.Object3D, u: UstawieniaTlumuTV): { uniformy: { uDalTlum: { value: number }; uJasTlum: { value: number }; uTonTlum: { value: THREE.Color }; uKonTlum: { value: number }; uDomTlum: { value: number } }; materialy: number } {
  const uniformy = { uDalTlum: { value: u.dal }, uJasTlum: { value: u.jasnosc }, uTonTlum: { value: u.ton.clone() }, uKonTlum: { value: u.koniec ?? 1 }, uDomTlum: { value: u.domieszka ?? DOMIESZKA_KLUBU } };
  const widziane = new Set<THREE.Material>();
  grupa.traverse((x) => {
    const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    for (const m of Array.isArray(mm) ? mm : mm ? [mm] : []) {
      if (widziane.has(m)) continue;
      const klucz = m.customProgramCacheKey?.() ?? "";
      if (!/^kibic-atlas/.test(klucz)) continue;
      widziane.add(m);
      const poprz = m.onBeforeCompile.bind(m);
      m.onBeforeCompile = (sh, r) => {
        poprz(sh, r);
        Object.assign(sh.uniforms, uniformy);
        sh.fragmentShader = "uniform float uDalTlum; uniform float uJasTlum; uniform vec3 uTonTlum; uniform float uKonTlum; uniform float uDomTlum;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", "gl_FragColor.rgb *= uKonTlum; // noc: także emisja (rozbłysk jupiterów na tłumie S7)\n#include <dithering_fragment>").replace("#include <alphatest_fragment>", `
#ifdef USE_MAP
{ float pxT = fwidth(vMapUv.y) * ${KIBICE_WIER}.0;            // ułamek kafla na piksel (1 / wysokość osoby w px)
  float f = smoothstep(0.06, 0.3, pxT) * uDalTlum;             // od ~16 px w dół: zlewanie w ton sektora
  float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  // 2.1.25 (S7): ton z daleka to ciemne kurtki (czarna, granat, grafit, beż — z ziarna osoby vInd, bez losowania w klatce), barwa
  // klubu tylko domieszką (szaliki) — wcześniej cały sektor w barwie gospodarzy (Lech: niebieskoszary jak krzesełka → zajęte = puste)
  float hK = fract(vInd * 13.73 + 0.17);
  vec3 kurtkaT = hK < 0.3 ? vec3(0.015, 0.015, 0.017) : hK < 0.55 ? vec3(0.011, 0.016, 0.033) : hK < 0.8 ? vec3(0.042, 0.045, 0.05) : vec3(0.26, 0.19, 0.12);
  vec3 zlany = mix(vec3(l), mix(kurtkaT, uTonTlum, uDomTlum), 0.55); // jasność osoby zostaje (faktura), barwa — kurtka z domieszką klubu
  diffuseColor.rgb = mix(diffuseColor.rgb, zlany, f * 0.8);
  diffuseColor.a = mix(diffuseColor.a, 1.0, smoothstep(0.15, 0.32, pxT) * uDalTlum); // domknięcie rzędów (bez kratki)
}
#endif
diffuseColor.rgb *= uJasTlum;
#include <alphatest_fragment>`);
      };
      const kl = klucz; m.customProgramCacheKey = () => kl + "-tv"; m.needsUpdate = true;
    }
  });
  return { uniformy, materialy: widziane.size };
}

/** Noc (N4): misa stadionu w półmroku — mnożnik jasności materiałów konstrukcji trybun i dachu (bez świateł, LED-ów i murawy).
 *  Krok na końcu shadera, materiały sesji 7 bez zmian (klucz programu „-noc”). Zwraca uniform (zmiana w locie) i liczbę materiałów. */
export function misaNocaTV(grupa: THREE.Object3D, jasnosc: number, jasKrzesel = jasnosc): { uJasMisy: { value: number }; uJasKrzesel: { value: number }; materialy: number; krzesla: number } {
  const uJasMisy = { value: jasnosc }, uJasKrzesel = { value: jasKrzesel }, widziane = new Set<THREE.Material>(); let krzesla = 0;
  const RE = /^(trybun|dach|trybuna-modulowa)/;
  grupa.traverse((x) => {
    const mesh = x as THREE.Mesh; if (!mesh.isMesh || /swiatl/i.test(x.name)) return;
    // 2.1.24 (S7): krzesełka (siatki instancjonowane trybun, klucz programu „…krzesla…”) — wcześniej poza misą: nocą jasne puste
    // krzesła przy ciemnych kibicach; łapane po kluczu programu (nazwa siatki może nie zaczynać się od „trybun”)
    const wTrybunie = RE.test(x.name);
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!m || widziane.has(m) || (m as THREE.MeshBasicMaterial).isMeshBasicMaterial) continue;
      const kl = m.customProgramCacheKey?.() ?? "", krz = /krzesla-nocWys/.test(kl); // „trybuna-krzesla” to konstrukcja (misa)
      if (/^kibic-atlas/.test(kl) || (!wTrybunie && !krz)) continue; // kibice — własny mnożnik (tlumTV)
      widziane.add(m); if (krz) krzesla++;
      const poprz = m.onBeforeCompile.bind(m), u = krz ? uJasKrzesel : uJasMisy;
      m.onBeforeCompile = (sh, r) => {
        poprz(sh, r); sh.uniforms.uJasMisy = u;
        sh.fragmentShader = "uniform float uJasMisy;\n" + sh.fragmentShader.replace("#include <dithering_fragment>", "gl_FragColor.rgb *= uJasMisy;\n#include <dithering_fragment>");
      };
      m.customProgramCacheKey = () => kl + "-noc"; m.needsUpdate = true;
    }
  });
  return { uJasMisy, uJasKrzesel, materialy: widziane.size, krzesla };
}
