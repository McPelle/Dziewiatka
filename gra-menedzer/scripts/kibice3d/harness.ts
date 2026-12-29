// 2.2.0: stanowisko kibiców z bliska — tłum gry (futsalPlaza/tlumFP.tlumFP: geometria i materiał kibic3d) na siatce miejsc. Hash: zima=0..1, czapki=0..1, lato=0|1, em=0..1, kam=blisko|dlonie|glowy|tyl|sektor
import * as THREE from "three"; import { tlumFP } from "../../src/ui/futsalPlaza/tlumFP"; import { U_UBIOR } from "../../src/ui/three/zasoby/ubiorKibicow";
const q = new URLSearchParams(location.hash.slice(1)), L = (k: string, d: number) => +(q.get(k) ?? d);
U_UBIOR.uZima.value = L("zima", 0); U_UBIOR.uCzapki.value = L("czapki", 0); U_UBIOR.uLato.value = L("lato", 0);
let teraz = 0; performance.now = () => teraz; // stała faza ruchu — zdjęcia przed i po w tej samej pozie
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.setPixelRatio(1); document.body.appendChild(r.domElement); r.toneMapping = THREE.ACESFilmicToneMapping;
const s = new THREE.Scene(); s.background = new THREE.Color("#5c6672"); s.add(new THREE.HemisphereLight("#dfeaff", "#5a5a50", 1.9)); const sl = new THREE.DirectionalLight("#fff3dc", 2.4); sl.position.set(4, 7, 6); s.add(sl);
const m: { p: THREE.Vector3; yaw: number }[] = []; for (let w = 0; w < 6; w++) for (let k = 0; k < 14; k++) { m.push({ p: new THREE.Vector3((k - 6.5) * 0.6, w * 0.42 + 0.56, -w * 0.85), yaw: 0 }); }
for (let w = 0; w < 6; w++) { const b = new THREE.Mesh(new THREE.BoxGeometry(9, 0.42, 0.85), new THREE.MeshLambertMaterial({ color: "#8b8f94" })); b.position.set(0, w * 0.42 - 0.21, -w * 0.85); s.add(b); }
const t = tlumFP(m, "stanowisko", "#0d47a1", "#ffffff", 1, false); s.add(t.siatka!);
const KAM: Record<string, [number[], number[], number]> = { blisko: [[0.3, 1.5, 3.4], [0.1, 0.95, 0], 34], dlonie: [[0.1, 1.2, 1.7], [-0.1, 0.85, 0], 34], glowy: [[0.75, 1.55, 1.25], [0.05, 1.2, 0], 30], tyl: [[1.5, 3.9, -6.2], [0.6, 3.1, -4.2], 34], barki: [[0.3, 1.35, 1.9], [0.0, 1.12, 0], 30], stoi: [[0.3, 1.5, 3], [0, 1.05, 0], 32], sektor: [[2, 4, 16], [0, 1.6, -2], 22] };
const [poz, cel, fov] = KAM[q.get("kam") ?? "blisko"]; const c = new THREE.PerspectiveCamera(fov, innerWidth / innerHeight, 0.05, 100); c.position.fromArray(poz); c.lookAt(cel[0], cel[1], cel[2]);
t.emocje(L("em", 0)); teraz = 700; r.compile(s, c); r.render(s, c); teraz = 900; r.render(s, c);
(window as unknown as { __gotowe: object }).__gotowe = { ...r.info.render };
