// 2.3.0 (grafika 4K): kształty budowy (kobieta, afryka, azja, stary) nie przesuwają skóry wzdłuż kości.
// Cele MakeHuman zmieniają też długość ręki i nogi. Szkielet jest wspólny dla wszystkich, więc generator (postac4k/generuj.py, bez_szkieletu) odjął od każdego punktu przesunięcie STAWU, od którego
// zaczyna się kość — ale nie wydłużenie samej kości. Przy dalszym stawie zostawała cała różnica długości: nadgarstek 2–3 cm (nasada dłoni zachodziła na przedramię ostrą fałdą), kostka u kobiet 6 cm, kolano 2 cm.
// Poprawka: punkt przypisany do kości oddaje przesunięcie dalszego stawu proporcjonalnie do miejsca na kości (0 przy początku, całość przy końcu). Grubość i rysunek mięśni zostają, trafiają tylko we właściwe miejsce.
// Raz na wczytany model, dla wszystkich siatek (skóra, stroje, dalsze plany) tą samą funkcją — ubranie idzie za skórą.
import * as THREE from "three";

const SEGMENTY = [["upperarm", "lowerarm"], ["lowerarm", "hand"], ["thigh", "calf"], ["calf", "foot"]] as const, KSZTALTY = ["afryka", "azja", "stary", "kobieta"], WZOR = new Set(["Skora", "Przedramie", "Stopy"]);
const GOTOWE = new WeakSet<THREE.BufferGeometry>();
type Atr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
interface Kosc { nazwa: string; a: THREE.Vector3; os: THREE.Vector3; dl: number; e1: THREE.Vector3; e2: THREE.Vector3 }

export function poprawMorfyKonczyn(scena: THREE.Object3D): void {
  const siatki: THREE.SkinnedMesh[] = []; scena.traverse((o) => { const m = o as THREE.SkinnedMesh, g = m.geometry; if (m.isSkinnedMesh && m.skeleton && g?.getAttribute("skinIndex") && g.morphAttributes.position?.length && m.morphTargetDictionary && !GOTOWE.has(g)) siatki.push(m); });
  const s0 = siatki[0]?.skeleton; if (!s0) return; const staw = (n: string): THREE.Vector3 | null => { const i = s0.bones.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(s0.boneInverses[i].clone().invert()); };
  const kosci: Kosc[] = []; for (const z of ["l", "r"]) for (const [p, k] of SEGMENTY) { const a = staw(`${p}_${z}`), b = staw(`${k}_${z}`); if (!a || !b) return; const os = b.clone().sub(a), dl = os.length(); os.divideScalar(dl); const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(os, -os.z).normalize(); kosci.push({ nazwa: `${p}_${z}`, a, os, dl, e1, e2: new THREE.Vector3().crossVectors(os, e1) }); }
  const numery = (m: THREE.SkinnedMesh) => m.skeleton.bones.map((b) => kosci.findIndex((k) => k.nazwa === b.name)), nazwa = (m: THREE.Mesh) => (Array.isArray(m.material) ? m.material[0] : m.material)?.name, v = new THREE.Vector3();
  for (const kszt of KSZTALTY) {
    // przesunięcie dalszego stawu względem bliższego: średnia dookoła kości (12 kątów po równo — pogrubienie się znosi), z punktów tuż przy stawie
    const suma = kosci.map(() => Array.from({ length: 12 }, () => [0, 0, 0, 0]));
    for (const m of siatki) { const nm = m.morphTargetDictionary![kszt]; if (nm == null || !WZOR.has(nazwa(m))) continue; const P = m.geometry.getAttribute("position"), I = m.geometry.getAttribute("skinIndex"), W = m.geometry.getAttribute("skinWeight"), D = m.geometry.morphAttributes.position![nm] as Atr, nr = numery(m);
      for (let i = 0; i < P.count; i++) for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c), k = w > 0.7 ? nr[I.getComponent(i, c)] : -1; if (k < 0) continue; const K = kosci[k]; v.set(P.getX(i), P.getY(i), P.getZ(i)).sub(K.a); const t = v.dot(K.os) / K.dl; if (t < 0.78 || t > 1.02) continue; const kub = suma[k][Math.floor((Math.atan2(v.dot(K.e2), v.dot(K.e1)) / 6.28319 + 1) * 12) % 12]; kub[0] += D.getX(i) / t; kub[1] += D.getY(i) / t; kub[2] += D.getZ(i) / t; kub[3]++; } }
    const R = suma.map((kk) => { const r = new THREE.Vector3(); let n = 0; for (const [x, y, z, ile] of kk) if (ile) { r.add(v.set(x / ile, y / ile, z / ile)); n++; } return n >= 5 ? r.divideScalar(n) : null; }); if (R.every((r) => !r || r.length() < 1e-3)) continue;
    for (const m of siatki) { const g = m.geometry, nm = m.morphTargetDictionary![kszt]; if (nm == null) continue; const P = g.getAttribute("position"), I = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"), D = g.morphAttributes.position![nm] as Atr, nr = numery(m); let nowe: Float32Array | null = null;
      for (let i = 0; i < P.count; i++) { let x = 0, y = 0, z = 0; for (let c = 0; c < 4; c++) { const w = W.getComponent(i, c), k = w > 0 ? nr[I.getComponent(i, c)] : -1, r = k < 0 ? null : R[k]; if (!r) continue; const K = kosci[k], t = Math.max(0, Math.min(1.03, ((P.getX(i) - K.a.x) * K.os.x + (P.getY(i) - K.a.y) * K.os.y + (P.getZ(i) - K.a.z) * K.os.z) / K.dl)) * w; x += r.x * t; y += r.y * t; z += r.z * t; }
        if (!x && !y && !z) continue; if (!nowe) { nowe = new Float32Array(P.count * 3); for (let q = 0; q < P.count; q++) { nowe[q * 3] = D.getX(q); nowe[q * 3 + 1] = D.getY(q); nowe[q * 3 + 2] = D.getZ(q); } } nowe[i * 3] -= x; nowe[i * 3 + 1] -= y; nowe[i * 3 + 2] -= z; }
      if (nowe) { const a = new THREE.BufferAttribute(nowe, 3); a.name = D.name; g.morphAttributes.position![nm] = a; } }
  }
  for (const m of siatki) GOTOWE.add(m.geometry);
}
