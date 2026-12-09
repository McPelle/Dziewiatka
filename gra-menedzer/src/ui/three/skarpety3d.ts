// Skarpety antypoślizgowe (grip socks) pod getrem ciętym nad kostką — łatka 1.4 (zgłoszenie gracza: „Brak skarpet antypoślizgowych”).
//
// Siatka piłkarza z Blendera ma osobną część „Skarpety” (0,113–0,188 m: pas nad butem, dolna krawędź nałożona na kołnierz buta
// przez korki3d.nakladkaGetra) i „Getry” (0,188–0,506 m). Linia 0,188 m to dokładnie miejsce, w którym zawodnicy tną getr nad
// kostką. Nawyk (cięte / klasyczne) i kolor skarpety z generatora (engine/kompletMeczowy/getry.ts: skarpetyZawodnika, przepisy
// IFAB 4.2 i UEFA 42.01c — w ligach centralnych w kolorze getra albo pod taśmą w tym kolorze).
//
// Wygląd — proceduralnie w shaderze, zero tekstur i zero dodatkowych siatek (słabe telefony: ten sam program dla wszystkich
// postaci, kilka instrukcji na fragment, tylko na pasie 7 cm nad butem):
//   • skarpeta cięta: ściągacz u góry (poziome prążki), gumowe kropki antypoślizgowe na pięcie i bokach nad butem (podeszwa
//     z kropkami siedzi w bucie), dzianina lekko jaśniejsza/ciemniejsza od getra;
//   • taśma: skarpeta owinięta taśmą w kolorze getra (ukośne zakładki, połysk), bez kropek;
//   • obręb getra: dolna krawędź ciętego getra (cień pod krawędzią i jaśniejsza nitka obszycia) — uniform w materiale getrów;
//   • klasyczne getry: część „Skarpety” dostaje materiał getrów (jednolity getr od kolana do buta, ta sama tkanina).
import * as THREE from "three";
import { nawykSkarpet, SKARPETA_BIALA, SKARPETA_CZARNA, type StylSkarpet } from "../../engine/kompletMeczowy/getry";

/** Górna krawędź części „Skarpety” = dolna krawędź getra ciętego (m, model w pozie spoczynkowej). */
export const LINIA_CIECIA = 0.1883;

export interface OpcjeSkarpet3d { styl: StylSkarpet; kolor: string; tasma: boolean }

/** Styl i kolor skarpet postaci, gdy scena nie podała ubioru (trening, szatnia, sceny bez generatora ubioru): nawyk z DNA/klucza
 *  osoby — ten sam co w meczu; kolor wg ulubionego (bez przepisu ligi — treningi i sceny poza meczem). */
export function skarpetyDomyslne(o: { osoba?: string; seed: number; dna?: number; getry: string; skarpety?: string; skarpetyStyl?: StylSkarpet; skarpetyTasma?: boolean; rola?: string }): OpcjeSkarpet3d {
  const n = nawykSkarpet({ id: o.osoba ?? `seed:${o.seed}`, dna: o.dna }, o.rola === "bramkarz");
  const styl = o.skarpetyStyl ?? n.styl;
  const kolor = o.skarpety ?? (styl === "klasyczne" ? o.getry : n.ulubiony === "biale" ? SKARPETA_BIALA : n.ulubiony === "czarne" ? SKARPETA_CZARNA : o.getry);
  return { styl, kolor, tasma: !!o.skarpetyTasma };
}

/** Kolor gumowych kropek: na jasnej skarpecie szare, na ciemnej jasnoszare (silikon). */
function kolorKropek(c: THREE.Color): THREE.Color {
  const j = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return j > 0.5 ? c.clone().multiplyScalar(0.62) : c.clone().lerp(new THREE.Color(0.62, 0.62, 0.64), 0.55);
}

