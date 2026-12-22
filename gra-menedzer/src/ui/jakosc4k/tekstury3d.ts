// FUNDAMENT 4K — potok tekstur three.js: JEDEN mechanizm dla tekstur proceduralnych (murawa, stroje, herby 3D, banery, piłka…).
//   const r = rozmiar4k(1024);                       // 1024 dziś → 2048 na 4K (maks. 4096), przycięte GPU i budżetem pamięci
//   const t = teksturaProceduralna("baner", 1024, 256, (g, w, h, s) => { … rysuj w skali s … }, { scena: "stadion" });
//   dostosujTeksture(tex, renderer, { nazwa: "murawa-albedo", scena: "mecz" }); // anizotropia, mipmapy, rejestracja w budżecie
//   zwolnijTeksturySceny(scena3d, "mecz");            // przy zmianie sceny: dispose → licznik pamięci w dół
// Mipmapy: zawsze dla tekstur powtarzanych/oglądanych pod kątem (LinearMipmapLinear + anizotropia z profilu); NPOT działa w WebGL2.
// Diagnostyka: window.__dz4k (profil, budżet, renderer.info.memory).
import * as THREE from "three";
import { bajtyTekstury, parametryAktywne, profilAktywny, rozmiarTekstury, cechyUrzadzenia } from "./profil";
import { budzetSesji } from "./budzet";

const gpuMax = () => cechyUrzadzenia().maxTekstura || 0;

/** Rozmiar boku tekstury proceduralnej wg profilu (bazowy = pełna jakość „wysoki”); proporcja = wys./szer. (szacunek pamięci). */
/** ŹRÓDŁO 4K (wymóg gracza 22.12): każdy element graficzny ma wersję źródłową 4096 px; profile niższe to wyłącznie
 *  automatyczne zmniejszenie (wysoki/średni 2048, słaby 1024), także przez limit GPU i wolny budżet pamięci. */
export const ZRODLO_4K = 4096;
/** Bok tekstury ze źródła 4K dla aktywnego profilu (`proporcja` = wysokość / szerokość). Profil 4K → 4096. */
export function zrodlo4k(proporcja = 1): number { return rozmiar4k(ZRODLO_4K, proporcja); }
export function rozmiar4k(bazowy: number, proporcja = 1): number {
  return rozmiarTekstury(parametryAktywne(), bazowy, { gpuMax: gpuMax(), wolneB: budzetSesji().wolneB, proporcja });
}
/** Skala względem bazowego rozmiaru (rysunek na płótnie: g.scale(s, s) i te same współrzędne co dziś). */
export const skala4k = (bazowy: number) => rozmiar4k(bazowy) / bazowy;

/** Anizotropia z profilu, ograniczona przez GPU (renderer.capabilities w WebGL; w WebGPU podkładka może nie mieć metody). */
export function anizotropia4k(renderer?: { capabilities?: { getMaxAnisotropy?: () => number } }): number {
  const p = parametryAktywne().anizotropia;
  let m = 16; try { m = renderer?.capabilities?.getMaxAnisotropy?.() ?? 16; } catch { /* */ }
  return Math.max(1, Math.min(p, m || 1));
}

const zarejestrowane = new WeakSet<THREE.Texture>();
function wymiary(t: THREE.Texture): [number, number] {
  const i = t.image as { width?: number; height?: number } | undefined;
  return [i?.width ?? 0, i?.height ?? 0];
}
/** Rejestracja tekstury w budżecie (raz); dispose() wyrejestrowuje. Bajty: z wymiarów obrazu (albo podane — KTX2). */
export function zarejestrujTeksture(t: THREE.Texture, o: { nazwa?: string; scena?: string; bajty?: number } = {}): THREE.Texture {
  if (zarejestrowane.has(t)) return t; zarejestrowane.add(t);
  const [w, h] = wymiary(t);
  const b = o.bajty ?? (w && h ? bajtyTekstury(w, h, t.generateMipmaps) : 0);
  const B = budzetSesji(); const id = B.zarejestruj(b, o.nazwa ?? t.name ?? "tekstura", o.scena ?? "?");
  const przy = () => { B.zwolnij(id); t.removeEventListener("dispose", przy); };
  t.addEventListener("dispose", przy);
  if (!b) { // obraz z pliku jeszcze się ładuje — szacunek po wczytaniu (pierwsze wgranie do GPU)
    const st = t.onUpdate; t.onUpdate = () => { const [w2, h2] = wymiary(t); if (w2 && h2) B.zmien(id, bajtyTekstury(w2, h2, t.generateMipmaps)); t.onUpdate = st; st?.(); };
  }
  return t;
}

/** Ustawia teksturę wg profilu: anizotropia, mipmapy (trilinear), rejestracja w budżecie. */
export function dostosujTeksture<T extends THREE.Texture>(t: T, renderer?: { capabilities?: { getMaxAnisotropy?: () => number } }, o: { nazwa?: string; scena?: string; mipmapy?: boolean } = {}): T {
  if (o.mipmapy !== false) { t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  t.anisotropy = anizotropia4k(renderer);
  zarejestrujTeksture(t, o);
  return t;
}

/** Tekstura proceduralna w rozdzielczości profilu. `rysuj` dostaje kontekst już przeskalowany (s = rozmiar/bazowy) — kod rysunku
 *  pisany dla bazowego rozmiaru daje na 4K ostrzejszy obraz bez zmian. */
export function teksturaProceduralna(nazwa: string, bazW: number, bazH: number, rysuj: (g: CanvasRenderingContext2D, w: number, h: number, s: number) => void,
  o: { scena?: string; srgb?: boolean; powtarzaj?: boolean; renderer?: { capabilities?: { getMaxAnisotropy?: () => number } } } = {}): THREE.CanvasTexture {
  const w = rozmiar4k(bazW, bazH / bazW), s = w / bazW, h = Math.max(1, Math.round(bazH * s));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!; g.save(); g.scale(s, s); rysuj(g, bazW, bazH, s); g.restore();
  const t = new THREE.CanvasTexture(c); t.name = nazwa;
  if (o.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (o.powtarzaj) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return dostosujTeksture(t, o.renderer, { nazwa, scena: o.scena });
}

/** Zwolnienie wszystkich tekstur sceny (materiały → mapy) i wpisów budżetu tej sceny. Zwraca MB zwolnione w liczniku. */
export function zwolnijTeksturySceny(scena: THREE.Object3D, nazwaSceny?: string): number {
  const B = budzetSesji(); const przed = B.uzyteB;
  const tex = new Set<THREE.Texture>();
  scena.traverse((o) => {
    const m = (o as THREE.Mesh).material; if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) for (const v of Object.values(mat as unknown as Record<string, unknown>)) if (v && (v as THREE.Texture).isTexture) tex.add(v as THREE.Texture);
  });
  for (const t of tex) { if (!(t.userData as { wspolna?: boolean }).wspolna) t.dispose(); }
  if (nazwaSceny) B.zwolnijScene(nazwaSceny);
  return +((przed - B.uzyteB) / 1048576).toFixed(1);
}

/** Diagnostyka: profil, budżet i (opcjonalnie) liczniki renderera. */
export function stan4k(renderer?: THREE.WebGLRenderer) {
  const a = profilAktywny();
  return { ...a, parametry: parametryAktywne(), budzet: budzetSesji().stan(), gpu: renderer ? { tekstury: renderer.info.memory.textures, geometrie: renderer.info.memory.geometries } : undefined };
}
if (typeof window !== "undefined") (window as unknown as { __dz4k?: unknown }).__dz4k = { stan: stan4k };
