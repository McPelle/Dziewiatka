// Lekka pracownia ruchu w przeglądarce: sama postać z modelu gry (bez meczu), podłoże z siatką 10 cm i piłka. Ruch z póz (silnik/ruch), klip studia albo złożone czekanie; arkusz klatek albo film.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { PILKARZ_GLB } from "../../../src/ui/three/modelPilkarza";
import { CialoPoz, pustaPoza } from "../silnik/ruch/cialoPoz";
import { AKCJE } from "../silnik/ruch/akcjeStudia";
import { kroki, lustro, poza, ulozRuch, type Ruch } from "../silnik/ruch/pozy";
import { BezPowtorek, cechy, zloz } from "../silnik/ruch/skladacz";
import { CZEKANIE, GRUPY, type Sytuacja } from "../silnik/ruch/czekanie";

const bajty = (b: string) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
export interface Obraz { nazwa: string; ruch: Ruch; /** piłka [m, układ modelu] w chwili t; null — bez piłki */ pilka?(t: number): [number, number, number] | null; gdzie?: Record<string, [number, number, number]>; /** miejsce postaci w chwili t */ droga?(t: number): { x: number; z: number; kat: number } | null }
const W: Record<string, (arg: string) => Obraz> = {};
export const dodaj = (n: string, f: (arg: string) => Obraz) => { W[n] = f; };
dodaj("studio", (a) => { const p = a.endsWith("P") && AKCJE[a.slice(0, -1)]?.lustro, q = AKCJE[a] ?? AKCJE[a.slice(0, -1)]; const K = kroki(q.p); return { nazwa: a, ruch: ulozRuch(p ? lustro(K) : K, q.k / 30, { lot: q.lot, lezy: !!q.lezy }) }; });
const SYT: Sytuacja = { rola: "zawodnik", zmecz: 0.3, zimno: 0, goraco: 0, deszcz: 0, napiecie: 0.4, nastroj: 0, podloze: "trawa", widzi: ["pilka", "kolega", "trybuny", "rywal"] };
/** czekanie:rola:ziarno[:cecha=liczba…] — całe ułożone czekanie; czesc:id[:ziarno] — jedna część na stojącym */
dodaj("czekanie", (a) => { const [rola, z, ...o] = a.split(":"), s = { ...SYT, rola: (rola || "zawodnik") as Sytuacja["rola"] }; for (const q of o) { const [k, v] = q.split("="); (s as unknown as Record<string, number>)[k] = Number(v); } const w = new BezPowtorek().nowy("x", (i) => zloz(`${z}|${i}`, 12, CZEKANIE, GRUPY, cechy({ id: `os${z}` }), s)); return { nazwa: `${rola} ${z}`, ruch: w.ruch, gdzie: GDZIE }; });
dodaj("czesc", (a) => { const [id, z] = a.split(":"), q = CZEKANIE.find((c) => c.id === id)!, s = { ...SYT, zimno: 0.5, zmecz: 0.5 }; const w = zloz(`cz|${id}|${z ?? 1}`, Math.min(q.czas[1], 4), [{ ...q, kiedy: undefined, czas: [Math.min(q.czas[0], 3.5), Math.min(q.czas[1], 4)] }, ...CZEKANIE.filter((c) => c.id === "rowno" && q.grupa !== "nogi")], q.grupa === "nogi" ? ["nogi"] : ["nogi", q.grupa], cechy({ id: `os${z ?? 1}` }), s); return { nazwa: id, ruch: w.ruch, gdzie: GDZIE }; });
const GDZIE: Record<string, [number, number, number]> = { pilka: [-4, 0.1, 9], kolega: [7, 1.2, 8], trybuny: [3, 6, -30], rywal: [-3, 1.2, 5], lawka: [20, 1, 4], tablica: [-20, 12, 30], sedzia: [5, 1.4, 12] };

