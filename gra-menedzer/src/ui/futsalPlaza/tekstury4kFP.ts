// Adapter potoku tekstur 4K dla hali i plaży — te same nazwy i znaczenie co wspólny fundament `ui/jakosc4k/tekstury3d.ts`
// (sesja 5, gałąź jeszcze nie scalona). PRZY SCALENIU: treść tego pliku zastąpić re-eksportem
//   export { zrodlo4k, dostosujTeksture } from "../jakosc4k/tekstury3d";
// (profil urządzenia, limit GPU i budżet pamięci zamiast prostego progu „lekka”). Do tego czasu: źródło 4096 px, lekka grafika 2048.
import * as THREE from "three";

export const ZRODLO_4K = 4096;
let _lekka = false;
/** Ustawia tryb lekkiej grafiki dla kolejnych tekstur (do czasu scalenia z profilem jakosc4k). */
export function ustawLekkaFP(l: boolean) { _lekka = l; }
/** Bok tekstury ze źródła 4K (profil 4K → 4096; lekka → 2048). */
export function zrodlo4k(_proporcja = 1): number { return _lekka ? ZRODLO_4K / 2 : ZRODLO_4K; }
/** Anizotropia i mipmapy trilinear (jak `dostosujTeksture` fundamentu 4K). */
export function dostosujTeksture<T extends THREE.Texture>(t: T, _renderer?: unknown, o: { nazwa?: string; scena?: string; mipmapy?: boolean } = {}): T {
  if (o.mipmapy !== false) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  t.anisotropy = _lekka ? 4 : 16; if (o.nazwa) t.name = o.nazwa; return t;
}
/** Rozmiar na telefonie zamiast pełnego (budżet pamięci karty) — wspólna reguła gry. */
export { naTelefonie } from "../jakosc4k/pamiecKarty";
