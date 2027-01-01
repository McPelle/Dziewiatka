// 2.2.0: RYNSZTUNEK ODDZIAŁU PREWENCJI — kask z przyłbicą i osłoną karku, kamizelka, naramienniki, ochraniacze przedramion, kolan i goleni, pałka przy
// pasie i tarcza z napisem. Bryły przypięte do kości modelu zawodnika. Ubiór i kto stoi w szeregu — ui/ubiorOsob i plan meczu; tu tylko wygląd (MODEL).
import { pora, oddechKroku, poraP, miejsce } from "../mecz2/silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce();
import * as THREE from "three";
import { zalozOdziez, zalozOdziezKroki } from "./odziez3d";
import { naGlowie, wDloni, type Postac } from "./zawodnik3d";

const _g = new Map<string, THREE.BufferGeometry>(), _m = new Map<string, THREE.Material>();
const geo = (k: string, f: () => THREE.BufferGeometry) => { let g = _g.get(k); if (!g) _g.set(k, (g = f())); return g; };
const mat = (k: string, o: THREE.MeshStandardMaterialParameters) => { let m = _m.get(k); if (!m) { m = new THREE.MeshStandardMaterial(o); m.userData.wspolny = true; _m.set(k, m); } return m; };
/** płyta ochraniacza: wycinek walca obejmujący kończynę, zaokrąglony */
const plyta = (k: string, r: number, h: number, kat: number) => geo(k, () => { const g = new THREE.CylinderGeometry(r, r * 0.92, h, 14, 4, true, -kat / 2, kat), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const u = (P.getY(i) / h) * 2, f = 1 - 0.16 * u * u; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * (1 - 0.1 * u * u)); } g.computeVertexNormals(); return g; });

/** naramiennik: czasza na barku zamknięta od góry, u dołu lekko odgięta (dawniej otwarty walec — czarne pudełko obok ręki) */
const czasza = (k: string, r: number, h: number, kat: number, gora: number) => geo(k, () => { const pos: number[] = [], ind: number[] = [], NA = 16, NH = 8; for (let j = 0; j <= NH; j++) for (let i = 0; i <= NA; i++) { const v = j / NH, u = (i / NA - 0.5) * 2, a = u * (kat / 2) * (1 - 0.22 * (1 - v) * (1 - v)), q = r * (1 - gora * Math.pow(1 - v, 2.4)) * (1 + 0.05 * Math.max(0, v - 0.8) / 0.2) * (1 - 0.07 * u * u * u * u); pos.push(Math.sin(a) * q, h * (0.5 - v) - 0.02 * h * u * u * (1 - v), Math.cos(a) * q); }
  for (let j = 0; j < NH; j++) for (let i = 0; i < NA; i++) { const q = j * (NA + 1) + i; ind.push(q, q + NA + 1, q + 1, q + 1, q + NA + 1, q + NA + 2); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); return g; });

