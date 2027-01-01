// Pamięć karty graficznej na telefonie. Gra ma budżet tekstur dla iPhone'a (jakosc4k/profil: 512 MB na profilu 4K — ponad nim Safari zamyka kartę), ale liczyła do niego tylko część obrazów:
// przy prawdziwej rozdzielczości telefonu (3 px na punkt) same koszulki, spodenki i rękawy czterech kompletów brały 512 MB, a z twarzami, murawą i trybunami wychodziło ponad 1 GB
// (pomiar sesji silnika, 440×956 px, 3 px na punkt). Tu są rozmiary dla telefonu; na komputerze wszystko zostaje w 4096 px. Miara: w największym zbliżeniu meczu metr koszulki
// to ok. 1700–2200 px ekranu, a panel 1536 px daje ok. 2800 px na metr — nadruk jest ostrzejszy niż ekran.
import * as THREE from "three";
import { urzadzenieMobilne } from "../three/wzorStroju";
import { profilAktywny } from "./profil";

/** Bok panelu koszulki i rękawów kompletu 11 × 11 (atlas ma dwa panele w boku). */
export function bokiKompletu(ultra: boolean, bramkarz: boolean, zrodlo: (proporcja?: number) => number): [number, number] { return !ultra ? [256, 256] : !urzadzenieMobilne() ? [zrodlo() / 2, zrodlo(0.5) / 2] : bramkarz ? [Math.min(1024, zrodlo() / 2), 512] : [Math.min(1536, zrodlo() / 2), Math.min(1024, zrodlo(0.5) / 2)]; }
/** Rozmiar na telefonie zamiast pełnego. */
export const naTelefonie = <T,>(pelny: T, telefon: T): T => (urzadzenieMobilne() ? telefon : pelny);
/** Ten sam rysunek w mniejszym płótnie (tylko telefon), najwyżej `bok` px w poziomie. */
export function mniejszePlotno(c: HTMLCanvasElement, bok: number): HTMLCanvasElement { if (!urzadzenieMobilne() || c.width <= bok) return c; const m = document.createElement("canvas"); m.width = bok; m.height = Math.max(1, Math.round((c.height * bok) / c.width)); const x = m.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, m.width, m.height); return m; }
/** 2.3.0, tylko nowy mecz na „Słabym”: wczytana mapa wypukłości (ubranie sztabu i służb, cholewka buta) w połowie boku, czyli cztery razy mniej na karcie; z bliska nie widać różnicy. Masek (taśmy i krój kamizelki, dwubarwne kurtki)
 *  nie zmniejszać: ich brzegi robią się rozmyte. Tylko mapy bez kanału A (płótno kasuje kolor pod przezroczystością). */
export function polowaNaSlabym<T extends THREE.Texture>(t: T): T {
  const im = t.image as HTMLImageElement | null; if (!im?.width || !(globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa || profilAktywny().profil !== "slaby") return t;
  const c = document.createElement("canvas"), w = (c.width = Math.max(1, im.width >> 1)), h = (c.height = Math.max(1, im.height >> 1)), x = c.getContext("2d", { willReadFrequently: true }); if (!x) return t;
  x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, w, h); (t as THREE.Texture).image = x.getImageData(0, 0, w, h); c.width = c.height = 0; t.needsUpdate = true; return t;
}
/** UWAGA: obrazu oka z modelu NIE wolno przerysować na płótno 2D — kanał A to maska tęczówki, a płótno kasuje kolor tam, gdzie A = 0 (czarne białka). Mniejszy obraz jest w samym modelu (2048 → 1024 px, 21 → 5,6 MB: scripts/postac4k/oko_mniejsze.py). */
/** Kształty osób (morfy) w połowie precyzji: przesunięcie 10 cm z dokładnością 0,05 mm, a na karcie dwa razy mniej (telefon). Wołać raz na renderer, przed postaciami. */
export function morfyPolowki(r: THREE.WebGLRenderer): void {
  if (!urzadzenieMobilne()) return; const gl = r.getContext?.() as (WebGL2RenderingContext & { __polowki?: true }) | undefined; if (!gl || gl.__polowki || typeof gl.texStorage3D !== "function") return;
  gl.__polowki = true; const s = gl.texStorage3D.bind(gl); gl.texStorage3D = (c, l, f, w, h, d) => s(c, l, f === gl.RGBA32F ? gl.RGBA16F : f, w, h, d);
}
