// Pierwsze zbliżenie na zawodnika zatrzymywało obraz (pomiar: 1,2 s na maszynie testowej): dopiero wtedy na kartę szły jego gęsta siatka i tekstury, a przeglądarka czekała na shadery planu bliskiego.
// Tu każda osoba rysuje się raz z bliska do obrazka 8 × 8 pikseli — w kolejce dobudowy (dobudowa.ts), po ludziach przy boisku, czyli zwykle jeszcze pod ekranem składów.
import * as THREE from "three";
import { ustawLodSceny } from "../../../../src/ui/three/lodKsztalt";

const WARSTWA = 29;
/** Kroki do kolejki: po jednym na osobę i plan. `cel` — cel rysowania sceny (te same shadery co w grze). */
export function rozgrzewka(r: THREE.WebGLRenderer, scena: THREE.Scene, kamera: THREE.PerspectiveCamera, cel: THREE.WebGLRenderTarget | null, osoby: () => { g: THREE.Object3D }[], anul: () => boolean): (() => void)[] {
  let maly: THREE.WebGLRenderTarget | null = null, swiatla: THREE.Object3D[] | null = null; const kam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), zrobione = new Set<THREE.Object3D>(), P = new THREE.Vector3();
  const jedna = (plan: 0 | 1): void => {
    if (anul()) return; const p = osoby().find((q) => q.g.parent && q.g.visible && !zrobione.has(q.g)); if (!p) return; const g = p.g; if (plan === 1) zrobione.add(g);
    swiatla ??= (() => { const l: THREE.Object3D[] = []; scena.traverse((x) => { if ((x as THREE.Light).isLight) l.push(x); }); return l; })(); maly ??= new THREE.WebGLRenderTarget(8, 8, cel ? { type: cel.texture.type, colorSpace: cel.texture.colorSpace, samples: 0 } : {});
    const lod = (g.userData.lodAkt as 0 | 1 | 2 | undefined) ?? 0, zm: [THREE.Mesh, boolean][] = [], poprz = r.getRenderTarget(), sm = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate;
    try {
      ustawLodSceny(g, plan); g.updateMatrixWorld(true); P.setFromMatrixPosition(g.matrixWorld); kam.position.set(P.x + 0.6, P.y + 1.5, P.z + 3.2); kam.lookAt(P.x, P.y + 1, P.z); kam.updateMatrixWorld(); kam.layers.set(WARSTWA); for (const l of swiatla) l.layers.enable(WARSTWA);
      g.traverseVisible((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.layers.enable(WARSTWA); zm.push([m, m.frustumCulled]); m.frustumCulled = false; }); r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(maly); r.render(scena, kam);
    } finally { r.setRenderTarget(poprz); r.shadowMap.autoUpdate = sm; r.shadowMap.needsUpdate = sn; for (const [m, f] of zm) { m.layers.disable(WARSTWA); m.frustumCulled = f; } ustawLodSceny(g, lod); }
  };
  void kamera; const kroki: (() => void)[] = []; for (let i = 0; i < osoby().length; i++) kroki.push(() => jedna(0), () => jedna(1)); kroki.push(() => { maly?.dispose(); maly = null; for (const l of swiatla ?? []) l.layers.disable(WARSTWA); }); return kroki;
}
