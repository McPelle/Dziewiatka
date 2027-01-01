// Mapy dobrane do kadru obrazów z menu (zdjęcie stroju, awatar): na karcie leży tyle szczegółu, ile widać. (1) Kafel porów skóry (1024 px, powtórzony 16 razy na ciele) ma na zdjęciu ok. 9 tekseli na piksel, więc karta i tak czytała dopiero jego 3. pomniejszenie: idzie od razu 256 px
//  (11 → 0,7 MB, ten sam obraz). (2) „Słaby”: mapa koloru skóry 2048 px w połowie boku (21 → 5 MB): na rękach 360–480 tekseli na metr, na twarzy 820. Oryginały zostają dla innych scen.
import * as THREE from "three";
import { poZwolnieniu } from "./renderer";

const doKadru = new Map<THREE.Texture, THREE.Texture>();
poZwolnieniu(() => { for (const t of doKadru.values()) { const c = t.image as HTMLCanvasElement; if (typeof c?.getContext === "function") c.width = c.height = 1; } doKadru.clear(); });
const kafel = (t: THREE.Texture | null): boolean => { const i = t?.image as { width?: number; data?: unknown } | undefined; return !!t && !!(t as THREE.DataTexture).isDataTexture && i?.width === 1024 && i.data instanceof Uint8Array && t.repeat.x >= 8; };
function pomniejszKafel(t: THREE.Texture): THREE.Texture {
  let n = doKadru.get(t); if (n) return n; const { width: W, height: H, data: D } = t.image as { width: number; height: number; data: Uint8Array }, k = 4, w = W / k, h = H / k, o = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 4; c++) { let s = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) s += D[((y * k + b) * W + x * k + a) * 4 + c]; o[(y * w + x) * 4 + c] = Math.round(s / (k * k)); }
  n = t.clone(); n.source = new THREE.Source({ data: o, width: w, height: h }); n.needsUpdate = true; doKadru.set(t, n); return n;
}
function polowaBoku(t: THREE.Texture): THREE.Texture {
  let n = doKadru.get(t); if (n) return n; const i = t.image as CanvasImageSource & { width: number; height: number }, c = document.createElement("canvas"); c.width = i.width / 2; c.height = i.height / 2; const g = c.getContext("2d"); if (!g) return t;
  g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); n = t.clone(); n.source = new THREE.Source(c); n.needsUpdate = true; doKadru.set(t, n); return n;
}
/** `polowaSkory` — mapa koloru skóry w połowie boku („Słaby” i małe awatary). */
export function mapyDoKadru(korzen: THREE.Object3D, polowaSkory: boolean): void {
  korzen.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; for (const m of (!mm ? [] : Array.isArray(mm) ? mm : [mm]) as THREE.MeshStandardMaterial[]) {
    if (kafel(m.normalMap)) m.normalMap = pomniejszKafel(m.normalMap!); if (kafel(m.roughnessMap)) m.roughnessMap = pomniejszKafel(m.roughnessMap!);
    if (polowaSkory && m.map && /skora/i.test(m.map.name) && ((m.map.image as { width?: number } | undefined)?.width ?? 0) >= 2048) m.map = polowaBoku(m.map); } });
}
