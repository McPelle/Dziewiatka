// Wagi kości każdego punktu muszą dać razem dokładnie 1. Kości są w układzie boiska, więc brak 1/255 przesuwa punkt o 1/255 drogi od środka boiska (10 cm przy 24 m):
// pojedyncze punkty gumy i kroku spodenek uciekały tym dalej, im dalej stał zawodnik — ząbki w pasie i kropki wzdłuż szwu.
import * as THREE from "three";

/** Udziały kości (suma 1) jako wartości do zapisu: przy liczbach całkowitych razem dokładnie 255, resztę z zaokrągleń bierze największa waga. */
export const wagiCale = (u: number[], calkowite: boolean): number[] => { if (!calkowite || !u.length) return u; const w = u.map((v) => Math.round(v * 255)); w[u.indexOf(Math.max(...u))] += 255 - w.reduce((a, b) => a + b, 0); return w; };

/** Wspólne siatki modelu po wszystkich poprawkach stroju (raz po wczytaniu): każdy punkt z sumą wag inną niż 1 wyrównany. */
export function rowneWagi(scena: THREE.Object3D): void {
  const byly = new Set<THREE.BufferGeometry>(), w = [0, 0, 0, 0]; scena.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return;
    for (const g of [m.geometry, m.geometry.userData.hdGeo as THREE.BufferGeometry | undefined]) { const W = g?.getAttribute("skinWeight"); if (!g || !W || byly.has(g)) continue; byly.add(g); let zmian = false;
      for (let i = 0; i < W.count; i++) { let s = 0; for (let e = 0; e < 4; e++) s += w[e] = W.getComponent(i, e); if (s <= 0 || Math.abs(s - 1) < 1e-4) continue; zmian = true; const q = wagiCale(w.map((v) => v / s), W.normalized); for (let e = 0; e < 4; e++) W.setComponent(i, e, W.normalized ? q[e] / 255 : q[e]); }
      // ta sama kolejność kości w każdym punkcie (od największej wagi): punkty szwu w jednym miejscu, ale z kośćmi wpisanymi w innej kolejności, karta sumowała z innym zaokrągleniem — jednopikselowe dziurki wzdłuż szwu
      const J = g.getAttribute("skinIndex"); if (J) for (let i = 0; i < W.count; i++) { const L = [0, 1, 2, 3].map((e) => [J.getComponent(i, e), W.getComponent(i, e)] as const), Q = [...L].sort((a, b) => b[1] - a[1] || a[0] - b[0]); if (Q.every((q, e) => q === L[e])) continue; zmian = true; Q.forEach(([k, v], e) => { J.setComponent(i, e, v > 0 ? k : 0); W.setComponent(i, e, v); }); J.needsUpdate = true; }
      if (zmian) W.needsUpdate = true; } });
}
