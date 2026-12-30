// 2.2.0: RYNSZTUNEK ODDZIAŁU PREWENCJI — kask z przyłbicą i osłoną karku, kamizelka, naramienniki, ochraniacze przedramion, kolan i goleni, pałka przy
// pasie i tarcza z napisem. Bryły przypięte do kości modelu zawodnika. Ubiór i kto stoi w szeregu — ui/ubiorOsob i plan meczu; tu tylko wygląd (MODEL).
import * as THREE from "three";
import { zalozOdziez } from "./odziez3d";
import { naGlowie, wDloni, type Postac } from "./zawodnik3d";

const _g = new Map<string, THREE.BufferGeometry>(), _m = new Map<string, THREE.Material>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = _g.get(k); if (!g) _g.set(k, (g = f())); return g; };
const mat = (k: string, o: THREE.MeshStandardMaterialParameters) => { let m = _m.get(k); if (!m) { m = new THREE.MeshStandardMaterial(o); m.userData.wspolny = true; _m.set(k, m); } return m; };
/** płyta ochraniacza: wycinek walca obejmujący kończynę, zaokrąglony */
const plyta = (k: string, r: number, h: number, kat: number) => geo(k, () => { const g = new THREE.CylinderGeometry(r, r * 0.92, h, 14, 4, true, -kat / 2, kat), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const u = (P.getY(i) / h) * 2, f = 1 - 0.16 * u * u; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * (1 - 0.1 * u * u)); } g.computeVertexNormals(); return g; });

