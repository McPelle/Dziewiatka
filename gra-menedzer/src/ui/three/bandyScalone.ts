// Bandy reklamowe jako JEDNA siatka (1 wywołanie rysowania zamiast ~28) — wydajność telefonów.
//   • LED: wszystkie segmenty dzielą przewijany pas (UV 0..1 → okno pasa; offset animuje stadion3d.ts → Ledy),
//   • drukowane: wspólny atlas canvas (komórka 1024 × 128 na planszę/markę — sesja 7, 4K), UV segmentu → jego komórka.
import * as THREE from "three";
import { rysujReklame, zaladujReklamy } from "./zasoby/reklamy";

export interface SegmentBandy { x: number; z: number; rot: number; w: number; /** indeks reklamy z listy */ i: number }

/** Scalona geometria segmentów (prostopadłościany w × 0,9 × 0,15 m). `uvKomorki(i)` → [u0, v0, u1, v1] dla reklamy i. */
export function geometriaBand(segs: SegmentBandy[], uvKomorki?: (i: number) => [number, number, number, number]): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const s of segs) {
    const b = new THREE.BoxGeometry(s.w, 0.9, 0.15);
    m.compose(new THREE.Vector3(s.x, 0.45, s.z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rot), new THREE.Vector3(1, 1, 1)); nm.getNormalMatrix(m);
    const P = b.attributes.position, N = b.attributes.normal, U = b.attributes.uv, baza = pos.length / 3;
    const k = uvKomorki ? uvKomorki(s.i) : null;
    for (let j = 0; j < P.count; j++) {
      v.fromBufferAttribute(P, j).applyMatrix4(m); pos.push(v.x, v.y, v.z);
      n.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
      const u0 = U.getX(j), v0 = U.getY(j);
      if (k) uv.push(k[0] + u0 * (k[2] - k[0]), k[1] + v0 * (k[3] - k[1])); else uv.push(u0, v0);
    }
    const I = b.index!; for (let j = 0; j < I.count; j++) idx.push(baza + I.getX(j));
    b.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}

/** Atlas drukowanych band: każda reklama listy w komórce 512 × 64 (rysujReklame: projekt z atlasu marek, tablica w locie
 *  albo plansza rozgrywek/klubu). Po wczytaniu atlasu marek — przerysowanie. */
export function atlasBand(lista: string[]): { tex: THREE.CanvasTexture; uv: (i: number) => [number, number, number, number] } {
  const n = Math.max(1, lista.length), CW = 1024, CH = 128, kol = n > 8 ? 2 : 1, rz = Math.ceil(n / kol); // sesja 7: komórka 1024×128 (4K), atlas ≤ 2048×1024
  const c = document.createElement("canvas"); c.width = CW * kol; c.height = CH * rz; const x = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const rysuj = () => { let wszystkie = true; lista.forEach((nz, i) => { wszystkie = rysujReklame(x, nz, (i % kol) * CW, Math.floor(i / kol) * CH, CW, CH) && wszystkie; }); return wszystkie; };
  if (!rysuj()) void zaladujReklamy().then(() => { rysuj(); tex.needsUpdate = true; });
  // pół teksela marginesu, żeby mipmapy nie mieszały sąsiednich reklam
  const eu = 0.5 / c.width, ev = 0.5 / c.height;
  return { tex, uv: (i) => { const j = i % n, u0 = (j % kol) / kol, v1 = 1 - Math.floor(j / kol) / rz; return [u0 + eu, v1 - 1 / rz + ev, u0 + 1 / kol - eu, v1 - ev]; } };
}
