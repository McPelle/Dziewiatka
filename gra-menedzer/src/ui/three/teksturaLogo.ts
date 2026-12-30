// Znak marki jako tekstura alfa (1.6.3): logo z generatora (ui/logoSponsora, układ „znak”, biały, bez tła) — kolor nadaje shader.
// Wspólne dla korków (korki3d) i rękawic (bielizna3d). Cache po nazwie marki.
import * as THREE from "three";
import { uriLogo, logoSponsora } from "../logoSponsora";

const texLogo = new Map<string, THREE.Texture>();
let texPusta: THREE.Texture | null = null;
const oczekujace = new Set<Promise<void>>();
/** Wszystkie rozpoczęte loga wczytane (zrzuty/arkusze renderujące pojedynczą klatkę). */
export function logaGotowe(): Promise<void> { return Promise.all([...oczekujace]).then(() => undefined); }
export function teksturaLogo(nazwa?: string): THREE.Texture {
  if (!texPusta) { texPusta = new THREE.DataTexture(new Uint8Array(4), 1, 1); texPusta.needsUpdate = true; }
  if (!nazwa || typeof document === "undefined") return texPusta;
  let t = texLogo.get(nazwa); if (t) return t;
  const c = document.createElement("canvas"); c.width = c.height = 128; c.getContext("2d"); // kontekst od razu: WebGPU nie przyjmuje płótna bez kontekstu i przełączał całą scenę na WebGL
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; texLogo.set(nazwa, tex);
  const img = new Image();
  const p = new Promise<void>((ok) => { img.onload = () => { c.getContext("2d")?.drawImage(img, 4, 4, 120, 120); tex.needsUpdate = true; ok(); }; img.onerror = () => ok(); });
  oczekujace.add(p); void p.then(() => oczekujace.delete(p));
  img.src = uriLogo(nazwa, { uklad: "znak", mono: "#ffffff", sprzet: true });
  return tex;
}

// ——— P20: znak + nazwa marki (układ poziomy) na opaskach na ochraniacze — tekstura alfa 512×128 (proporcja 4:1, logo wyśrodkowane,
// wpasowane w 80% wysokości), biała; kolor nadruku nadaje shader getrów. Raz na markę (cache), wspólna dla wszystkich postaci.
const texNapis = new Map<string, THREE.Texture>();
/** Proporcja płótna napisu marki (szerokość / wysokość) — shader getrów liczy z niej współrzędne nadruku. */
export const PROPORCJA_NAPISU_MARKI = 4;
/** Promień łydki siatki piłkarza (m, poza spoczynkowa) pod kolanem i nad kostką — długość łuku nadruku i patki rzepu na opaskach. */
export const PROMIEN_LYDKI_KOLANO = 0.05, PROMIEN_LYDKI_KOSTKA = 0.036;
export function teksturaNapisuMarki(nazwa?: string | null): THREE.Texture {
  if (!nazwa || typeof document === "undefined") return teksturaLogo();
  let t = texNapis.get(nazwa); if (t) return t;
  const c = document.createElement("canvas"); c.width = 512; c.height = 128; c.getContext("2d"); // jw.
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; texNapis.set(nazwa, tex);
  const l = logoSponsora(nazwa, { uklad: "poziomy", mono: "#ffffff", sprzet: true });
  const s = Math.min((c.width * 0.94) / l.w, (c.height * 0.8) / l.h), w = l.w * s, h = l.h * s;
  const img = new Image();
  const p = new Promise<void>((ok) => { img.onload = () => { c.getContext("2d")?.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h); tex.needsUpdate = true; ok(); }; img.onerror = () => ok(); });
  oczekujace.add(p); void p.then(() => oczekujace.delete(p));
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(l.svg);
  return tex;
}
