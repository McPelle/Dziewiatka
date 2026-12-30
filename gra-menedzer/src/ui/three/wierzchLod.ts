// 2.2.0: wierzch (znacznik, bluza, kurtka) na planach średnim i dalekim. nalozWierzch podmienia materiał tylko siatek planu bliskiego, a scalone
// siatki StrojLod / SkoraLod mają kolory w wierzchołkach — rezerwowy w znaczniku z daleka był w koszulce meczowej. Tu te same kolory wpisane
// w atrybuty (własne dla każdej postaci); zdjęcie wierzchu przywraca poprzednie.
import * as THREE from "three";
interface Pamiec { kolor: Float32Array; wzor?: Float32Array }
/** `w` — kolor tułowia, kolor rękawa i czy rękaw długi; null = bez wierzchu. */
export function kolorWierzchuLod(korzen: THREE.Object3D, w: { tulow: string; rekaw: string; dlugi: boolean } | null): void {
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m.userData.lod !== 1 && m.userData.lod !== 2)) return; const cz = m.userData.czesc; if (cz !== "StrojLod" && cz !== "SkoraLod") return;
    const g = m.geometry, K = g.getAttribute("color") as THREE.BufferAttribute | undefined, W = g.getAttribute("aWzorL") as THREE.BufferAttribute | undefined, N = g.getAttribute("_czesc"), P = g.getAttribute("position"); if (!K || !N) return;
    const p = m.userData.przedWierzchem as Pamiec | undefined; if (p) { (K.array as Float32Array).set(p.kolor); if (W && p.wzor) (W.array as Float32Array).set(p.wzor); }
    if (!w) delete m.userData.przedWierzchem;
    else { m.userData.przedWierzchem ??= { kolor: Float32Array.from(K.array), ...(W ? { wzor: Float32Array.from(W.array) } : {}) } satisfies Pamiec;
      const kT = new THREE.Color(w.tulow), kR = new THREE.Color(w.rekaw), kP = new THREE.Color(w.rekaw).multiplyScalar(1.45); // ×1,45 — jak pilkarzModel: pod kolorem jest tekstura skóry
      for (let i = 0; i < P.count; i++) { const n = Math.round(N.getX(i));
        if (cz === "StrojLod" && n === 4) { const c = Math.abs(P.getX(i)) > 0.21 ? kR : kT; K.setXYZ(i, c.r, c.g, c.b); if (W) W.setX(i, 0); }
        else if (cz === "SkoraLod" && n === 1 && w.dlugi) K.setXYZ(i, kP.r, kP.g, kP.b); } }
    K.needsUpdate = true; if (W) W.needsUpdate = true; });
}
