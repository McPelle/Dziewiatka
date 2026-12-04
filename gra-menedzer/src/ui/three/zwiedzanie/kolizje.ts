// Zwiedzanie stadionu: lekka siatka kolizji (trójkąty statycznej sceny w kubełkach 2D po x/z).
// Kamera nie wchodzi w trybuny, dachy, budynki ani pod murawę, a w trybie spaceru można wejść po trybunie.
// Zamiast raycastu po całej scenie (scalona trybuna to dziesiątki tysięcy trójkątów sprawdzanych przy każdym promieniu)
// promień przechodzi tylko przez kubełki, które przecina — zapytanie to kilkaset testów, więc da się je robić co klatkę
// także na iPhonie. Budowa w kawałkach (setTimeout), żeby nie zamrozić pierwszych klatek podglądu.
import * as THREE from "three";

export interface GraniceKolizji { x: number; z: number }

export class SiatkaKolizji {
  private tri: Float32Array; // 9 liczb na trójkąt (świat)
  private start: Int32Array; private lista: Int32Array; // CSR: kubełek → indeksy trójkątów
  private znacznik: Int32Array; private nrZapytania = 1;
  readonly ileTrojkatow: number;
  constructor(private x0: number, private z0: number, private nx: number, private nz: number, private rozm: number, tri: Float32Array, kubelki: number[][]) {
    this.tri = tri; this.ileTrojkatow = tri.length / 9;
    this.start = new Int32Array(kubelki.length + 1);
    let n = 0; for (let i = 0; i < kubelki.length; i++) { this.start[i] = n; n += kubelki[i]?.length ?? 0; }
    this.start[kubelki.length] = n;
    this.lista = new Int32Array(n);
    for (let i = 0; i < kubelki.length; i++) { const k = kubelki[i]; if (k) this.lista.set(k, this.start[i]); }
    this.znacznik = new Int32Array(this.ileTrojkatow);
  }

  private kubelek(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / this.rozm), j = Math.floor((z - this.z0) / this.rozm);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -1;
    return j * this.nx + i;
  }

  /** Najwyższa powierzchnia pod punktem (x, z), nie wyżej niż yMax; -Infinity gdy nic (wtedy podłożem jest teren y=0). */
  podloga(x: number, z: number, yMax: number): number {
    const k = this.kubelek(x, z); if (k < 0) return -Infinity;
    let best = -Infinity; const T = this.tri;
    for (let p = this.start[k]; p < this.start[k + 1]; p++) {
      const o = this.lista[p] * 9;
      const ax = T[o], ay = T[o + 1], az = T[o + 2], bx = T[o + 3], by = T[o + 4], bz = T[o + 5], cx = T[o + 6], cy = T[o + 7], cz = T[o + 8];
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
      const y = l1 * ay + l2 * by + l3 * cy;
      if (y <= yMax + 1e-3 && y > best) best = y;
    }
    return best;
  }

  /** Odległość do najbliższego trójkąta wzdłuż promienia (kierunek znormalizowany); Infinity gdy brak w zasięgu. */
  promien(o: THREE.Vector3, d: THREE.Vector3, maxD: number): number {
    const nr = ++this.nrZapytania; if (nr > 2e9) { this.znacznik.fill(0); this.nrZapytania = 1; }
    const T = this.tri, krok = this.rozm * 0.5, dl = Math.hypot(d.x, d.z);
    const kroki = dl < 1e-6 ? 1 : Math.min(4000, Math.ceil((maxD * dl) / krok) + 1);
    let best = maxD, ost = -2;
    for (let s = 0; s <= kroki; s++) {
      const t = dl < 1e-6 ? 0 : Math.min(maxD, (s * krok) / dl);
      if (t > best + this.rozm * 2) break; // dalsze kubełki nie dadzą bliższego trafienia
      const k = this.kubelek(o.x + d.x * t, o.z + d.z * t);
      if (k < 0 || k === ost) continue; ost = k;
      for (let p = this.start[k]; p < this.start[k + 1]; p++) {
        const ti = this.lista[p]; if (this.znacznik[ti] === nr) continue; this.znacznik[ti] = nr;
        const q = ti * 9;
        // Möller–Trumbore
        const e1x = T[q + 3] - T[q], e1y = T[q + 4] - T[q + 1], e1z = T[q + 5] - T[q + 2];
        const e2x = T[q + 6] - T[q], e2y = T[q + 7] - T[q + 1], e2z = T[q + 8] - T[q + 2];
        const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x;
        const det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
        const inv = 1 / det, tx = o.x - T[q], ty = o.y - T[q + 1], tz = o.z - T[q + 2];
        const u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
        const v = (d.x * qx + d.y * qy + d.z * qz) * inv; if (v < 0 || u + v > 1) continue;
        const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (tt > 1e-3 && tt < best) best = tt;
      }
      if (dl < 1e-6) break;
    }
    return best < maxD ? best : Infinity;
  }
}

