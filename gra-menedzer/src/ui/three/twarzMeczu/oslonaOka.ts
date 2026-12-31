// Osłona oka 4K: oko leży w oczodole, za powieką, rzęsami i łukiem brwiowym. Bez tego w dziennym świetle meczu słońce z góry
// świeciło prosto na białko (jaśniejsze od policzka), a rogówka odbijała całe niebo — brązowe oczy robiły się szare i szkliste.
//  • światła bezpośrednie: cień powieki (1,5 mm przed gałką), rzęs (6 mm, półprzezroczyste) i brwi (12 mm przed gałką, 14 mm wyżej)
//    liczony z kierunku światła w układzie głowy (bez mapy cieni: na małej gałce dawała pasy);
//  • światło otoczenia: z oczodołu widać mniej niż połowę nieba, reszta to skóra powiek — ciemniej i cieplej;
//  • odbicie na rogówce: niebo tylko w „oknie” między powieką i policzkiem.
// Koszt: dwa varyingi na małych siatkach oka, bez tekstur i bez atrybutów. Port WebGPU: renderer/portyPostaci.ts (oczy4k, rogowka4k).

const VARY = "varying vec3 vGoraO;\nvarying vec3 vPrzodO;\n";
const KIERUNKI = `#include <skinnormal_vertex>
#ifdef USE_SKINNING
vGoraO = normalMatrix * (skinMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; vPrzodO = normalMatrix * (skinMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz;
#else
vGoraO = normalMatrix * vec3(0.0, 1.0, 0.0); vPrzodO = normalMatrix * vec3(0.0, 0.0, 1.0);
#endif`;

/** `yO` — wyrażenie GLSL: wysokość punktu nad środkiem oka [m]. */
const OSLONA = (yO: string) => `
float oslonaOka(vec3 L) { // 0 — zasłonięte, 1 — światło dochodzi
  float w = dot(L, normalize(vGoraO)), p = max(dot(L, normalize(vPrzodO)), 0.08), t = w / p, y = (${yO}) * 1000.0; // t: nachylenie promienia, y [mm]
  if (t <= 0.0) return 1.0;
  float pow4 = smoothstep(-0.7, 0.9, y - (3.6 - 1.5 * t)), rz = smoothstep(-1.5, 1.5, y - (3.6 - 6.0 * t)) * 0.45, br = smoothstep(-2.5, 2.5, y - (14.0 - 12.0 * t));
  return (1.0 - pow4 * 0.9) * (1.0 - rz) * (1.0 - br * 0.92);
}
void RE_Direct_Oko(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  IncidentLight swO = directLight; swO.color *= oslonaOka(swO.direction);
  RE_Direct_Physical(swO, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Oko
`;

type Sh = { vertexShader: string; fragmentShader: string };
/** Doklejka do shadera gałki (`czesc` „galka”) albo rogówki; `yO` — wysokość punktu nad środkiem oka [m] (wyrażenie z varyingów). */
export function doklejOsloneOka(sh: Sh, czesc: "galka" | "rogowka", yO: string): void {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + VARY).replace("#include <skinnormal_vertex>", KIERUNKI);
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + VARY)
    .replace("#include <lights_physical_pars_fragment>", "#include <lights_physical_pars_fragment>\n" + OSLONA(yO))
    .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + (czesc === "galka"
      ? "{ vec3 aO = reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(1e-3)); float iO = dot(aO, vec3(0.3, 0.6, 0.1)); reflectedLight.indirectDiffuse = diffuseColor.rgb * mix(aO, iO * vec3(1.02, 1.0, 0.98), 0.85); } /* białko bez zielonego odbicia trawy */ reflectedLight.indirectDiffuse *= mix(vec3(0.6, 0.52, 0.47), vec3(1.05, 1.03, 1.02), tO.a); // oczodół i powieki: mniej nieba, światło odbite od skóry; tęczówkę rozjaśnia rogówka, która zbiera światło jak soczewka"
      : `{ float eO = dot(reflect(-geometryViewDir, geometryNormal), normalize(vGoraO)); // odbicie nieba tylko w szparze między powieką i policzkiem
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, vec3(dot(reflectedLight.indirectSpecular, vec3(0.3, 0.6, 0.1))), 0.6);
  reflectedLight.indirectSpecular *= (1.0 - 0.9 * smoothstep(0.12, 0.5, eO)) * (1.0 - 0.7 * smoothstep(-0.15, -0.5, eO)); }`));
}