/** Materiał skarpety antypoślizgowej (cięty getr) — jeden program dla wszystkich postaci (uniform taśmy, kolory jako uniformy). */
export function materialSkarpety(o: OpcjeSkarpet3d, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: o.kolor }) as THREE.MeshStandardMaterial;
  if ("roughness" in m) { m.roughness = o.tasma ? 0.42 : 0.82; m.metalness = 0; }
  const uKrop = { value: kolorKropek(m.color) }, uTasma = { value: o.tasma ? 1 : 0 };
  m.userData.skarpety = { uKrop, uTasma };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uKrop = uKrop; sh.uniforms.uTasma = uTasma;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPSk;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPSk = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vPSk; uniform vec3 uKrop; uniform float uTasma;")
      .replace("#include <color_fragment>", `#include <color_fragment>
{
  float y = vPSk.y;
  if (uTasma > 0.5) {
    // taśma owinięta spiralnie: ukośne zakładki co ~1,4 cm (ciemniejsza krawędź) i lekki połysk
    float f = fract(y * 72.0 + vPSk.x * 22.0 + vPSk.z * 9.0);
    diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.88, 0.97, f) + 0.05 * smoothstep(0.2, 0.5, f) * (1.0 - smoothstep(0.5, 0.8, f));
  } else {
    // inna dzianina niż getr (gęsty, matowy splot): o ton ciemniejsza — przy skarpecie w kolorze getra linia cięcia nadal widoczna
    diffuseColor.rgb *= 0.9;
    // ściągacz u góry skarpety (poziome prążki 1,2 cm pod linią cięcia getra)
    float sci = smoothstep(${(LINIA_CIECIA - 0.014).toFixed(4)}, ${(LINIA_CIECIA - 0.011).toFixed(4)}, y);
    diffuseColor.rgb *= 1.0 - sci * 0.10 * (0.5 + 0.5 * sin(y * 1700.0));
    // gumowe kropki antypoślizgowe: pięta i boki tuż nad butem (z przodu skarpeta gładka), siatka przesunięta co drugi rząd
    vec2 q = vec2(vPSk.x * 95.0 + vPSk.z * 40.0, y * 95.0); q.x += 0.5 * mod(floor(q.y), 2.0);
    float d = length(fract(q) - 0.5);
    float strefa = (1.0 - smoothstep(-0.012, 0.018, vPSk.z)) * (1.0 - smoothstep(0.152, 0.162, y)) * smoothstep(0.112, 0.118, y);
    diffuseColor.rgb = mix(diffuseColor.rgb, uKrop, strefa * (1.0 - smoothstep(0.2, 0.27, d)));
  }
}`);
  };
  m.customProgramCacheKey = () => `skarpetyGrip${lekka ? "L" : ""}`;
  return m;
}

/** Zmiana koloru skarpety w locie (zmiana kompletu; skarpeta w kolorze getra). */
export function kolorSkarpety3d(m: THREE.Material | undefined, kolor: string) {
  const mm = m as THREE.MeshStandardMaterial | undefined, ud = mm?.userData.skarpety as { uKrop: { value: THREE.Color } } | undefined;
  if (!mm || !ud) return; mm.color.set(kolor); ud.uKrop.value.copy(kolorKropek(mm.color));
}

/** Fragment GLSL obrębu getra ciętego: wstawiany do materiału getrów (pilkarzModel.materialGetrow) — `vYM` to wysokość w modelu,
 *  `uCiete` (0/1) — czy getr jest cięty nad kostką. Cień 7 mm nad krawędzią i jaśniejsza nitka obszycia. */
export const OBREB_GETRA_GLSL = `if (uCiete > 0.5 && vYM < ${(LINIA_CIECIA + 0.014).toFixed(4)}) diffuseColor.rgb *= vYM < ${(LINIA_CIECIA + 0.004).toFixed(4)} ? 0.55 : (vYM < ${(LINIA_CIECIA + 0.0065).toFixed(4)} ? 1.22 : 0.86);`;
