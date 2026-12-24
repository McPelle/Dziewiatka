import * as THREE from "three";

/** Cień kontaktowy uzupełnia cień kierunkowy. Oddalona piłka traci kontakt z podłożem. */
export function cienKontaktu() {
  const b = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++) {
    const x = ((i % 64) - 31.5) / 31.5, z = (Math.floor(i / 64) - 31.5) / 31.5;
    const r2 = x * x + z * z;
    b[4*i] = b[4*i+1] = b[4*i+2] = 255;
    b[4*i+3] = Math.round(255 * Math.max(0, Math.exp(-4.8*r2) - 0.0083));
  }
  const map = new THREE.DataTexture(b, 64, 64);
  map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const cien = new THREE.Mesh(new THREE.PlaneGeometry(0.61, 0.61),
    new THREE.MeshBasicMaterial({ map, color: 0x080c09, transparent: true, depthWrite: false }));
  cien.rotation.x = -Math.PI/2;
  return cien;
}

/** `skala` — rozmiar plamy względem piłki rozmiaru 5 (scena z piłką rysowaną większą, np. MeczGrany3D: 1,6 × R). */
export function ustawCien(cien: ReturnType<typeof cienKontaktu>, pilka: THREE.Vector3, promien: number, skala = 1) {
  const h = Math.max(0, pilka.y - promien - 0.01);
  cien.visible = h < 3.2;
  cien.position.set(pilka.x, 0.019, pilka.z);
  cien.scale.setScalar(skala * (1 + Math.min(h, 3.2) * 0.85));
  cien.material.opacity = 0.69 * (1 - THREE.MathUtils.smoothstep(h, 1, 3.2)) / (1 + 2.8 * h);
}

export type WiatrRozny = { x: number; z: number; sila: number };

/** Przekrój płótna jest całkowany od drzewca. Długość każdego odcinka jest stała. */
export function flagaRozna(lekka: boolean, kolor: string, wiatr: WiatrRozny, faza: number) {
  const n = lekka ? 5 : 10;
  const geo = new THREE.PlaneGeometry(0.45, 0.32, n, 1);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  pos.setUsage(THREE.DynamicDrawUsage);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.66);
  const fl = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: kolor, side: THREE.DoubleSide, roughness: 0.93 }));
  const sila = THREE.MathUtils.clamp(wiatr.sila, 0, 1);
  const kier = Math.atan2(wiatr.z, wiatr.x);
  let ostatnio = -Infinity;
  function krok(t: number) {
    if (t >= ostatnio && t - ostatnio < 1 / (lekka ? 20 : 40)) return;
    ostatnio = t;
    const podmuch = Math.sin(t * 2.6 + faza);
    const fala = t * (3 + 9 * sila) + faza;
    const zwis = 0.81 * (1 - sila) + 0.06;
    let x = 0, y = 0, z = 0;
    for (let i = 0; i <= n; i++) {
      const u = i/n;
      if (i) {
        const a = kier + (0.18 + 0.34*sila) * Math.sin(fala - 7*u) + 0.13*podmuch;
        const b = zwis * (0.6 + 0.8*u) + u*(0.05 + 0.21*sila)*Math.cos(1.3*fala - 8*u);
        const dl = 0.45/n;
        x += dl*Math.cos(b)*Math.cos(a); z += dl*Math.cos(b)*Math.sin(a); y -= dl*Math.sin(b);
      }
      pos.setXYZ(i, x, y + 0.16, z);
      pos.setXYZ(n+1+i, x, y - 0.16, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }
  krok(0);
  return { fl, krok };
}
