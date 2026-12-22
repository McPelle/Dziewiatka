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
