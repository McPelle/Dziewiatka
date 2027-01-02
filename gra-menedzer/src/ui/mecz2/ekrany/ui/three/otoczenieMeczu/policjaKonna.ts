// KOPIA dla nowego meczu — powstaje z src/ui/three/otoczenieMeczu/policjaKonna.ts (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// POLICJA KONNA (2.4.0, KON1): koń i jeździec z gałęzi 2.1.20 (kon3d, posadzOsobe) w nowej scenie meczu.
// Kiedy: tylko mecz podwyższonego ryzyka z policją w planie (plan.ts: konni) — o siłach i środkach decyduje Policja (ustawa o bezpieczeństwie imprez
// masowych, art. 25). Gdzie: na zewnątrz, za trybuną gości — konie zabezpieczają przemarsz kibiców pod stadion (film KWP Katowice, Tychy – Śląsk Wrocław:
// slaska.policja.gov.pl/download/62/926229/deskrypcjafilmu.pdf), na murawie nie stoją. Liczba (para) i odstęp: MODEL.
import * as THREE from "three";
import { postacMeczu } from "../../../../../../engine/budowaGra";
import type { StanGry } from "../../../../../../engine/types";
import type { WarunkiOsoby } from "../../../../../ubiorOsob";
import { postacOsoby } from "../../../../../three/osoby3d";
import { animuj, gestZgiety, type Postac } from "../../../../../three/zawodnik3d";
import { ksztaltOdRazu } from "../../../../../three/lodKsztalt";
import { lodPostaci } from "../otoczenieNowejSceny/ludzie";
import { ustawRendererKoni, zbudujKonia, type Kon3D } from "../../../../../three/kon3d";

export interface PolicjaKonna { g: THREE.Group; kroki: (() => void)[]; klatka: (dt: number, kam: THREE.Vector3, kamera: THREE.Camera) => void }

/** środki pni drzew otoczenia (roslinnosc.ts: InstancedMesh „drzewa”) */
function pnie(o: THREE.Object3D): { x: number; z: number }[] {
  let k = o; while (k.parent) k = k.parent; const w: { x: number; z: number }[] = [], m = new THREE.Matrix4(), v = new THREE.Vector3();
  k.traverse((q) => { const im = q as THREE.InstancedMesh; if (!im.isInstancedMesh || im.name !== "drzewa") return; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); v.setFromMatrixPosition(m).applyMatrix4(im.matrixWorld); w.push({ x: v.x, z: v.z }); } });
  return w;
}
/** Para koni zajmuje ok. 3×5 m: pierwsze miejsce bez pnia bliżej niż 3,6 m, inaczej to z najdalszym pniem. */
export function wolneMiejsce(m: { x: number; z: number }, p: { x: number; z: number }[]): { x: number; z: number } {
  let naj = m, d0 = -1; for (const dz of [0, 5, -5, 10, -10, 15]) for (const dx of [0, 3, 6]) { const q = { x: m.x + dx, z: m.z + dz }, d = Math.min(99, ...p.filter((t) => Math.abs(t.x - m.x) < 40).map((t) => Math.hypot(t.x - q.x, t.z - q.z))); if (d >= 3.6) return q; if (d > d0) { d0 = d; naj = q; } }
  return naj;
}

export function policjaKonna(o: { s: StanGry; klubId: string; ile: number; miejsce: { x: number; z: number }; wOs: WarunkiOsoby; noc?: boolean }): PolicjaKonna {
  const g = new THREE.Group(); g.name = "policjaKonna"; g.position.set(o.miejsce.x, 0, o.miejsce.z);
  const para: { kon: Kon3D; j: Postac }[] = []; let zbior = 0;
  // renderer sceny (formaty tekstur karty) znany dopiero przy rysowaniu: pusty obiekt przekazuje go w pierwszej klatce
  const znak = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); znak.name = "rendererKoni"; znak.frustumCulled = false;
  let renderer = false; znak.onBeforeRender = (r) => { if (!renderer) { renderer = true; ustawRendererKoni(r as THREE.WebGLRenderer); znak.visible = false; const w = wolneMiejsce(o.miejsce, pnie(g)); g.position.set(w.x, 0, w.z); } }; g.add(znak);
  const zbuduj = (i: number) => {
    const os = postacMeczu(o.s, o.klubId, "konny", i), id = os.osoba;
    const j = postacOsoby("policjant", id, { ...o.wOs, konny: true }, { dna: os.dna, budowa: os.budowa, seed: 560 + i }, false); j.poza = "siedzi"; j.pozaT = 999; ksztaltOdRazu(j.g);
    const kon = zbudujKonia(os.dna, { rozdzielczosc: 512 } /* rząd z odległości ulicy: 5 MB zamiast 21 */); kon.siodlo.add(j.g); // maść i wzrost konia z DNA jeźdźca: ta sama para na każdym meczu
    kon.g.position.set(i * 0.9, 0, (i - (o.ile - 1) / 2) * 2.4); kon.g.rotation.y = -Math.PI / 2 + (i % 2 ? 0.22 : -0.16); g.add(kon.g); para.push({ kon, j });
  };
  return { g, kroki: Array.from({ length: o.ile }, (_, i) => () => zbuduj(i)),
    klatka(dt, kam, kamera) {
      zbior += dt; if (!para.length) return; const odl = Math.hypot(kam.x - g.position.x, kam.z - g.position.z); if (odl > 60 && zbior < 0.1) return; const d = zbior; zbior = 0;
      for (const q of para) { q.kon.aktualizuj(d, 0, odl); if (!q.kon.gotowy()) continue; q.j.poza = "siedzi"; q.j.pozaT = 1; animuj(q.j, 0, d); gestZgiety(q.j, 0, [-0.12, -1, 0.2], [0.34, 0.02, 1]); gestZgiety(q.j, 1, [0.12, -1, 0.2], [-0.34, 0.02, 1]); /* dłonie z wodzami nad kłębem */ q.kon.dosiad(q.j.rig?.korzen); lodPostaci(q.j, kam, kamera); }
    } };
}