/** Czy obiekt nadaje się na przeszkodę: statyczna, widoczna, nieprzezroczysta siatka (bez tłumu kibiców, cząsteczek, linii). */
function przeszkoda(o: THREE.Object3D): o is THREE.Mesh {
  const m = o as THREE.Mesh;
  if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return false;
  if (o.userData?.bezKolizji) return false;
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  const g = m.geometry as THREE.BufferGeometry | undefined; if (!g?.attributes?.position) return false;
  const mat = m.material as THREE.Material | THREE.Material[];
  const jeden = Array.isArray(mat) ? mat[0] : mat;
  if (jeden && jeden.transparent && !jeden.depthWrite && jeden.opacity < 0.2) return false;
  return true;
}

/** Buduje siatkę kolizji z obiektu (w kawałkach). Trójkąty płaskie na poziomie gruntu (teren, murawa) pomija — tę
 *  rolę pełni ograniczenie „y ≥ 0”; tak samo wszystko poza prostokątem granic. `przerwij()` → zwraca null. */
export async function zbudujSiatkeKolizji(obj: THREE.Object3D, gr: GraniceKolizji, przerwano: () => boolean, rozm = 3): Promise<SiatkaKolizji | null> {
  obj.updateMatrixWorld(true);
  const siatki: THREE.Mesh[] = []; obj.traverse((o) => { if (przeszkoda(o)) siatki.push(o); });
  const x0 = -gr.x, z0 = -gr.z, nx = Math.ceil((2 * gr.x) / rozm), nz = Math.ceil((2 * gr.z) / rozm);
  const kubelki: number[][] = new Array(nx * nz);
  const tri: number[] = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let czas = performance.now();
  for (const m of siatki) {
    if (performance.now() - czas > 10) { await new Promise((r) => setTimeout(r, 0)); if (przerwano()) return null; czas = performance.now(); }
    const g = m.geometry as THREE.BufferGeometry, pos = g.attributes.position as THREE.BufferAttribute, idx = g.index;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox!.clone().applyMatrix4(m.matrixWorld);
    if (bb.max.x < x0 || bb.min.x > gr.x || bb.max.z < z0 || bb.min.z > gr.z) continue;
    if (bb.max.y < 0.15) continue; // płaskie na ziemi (murawa, teren, linie, kałuże)
    const n = idx ? idx.count : pos.count, mw = m.matrixWorld;
    for (let i = 0; i + 2 < n; i += 3) {
      const ia = idx ? idx.getX(i) : i, ib = idx ? idx.getX(i + 1) : i + 1, ic = idx ? idx.getX(i + 2) : i + 2;
      a.fromBufferAttribute(pos, ia).applyMatrix4(mw); b.fromBufferAttribute(pos, ib).applyMatrix4(mw); c.fromBufferAttribute(pos, ic).applyMatrix4(mw);
      if (Math.abs(a.y) < 0.12 && Math.abs(b.y) < 0.12 && Math.abs(c.y) < 0.12) continue;
      const mnx = Math.min(a.x, b.x, c.x), mxx = Math.max(a.x, b.x, c.x), mnz = Math.min(a.z, b.z, c.z), mxz = Math.max(a.z, b.z, c.z);
      if (mxx < x0 || mnx > gr.x || mxz < z0 || mnz > gr.z) continue;
      const ti = tri.length / 9; tri.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      const i0 = Math.max(0, Math.floor((mnx - x0) / rozm)), i1 = Math.min(nx - 1, Math.floor((mxx - x0) / rozm));
      const j0 = Math.max(0, Math.floor((mnz - z0) / rozm)), j1 = Math.min(nz - 1, Math.floor((mxz - z0) / rozm));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) { const k = j * nx + ii; (kubelki[k] ??= []).push(ti); }
    }
  }
  if (przerwano()) return null;
  return new SiatkaKolizji(x0, z0, nx, nz, rozm, new Float32Array(tri), kubelki);
}
