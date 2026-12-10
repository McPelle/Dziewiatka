// Znak marki jako tekstura alfa (1.6.3): logo z generatora (ui/logoSponsora, układ „znak”, biały, bez tła) — kolor nadaje shader.
// Wspólne dla korków (korki3d) i rękawic (bielizna3d). Cache po nazwie marki.
import * as THREE from "three";
import { uriLogo } from "../logoSponsora";

const texLogo = new Map<string, THREE.Texture>();
let texPusta: THREE.Texture | null = null;
const oczekujace = new Set<Promise<void>>();
/** Wszystkie rozpoczęte loga wczytane (zrzuty/arkusze renderujące pojedynczą klatkę). */
export function logaGotowe(): Promise<void> { return Promise.all([...oczekujace]).then(() => undefined); }
export function teksturaLogo(nazwa?: string): THREE.Texture {
  if (!texPusta) { texPusta = new THREE.DataTexture(new Uint8Array(4), 1, 1); texPusta.needsUpdate = true; }
  if (!nazwa || typeof document === "undefined") return texPusta;
  let t = texLogo.get(nazwa); if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; texLogo.set(nazwa, tex);
  const img = new Image();
  const p = new Promise<void>((ok) => { img.onload = () => { c.getContext("2d")?.drawImage(img, 4, 4, 120, 120); tex.needsUpdate = true; ok(); }; img.onerror = () => ok(); });
  oczekujace.add(p); void p.then(() => oczekujace.delete(p));
  img.src = uriLogo(nazwa, { uklad: "znak", mono: "#ffffff", sprzet: true });
  return tex;
}
