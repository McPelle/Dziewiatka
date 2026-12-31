// Postać 4K (sesja 5, 2.1.20): dwa rodzaje korków na nowym ciele — niski (kołnierz pod kostką, nad butem widać skarpetę
// antypoślizgową, która wchodzi do buta) i „ze skarpetą” (dzianinowy kołnierz obejmujący kostkę: część „KolnierzButa” z GLB).
// Rodzaj z DNA osoby (stały: ta sama osoba ma zawsze te same korki — w każdej scenie i karierze), kolor dzianiny z cholewki.
import * as THREE from "three";

/** Udział zawodników w korkach z dzianinowym kołnierzem (praktyka zawodowa: wyraźna mniejszość). */
export const UDZIAL_KOLNIERZA = 0.35;

/** Czy osoba gra w korkach „ze skarpetą” (dzianinowy kołnierz) — czysta funkcja hasza DNA. */
export function korekZeSkarpeta(h0: number): boolean {
  return ((h0 >>> 11) % 1000) / 1000 < UDZIAL_KOLNIERZA;
}

/** Materiał dzianinowego kołnierza: kolor cholewki, matowa dzianina (splot jak na getrach). */
/** `gora` — barwa kołnierza pary: dzianina zaczyna się w kolorze cholewki i ku górze przechodzi w kolor kołnierza. */
export function materialKolnierzaButa(kolor: string, lekka: boolean, gora = kolor): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: new THREE.Color(kolor).multiplyScalar(0.92) });
  if ("roughness" in m) { (m as THREE.MeshStandardMaterial).roughness = 0.9; (m as THREE.MeshStandardMaterial).metalness = 0; }
  m.userData.kolnierzButa = true;
  prazkiKolnierza(m as THREE.MeshStandardMaterial, new THREE.Color(gora).multiplyScalar(0.92), lekka);
  return m;
}
/** Prążki dzianiny kołnierza-skarpety: pionowy ściągacz, u góry gęstsza opaska z równym brzegiem (UV: u dookoła, v od buta w górę). */
function prazkiKolnierza(m: THREE.MeshStandardMaterial, gora: THREE.Color, lekka: boolean): void {
  m.onBeforeCompile = (sh) => { sh.uniforms.uKoG = { value: gora };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vKoU;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKoU = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vKoU; uniform vec3 uKoG; float gKoH = 0.0;").replace("#include <map_fragment>", `#include <map_fragment>
{ diffuseColor.rgb = mix(diffuseColor.rgb, uKoG, smoothstep(0.20, 0.46, vKoU.y)); float o = smoothstep(0.560, 0.575, vKoU.y), f = mix(96.0, 150.0, o), a = vKoU.x * f, s = 1.0 - smoothstep(0.25, 0.8, fwidth(vKoU.x) * f), z = abs(fract(a) - 0.5) * 2.0, oc = 0.5 + 0.5 * cos(6.2832 * (vKoU.y * mix(62.0, 90.0, o) + z * 0.5)); gKoH = (smoothstep(0.1, 0.75, 1.0 - z) * (0.8 + 0.2 * oc)) * s + 0.6 * (1.0 - s); gKoH -= 0.8 * (1.0 - smoothstep(0.0, 0.010, abs(vKoU.y - 0.567))); diffuseColor.rgb *= 0.60 + 0.46 * gKoH; }`)
      ;
    if (!lekka) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{ float hh = gKoH * 0.00055; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2)); }`);
  };
  m.customProgramCacheKey = () => `kolnierz-buta-prazki-2${lekka ? "L" : ""}`;
}

/** Sznurówki 3D (część „Sznurowki”): każdy krój poza „bez sznurówek” (2); „boczne sznurowanie” (3) ma własną siatkę po zewnętrznej stronie (korki4k). */
export function sznurowkiWidoczne(kroj: number | undefined): boolean {
  return kroj !== 2;
}
/** Kołnierz-skarpeta wprost z kroju pary (karta sprzętu = model 3D); osoba bez pary z generatora — jak dotąd z DNA. */
export function kolnierzWidoczny(kroj: number | undefined, h0: number, skarpeta?: boolean): boolean {
  return skarpeta ?? (kroj == null ? korekZeSkarpeta(h0) : kroj === 1);
}

/** Materiał sznurówek: kolor pary z generatora korków (jak w shaderze cholewki), inaczej akcent buta; matowa plecionka. */
export function materialSznurowek(kolor: string, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: new THREE.Color(kolor) });
  if ("roughness" in m) { (m as THREE.MeshStandardMaterial).roughness = 0.75; (m as THREE.MeshStandardMaterial).metalness = 0; }
  m.userData.sznurowki = true;
  return m;
}

/** Kolor sznurówek: z generatora korków (para), inaczej kontrast do cholewki (jasne na ciemnej, ciemne na jasnej). */
export function kolorSznurowek(wzorSzn: string | undefined, gorna: string): string {
  if (wzorSzn) return wzorSzn;
  const c = new THREE.Color(gorna); return c.r * 0.3 + c.g * 0.59 + c.b * 0.11 > 0.55 ? "#1c1c1c" : "#eeeeee";
}
