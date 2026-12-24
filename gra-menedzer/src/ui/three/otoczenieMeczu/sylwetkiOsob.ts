// OTOCZENIE MECZU 3D — ludzie poza boiskiem jako sylwetki w instancjach (2.1.24, budżet telefonu): te same bryły co sylwetka LOD
// starej sceny (Mecz3D „B45”: tułów, biodra, nogi, głowa — w kolorach ubioru osoby z ui/ubiorOsob), ale WSZYSTKIE osoby razem
// w 4 siatkach instancjonowanych (THREE.InstancedMesh) — 4 wywołania rysowania na całe służby, media, ławkę i podających,
// bez szkieletów i bez pracy CPU na klatkę. Osoba siedząca (ławka): tułów niżej, uda poziomo. Ukrycie = macierz zerowa.
// Kolory i role pochodzą z trwałych osób świata (engine/ludzieSwiata → postacSwiata/osobaSwiata, ubiorOsoby) — tu tylko bryła.
import * as THREE from "three";

export interface WpisSylwetki {
  x: number; y?: number; z: number; /** obrót wokół osi Y (postać patrzy w +z lokalnie) */ ry: number; skala?: number; siedzi?: boolean;
  gora: string; dol: string; nogi: string; skora?: string;
}
export interface SylwetkiOsob {
  obiekt: THREE.Group; n: number;
  /** zmiana miejsca / obrotu / widoczności osoby i (bez przebudowy); `odswiez()` po serii zmian */
  ustaw: (i: number, z: Partial<Pick<WpisSylwetki, "x" | "y" | "z" | "ry">> & { widoczna?: boolean }) => void;
  polozenie: (i: number) => { x: number; y: number; z: number; ry: number; widoczna: boolean };
  odswiez: () => void; zwolnij: () => void;
}

const SKORA = "#c99a78";
/** Bryły sylwetki (jak Mecz3D: sylwetka z nogami) — geometrie w układzie postaci (stopy na y = 0). */
export function brylySylwetki(): { tulow: THREE.BufferGeometry; biodra: THREE.BufferGeometry; nogi: THREE.BufferGeometry; glowa: THREE.BufferGeometry } {
  return {
    tulow: new THREE.CylinderGeometry(0.2, 0.17, 0.62, 7).translate(0, 1.2, 0),
    biodra: new THREE.CylinderGeometry(0.17, 0.15, 0.3, 7).translate(0, 0.78, 0),
    nogi: new THREE.CylinderGeometry(0.15, 0.1, 0.64, 7).translate(0, 0.32, 0),
    glowa: new THREE.SphereGeometry(0.12, 7, 5).translate(0, 1.65, 0),
  };
}

// siedzący: tułów, biodra i głowa niżej o wysokość siedziska ponad kolanem, nogi — uda poziomo do przodu (łydki za siedziskiem)
const OBNIZ = 0.4;
const L_SIEDZI = new THREE.Matrix4().makeTranslation(0, -OBNIZ, 0);
const L_NOGI_SIEDZI = new THREE.Matrix4().makeTranslation(0, 0.42, 0.26).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeTranslation(0, -0.32, 0));
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export function sylwetkiOsob(lista: WpisSylwetki[]): SylwetkiOsob {
  const n = Math.max(1, lista.length), b = brylySylwetki();
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const czesci = (["tulow", "biodra", "nogi", "glowa"] as const).map((k) => { const im = new THREE.InstancedMesh(b[k], mat, n); im.name = `sylwetki-${k}`; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; return { k, im }; });
  const stan = lista.map((w) => ({ ...w, y: w.y ?? 0, widoczna: true }));
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q = new THREE.Quaternion(), os = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sk = new THREE.Vector3(), c = new THREE.Color();
  const zapisz = (i: number) => {
    const w = stan[i];
    if (!w.widoczna) { for (const { im } of czesci) im.setMatrixAt(i, ZERO); return; }
    q.setFromAxisAngle(os, w.ry); p.set(w.x, w.y, w.z); sk.setScalar(w.skala ?? 1); M.compose(p, q, sk);
    for (const { k, im } of czesci) {
      if (!w.siedzi) im.setMatrixAt(i, M);
      else im.setMatrixAt(i, M2.multiplyMatrices(M, k === "nogi" ? L_NOGI_SIEDZI : L_SIEDZI));
    }
  };
  stan.forEach((w, i) => {
    zapisz(i);
    for (const { k, im } of czesci) im.setColorAt(i, c.set(k === "tulow" ? w.gora : k === "biodra" ? w.dol : k === "nogi" ? w.nogi : w.skora ?? SKORA));
  });
  if (!lista.length) for (const { im } of czesci) { im.setMatrixAt(0, ZERO); im.count = 0; }
  const obiekt = new THREE.Group(); obiekt.name = "sylwetki-osob"; for (const { im } of czesci) obiekt.add(im);
  let brudne = false;
  return {
    obiekt, n: lista.length,
    ustaw: (i, z) => { const w = stan[i]; if (!w) return; if (z.x != null) w.x = z.x; if (z.y != null) w.y = z.y; if (z.z != null) w.z = z.z; if (z.ry != null) w.ry = z.ry; if (z.widoczna != null) w.widoczna = z.widoczna; zapisz(i); brudne = true; },
    polozenie: (i) => { const w = stan[i]; return { x: w.x, y: w.y, z: w.z, ry: w.ry, widoczna: w.widoczna }; },
    odswiez: () => { if (!brudne) return; brudne = false; for (const { im } of czesci) im.instanceMatrix.needsUpdate = true; },
    zwolnij: () => { for (const { im } of czesci) { im.geometry.dispose(); im.dispose(); } mat.dispose(); obiekt.removeFromParent(); },
  };
}