let scena: THREE.Scene, kam: THREE.PerspectiveCamera, rys: THREE.WebGLRenderer, korzen: THREE.Object3D, cialo: CialoPoz, kula: THREE.Mesh, rig: { korzen: THREE.Object3D; kosci: Record<string, THREE.Bone> }, klipy: THREE.AnimationClip[];
export async function start(w: number, h: number, skala: number): Promise<string[]> {
  const g = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((ok, zle) => new GLTFLoader().parse(bajty(PILKARZ_GLB), "", ok as never, zle)); korzen = g.scene; klipy = g.animations; const kosci: Record<string, THREE.Bone> = {}, czesci: string[] = []; korzen.traverse((o) => { if ((o as THREE.Bone).isBone) kosci[o.name] = o as THREE.Bone; const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.frustumCulled = false; const mt = m.material as THREE.MeshStandardMaterial; czesci.push(`${m.name}/${mt.name}`); m.castShadow = m.receiveShadow = true; } });
  scena = new THREE.Scene(); scena.background = new THREE.Color(0x9fb7c9); scena.add(new THREE.HemisphereLight(0xffffff, 0x66705c, 1.6)); const sl = new THREE.DirectionalLight(0xffffff, 2.2); sl.position.set(3, 6, 4); sl.castShadow = true; sl.shadow.mapSize.set(2048, 2048); for (const k of ["left", "bottom"] as const) sl.shadow.camera[k] = -4; for (const k of ["right", "top"] as const) sl.shadow.camera[k] = 4; scena.add(sl, sl.target); const pod = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x4f8a45, roughness: 1 })); pod.rotation.x = -Math.PI / 2; pod.position.y = -0.008; pod.receiveShadow = true; scena.add(pod); const s1 = new THREE.GridHelper(20, 200, 0x3f7a38, 0x47823f), s2 = new THREE.GridHelper(20, 20, 0xffffff, 0xd8e8d0); s1.position.y = -0.006; s2.position.y = -0.005; scena.add(s1, s2);
  kula = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); kula.castShadow = true; scena.add(kula, korzen); kam = new THREE.PerspectiveCamera(28, w / h, 0.1, 100); rys = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rys.setPixelRatio(skala); rys.setSize(w, h); rys.shadowMap.enabled = true; rys.toneMapping = THREE.ACESFilmicToneMapping; document.body.appendChild(rys.domElement); rig = { korzen, kosci }; korzen.updateMatrixWorld(true); cialo = new CialoPoz(rig as never); return [...czesci, ...klipy.map((k) => "klip " + k.name)];
}
const w0 = pustaPoza(), obrazy = new Map<string, Obraz>();
export const obraz = (co: string): Obraz => { let o = obrazy.get(co); if (!o) { const i = co.indexOf(":"); o = W[co.slice(0, i)](co.slice(i + 1)); obrazy.set(co, o); } return o; };
export const dlugosc = (co: string): number => obraz(co).ruch.T;
/** Jedna klatka: ruch, chwila [s], kamera (kąt wokół [°], wysokość, odległość). */
export function klatka(co: string, t: number, kat: number, wys: number, odl: number): string {
  const o = obraz(co), d = o.droga?.(t) ?? null, r = o.ruch; korzen.position.set(d?.x ?? 0, 0, d?.z ?? 0); korzen.rotation.y = d?.kat ?? 0; korzen.updateMatrixWorld(true); const C = Math.cos(d?.kat ?? 0), S = Math.sin(d?.kat ?? 0); cialo.uloz(poza(r, t, w0), { ruch: r, t, gdzie: (n, out) => { const p = n === "pilka" && o.pilka?.(t) ? o.pilka(t)! : o.gdzie?.[n]; return p ? out.set(p[0], p[1], p[2]) : null; }, miejsce: d ? { x: -(d.x * C - d.z * S), z: -(d.x * S + d.z * C), kat: -d.kat } : undefined }); korzen.updateMatrixWorld(true);
  const p = o.pilka?.(t) ?? null; kula.visible = !!p; if (p) kula.position.set(p[0], p[1], p[2]); const m = cialo.punkt("miednica", "l", new THREE.Vector3()); korzen.localToWorld(m); const a = (kat * Math.PI) / 180, cx = m.x, cz = m.z, cy = Math.min(0.95, Math.max(0.55, m.y)); kam.position.set(cx + Math.sin(a) * odl, wys, cz + Math.cos(a) * odl); kam.lookAt(cx, cy, cz); rys.render(scena, kam); return rys.domElement.toDataURL("image/jpeg", 0.88);
}
export const czesciModelu = () => { const L: string[] = []; korzen.traverse((o) => { if ((o as THREE.Mesh).isMesh) L.push(o.name); }); return L; };
export const ukryj = (wzor: string) => { const R = new RegExp(wzor); korzen.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && R.test(`${m.name}/${(m.material as THREE.Material).name}`)) m.visible = false; }); };
Object.assign(window as never, { __r: { start, klatka, dlugosc, obraz, czesciModelu, ukryj } });
