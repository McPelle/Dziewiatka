// Sprzątanie scen 3D: zwolnienie pamięci GPU (geometrie, materiały, tekstury, render targety) i kontekstu WebGL.
// iOS Safari ma twardy limit pamięci i liczby kontekstów — bez tego po kilku meczach/scenach obraz robi się czarny
// albo karta przeładowuje się sama. Zasoby współdzielone (model piłkarza, materiał kibiców) można zwalniać bez obaw:
// dispose() zwalnia tylko bufory w GPU, a obiekty three.js wgrają się ponownie przy następnym użyciu.
import * as THREE from "three";
import { zapomnijObrazy } from "../jakosc4k/wspolneWartosci";
import "../stabilnosc/kompilacja"; // bezpieczne compileAsync we wszystkich scenach (bez wiecznej pętli i TypeError „isReady” po odmontowaniu)

function zwolnijMaterial(m: THREE.Material, tex: Set<THREE.Texture>) {
  for (const v of Object.values(m as unknown as Record<string, unknown>)) if (v && (v as THREE.Texture).isTexture) tex.add(v as THREE.Texture);
  // tekstury podpięte tylko w shaderze (onBeforeCompile) — materiał trzyma je w userData (np. trybuny: krzesełka, beton, blacha)
  for (const v of Object.values(m.userData ?? {})) for (const x of Array.isArray(v) ? v : [v]) if (x && (x as THREE.Texture).isTexture) tex.add(x as THREE.Texture);
  const u = (m as THREE.ShaderMaterial).uniforms;
  if (u) for (const x of Object.values(u)) { const v = x?.value as THREE.Texture | undefined; if (v && v.isTexture) tex.add(v); }
  m.dispose();
}

/** Zwalnia wszystko, co wisi w scenie (geometrie, materiały, tekstury, tło). */
export function zwolnijScene(scena: THREE.Object3D) {
  const tex = new Set<THREE.Texture>(), mat = new Set<THREE.Material>(), geo = new Set<THREE.BufferGeometry>();
  scena.traverse((o) => {
    const tw = o.userData?.twarz as { zwolnij?: () => void } | undefined; if (tw?.zwolnij) { try { tw.zwolnij(); } catch { /* */ } o.userData.twarz = undefined; }
    const m = o as THREE.Mesh;
    if (m.geometry) geo.add(m.geometry);
    const mm = m.material as THREE.Material | THREE.Material[] | undefined;
    if (mm) for (const x of Array.isArray(mm) ? mm : [mm]) mat.add(x);
    const sm = o as THREE.SkinnedMesh; if (sm.isSkinnedMesh && sm.skeleton) sm.skeleton.dispose();
    const im = o as THREE.InstancedMesh; if (im.isInstancedMesh) im.dispose();
  });
  const sc = scena as THREE.Scene;
  if (sc.background && (sc.background as THREE.Texture).isTexture) tex.add(sc.background as THREE.Texture);
  if (sc.environment) tex.add(sc.environment);
  for (const g of geo) g.dispose();
  for (const m of mat) zwolnijMaterial(m, tex);
  for (const t of tex) t.dispose(); zapomnijObrazy();
  if ((scena as THREE.Scene).isScene) (scena as THREE.Scene).clear();
}

/** Pełne sprzątanie widoku: scena + composer (render targety efektów) + renderer z wymuszoną utratą kontekstu. */
export function zwolnijWidok(renderer: THREE.WebGLRenderer | undefined, scena?: THREE.Object3D, composer?: { dispose?: () => void; passes?: { dispose?: () => void }[] }) {
  try { if (scena) zwolnijScene(scena); } catch { /* nic */ }
  try { composer?.passes?.forEach((p) => p.dispose?.()); composer?.dispose?.(); } catch { /* nic */ }
  if (!renderer) return;
  try { renderer.renderLists.dispose(); } catch { /* nic */ }
  try { renderer.dispose(); } catch { /* nic */ }
  try { renderer.forceContextLoss(); } catch { /* nic */ }
  try { renderer.domElement.remove(); } catch { /* nic */ }
}