let _napis: THREE.Texture | null = null;
function napisTarczy(): THREE.Texture | null {
  if (_napis || typeof document === "undefined") return _napis; const c = document.createElement("canvas"); c.width = 256; c.height = 512; const x = c.getContext("2d")!; x.clearRect(0, 0, 256, 512); x.fillStyle = "rgba(210,228,240,0.30)"; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = "rgba(20,24,30,0.95)"; x.lineWidth = 16; x.strokeRect(6, 6, 244, 500); x.fillStyle = "rgba(14,22,48,0.92)"; x.fillRect(0, 196, 256, 74); x.fillStyle = "#ffffff"; x.font = "900 50px Arial"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("POLICJA", 128, 235, 226);
  _napis = new THREE.CanvasTexture(c); _napis.colorSpace = THREE.SRGBColorSpace; _napis.anisotropy = 4; return _napis;
}
/** Punkt skorupy kasku: `a` — kąt od przodu, `t` 0 czubek … 1 brzeg (nad brwiami, za skronią schodzi pod ucho i na kark). */
function punktKasku(a: number, t: number): [number, number, number] {
  const w = THREE.MathUtils.smoothstep(Math.abs(a), 1.0, 1.42), y1 = THREE.MathUtils.lerp(0.047 + 0.004 * Math.cos(a * 2), -0.066, w), th = t * Math.acos(Math.max(-1, Math.min(1, y1 / 0.15)));
  return [Math.sin(a) * Math.sin(th) * 0.121, Math.cos(th) * 0.15, Math.cos(a) * Math.sin(th) * 0.146 + 0.004 * Math.sin(th)];
}
/** Kask z przyłbicą (opuszczona w szeregu). */
export function kaskPrewencji(kolor: string): THREE.Group {
  const g = new THREE.Group(); g.name = "kaskPrewencji"; const s = mat(`kask${kolor}`, { color: kolor, roughness: 0.32 });
  g.add(new THREE.Mesh(geo("kaskS", () => { const pos: number[] = [], ind: number[] = [], NA = 56, NT = 12; // skorupa: brzeg to gładka krzywa (dawniej wycięte trójkąty kuli — zęby przy skroniach)
    for (let a = 0; a <= NA; a++) for (let t = 0; t <= NT; t++) { const [x, y, z] = punktKasku((a / NA) * Math.PI * 2 - Math.PI, t / NT); pos.push(x, y, z); }
    for (let a = 0; a < NA; a++) for (let t = 0; t < NT; t++) { const q = a * (NT + 1) + t; ind.push(q, q + 1, q + NT + 1, q + 1, q + NT + 2, q + NT + 1); }
    const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ind); b.computeVertexNormals(); return b; }), s));
  g.add(new THREE.Mesh(geo("kaskR", () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, q) => new THREE.Vector3(...punktKasku((q / 48) * Math.PI * 2 - Math.PI, 1))), true), 96, 0.0055, 6, true)), mat("kaskGuma", { color: "#101216", roughness: 0.8 })));
  g.add(new THREE.Mesh(geo("kaskW", () => { const pos: number[] = [], ind: number[] = [], NA = 56; for (let a = 0; a <= NA; a++) { const kt = (a / NA) * Math.PI * 2 - Math.PI, [x, y, z] = punktKasku(kt, 1), w = THREE.MathUtils.smoothstep(Math.abs(kt), 0.7, 1.3), gx = Math.sin(kt) * 0.079, gz = Math.cos(kt) * 0.1; pos.push(x, y, z, x * 0.93, y - 0.004, z * 0.93, x + (gx - x) * (0.5 + 0.5 * w), y + 0.012, z + (gz - z) * (0.5 + 0.5 * w), gx, y + 0.045, gz); }
    for (let a = 0; a < NA; a++) for (let t = 0; t < 3; t++) { const q = a * 4 + t; ind.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ind); b.computeVertexNormals(); return b; }), mat("kaskWysc", { color: "#1b1d21", roughness: 0.95, side: THREE.DoubleSide }))); // wyściółka: wypełnia przestrzeń między skorupą i głową
  const kark = new THREE.Mesh(geo("kaskK", () => new THREE.CylinderGeometry(0.114, 0.122, 0.1, 18, 1, true, Math.PI * 0.68, Math.PI * 0.64)), mat("kaskKark", { color: "#15181d", roughness: 0.75, side: THREE.DoubleSide })); kark.position.set(0, -0.1, -0.012); g.add(kark);
  const szyba = new THREE.Mesh(geo("kaskP", () => new THREE.CylinderGeometry(0.15, 0.143, 0.232, 32, 1, true, -Math.PI * 0.38, Math.PI * 0.76)), mat("kaskSzyba", { color: "#dfeaf1", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.15, envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false })); szyba.position.set(0, -0.066, 0.008); const przyl = new THREE.Group(); przyl.scale.x = 0.88; g.add(przyl); przyl.add(szyba); /* skorupa jest węższa niż głębsza */ // poliwęglan: prawie niewidoczny, zdradza go odblask i brzeg
  const brzeg = new THREE.Mesh(geo("kaskB", () => new THREE.TorusGeometry(0.143, 0.0022, 6, 40, Math.PI * 0.76)), mat("kaskGuma", { color: "#101216", roughness: 0.8 })); brzeg.rotation.set(-Math.PI / 2, 0, -Math.PI * 0.88); brzeg.position.set(0, -0.182, 0.008); przyl.add(brzeg);
  const listwa = new THREE.Mesh(geo("kaskL", () => { const pos: number[] = [], ind: number[] = [], NA = 40; for (let a = 0; a <= NA; a++) { const kt = ((a / NA) * 2 - 1) * Math.PI * 0.42, x = Math.sin(kt), z = Math.cos(kt); for (const [r, y] of [[0.136, 0.06], [0.1515, 0.057], [0.152, 0.046], [0.143, 0.044]]) pos.push(x * r, y, z * r + 0.008); } for (let a = 0; a < NA; a++) for (let t = 0; t < 3; t++) { const q = a * 4 + t; ind.push(q, q + 1, q + 4, q + 1, q + 5, q + 4); } const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ind); b.computeVertexNormals(); return b; }), mat("kaskGuma2", { color: "#101216", roughness: 0.7, side: THREE.DoubleSide })); przyl.add(listwa); // oprawa szyby na skorupie
  g.position.set(0, -0.005, 0.01); return g;
}
/** Tarcza: lekko wygięta, przezroczysta, z ramą i napisem. */
export function tarczaPrewencji(): THREE.Mesh {
  const g = geo("tarcza", () => { const b = new THREE.PlaneGeometry(0.56, 0.98, 10, 1), P = b.getAttribute("position"); for (let i = 0; i < P.count; i++) P.setZ(i, -((P.getX(i) / 0.28) ** 2) * 0.055); b.computeVertexNormals(); return b; });
  let m = _m.get("tarcza"); if (!m) { m = new THREE.MeshStandardMaterial({ map: napisTarczy(), transparent: true, roughness: 0.18, side: THREE.DoubleSide, depthWrite: false }); m.userData.wspolny = true; _m.set("tarcza", m); }
  const t = new THREE.Mesh(g, m); t.name = "tarczaPrewencji"; return t;
}
/** Zakłada rynsztunek na policjanta (`tarcza` — szereg z tarczami). */
export function rynsztunek(p: Postac, kolor: string, tarcza: boolean, lekka = false, kamizelka = true): void {
  const cz = mat("ochr", { color: "#15181e", roughness: 0.62, side: THREE.DoubleSide }), k = p.rig?.korzen; if (!k) return; if (kamizelka) zalozOdziez(p.rig, "bezrekawnik", ["#1a2030", "#141923", "#0c0e12", "#10131a"], lekka); /* z szafy 4K: krój „kamizelka” na rękawach munduru (ubranieOsob) — druga warstwa przecinała się z mundurem */ naGlowie(p, kaskPrewencji(kolor)); p.g.updateMatrixWorld(true);
  // ochraniacze: położenie z kości w spoczynku — oś kończyny między stawami, przód wg postaci
  const w = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), qk = new THREE.Quaternion(), M = new THREE.Matrix4(), przod = new THREE.Vector3(0, 0, 1).applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
  const naKosci = (kosc: string, do_: string, t: number, g: THREE.BufferGeometry, wprz: number, kier?: THREE.Vector3) => { const o = k.getObjectByName(kosc), d = k.getObjectByName(do_); if (!o || !d) return; o.getWorldPosition(a); d.getWorldPosition(b); const os = b.clone().sub(a).normalize().negate(), pr = (kier ?? przod).clone().addScaledVector(os, -(kier ?? przod).dot(os)).normalize(), bok = os.clone().cross(pr).normalize();
    M.makeBasis(bok, os, pr); q.setFromRotationMatrix(M); w.copy(a).lerp(b, t).addScaledVector(pr, wprz); const m = new THREE.Mesh(g, cz); o.getWorldQuaternion(qk); m.quaternion.copy(qk.invert().multiply(q)); m.position.copy(o.worldToLocal(w)); const sk = o.getWorldScale(new THREE.Vector3()); m.scale.setScalar(1 / Math.max(1e-6, sk.x)); m.userData.czesc = "Ochraniacz"; /* widoczny tylko na planie bliskim — dalej kask, tarcza i scalona postać */ o.add(m); };
  for (const s of ["l", "r"]) { const zew = new THREE.Vector3(s === "l" ? 1 : -1, 0.25, 0.15).normalize().applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
    naKosci(`calf_${s}`, `foot_${s}`, 0.5, plyta("golen", 0.078, 0.27, 2.7), 0.008); naKosci(`calf_${s}`, `foot_${s}`, 0.0, plyta("kolano", 0.088, 0.17, 2.6), 0.012); naKosci(`lowerarm_${s}`, `hand_${s}`, 0.45, plyta("przedr", 0.06, 0.2, 3), 0.002, zew); naKosci(`upperarm_${s}`, `lowerarm_${s}`, 0.1, czasza("bark", 0.086, 0.15, 3.3, 0.62), 0.004, zew); naKosci(`upperarm_${s}`, `lowerarm_${s}`, 0.43, czasza("ramieP", 0.073, 0.095, 2.9, 0.08), 0.003, zew); }
  const palka = new THREE.Mesh(geo("palka", () => new THREE.CylinderGeometry(0.014, 0.017, 0.56, 10)), mat("palka", { color: "#0c0d10", roughness: 0.5 })); if (tarcza) { palkaWGarsci(p, palka); trzymajTarcze(p, tarczaPrewencji()); }
  p.g.traverse((o) => { if (o.name === "kaskPrewencji" || o.name === "tarczaPrewencji" || o === palka) o.traverse((x) => { x.userData.wszystkieLod = true; x.castShadow = false; }); });
  p.g.userData.rynsztunek = true;
}
/** rynsztunek w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
export async function rynsztunekKroki(p: Postac, kolor: string, tarcza: boolean, lekka = false, kamizelka = true): Promise<void> {
  const cz = mat("ochr", { color: "#15181e", roughness: 0.62, side: THREE.DoubleSide }), k = p.rig?.korzen; if (pora()) await oddechKroku(); if (!k) return; if (pora()) await oddechKroku(); if (kamizelka) (await zalozOdziezKroki(p.rig, "bezrekawnik", ["#1a2030", "#141923", "#0c0e12", "#10131a"], lekka)); /* z szafy 4K: krój „kamizelka” na rękawach munduru (ubranieOsob) — druga warstwa przecinała się z mundurem */ if (pora()) await oddechKroku(); naGlowie(p, kaskPrewencji(kolor)); if (pora()) await oddechKroku(); p.g.updateMatrixWorld(true);
  // ochraniacze: położenie z kości w spoczynku — oś kończyny między stawami, przód wg postaci
  if (pora()) await oddechKroku(); const w = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), qk = new THREE.Quaternion(), M = new THREE.Matrix4(), przod = new THREE.Vector3(0, 0, 1).applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
  if (pora()) await oddechKroku(); const naKosci = (kosc: string, do_: string, t: number, g: THREE.BufferGeometry, wprz: number, kier?: THREE.Vector3) => { const o = k.getObjectByName(kosc), d = k.getObjectByName(do_); if (!o || !d) return; o.getWorldPosition(a); d.getWorldPosition(b); const os = b.clone().sub(a).normalize().negate(), pr = (kier ?? przod).clone().addScaledVector(os, -(kier ?? przod).dot(os)).normalize(), bok = os.clone().cross(pr).normalize();
    M.makeBasis(bok, os, pr); q.setFromRotationMatrix(M); w.copy(a).lerp(b, t).addScaledVector(pr, wprz); const m = new THREE.Mesh(g, cz); o.getWorldQuaternion(qk); m.quaternion.copy(qk.invert().multiply(q)); m.position.copy(o.worldToLocal(w)); const sk = o.getWorldScale(new THREE.Vector3()); m.scale.setScalar(1 / Math.max(1e-6, sk.x)); m.userData.czesc = "Ochraniacz"; /* widoczny tylko na planie bliskim — dalej kask, tarcza i scalona postać */ o.add(m); };
  if (pora()) await oddechKroku(); for (const s of ["l", "r"]) { if (poraP(kL5_)) await oddechKroku();  const zew = new THREE.Vector3(s === "l" ? 1 : -1, 0.25, 0.15).normalize().applyQuaternion(p.g.getWorldQuaternion(new THREE.Quaternion()));
    if (poraP(kL0_)) await oddechKroku(); naKosci(`calf_${s}`, `foot_${s}`, 0.5, plyta("golen", 0.078, 0.27, 2.7), 0.008); if (poraP(kL1_)) await oddechKroku(); naKosci(`calf_${s}`, `foot_${s}`, 0.0, plyta("kolano", 0.088, 0.17, 2.6), 0.012); if (poraP(kL2_)) await oddechKroku(); naKosci(`lowerarm_${s}`, `hand_${s}`, 0.45, plyta("przedr", 0.06, 0.2, 3), 0.002, zew); if (poraP(kL3_)) await oddechKroku(); naKosci(`upperarm_${s}`, `lowerarm_${s}`, 0.1, czasza("bark", 0.086, 0.15, 3.3, 0.62), 0.004, zew); if (poraP(kL4_)) await oddechKroku(); naKosci(`upperarm_${s}`, `lowerarm_${s}`, 0.43, czasza("ramieP", 0.073, 0.095, 2.9, 0.08), 0.003, zew); }
  if (pora()) await oddechKroku(); const palka = new THREE.Mesh(geo("palka", () => new THREE.CylinderGeometry(0.014, 0.017, 0.56, 10)), mat("palka", { color: "#0c0d10", roughness: 0.5 })); if (pora()) await oddechKroku(); if (tarcza) { if (pora()) await oddechKroku(); palkaWGarsci(p, palka); if (pora()) await oddechKroku(); trzymajTarcze(p, tarczaPrewencji()); }
  if (pora()) await oddechKroku(); p.g.traverse((o) => { if (o.name === "kaskPrewencji" || o.name === "tarczaPrewencji" || o === palka) o.traverse((x) => { x.userData.wszystkieLod = true; x.castShadow = false; }); });
  if (pora()) await oddechKroku(); p.g.userData.rynsztunek = true;
}
/** Pałka leży w poprzek dłoni (oś od małego palca do wskazującego), chwyt przy końcu — dawniej tkwiła w dłoni środkiem. */
function palkaWGarsci(p: Postac, palka: THREE.Mesh): void {
  const h = p.rig?.kosci.hand_r, k = p.rig?.korzen, w = k?.getObjectByName("index_01_r"), m = k?.getObjectByName("pinky_01_r"), s = k?.getObjectByName("middle_01_r"); if (!h || !w || !m || !s) { palka.rotation.x = 0.5; wDloni(p, 0, palka, 0.05); return; }
  const W = h.worldToLocal(w.getWorldPosition(new THREE.Vector3())), M = h.worldToLocal(m.getWorldPosition(new THREE.Vector3())), S = h.worldToLocal(s.getWorldPosition(new THREE.Vector3())), os = W.clone().sub(M).normalize(), pal = S.clone().normalize(), sk = 1 / Math.max(1e-6, h.getWorldScale(new THREE.Vector3()).x);
  const kc = h.worldToLocal(k!.getObjectByName("thumb_02_r")?.getWorldPosition(new THREE.Vector3()) ?? w.getWorldPosition(new THREE.Vector3())), wn = kc.sub(W).addScaledVector(os, -kc.dot(os)); wn.addScaledVector(pal, -wn.dot(pal)); if (wn.lengthSq() < 1e-10) wn.crossVectors(os, pal); wn.normalize(); // ku wnętrzu dłoni — tam, gdzie kciuk
  palka.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), os.clone().addScaledVector(pal, 0.35).normalize()); palka.scale.setScalar(sk); palka.position.copy(S).multiplyScalar(0.98).addScaledVector(wn, 0.026 * sk).addScaledVector(os, 0.17 * sk); h.add(palka);
}
/** Tarcza stoi pionowo przed lewą stroną ciała (przypięta do tułowia), lewe przedramię w uchwycie na jej wewnętrznej stronie. */
function trzymajTarcze(p: Postac, t: THREE.Mesh): void {
  const tul = p.rig?.korzen.getObjectByName("spine_02"); if (!tul || !p.rig) { t.rotation.set(Math.PI / 2, 0, 0); wDloni(p, 1, t, 0.07); return; }
  t.position.set(0.15, 0.98, 0.37); t.rotation.set(0.05, 0.2, 0); p.g.add(t); p.g.updateMatrixWorld(true); tul.attach(t);
  p.rig.trzyma = { ob: t, l: new THREE.Vector3(-0.1, 0.1, -0.075), lokL: new THREE.Vector3(1, -0.7, -0.35), lokR: new THREE.Vector3(-1, -1, 0) };
}