let _napis: THREE.Texture | null = null;
function napisTarczy(): THREE.Texture | null {
  if (_napis || typeof document === "undefined") return _napis; const c = document.createElement("canvas"); c.width = 256; c.height = 512; const x = c.getContext("2d")!; x.clearRect(0, 0, 256, 512); x.fillStyle = "rgba(210,228,240,0.30)"; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = "rgba(20,24,30,0.95)"; x.lineWidth = 16; x.strokeRect(6, 6, 244, 500); x.fillStyle = "rgba(14,22,48,0.92)"; x.fillRect(0, 196, 256, 74); x.fillStyle = "#ffffff"; x.font = "900 50px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("POLICJA", 128, 235, 226);
  _napis = new THREE.CanvasTexture(c); _napis.colorSpace = THREE.SRGBColorSpace; _napis.anisotropy = 4; return _napis;
}
/** Kask z przyłbicą (opuszczona w szeregu). */
export function kaskPrewencji(kolor: string): THREE.Group {
  const g = new THREE.Group(); g.name = "kaskPrewencji"; const s = mat(`kask${kolor}`, { color: kolor, roughness: 0.32 });
  g.add(new THREE.Mesh(geo("kaskS", () => { const b = new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62).scale(0.128, 0.15, 0.15), P = b.getAttribute("position"), I = b.index!, w: number[] = []; for (let t = 0; t < I.count; t += 3) { let y = 0, z = 0; for (let q = 0; q < 3; q++) { y += P.getY(I.getX(t + q)) / 3; z += P.getZ(I.getX(t + q)) / 3; } if (!(z > 0.045 && y < 0.052)) w.push(I.getX(t), I.getX(t + 1), I.getX(t + 2)); } b.setIndex(w); return b; }), s));
  const rant = new THREE.Mesh(geo("kaskR", () => new THREE.TorusGeometry(0.129, 0.008, 6, 28, Math.PI * 1.15)), mat("kaskGuma", { color: "#101216", roughness: 0.8 })); rant.rotation.set(Math.PI / 2, 0, Math.PI * 0.925); rant.position.set(0, -0.052, -0.008); rant.scale.set(1, 1.12, 1); g.add(rant);
  const kark = new THREE.Mesh(geo("kaskK", () => new THREE.CylinderGeometry(0.128, 0.135, 0.11, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76)), mat("kaskKark", { color: "#15181d", roughness: 0.75, side: THREE.DoubleSide })); kark.position.set(0, -0.1, -0.012); g.add(kark);
  const szyba = new THREE.Mesh(geo("kaskP", () => new THREE.CylinderGeometry(0.146, 0.139, 0.19, 22, 1, true, -Math.PI * 0.4, Math.PI * 0.8)), mat("kaskSzyba", { color: "#cfe0ea", roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })); szyba.position.set(0, -0.045, 0.012); g.add(szyba);
  const listwa = new THREE.Mesh(geo("kaskL", () => new THREE.CylinderGeometry(0.148, 0.148, 0.022, 22, 1, true, -Math.PI * 0.42, Math.PI * 0.84)), mat("kaskGuma2", { color: "#101216", roughness: 0.7, side: THREE.DoubleSide })); listwa.position.set(0, 0.05, 0.01); g.add(listwa);
  g.position.set(0, -0.005, 0.01); return g;
}
/** Tarcza: lekko wygięta, przezroczysta, z ramą i napisem. */
export function tarczaPrewencji(): THREE.Mesh {
  const g = geo("tarcza", () => { const b = new THREE.PlaneGeometry(0.56, 0.98, 10, 1), P = b.getAttribute("position"); for (let i = 0; i < P.count; i++) P.setZ(i, -((P.getX(i) / 0.28) ** 2) * 0.055); b.computeVertexNormals(); return b; });
  let m = _m.get("tarcza"); if (!m) { m = new THREE.MeshStandardMaterial({ map: napisTarczy(), transparent: true, roughness: 0.18, side: THREE.DoubleSide, depthWrite: false }); m.userData.wspolny = true; _m.set("tarcza", m); }
  const t = new THREE.Mesh(g, m); t.name = "tarczaPrewencji"; return t;
}
/** Zakłada rynsztunek na policjanta (`tarcza` — szereg z tarczami). */
export function rynsztunek(p: Postac, kolor: string, tarcza: boolean, lekka = false): void {
  const cz = mat("ochr", { color: "#15181e", roughness: 0.62, side: THREE.DoubleSide }), k = p.rig?.korzen; if (!k) return; zalozOdziez(p.rig, "bezrekawnik", ["#1a2030", "#141923", "#0c0e12", "#10131a"], lekka); naGlowie(p, kaskPrewencji(kolor)); p.g.updateMatrixWorld(true);
  // ochraniacze: położenie z kości w spoczynku — oś kończyny między stawami, przód wg postaci
  const w = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), qk = new THREE.Quaternion(), M = new THREE.Matrix4(), przod = new THREE.Vector3(0, 0, 1).applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
  const naKosci = (kosc: string, do_: string, t: number, g: THREE.BufferGeometry, wprz: number, kier?: THREE.Vector3) => { const o = k.getObjectByName(kosc), d = k.getObjectByName(do_); if (!o || !d) return; o.getWorldPosition(a); d.getWorldPosition(b); const os = b.clone().sub(a).normalize().negate(), pr = (kier ?? przod).clone().addScaledVector(os, -(kier ?? przod).dot(os)).normalize(), bok = os.clone().cross(pr).normalize();
    M.makeBasis(bok, os, pr); q.setFromRotationMatrix(M); w.copy(a).lerp(b, t).addScaledVector(pr, wprz); const m = new THREE.Mesh(g, cz); o.getWorldQuaternion(qk); m.quaternion.copy(qk.invert().multiply(q)); m.position.copy(o.worldToLocal(w)); const sk = o.getWorldScale(new THREE.Vector3()); m.scale.setScalar(1 / Math.max(1e-6, sk.x)); m.userData.czesc = "Ochraniacz"; /* widoczny tylko na planie bliskim — dalej kask, tarcza i scalona postać */ o.add(m); };
  for (const s of ["l", "r"]) { const zew = new THREE.Vector3(s === "l" ? 1 : -1, 0.25, 0.15).normalize().applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
    naKosci(`calf_${s}`, `foot_${s}`, 0.5, plyta("golen", 0.078, 0.27, 2.7), 0.008); naKosci(`calf_${s}`, `foot_${s}`, 0.0, plyta("kolano", 0.088, 0.17, 2.6), 0.012); naKosci(`lowerarm_${s}`, `hand_${s}`, 0.45, plyta("przedr", 0.06, 0.2, 3), 0.002, zew); naKosci(`upperarm_${s}`, `lowerarm_${s}`, 0.12, plyta("bark", 0.098, 0.17, 3.1), 0.0, zew); }
  const palka = new THREE.Mesh(geo("palka", () => new THREE.CylinderGeometry(0.014, 0.017, 0.56, 10)), mat("palka", { color: "#0c0d10", roughness: 0.5 })); if (tarcza) { palka.rotation.x = 0.5; wDloni(p, 0, palka, 0.05); const t = tarczaPrewencji(); t.rotation.set(Math.PI / 2, 0, 0); wDloni(p, 1, t, 0.07); }
  p.g.traverse((o) => { if (o.name === "kaskPrewencji" || o.name === "tarczaPrewencji" || o === palka) o.traverse((x) => { x.userData.wszystkieLod = true; x.castShadow = false; }); });
  p.g.userData.rynsztunek = true;
}
