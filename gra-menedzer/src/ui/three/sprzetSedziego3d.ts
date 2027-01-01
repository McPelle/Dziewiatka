// 2.2.0 UBIÓR (SE1): SPRZĘT SĘDZIEGO NA POSTACI — zegarek (u głównego dwa), gwizdek na palcu, zestaw słuchawkowy, kieszeń na piersi z zarysem kartek.
// ŹRÓDŁO: IFAB, Przepisy Gry, Przepis 5 pkt 5 „Wyposażenie sędziego”: obowiązkowe — gwizdek (gwizdki), zegarek (zegarki), czerwona i żółta kartka, notatnik; dozwolone — sprzęt do łączności
// z pozostałymi sędziami (chorągiewki z sygnałem, zestawy słuchawkowe). Zestaw tylko w meczu z VAR (engine: MeczLive.var) i w rozgrywkach UEFA — tam łączność jest częścią obsługi meczu.
// LUKA: nie znaleziono dokumentu, od którego szczebla PZPN daje zestawy bez VAR — niżej go nie rysujemy. MODEL: wymiary (zegarek 38 mm, gwizdek 4,5 cm), miejsce na palcu, zegarek na lewej ręce.
import * as THREE from "three";
import type { Rig } from "./pilkarzModel";
import { czesciSiatki, glowaRig, pasNaRece, przypnij } from "./wyglad3d2110";

