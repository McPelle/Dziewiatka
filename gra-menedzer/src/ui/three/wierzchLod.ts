// 2.2.0: wierzch (znacznik, bluza, kurtka) na planach średnim i dalekim. nalozWierzch podmienia materiał tylko siatek planu bliskiego, a scalone
// siatki StrojLod / SkoraLod mają kolory w wierzchołkach — rezerwowy w znaczniku z daleka był w koszulce meczowej. Tu te same kolory wpisane
// w atrybuty (własne dla każdej postaci); zdjęcie wierzchu przywraca poprzednie.
import * as THREE from "three";
interface Pamiec { kolor: Float32Array; wzor?: Float32Array; tkan?: Float32Array }
/** `w` — kolor tułowia, kolor rękawa i czy rękaw długi; null = bez wierzchu. */
export function kolorWierzchuLod(korzen: THREE.Object3D, w: { tulow: string; rekaw: string; dlugi: boolean; /** znacznik, bezrękawnik — rękaw koszulki meczowej zostaje widoczny */ bezRekawow?: boolean; /** zakrywa spodenki */ parka?: boolean; /** kamizelka na długich spodniach: ich pas pod kamizelką w jej kolorze — na planie średnim przebijał przez jej dół czarnymi strzępami */ pasSpodni?: boolean; /** kamizelka z szafy (odziez4k): materiał planów 1–2 sam maluje strefy i taśmy odblaskowe z maski — tułów zostaje przy masce, pas spodni pod kamizelką do niej dołącza */ maska?: boolean } | null): void {
  korzen.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m.userData.lod !== 1 && m.userData.lod !== 2)) return; const cz = m.userData.czesc; if (cz !== "StrojLod" && cz !== "SkoraLod") return;
    const g = m.geometry, K = g.getAttribute("color") as THREE.BufferAttribute | undefined, W0 = g.getAttribute("aWzorL") as THREE.BufferAttribute | undefined, N = g.getAttribute("_czesc"), P = g.getAttribute("position"); if (!K || !N) return;
    // aWzorL liczony raz na siatkę (pilkarzModel.cechaWzoruLod) i WSPÓLNY dla wszystkich postaci: zapis w nim gasił pasy i herb całej drużyny w kadrze TV, gdy jeden rezerwowy miał znacznik — najpierw własna kopia
    let W = W0; if (W && w && !m.userData.wlasnyWzor) { W = new THREE.BufferAttribute(Float32Array.from(W.array), 1); g.setAttribute("aWzorL", W); m.userData.wlasnyWzor = true; }
    const T = g.getAttribute("aTkan") as THREE.BufferAttribute | undefined; // dokładny kolor tkaniny na siatce skóry (WebGL)
    const p = m.userData.przedWierzchem as Pamiec | undefined; if (p) { (K.array as Float32Array).set(p.kolor); if (W && p.wzor) (W.array as Float32Array).set(p.wzor); if (T && p.tkan) (T.array as Float32Array).set(p.tkan); }
    if (!w) delete m.userData.przedWierzchem;
    else { m.userData.przedWierzchem ??= { kolor: Float32Array.from(K.array), ...(W ? { wzor: Float32Array.from(W.array) } : {}), ...(T ? { tkan: Float32Array.from(T.array) } : {}) } satisfies Pamiec;
      const kT = new THREE.Color(w.tulow), kR = new THREE.Color(w.rekaw), kP = new THREE.Color(w.rekaw).multiplyScalar(1.45); // ×1,45 — jak pilkarzModel: pod kolorem jest tekstura skóry
      for (let i = 0; i < P.count; i++) { const n = Math.round(N.getX(i));
        if (cz === "StrojLod" && n === 4 && w.maska && W) continue;
        if (cz === "StrojLod" && n === 4) { const rek = Math.abs(P.getX(i)) > 0.21; if (rek && w.bezRekawow) continue; const c = rek ? kR : kT; K.setXYZ(i, c.r, c.g, c.b); if (W) W.setX(i, 0); }
        else if (cz === "StrojLod" && n === 5 && w.parka) K.setXYZ(i, kT.r, kT.g, kT.b);
        else if (n === 11 && w.pasSpodni && P.getY(i) > 1.005) { if (w.maska && W) { K.setXYZ(i, 1, 1, 1); W.setX(i, 1.5); } else { K.setXYZ(i, kT.r, kT.g, kT.b); if (W) W.setX(i, 0); } }
        else if (cz === "SkoraLod" && n === 1 && w.dlugi) { K.setXYZ(i, kP.r, kP.g, kP.b); if (T) T.setXYZW(i, kR.r, kR.g, kR.b, 1); } } }
    K.needsUpdate = true; if (W) W.needsUpdate = true; if (T) T.needsUpdate = true; });
}
