// Zwiedzanie stadionu: przełączanie pory dnia w podglądzie bez przebudowy sceny i bez nowego kontekstu WebGL —
// wymiana świateł (stadion3d.swiatla: niebo, mgła, słońce, reflektory-spoty) i jarzenie lamp na masztach / pod dachem.
import { powietrzePodgladu } from "../powietrzePodgladu";
import * as THREE from "three";
import { ODBICIE_DACHU, swiatla, type Stadion3D, type SwiatlaSceny } from "../stadion3d";

export type Pora = "dzien" | "wieczor" | "noc";
export const NAZWY_POR: Record<Pora, string> = { dzien: "Dzień", wieczor: "Zmierzch", noc: "Wieczór — reflektory" };

/** Zapamiętuje, które siatki to lampy naświetlaczy — PRZED uproscMaterialy (lekkie materiały gubią nazwę „lampa”). */
export function oznaczLampy(g: THREE.Object3D) {
  g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && m.name === "lampa") o.userData.lampa = true; });
}

export function zmienPore(scena: THREE.Scene, stare: SwiatlaSceny, stad: Stadion3D, pora: Pora, o: { lekka: boolean; cienie: boolean }): SwiatlaSceny {
  const usun = (x?: THREE.Object3D) => { if (x) x.parent?.remove(x); };
  usun(stare.slonce); usun(stare.slonce.target); usun(stare.hemi); usun(stare.kontra);
  for (const sp of stare.spoty) { usun(sp); usun(sp.target); sp.dispose(); }
  try { stare.slonce.dispose(); } catch { /* */ }
  if (stare.gwiazdy) { usun(stare.gwiazdy); stare.gwiazdy.geometry.dispose(); (stare.gwiazdy.material as THREE.Material).dispose(); }
  const tlo = scena.background as THREE.Texture | null;
  const nowe = swiatla(scena, pora === "noc", false, o.lekka, pora === "wieczor");
  if (tlo && tlo !== scena.background && (tlo as THREE.Texture).isTexture) tlo.dispose();
  powietrzePodgladu(scena, nowe, pora);
  nowe.slonce.castShadow = o.cienie;
  const moc = pora === "noc" ? 3 : pora === "wieczor" ? 2 : 0.15;
  stad.grupa.traverse((x) => {
    const od = ((x as THREE.Mesh).material as THREE.Material | undefined)?.userData?.uOdbicie as { value: number } | undefined; if (od) od.value = ODBICIE_DACHU[pora];
    if (x.name === "drzewa") ((x as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setScalar(pora === "dzien" ? 0.97 : pora === "wieczor" ? 0.58 : 0.3); // impostory bez światła sceny: jasność wg pory
    if (!x.userData.lampa) return;
    const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial;
    if (m && "emissiveIntensity" in m) m.emissiveIntensity = moc;
  });
  for (const r of stad.reflektory) {
    const m = (r as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && m.emissive) { m.emissive.set(pora === "dzien" ? 0x000000 : 0xfff6d8); m.emissiveIntensity = pora === "dzien" ? 0 : moc; }
  }
  return nowe;
}
