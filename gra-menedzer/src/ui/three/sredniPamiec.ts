// 2.3.0, pamięć karty na „Średnim”. JEDEN WARUNEK dla całej łatki: tylko profil „sredni”. „Słaby”, „Wysoki” i 4K nie przechodzą przez żadną z tych dróg, więc zostają takie, jakie były.
import * as THREE from "three";
import { profilAktywny } from "../jakosc4k/profil";

export const naSrednim = (): boolean => profilAktywny().profil === "sredni" && !(globalThis as { __bezSredniej?: boolean }).__bezSredniej; /* wyłącznik do porównań w próbach */

/** Zdjęcie skóry wbudowane w modele postaci (2048 × 2048) zmniejszone do 1024, zanim pierwszy raz trafi na kartę: 1,3 zamiast 5,3 MB po kompresji, a bez kompresji (na czas kodowania) 5,3 zamiast 21,3 MB.
 *  Rysy twarzy, pory, zarost i brwi mają własne mapy, a tu jest tylko łagodny odcień skóry całego ciała. */
const BOK = 1024;
export async function mniejszaSkora(model: THREE.Object3D): Promise<void> {
  if (!naSrednim() || typeof createImageBitmap !== "function" || (globalThis as { __pelnaSkora?: boolean }).__pelnaSkora) return; const T = new Set<THREE.Texture>();
  model.traverse((x) => { const m = (x as THREE.Mesh).material; for (const q of !m ? [] : Array.isArray(m) ? m : [m]) { const t = (q as THREE.MeshStandardMaterial).map, im = t?.image as { width?: number; height?: number } | undefined; if (t && im?.width === 2048 && im.height === 2048) T.add(t); } });
  for (const t of T) { const im = t.image as ImageBitmap; try { const w = await createImageBitmap(im, { resizeWidth: BOK, resizeHeight: BOK, resizeQuality: "high", premultiplyAlpha: "none", colorSpaceConversion: "none" }); if (w.width !== BOK) { w.close(); continue; } /* stara przeglądarka pomija zmniejszanie */ if (t.version > 0) t.dispose(); t.image = w; t.needsUpdate = true; im.close?.(); } catch { /* zostaje 2048 */ } }
}

/** Nazwa klubu na plecach sztabu i rezerwowych (768 × 288, 1,2 MB): dotąd osobny, identyczny obraz u każdej osoby (przy ławce 8 sztuk = 9 MB). Ten sam napis w tym samym kolorze leży na karcie raz; znika razem z ostatnią osobą. */
const napisy = new Map<string, WeakRef<THREE.CanvasTexture>>();
export function obrazNazwy(klucz: string, c: HTMLCanvasElement): THREE.CanvasTexture {
  if (!naSrednim() || typeof WeakRef === "undefined") return new THREE.CanvasTexture(c); const z = napisy.get(klucz)?.deref(); if (z) return z;
  const t = new THREE.CanvasTexture(c); napisy.set(klucz, new WeakRef(t)); return t;
}

/** Koń policji za linią boiska: kolor i wypukłość sierści 2048 × 2048 wczytane już skompresowane. Bez największego poziomu 2,7 zamiast 10,7 MB, i to w tej samej chwili, gdy na kartę idą ludzie z cieszynki. */
export function bezNajwiekszegoPoziomu(model: THREE.Object3D): void {
  if (!naSrednim()) return; const T = new Set<THREE.CompressedTexture>(); model.traverse((x) => { const m = (x as THREE.Mesh).material; for (const q of !m ? [] : Array.isArray(m) ? m : [m]) for (const v of Object.values(q)) if ((v as THREE.CompressedTexture | null)?.isCompressedTexture) T.add(v as THREE.CompressedTexture); });
  for (const t of T) { const m = t.mipmaps; if (!m || m.length < 2 || m[0].width < 2048) continue; t.mipmaps = m.slice(1); t.image = { width: m[1].width, height: m[1].height } as never; t.needsUpdate = true; }
}
