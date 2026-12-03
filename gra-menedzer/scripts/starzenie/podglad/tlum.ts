// Generator starzenia — podgląd tłumu: rzędy kibiców 3D (kibic3d.ts) z DNA miejsca, posortowane wg wieku (wiekKibicaZUlamka):
// dzieci → młodzież → dorośli → seniorzy (siwizna i łysiny). Kompilacja shadera + zrzut.
import * as THREE from "three";
import { geometriaKibica3D, materialKibica3D } from "../../../src/ui/three/zasoby/kibic3d";
import { dnaTla } from "../../../src/engine/dna";
import { ulamekTla, wiekKibicaZUlamka } from "../../../src/engine/generatorStarzenia";

export async function start() {
  const W = 1200, H = 520;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace;
  document.body.style.margin = "0"; document.body.appendChild(r.domElement);
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x30404f);
  sc.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.8)); const sl = new THREE.DirectionalLight(0xffffff, 1.4); sl.position.set(2, 5, 6); sc.add(sl);
  const U = { uCzas: { value: 0 }, uEmocje: { value: 0 }, uFala: { value: 0 }, uLatarki: { value: 0 }, uEmocjeG: { value: 0 }, uDoping: { value: 0 }, uDopingG: { value: 0 }, uTakt: { value: 2 }, uOch: { value: 0 }, uGwizdy: { value: 0 } };
  const { mat } = materialKibica3D(U);
  const osoby = Array.from({ length: 400 }, (_, i) => dnaTla("kibic", "podglad:tlum", i)).map((d) => ({ d, u: ulamekTla(d) })).sort((a, b) => a.u - b.u);
  const n = 64, krok = Math.floor(osoby.length / n), geo = geometriaKibica3D().clone();
  const im = new THREE.InstancedMesh(geo, mat, n);
  const aDna = new Float32Array(n * 4), aProg = new Float32Array(n), aGosc = new Float32Array(n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), c = new THREE.Color();
  const et: string[] = [];
  for (let i = 0; i < n; i++) {
    const o = osoby[i * krok]; const wiek = wiekKibicaZUlamka(o.u);
    v.set((i % 16) * 0.75 - 5.6, Math.floor(i / 16) * -0.0, Math.floor(i / 16) * -1.4); m.compose(v, q, s); im.setMatrixAt(i, m);
    im.setColorAt(i, c.set(["#1d4f9a", "#b01e2a", "#2a6b3a", "#555"][i % 4]));
    aDna[i * 4] = o.u; aDna[i * 4 + 1] = 0.8; aDna[i * 4 + 2] = 0.3; aDna[i * 4 + 3] = 0.3; aProg[i] = 0.99;
    if (i % 16 === 0) et.push(`rząd ${i / 16 + 1}: ${wiek}–${wiekKibicaZUlamka(osoby[(i + 15) * krok].u)} lat`);
  }
  geo.setAttribute("aDna", new THREE.InstancedBufferAttribute(aDna, 4)); geo.setAttribute("aProg", new THREE.InstancedBufferAttribute(aProg, 1)); geo.setAttribute("aGosc", new THREE.InstancedBufferAttribute(aGosc, 1));
  sc.add(im);
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 100); cam.position.set(0, 3.2, 9); cam.lookAt(0, 0.6, -2);
  U.uEmocje.value = 1; // wszyscy wstają (widać twarze i czubki głów)
  for (let k = 0; k < 5; k++) { r.render(sc, cam); await new Promise((ok) => setTimeout(ok, 30)); }
  const gl = r.getContext(); const bl = gl.getError();
  const d = document.createElement("div"); d.style.cssText = "font:12px system-ui;color:#dfe8f2;padding:6px;background:#0b1220"; d.innerHTML = et.join(" · ") + (bl ? ` · BŁĄD GL ${bl}` : ""); document.body.appendChild(d);
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
