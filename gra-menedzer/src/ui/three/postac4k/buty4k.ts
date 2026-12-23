// Postać 4K (sesja 5, 2.1.20): dwa rodzaje korków na nowym ciele — niski (kołnierz pod kostką, nad butem widać skarpetę
// antypoślizgową, która wchodzi do buta) i „ze skarpetą” (dzianinowy kołnierz obejmujący kostkę: część „KolnierzButa” z GLB).
// Rodzaj z DNA osoby (stały: ta sama osoba ma zawsze te same korki — w każdej scenie i karierze), kolor dzianiny z cholewki.
import * as THREE from "three";
import { nalozTkanine } from "../zasoby/tkaniny";

/** Udział zawodników w korkach z dzianinowym kołnierzem (praktyka zawodowa: wyraźna mniejszość). */
export const UDZIAL_KOLNIERZA = 0.35;

/** Czy osoba gra w korkach „ze skarpetą” (dzianinowy kołnierz) — czysta funkcja hasza DNA. */
export function korekZeSkarpeta(h0: number): boolean {
  return ((h0 >>> 11) % 1000) / 1000 < UDZIAL_KOLNIERZA;
}

/** Materiał dzianinowego kołnierza: kolor cholewki, matowa dzianina (splot jak na getrach). */
export function materialKolnierzaButa(kolor: string, lekka: boolean): THREE.Material {
  const M = lekka ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const m = new M({ color: new THREE.Color(kolor).multiplyScalar(0.92) });
  if ("roughness" in m) { (m as THREE.MeshStandardMaterial).roughness = 0.9; (m as THREE.MeshStandardMaterial).metalness = 0; }
  m.userData.kolnierzButa = true;
  if (!lekka) nalozTkanine(m, "getry");
  return m;
}

/** Sznurówki 3D (część „Sznurowki” z GLB): widoczne przy sznurowaniu środkowym; krój „bez sznurówek” (2) i „boczne
 *  sznurowanie” (3) z generatora korków — bez poprzeczek 3D (boczne zostaje malowane w shaderze cholewki). */
export function sznurowkiWidoczne(kroj: number | undefined): boolean {
  return kroj !== 2 && kroj !== 3;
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
