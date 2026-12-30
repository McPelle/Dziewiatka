// CIENIE W HALI I NA PLAŻY. W hali świecą cztery rzędy lamp pod dachem: zawodnik rzuca kilka krótkich, miękkich, bladych cieni w różne strony (tak wygląda to w każdej hali). Gra ich nie
// rysowała, a sama plama pod butami ginęła na jasnym parkiecie — stąd wrażenie, że zawodnicy się unoszą. Mapy cienia czterech lamp kosztowałyby cztery rysowania wszystkich osób; tu cień
// każdej lampy to jedna miękka smuga z geometrii (wysokość lampy, odległość, wysokość ciała), wszystkie w jednym wywołaniu rysowania.
import * as THREE from "three";

interface Osoba { g: THREE.Object3D; rig?: { kosci: Record<string, THREE.Object3D | undefined> } | null }
const MAKS = 96, V = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4(), OSY = new THREE.Vector3(0, 1, 0);
/** Smuga: ciemniejsza przy stopach, rozmyta ku głowie i na bokach. */
function smuga(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 48; c.height = 128; const x = c.getContext("2d")!, I = x.createImageData(48, 128);
  for (let j = 0; j < 128; j++) for (let i = 0; i < 48; i++) { const v = 1 - j / 127 /* 0 — stopy, 1 — głowa */, b = (i - 23.5) / 23.5, sz = 0.34 + 0.2 * Math.sin(Math.min(1, v * 1.25) * Math.PI) + 0.12 * v, a = Math.exp(-((b / sz) ** 2) * 1.6) * Math.min(1, v / 0.05) * (1 - v * 0.55) * Math.min(1, (1 - v) / 0.22); const k = (j * 48 + i) * 4; I.data[k + 3] = Math.round(255 * Math.max(0, a)); }
  x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
export interface CienieLamp { klatka: () => void; zwolnij: () => void }
/** `lampy` — położenia źródeł światła; `sila` — krycie jednej smugi. */
export function cienieLamp(scena: THREE.Object3D, lampy: THREE.Vector3[], osoby: () => Iterable<Osoba>[], sila = 0.17): CienieLamp | null {
  if (typeof document === "undefined" || !lampy.length) return null;
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5) /* początek smugi w miejscu stóp, dalej wzdłuż +z */, tex = smuga(), mat = new THREE.MeshBasicMaterial({ map: tex, color: 0x000000, transparent: true, depthWrite: false, opacity: sila, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
  const im = new THREE.InstancedMesh(geo, mat, MAKS); im.name = "cienieLamp"; im.frustumCulled = false; im.renderOrder = 2; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; scena.add(im);
  return {
    klatka() { let n = 0; for (const gr of osoby()) for (const p of gr) { if (!p.g.visible || !p.g.parent) continue; const m = p.rig?.kosci.pelvis, e = p.g.matrixWorld.elements; if (m) { V.setFromMatrixPosition(m.matrixWorld); V.x += p.g.position.x - e[12]; V.z += p.g.position.z - e[14]; /* macierze kości są z poprzedniej klatki: samo odsunięcie bioder od stóp, bez opóźnienia w biegu */ } else V.copy(p.g.position).setY(0.98); const px = V.x, pz = V.z, h = Math.max(0.35, Math.min(2.4, V.y * 1.78 * (V.y < 0.6 ? 0.7 : 1))), sz = 0.62 * p.g.scale.x;
      for (const l of lampy) { if (n >= MAKS) break; const dx = px - l.x, dz = pz - l.z, d = Math.hypot(dx, dz), dl = Math.min(3.4, Math.max(0.5, (h * d) / Math.max(1, l.y - h))); Q.setFromAxisAngle(OSY, Math.atan2(dx, dz)); S.set(sz, 1, dl + 0.12); im.setMatrixAt(n++, M.compose(V.set(px - (dx / (d || 1)) * 0.06, 0.014, pz - (dz / (d || 1)) * 0.06), Q, S)); } }
      im.count = n; im.instanceMatrix.needsUpdate = true; },
    zwolnij() { im.removeFromParent(); geo.dispose(); mat.dispose(); tex.dispose(); im.dispose(); },
  };
}
/** Położenia lamp obiektu (reflektory sceny świecące z góry). */
export function lampyObiektu(gr: THREE.Object3D): THREE.Vector3[] { const l: THREE.Vector3[] = []; gr.updateMatrixWorld(true); gr.traverse((x) => { const s = x as THREE.SpotLight; if (s.isSpotLight && s.visible && s.intensity > 0) { const p = new THREE.Vector3().setFromMatrixPosition(s.matrixWorld); if (typeof s.userData.yLampy === "number") p.y = s.userData.yLampy; l.push(p); } }); return l.filter((p) => p.y > 3).slice(0, 4); }

/** Piasek nie jest płaski: plamy pod butami chowały się pod kopczykami. Rysują się zaraz po piasku, bez sprawdzania głębi, a wszystko, co na nim stoi, dopiero po nich. */
export function kontaktNaPiasku(scena: THREE.Object3D, im: THREE.InstancedMesh): void {
  const piasek: THREE.Object3D[] = []; scena.traverse((x) => { if ((x as THREE.Mesh).isMesh && /^(piasekBoiska|pasPlazy|grunt)$/.test(x.name)) piasek.push(x); }); if (!piasek.some((x) => x.name === "piasekBoiska")) return;
  for (const x of piasek) x.renderOrder = -3; const m = im.material as THREE.MeshBasicMaterial; m.transparent = false; m.depthTest = false; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.ZeroFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; m.opacity = 0.75; m.needsUpdate = true; im.renderOrder = -2;
}