export interface PlanSprzetu { zegarki: 0 | 1 | 2; gwizdek: boolean; zestaw: boolean; kieszen: boolean }
/** Co ma na sobie sędzia w tej roli (czyste — test). S — główny, A1/A2 — asystenci, T — techniczny; hala: S, S2, S3, czas. */
export function planSprzetu(rola: string, o: { lacznosc: boolean; hala?: boolean; rekawiczki?: boolean }): PlanSprzetu {
  const as = rola === "A1" || rola === "A2", gl = rola === "S", boisko = gl || (!!o.hala && !as && rola !== "T" && !/czas/i.test(rola));
  return { zegarki: gl ? 2 : 1, gwizdek: boisko, zestaw: o.lacznosc && !o.hala, kieszen: gl || boisko };
}
const O = [0.417, 1.278, 0.088], T = [0.587, -0.567, 0.578], N = [0.81, 0.41, -0.42]; // oś przedramienia i grzbiet dłoni w spoczynku (lewa ręka, x > 0)
const M = (kolor: string, lekka: boolean, r = 0.5, m = 0): THREE.Material => (lekka ? new THREE.MeshLambertMaterial({ color: kolor }) : new THREE.MeshStandardMaterial({ color: kolor, roughness: r, metalness: m }));
/** Pozycje siatki z budową osoby — przez odczyt atrybutów (siatka ręki bywa skompresowana i przeplatana). */
function zBudowa(m: THREE.SkinnedMesh): THREE.BufferAttribute {
  const P = m.geometry.getAttribute("position"), L = m.geometry.morphAttributes.position ?? [], w = m.morphTargetInfluences ?? [], o = new Float32Array(P.count * 3), wz = m.geometry.morphTargetsRelative ? 0 : 1; for (let i = 0; i < P.count; i++) { o[i * 3] = P.getX(i); o[i * 3 + 1] = P.getY(i); o[i * 3 + 2] = P.getZ(i); }
  L.forEach((a, j) => { const k = w[j]; if (!k) return; for (let i = 0; i < Math.min(P.count, a.count); i++) { o[i * 3] += k * (a.getX(i) - wz * P.getX(i)); o[i * 3 + 1] += k * (a.getY(i) - wz * P.getY(i)); o[i * 3 + 2] += k * (a.getZ(i) - wz * P.getZ(i)); } }); return new THREE.BufferAttribute(o, 3);
}
/** Sztywna bryła na ręce: wagi kości najbliższego punktu skóry (ta sama deformacja co pasek i palec — sama kość rozjeżdżała się przy innej długości ręki). */
function naSkorze(sm: THREE.SkinnedMesh, g: THREE.Object3D, nazwa: string): void {
  sm.parent?.getObjectByName(nazwa)?.removeFromParent(); const P = zBudowa(sm), si = sm.geometry.getAttribute("skinIndex"), sw = sm.geometry.getAttribute("skinWeight"), v = new THREE.Vector3(); let n = 0, d = 9; for (let i = 0; i < P.count; i++) { const q = v.fromBufferAttribute(P, i).distanceToSquared(g.position); if (q < d) { d = q; n = i; } }
  const o = new THREE.Group(); o.name = nazwa; g.updateMatrixWorld(true); g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const b = m.geometry.clone().applyMatrix4(m.matrixWorld), k = b.getAttribute("position").count, I = new Uint16Array(k * 4), W = new Float32Array(k * 4); for (let i = 0; i < k; i++) for (let c = 0; c < 4; c++) { I[i * 4 + c] = si.getComponent(n, c); W[i * 4 + c] = sw.getComponent(n, c); }
    b.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); b.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); const s = new THREE.SkinnedMesh(b, m.material); s.bind(sm.skeleton, sm.bindMatrix); s.bindMode = sm.bindMode; s.frustumCulled = false; s.position.copy(sm.position); s.quaternion.copy(sm.quaternion); s.scale.copy(sm.scale); s.name = `${nazwa}Czesc`; o.add(s); }); sm.parent!.add(o);
}
/** Tarcza na grzbiecie nadgarstka — wysokość z siatki przedramienia (skóra, rękaw albo termo tej osoby). */
function zegarek(rig: Rig, zn: 1 | -1, t: number, lekka: boolean): void {
  const sm = czesciSiatki(rig, ["Przedramie"])[0]; if (!sm) return; const P = zBudowa(sm), P0 = sm.geometry.getAttribute("position"); let h = 0.02;
  const o = new THREE.Vector3(O[0] * zn, O[1], O[2]), a = new THREE.Vector3(T[0] * zn, T[1], T[2]).normalize(), n = new THREE.Vector3(N[0] * zn, N[1], N[2]); n.addScaledVector(a, -n.dot(a)).normalize(); const d = new THREE.Vector3(), b = new THREE.Vector3().crossVectors(a, n);
  { const s = new THREE.Vector3(); let k = 0; for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P0, i).sub(o); if (Math.abs(d.dot(a) - t) < 0.013 && d.length() < 0.3) { s.x += P.getX(i) - P0.getX(i); s.y += P.getY(i) - P0.getY(i); s.z += P.getZ(i) - P0.getZ(i); k++; } } if (k) { s.multiplyScalar(1 / k); o.add(s.addScaledVector(a, -s.dot(a))); } } // budowa osoby przesuwa rękę względem kości; wzdłuż ręki bez zmian — pasek leży w stałej odległości od łokcia
  for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i).sub(o); if (Math.abs(d.dot(a) - t) < 0.013 && Math.abs(d.dot(b)) < 0.014) h = Math.max(h, d.dot(n)); }
  pasNaRece(rig, "Przedramie", [zn], t - 0.0105, t + 0.0105, 3, "#17191d", null, 1, lekka, `pasekZegarka${zn}`, 0.0012);
  const g = new THREE.Group(), ko = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0195, 0.0085, 28), M("#1b1d21", lekka, 0.35, 0.5)), sz = new THREE.Mesh(new THREE.CircleGeometry(0.0158, 28), M("#0a1512", lekka, 0.12, 0.1)); sz.rotation.x = -Math.PI / 2; sz.position.y = 0.0045; g.add(ko, sz);
  if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = 64; c.height = 32; const x = c.getContext("2d"); if (x) { x.fillStyle = "#b9f3c9"; x.font = "bold 24px monospace"; x.textAlign = "center"; x.fillText("45:00", 32, 24, 62); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const cz = new THREE.Mesh(new THREE.PlaneGeometry(0.023, 0.0115), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); cz.rotation.x = -Math.PI / 2; cz.position.y = 0.0048; g.add(cz); } }
  g.position.copy(o).addScaledVector(a, t).addScaledVector(n, h + 0.0045); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(n, a), n, a)); naSkorze(sm, g, `zegarek${zn}`);
}
/** Gwizdek na palcach prawej dłoni: korpus od wewnętrznej strony, dwa pierścienie na palcach. */
function gwizdek(rig: Rig, lekka: boolean): void {
  const sk = czesciSiatki(rig, ["Dlonie"])[0]?.skeleton; if (!sk) return; const poz = (n: string) => { const i = sk.bones.findIndex((b) => b.name === n); return i < 0 ? null : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()); };
  const a = poz("index_02_r"), b = poz("index_03_r") ?? poz("middle_02_r"); if (!a || !b) return;
  const os = b.clone().sub(a).normalize(), n = new THREE.Vector3().setFromMatrixColumn(sk.boneInverses[sk.bones.findIndex((q) => q.name === "index_02_r")].clone().invert(), 2).negate(); n.addScaledVector(os, -n.dot(os)).normalize(); /* grzbiet palca z jego kości (oś Z wskazuje wnętrze dłoni): z kierunku nadgarstka ustnik sterczał w bok, ku kciukowi */ const bok = new THREE.Vector3().crossVectors(os, n), g = new THREE.Group(), cz = M("#101215", lekka, 0.3, 0.1);
  const pier = new THREE.Mesh(new THREE.TorusGeometry(0.0098, 0.0016, 8, 22), cz); pier.rotation.y = Math.PI / 2; const kom = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.017, 24), cz); kom.rotation.x = Math.PI / 2; kom.position.set(0.0015, -0.0195, 0); // 2.4.0: ustnik w bok od palca, ku wnętrzu dłoni — gwiżdże się dłonią zwróconą do twarzy (rekwizytySedziow: gwizdekDoUst)
  const ksz = new THREE.Shape(); ksz.moveTo(-0.0045, 0); ksz.lineTo(0.0045, 0); ksz.lineTo(0.0032, -0.0235); ksz.quadraticCurveTo(0, -0.0255, -0.0032, -0.0235); ksz.lineTo(-0.0045, 0); const ust = new THREE.Mesh(new THREE.ExtrudeGeometry(ksz, { depth: 0.0125, bevelEnabled: true, bevelSize: 0.0009, bevelThickness: 0.0012, bevelSegments: 2 }), cz); ust.position.set(-0.0035, -0.0225, -0.00625); const zn = new THREE.Mesh(new THREE.BoxGeometry(0.0095, 0.004, 0.0158), M("#3a3f46", lekka, 0.5)); zn.position.set(-0.0035, -0.0335, 0);
  { const m = czesciSiatki(rig, ["Dlonie"])[0], A = zBudowa(m), B = m.geometry.getAttribute("position"), s = new THREE.Vector3(), q = new THREE.Vector3(); let k = 0; for (let i = 0; i < A.count; i++) if (q.fromBufferAttribute(B, i).distanceTo(a) < 0.025) { s.x += A.getX(i) - q.x; s.y += A.getY(i) - q.y; s.z += A.getZ(i) - q.z; k++; } if (k) { s.multiplyScalar(1 / k); a.add(s); b.add(s); } }
  const gw = new THREE.Group(); gw.add(kom, ust, zn); gw.rotation.y = Math.PI / 2; /* szeroki bok ustnika i oś komory równolegle do warg, czyli wzdłuż palca — wcześniej ustnik stał w ustach na sztorc */ g.add(pier, gw); g.position.copy(a).addScaledVector(b.clone().sub(a), 0.35); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(os, n, bok.negate().multiplyScalar(-1))); naSkorze(czesciSiatki(rig, ["Dlonie"])[0], g, "gwizdekSedziego");
}
/** Słuchawka w prawym uchu z pałąkiem za małżowiną i cienki mikrofon wzdłuż policzka do kącika ust. */
function zestaw(rig: Rig, lekka: boolean): void {
  const gl = glowaRig(rig); if (!gl?.nos) return; const sk = czesciSiatki(rig, ["Skora"])[0]; if (!sk) return; const P = zBudowa(sk), m = M("#15171a", lekka, 0.45);
  const yu = gl.nos.y + 0.012; let u = new THREE.Vector3(gl.cx - 0.07, yu, gl.cz); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (Math.abs(y - yu) < 0.02 && Math.abs(z - gl.cz) < 0.045 && x < u.x) u = new THREE.Vector3(x, y, z); }
  const g = new THREE.Group(), ust = gl.nos.y - 0.036, pkt: THREE.Vector3[] = [new THREE.Vector3(u.x + 0.008, u.y - 0.004, u.z + 0.008)];
  for (let k = 1; k <= 7; k++) { const f = k / 7, y = yu - 0.012 + (ust - yu + 0.012) * f, kat = Math.PI - (0.42 + f * 0.72), rr = gl.profil(y, 0); const q = (kat / (2 * Math.PI)) * rr.length, i = Math.floor(q), r = rr[i % rr.length] * (1 - q + i) + rr[(i + 1) % rr.length] * (q - i); pkt.push(new THREE.Vector3(gl.cx + Math.cos(kat) * (r + 0.005), y, gl.cz + Math.sin(kat) * (r + 0.005))); }
  const kr = new THREE.CatmullRomCurve3(pkt); g.add(new THREE.Mesh(new THREE.TubeGeometry(kr, 40, 0.0014, 8), m)); const kon = pkt[pkt.length - 1], pop = kr.getPoint(0.93), mik = new THREE.Mesh(new THREE.CapsuleGeometry(0.0034, 0.008, 6, 12), m); mik.position.copy(kon); mik.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), kon.clone().sub(pop).normalize()); g.add(mik);
  const sl = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 16, 12), m); sl.scale.set(0.7, 1.1, 1); sl.position.set(u.x + 0.006, u.y - 0.003, u.z + 0.006); const pal = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0015, 8, 24, Math.PI * 1.15), m); pal.position.set(u.x + 0.008, u.y + 0.006, u.z - 0.002); pal.rotation.set(0, Math.PI / 2, 0); g.add(sl, pal); przypnij(rig, rig.kosci.head, g, "zestawSedziego");
}
/** Naszycie z siatki ułożonej na przodzie koszulki. */
function naPiersi(rig: Rig, P: THREE.BufferAttribute, No: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, X: number, Y: number, W: number, H: number, od: number, mat: THREE.Material, nazwa: string): void {
  const g = new THREE.PlaneGeometry(W, H, 8, 10), Q = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < Q.count; i++) { const a = Q.getX(i) + X, b = Q.getY(i) + Y; let s = 0, w = 0; for (let j = 0; j < P.count; j++) { const z = P.getZ(j); if (z < 0.05 || No.getZ(j) < 0.3) continue; const d = (P.getX(j) - a) ** 2 + (P.getY(j) - b) ** 2; if (d > 0.0006) continue; const f = Math.exp(-d / 0.00012); s += z * f; w += f; } Q.setXYZ(i, a, b, (w ? s / w : 0.145) + od); }
  g.computeVertexNormals(); przypnij(rig, rig.kosci.spine_03 ?? rig.kosci.spine_02, new THREE.Mesh(g, mat), nazwa);
}
/** Kieszeń na lewej piersi pod plakietką: przeszycia i lekko odciśnięty zarys kartek; siatka leży na koszulce. */
function kieszen(rig: Rig, lekka: boolean): void {
  if (typeof document === "undefined") return; const ko = czesciSiatki(rig, ["Koszulka"])[0]; if (!ko) return; const P = zBudowa(ko), No = ko.geometry.getAttribute("normal"); const X = 0.085, Y = 1.402, W = 0.108, H = 0.132;
  const c = document.createElement("canvas"); c.width = 216; c.height = 264; const x = c.getContext("2d"); if (!x) return; const obrys = (m: number) => { x.beginPath(); x.moveTo(m, m); x.lineTo(216 - m, m); x.lineTo(216 - m, 236 - m); x.lineTo(108, 262 - m); x.lineTo(m, 236 - m); x.closePath(); };
  obrys(3); x.strokeStyle = "rgba(0,0,0,.42)"; x.lineWidth = 3; x.stroke(); x.setLineDash([7, 4]); obrys(10); x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 2; x.stroke(); x.beginPath(); x.moveTo(6, 30); x.lineTo(210, 30); x.stroke(); x.setLineDash([]); // przeszycia, listwa u góry
  x.strokeStyle = "rgba(0,0,0,.12)"; x.lineWidth = 4; x.strokeRect(42, 52, 134, 178); x.strokeStyle = "rgba(255,255,255,.05)"; x.lineWidth = 3; x.strokeRect(38, 48, 134, 178); // kartki w środku
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  naPiersi(rig, P, No, X, Y, W, H, 0.002, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), "kieszenSedziego"); void lekka;
  // plakietka przypięta do kieszeni: ten sam obraz, ale ułożony na tkaninie (dotąd płaska karta wisiała przed klatką)
  let od: THREE.Mesh | undefined; rig.korzen.parent?.traverse((q) => { if (q.name === "odznakaSedziego") od = q as THREE.Mesh; }); rig.korzen.traverse((q) => { if (q.name === "odznakaSedziego") od = q as THREE.Mesh; });
  if (od) { const m = od.material as THREE.Material; od.removeFromParent(); od.geometry.dispose(); naPiersi(rig, P, No, X, Y + 0.008, 0.07, 0.0877, 0.0035, m, "odznakaSedziego"); }
}
/** Zakłada sprzęt po zbudowaniu postaci (raz). Rękawiczki: zegarek wyżej, nad ściągaczem. */
export function sprzetSedziego3d(rig: Rig | undefined, plan: PlanSprzetu, o: { lekka: boolean; rekawiczki?: boolean; dlugi?: boolean }): void {
  if (!rig) return; const t = o.rekawiczki ? 0.135 : o.dlugi ? 0.148 : 0.168; // na długim rękawie nad mankietem
  if (plan.zegarki > 0) zegarek(rig, 1, t, o.lekka); if (plan.zegarki > 1) zegarek(rig, -1, t, o.lekka);
  if (plan.gwizdek) gwizdek(rig, o.lekka); if (plan.zestaw) zestaw(rig, o.lekka); if (plan.kieszen) kieszen(rig, o.lekka);
}
