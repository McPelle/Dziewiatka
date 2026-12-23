// Podgląd postaci 4K (studio bez gry): GLB z generuj.py → three.js w Chromium; kilka ujęć w jednym przebiegu.
// window.__render({ ujecie, osoby: [{ morfy, kolory, x }], klip, czas }) → klatka gotowa do zrzutu.
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { przebudujButy } from "../../src/ui/three/korki3d";
import { nalozMikrostruktureSkory } from "../../src/ui/three/postac4k/skora4k";

type Osoba = { /** 2.1.20: poziom szczegółu (lod.mjs) */ lod?: number; bezPorow?: boolean; bezKolnierza?: boolean; morfy?: Record<string, number>; kolory?: Record<string, string>; x?: number; obrot?: number; klip?: string; czas?: number; skora?: string; korki?: string };
type Zlecenie = { skala?: number; bezCieni?: boolean; ujecie: string; osoby: Osoba[]; tlo?: string; w?: number; h?: number; cel?: [number, number, number]; kamera?: [number, number, number]; fov?: number; siatka?: boolean };

const KOLORY: Record<string, string> = { Koszulka: "#c8102e", Spodenki: "#ffffff", Getry: "#c8102e", Skarpety: "#ffffff", Buty: "#151515", KolnierzButa: "#1d1d1d", Sznurowki: "#f0f0f0", Wlosy: "#2b1d12" };

let gltf: GLTF | null = null;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.style.margin = "0"; document.body.appendChild(renderer.domElement);
const pmrem = new THREE.PMREMGenerator(renderer);
const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

let mapaSkory: THREE.Texture | null = null;
async function wczytaj(b64: string) {
  const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  gltf = await new GLTFLoader().parseAsync(u.buffer, "");
  gltf.scene.traverse((x) => { const mm = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (mm && mm.name === "Skora" && mm.map) mapaSkory = mm.map; }); // jedna tekstura skóry dla wszystkich części skóry (jak w grze)
  przebudujButy(gltf.scene); // podeszwa z kołkami jak w grze (FG/SG/AG/TF — widoczna jedna)
}

function postac(o: Osoba): THREE.Object3D {
  const g = SkeletonUtils.clone(gltf!.scene);
  g.traverse((x) => {
    const m = x as THREE.SkinnedMesh; if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    if ((m.geometry.userData.lod ?? 0) !== (o.lod ?? 0) || (m.name.startsWith("Korki") && (o.lod ?? 0) > 0)) { m.visible = false; return; }
    if (m.name.startsWith("Korki")) { m.visible = m.name === "Korki" + (o.korki ?? "FG"); m.material = [new THREE.MeshStandardMaterial({ color: o.kolory?.Podeszwa ?? "#e8e8e8", roughness: 0.5 }), new THREE.MeshStandardMaterial({ color: o.kolory?.Kolki ?? "#d9d9d9", roughness: 0.4 })]; return; }
    const nm = (m.material as THREE.Material).name;
    if (nm === "KolnierzButa" && o.bezKolnierza) { m.visible = false; return; }
    const stary = m.material as THREE.MeshStandardMaterial;
    const skora = ["Skora", "Przedramie", "Dlonie", "Lajkry"].includes(nm);
    if (nm === "Rogowka") { m.material = new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.08, roughness: 0.02, metalness: 0, envMapIntensity: 1.5, depthWrite: false }); m.renderOrder = 2; return; }
    if (nm === "Oczy") { const om = new THREE.MeshPhysicalMaterial({ map: stary.map, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1 }); m.material = om; return; }
    const mat = new THREE.MeshStandardMaterial({ name: nm, color: skora ? new THREE.Color(o.skora ?? "#f2d2bd") : new THREE.Color(o.kolory?.[nm] ?? KOLORY[nm] ?? "#888"), map: skora ? mapaSkory : null, roughness: skora ? 0.55 : nm === "Buty" ? 0.35 : 0.8, envMapIntensity: 0.7, side: THREE.FrontSide });
    m.material = mat;
    if (skora && !o.bezPorow) nalozMikrostruktureSkory(mat); // jak w grze (pilkarzModel.skora)
    if (m.morphTargetDictionary && o.morfy) for (const [k, v] of Object.entries(o.morfy)) { const i = m.morphTargetDictionary[k]; if (i != null) m.morphTargetInfluences![i] = v; }
  });
  if (o.klip) {
    const mx = new THREE.AnimationMixer(g); const c = gltf!.animations.find((a) => a.name === o.klip);
    if (c) { const cc = c.clone(); cc.tracks = cc.tracks.filter((t) => !t.name.endsWith(".scale") && (!t.name.endsWith(".position") || /^(Root|pelvis)\./.test(t.name))); const a = mx.clipAction(cc); a.play(); mx.setTime(o.czas ?? 0); }
  }
  const gr = new THREE.Group(); gr.add(g); gr.position.x = o.x ?? 0; gr.rotation.y = o.obrot ?? 0; return gr;
}

(window as unknown as { __wczytaj: typeof wczytaj }).__wczytaj = wczytaj;
(window as unknown as { __render: (z: Zlecenie) => void }).__render = (z: Zlecenie) => {
  const w = z.w ?? 1600, h = z.h ?? 1600; renderer.setPixelRatio(z.skala ?? 1); renderer.setSize(w, h, true); renderer.shadowMap.enabled = !z.bezCieni; // skala < 1: profil słabego telefonu (mniejsza rozdzielczość, bez cieni)
  const sc = new THREE.Scene(); sc.background = new THREE.Color(z.tlo ?? "#3a3f47"); sc.environment = env;
  const sl = new THREE.DirectionalLight("#fff4e8", 2.4); sl.position.set(2.5, 4, 3.5); sl.castShadow = true; sl.shadow.mapSize.set(4096, 4096);
  const cam0 = sl.shadow.camera as THREE.OrthographicCamera; cam0.left = -3; cam0.right = 3; cam0.top = 3; cam0.bottom = -1; cam0.near = 0.5; cam0.far = 12; sl.shadow.bias = -0.0002; sl.shadow.normalBias = 0.01;
  sc.add(sl); const kontra = new THREE.DirectionalLight("#cfe0ff", 0.9); kontra.position.set(-3, 2.5, -2.5); sc.add(kontra);
  sc.add(new THREE.HemisphereLight("#dfe8ff", "#4a4036", 0.35));
  const podl = new THREE.Mesh(new THREE.CircleGeometry(6, 64), new THREE.MeshStandardMaterial({ color: "#5d6b55", roughness: 0.95 })); podl.rotation.x = -Math.PI / 2; podl.receiveShadow = true; sc.add(podl);
  for (const o of z.osoby) sc.add(postac(o));
  const cam = new THREE.PerspectiveCamera(z.fov ?? 30, w / h, 0.01, 50);
  cam.position.set(...(z.kamera ?? [0, 1.0, 5.2])); cam.lookAt(new THREE.Vector3(...(z.cel ?? [0, 0.95, 0])));
  sc.updateMatrixWorld(true);
  renderer.render(sc, cam);
};
(window as unknown as { __gotowe: boolean }).__gotowe = true;
