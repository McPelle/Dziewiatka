// Klin widoku kamery TV meczu (1.16): kamera stoi za schowaną trybuną przy linii bocznej (Mecz3D chowa trybunę i dach
// przy kamerze), ale drzewa, domy, płoty i lampy otoczenia między kamerą a boiskiem dalej wchodziły w kadr — pasek zieleni
// i dachów przy dolnej krawędzi obrazu (np. Wigry Suwałki, Stal II Brzeg). Tu: dwie płaszczyzny cięcia na materiałach
// otoczenia (bez płaskiej ziemi) — wycinane jest to, co leży JEDNOCZEŚNIE za pasem przy linii bocznej po stronie kamery
// i przed kamerą (nad stromą płaszczyzną przez kamerę). Ziemia zostaje, więc dół kadru to trawa/chodnik; inne kamery
// (za bramką, z góry, zbliżenia) widzą pełne otoczenie — `ustaw(null)` wyłącza klin bez przebudowy shaderów.
// Działa w web, Android i iOS (cięcie płaszczyznami to standard WebGL / expo-gl).
import * as THREE from "three";

export interface KlinKameryTV {
  /** Płaszczyzny cięcia (wspólne dla wszystkich materiałów otoczenia). */
  plaszczyzny: [THREE.Plane, THREE.Plane];
  /** Ustawia klin dla położenia kamery (strona +z boiska) albo go wyłącza (null). */
  ustaw: (kamera: THREE.Vector3 | null) => void;
  /** Czy punkt świata jest wycięty (dla testerów: promienie z kamery). */
  wyciety: (p: THREE.Vector3) => boolean;
  /** Liczba materiałów otoczenia objętych klinem. */
  materialy: number;
}

const _tmp = new THREE.Vector3();

/**
 * Podpina klin pod otoczenie stadionu. `otoczenie` — grupa otoczenia (userData.otoczenie), `korzen` — cała scena stadionu
 * (materiały używane też poza otoczeniem, np. wspólny materiał trybun, dostają kopię — stadion nie jest cięty).
 * `zLinii` — z linii bocznej po stronie kamery; `zaLinia` — pas za linią (bandy), który zawsze zostaje.
 */
export function klinKameryTV(otoczenie: THREE.Object3D, korzen: THREE.Object3D, zLinii: number, zaLinia = 3): KlinKameryTV {
  const pZ = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e9); // ujemna strona: z > zMin (wyłączona: 1e9)
  const pP = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e9); // ujemna strona: nad stromą płaszczyzną przez kamerę
  const plaszczyzny: [THREE.Plane, THREE.Plane] = [pZ, pP];
  const wOtoczeniu = new Set<THREE.Object3D>(); otoczenie.traverse((o) => wOtoczeniu.add(o));
  const poza = new Set<THREE.Material>();
  korzen.traverse((o) => { if (wOtoczeniu.has(o)) return; const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) poza.add(x); });
  // materiały wyłącznie płaskich siatek (teren, drogi, woda, trawniki — rozpiętość wysokości < 1 m) nie są cięte: z kamery
  // TV widać ziemię aż do dolnej krawędzi kadru; wszystko inne (drzewa, domy, płoty, auta, lampy) — klin
  const plaskie = new Set<THREE.Material>(), wysokie = new Set<THREE.Material>(); const _b = new THREE.Box3();
  otoczenie.updateMatrixWorld(true);
  otoczenie.traverse((o) => { const mesh = o as THREE.Mesh; if (!mesh.isMesh || !mesh.geometry) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); _b.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld);
    const plaska = !(mesh as THREE.InstancedMesh).isInstancedMesh && _b.max.y - _b.min.y < 1;
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) (plaska ? plaskie : wysokie).add(m); });
  const kopie = new Map<THREE.Material, THREE.Material>(); const objete = new Set<THREE.Material>();
  const podepnij = (m: THREE.Material): THREE.Material | null => {
    if ((m as THREE.ShaderMaterial).isShaderMaterial && !(m as THREE.ShaderMaterial).clipping) return null; // własny shader bez cięcia
    if (plaskie.has(m) && !wysokie.has(m)) return null; // sama ziemia
    let x = m;
    if (poza.has(m)) { // wspólny ze stadionem — kopia tylko dla materiałów bez własnego onBeforeCompile (inaczej zostaje bez klina)
      if (m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return null;
      x = kopie.get(m) ?? m.clone(); kopie.set(m, x);
    }
    x.clippingPlanes = plaszczyzny; x.clipIntersection = true; x.clipShadows = false; objete.add(x);
    return x;
  };
  otoczenie.traverse((o) => {
    const mesh = o as THREE.Mesh; if (!mesh.material) return;
    if (Array.isArray(mesh.material)) mesh.material = mesh.material.map((m) => podepnij(m) ?? m);
    else { const x = podepnij(mesh.material); if (x) mesh.material = x; }
  });
  const ustaw = (k: THREE.Vector3 | null) => {
    if (!k || k.z <= zLinii + zaLinia + 8) { pZ.constant = 1e9; pP.constant = 1e9; return; }
    const zT = zLinii + zaLinia; // promień kamery do ziemi tuż za linią (bandy) — wszystko nad nim zasłania boisko
    pZ.normal.set(0, 0, -1); pZ.constant = zT; // -z + zT < 0  ⇔  z > zT
    // płaszczyzna przez kamerę i ziemię 2 m przed nią (stromo w dół): nad nią jest cały klin między kamerą a pasem przy
    // linii bocznej — także niskie krzaki i auta przy dolnej krawędzi kadru (ziemia nie jest cięta — patrz wyżej)
    const zB = k.z - 2;
    _tmp.set(0, -(k.z - zB), k.y).normalize(); // normalna „w dół” od promienia (0, y_k, z_k - zB)
    pP.normal.copy(_tmp); pP.constant = -_tmp.dot(new THREE.Vector3(0, 0, zB));
  };
  const wyciety = (p: THREE.Vector3) => pZ.distanceToPoint(p) < 0 && pP.distanceToPoint(p) < 0;
  return { plaszczyzny, ustaw, wyciety, materialy: objete.size };
}
