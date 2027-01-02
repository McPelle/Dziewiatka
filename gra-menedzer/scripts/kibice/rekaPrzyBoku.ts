// JL1: dłoń przy biodrze albo kieszeni leży obok luźnej koszulki, a nie pod nią (ukladRakKibica.bokTorsu).
import * as THREE from "three"; import { bokTorsu, LUZ_BOKU } from "../../src/ui/three/ukladRakKibica";
const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0.19, 1, 0, -0.17, 1, 0.05, 0.1, 1.02, 0.1, 0.4, 1, 0, 0.2, 1.4, 0], 3)); const m = new THREE.Mesh(g); m.updateMatrixWorld(true);
const b = bokTorsu([m]); let bl = 0; const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bl++; };
ok(Math.abs(b(0, 1) - 0.19) < 1e-4, "bok liczy się z tułowia, rękaw (0,4 m) nie"); ok(b(0, 0.5) === 0, "poza wysokością koszulki nic nie odsuwa dłoni"); ok(Math.abs(b(0.02, 1) - 0.19) < 1e-4, "liczone od osi osoby"); ok(LUZ_BOKU >= 0.02 && LUZ_BOKU <= 0.05, "odstęp na grubość dłoni"); process.exit(bl ? 1 : 0);
