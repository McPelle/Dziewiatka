import * as THREE from "three";
import { CialoPoz } from "../ruch/cialoPoz";
// Powierzchnia stroju TEJ osoby dla ruchu składanego na żywo (silnik/ruch): profil koszulki i spodenek z receOdStroju.ts (liczony raz na osobę, z budową, mięśniami i krojem). Bez profilu — zmierzony model.
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import * as stroj from "../../../../src/ui/three/receOdStroju";
import { POW_MODELU, powierzchniaZProfilu, type Powierzchnia, type ProfilStroju } from "../ruch/powierzchnia";

const pamiec = new WeakMap<Rig, Powierzchnia>();
export function powierzchniaOsoby(r: Rig): Powierzchnia { let p = pamiec.get(r); if (p) return p; try { const q = (stroj as unknown as { profilStroju?: (r: Rig) => ProfilStroju | null }).profilStroju?.(r); p = q && q.bryly.length === 3 ? powierzchniaZProfilu(q) : POW_MODELU; } catch { p = POW_MODELU; } pamiec.set(r, p); return p; }
/** Ciało osoby do ruchu składanego: powierzchnia jej stroju i grubość jej rąk (waga i mięśnie zmieniają kształt siatki, nie tylko skalę kości). */
export function cialoOsoby(r: Rig): CialoPoz {
  const c = new CialoPoz(r, powierzchniaOsoby(r)); if (!c.gotowe) return c; try { const L: THREE.SkinnedMesh[] = []; r.korzen.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && !m.userData.lod && /^(Przedramie|Skora|Koszulka)$/.test(String(m.userData.czesc))) L.push(m); });
    c.dopasujRece(L.map((m) => { const g = (m.userData.geoBaza as THREE.BufferGeometry | undefined) ?? m.geometry, P = g.getAttribute("position"), J = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"), M = g.morphTargetsRelative ? g.morphAttributes.position : undefined, I = m.morphTargetInfluences, B = m.skeleton.bones.map((b) => b.name), stroj = m.userData.czesc === "Koszulka"; return { n: P.count, stroj, kosc: (i: number) => { let k = 0; for (let q = 1; q < 4; q++) if (W.getComponent(i, q) > W.getComponent(i, k)) k = q; return B[J.getComponent(i, k)]; }, p0: (i: number, o: THREE.Vector3) => o.fromBufferAttribute(P, i), p: (i: number, o: THREE.Vector3) => { o.fromBufferAttribute(P, i); if (M && I) for (let k = 0; k < M.length; k++) if (I[k]) { o.x += M[k].getX(i) * I[k]; o.y += M[k].getY(i) * I[k]; o.z += M[k].getZ(i) * I[k]; } return o; } }; })); } catch { /* bez pomiaru: grubość z modelu */ } return c;
}
