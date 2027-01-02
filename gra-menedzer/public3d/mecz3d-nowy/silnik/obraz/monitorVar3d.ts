// Monitor VAR przy linii środkowej (IFAB, protokół VAR: strefa przeglądu): słupek, osłona od słońca i ekran. Powstaje dopiero przy pierwszym przeglądzie w meczu i jest widoczny tylko wtedy, gdy sędzia do niego idzie.
import * as THREE from "three";

export class MonitorVar3d {
  private g: THREE.Group | null = null;
  constructor(private readonly s: THREE.Object3D) {}
  klatka(m: { x: number; z: number } | null | undefined): void { if (!m) { if (this.g) this.g.visible = false; return; } const g = (this.g ??= this.zbuduj()); g.visible = true; g.position.set(m.x, 0, m.z); g.rotation.y = m.z > 0 ? Math.PI : 0; }
  private zbuduj(): THREE.Group {
    const g = new THREE.Group(), ciemny = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: 0.55, metalness: 0.25 }), ekran = new THREE.MeshStandardMaterial({ color: 0x0b1a12, emissive: 0x2f7d46, emissiveIntensity: 0.9, roughness: 0.3 }), B = (x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    B(0, 0.03, 0, 0.62, 0.06, 0.5, ciemny); B(0, 0.62, -0.06, 0.09, 1.16, 0.07, ciemny); B(0, 1.38, 0, 0.66, 0.44, 0.06, ciemny); B(0, 1.38, 0.034, 0.58, 0.34, 0.01, ekran).castShadow = false; B(0, 1.63, 0.14, 0.72, 0.03, 0.34, ciemny); B(-0.35, 1.44, 0.14, 0.03, 0.4, 0.32, ciemny); B(0.35, 1.44, 0.14, 0.03, 0.4, 0.32, ciemny); // ekran na wysokości oczu, z daszkiem i boczkami
    g.name = "monitorVar"; this.s.add(g); return g;
  }
}
