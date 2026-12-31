// Pamięć karty graficznej na telefonie. Gra ma budżet tekstur dla iPhone'a (jakosc4k/profil: 512 MB na profilu 4K — ponad nim Safari zamyka kartę), ale liczyła do niego tylko część obrazów:
// przy prawdziwej rozdzielczości telefonu (3 px na punkt) same koszulki, spodenki i rękawy czterech kompletów brały 512 MB, a z twarzami, murawą i trybunami wychodziło ponad 1 GB
// (pomiar sesji silnika, 440×956 px, 3 px na punkt). Tu są rozmiary dla telefonu; na komputerze wszystko zostaje w 4096 px. Miara: w największym zbliżeniu meczu metr koszulki
// to ok. 1700–2200 px ekranu, a panel 1536 px daje ok. 2800 px na metr — nadruk jest ostrzejszy niż ekran.
import * as THREE from "three";
import { urzadzenieMobilne } from "../three/wzorStroju";

/** Bok panelu koszulki i rękawów kompletu 11 × 11 (atlas ma dwa panele w boku). */
export function bokiKompletu(ultra: boolean, bramkarz: boolean, zrodlo: (proporcja?: number) => number): [number, number] { return !ultra ? [256, 256] : !urzadzenieMobilne() ? [zrodlo() / 2, zrodlo(0.5) / 2] : bramkarz ? [Math.min(1024, zrodlo() / 2), 512] : [Math.min(1536, zrodlo() / 2), Math.min(1024, zrodlo(0.5) / 2)]; }
/** Rozmiar na telefonie zamiast pełnego. */
export const naTelefonie = <T,>(pelny: T, telefon: T): T => (urzadzenieMobilne() ? telefon : pelny);
/** Ten sam rysunek w mniejszym płótnie (tylko telefon), najwyżej `bok` px w poziomie. */
export function mniejszePlotno(c: HTMLCanvasElement, bok: number): HTMLCanvasElement { if (!urzadzenieMobilne() || c.width <= bok) return c; const m = document.createElement("canvas"); m.width = bok; m.height = Math.max(1, Math.round((c.height * bok) / c.width)); const x = m.getContext("2d")!; x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, m.width, m.height); return m; }
/** Obrazy wbudowane w model postaci większe, niż widać. Tylko obrazy bez danych w kanale A: płótno 2D kasuje kolor tam, gdzie A = 0. Oko ma w A maskę tęczówki i po takim pomniejszeniu
 *  wszyscy mieli czarne białka — dlatego jest mniejsze od razu w modelu (2048 → 1024 px, 21 → 5,6 MB na karcie: scripts/postac4k/oko_mniejsze.py). */
const MAKS_W_MODELU: Record<string, number> = {};
export function mniejszeObrazyModelu(scena: THREE.Object3D): void {
  if (typeof document === "undefined") return; const byly = new Set<THREE.Texture>();
  scena.traverse((o) => { const m = (o as THREE.Mesh).material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) { const t = (x as THREE.MeshStandardMaterial).map, bok = t ? MAKS_W_MODELU[t.name] : undefined, im = t?.image as (CanvasImageSource & { width: number; height: number }) | undefined; if (!t || !bok || byly.has(t) || !im || im.width <= bok) continue; byly.add(t);
    let w = im.width, h = im.height, z: CanvasImageSource = im; while (w > bok) { w = Math.max(bok, w >> 1); h = Math.max(1, h >> 1); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(z, 0, 0, w, h); z = c; } t.image = z; t.needsUpdate = true; } });
}

/** Kształty osób (morfy) w połowie precyzji: przesunięcie 10 cm z dokładnością 0,05 mm, a na karcie dwa razy mniej (telefon). Wołać raz na renderer, przed postaciami. */
export function morfyPolowki(r: THREE.WebGLRenderer): void {
  if (!urzadzenieMobilne()) return; const gl = r.getContext?.() as (WebGL2RenderingContext & { __polowki?: true }) | undefined; if (!gl || gl.__polowki || typeof gl.texStorage3D !== "function") return;
  gl.__polowki = true; const s = gl.texStorage3D.bind(gl); gl.texStorage3D = (c, l, f, w, h, d) => s(c, l, f === gl.RGBA32F ? gl.RGBA16F : f, w, h, d);
}
