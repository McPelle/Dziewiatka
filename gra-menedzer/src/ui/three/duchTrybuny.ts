// „Duch” projektowanej trybuny w scenie 3D: półprzezroczysta, podświetlona bryła (schodkowy przekrój rzędów, opcjonalny daszek),
// zielona gdy położenie jest poprawne, czerwona przy kolizji; obrys krawędzi i pulsowanie. Bez przebudowy sceny — tylko transformacja
// i przeskalowanie geometrii jednostkowej przy zmianie projektu. Układ: x wzdłuż boiska, z w poprzek, front trybuny w stronę -z lokalnie.
import * as THREE from "three";

export interface DuchTrybuny { cx: number; cz: number; rot: number; dl: number; gl: number; wys: number; rzedy: number; ok: boolean; dach?: boolean; kolor?: string }

/** Przekrój schodkowy (rzędy) w jednostkach: u ∈ [-0.5, 0.5] (długość), v ∈ [-0.5, 0.5] (głębokość, -0.5 = front), y ∈ [0, 1]. */
function geometriaJednostkowa(stopnie: number, dach: boolean): THREE.BufferGeometry {
  const ksztalt = new THREE.Shape();
  ksztalt.moveTo(-0.5, 0); // front przy ziemi (v = -0.5 → w kształcie x = v)
  for (let i = 0; i < stopnie; i++) { const v0 = -0.5 + i / stopnie, v1 = -0.5 + (i + 1) / stopnie, y = 0.08 + (0.84 * (i + 1)) / stopnie; ksztalt.lineTo(v0, y); ksztalt.lineTo(v1, y); }
  ksztalt.lineTo(0.5, 0); ksztalt.lineTo(-0.5, 0);
  const g = new THREE.ExtrudeGeometry(ksztalt, { depth: 1, bevelEnabled: false });
  g.translate(0, 0, -0.5); // wyciągnięcie wzdłuż z → długość
  g.rotateY(Math.PI / 2); // długość wzdłuż x, głębokość wzdłuż z (front: -z)
  g.scale(1, 1, -1); // v (kształt x) → -z… odwracamy, by front (v=-0.5) był po stronie -z
  if (dach) { const d = new THREE.BoxGeometry(1.02, 0.03, 1.05); d.translate(0, 1.12, -0.02); const m = mergeProste([g, d]); g.dispose(); d.dispose(); return m; }
  return g;
}
/** Proste łączenie geometrii niezindeksowanych (bez dodatkowych importów z examples). */
function mergeProste(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; const a = g.getAttribute("position"); for (let i = 0; i < a.count; i++) pos.push(a.getX(i), a.getY(i), a.getZ(i)); if (g !== g0) g.dispose(); }
  const m = new THREE.BufferGeometry(); m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals(); return m;
}

export function stworzDucha(): { grupa: THREE.Group; ustaw: (d: DuchTrybuny | null) => void; aktualizuj: (t: number) => void; zwolnij: () => void; trafienie: (r: THREE.Raycaster) => boolean } {
  const grupa = new THREE.Group(); grupa.name = "duchTrybuny"; grupa.visible = false; grupa.renderOrder = 10;
  const matB = new THREE.MeshBasicMaterial({ color: 0x3cff8a, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide });
  const matL = new THREE.LineBasicMaterial({ color: 0xc8ffe0, transparent: true, opacity: 0.95, depthTest: false });
  const matP = new THREE.MeshBasicMaterial({ color: 0x3cff8a, transparent: true, opacity: 0.22, depthWrite: false }); // plama na ziemi (obrys fundamentu)
  let bryla: THREE.Mesh | null = null, linie: THREE.LineSegments | null = null, klucz = "";
  const plama = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), matP); plama.rotation.x = -Math.PI / 2; plama.position.y = 0.06; grupa.add(plama);
  // strzałka „front do boiska”
  const strz = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1, 3), matL as unknown as THREE.Material); strz.rotation.x = -Math.PI / 2; grupa.add(strz);
  const ustaw = (d: DuchTrybuny | null) => {
    if (!d) { grupa.visible = false; return; }
    grupa.visible = true;
    const st = Math.max(3, Math.min(12, Math.round(d.rzedy / 3))), k = `${st}|${d.dach ? 1 : 0}`;
    if (k !== klucz) { bryla?.geometry.dispose(); linie?.geometry.dispose(); if (bryla) grupa.remove(bryla); if (linie) grupa.remove(linie);
      const g = geometriaJednostkowa(st, !!d.dach); bryla = new THREE.Mesh(g, matB); linie = new THREE.LineSegments(new THREE.EdgesGeometry(g, 20), matL); grupa.add(bryla, linie); klucz = k; }
    bryla!.scale.set(d.dl, d.wys, d.gl); linie!.scale.copy(bryla!.scale);
    plama.scale.set(d.dl + 2, d.gl + 2, 1);
    strz.scale.set(Math.min(6, d.dl * 0.08) , Math.min(5, d.gl * 0.3), 1); strz.position.set(0, 0.3, -d.gl / 2 - 2.5); strz.rotation.set(-Math.PI / 2, 0, Math.PI);
    grupa.position.set(d.cx, 0, d.cz); grupa.rotation.y = (d.rot * Math.PI) / 180;
    const kol = d.ok ? 0x3cff8a : 0xff3b3b; matB.color.setHex(kol); matP.color.setHex(kol); matL.color.setHex(d.ok ? 0xd8ffe8 : 0xffd0d0);
  };
  return {
    grupa, ustaw,
    aktualizuj: (t) => { matB.opacity = 0.3 + 0.12 * Math.sin(t * 3.2); matP.opacity = 0.16 + 0.08 * Math.sin(t * 3.2 + 1); },
    trafienie: (r) => grupa.visible && r.intersectObjects([plama, ...(bryla ? [bryla] : [])], false).length > 0,
    zwolnij: () => { grupa.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); matB.dispose(); matL.dispose(); matP.dispose(); },
  };
}
