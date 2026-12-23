// 2.1.19 (sesja 3) — arena plażowa (stadion tymczasowy): trybuny na rusztowaniu, bandy reklamowe, siatki za bramkami, ławki, tablica,
// niebo i morze. Jedna arena na drużynę → setki wariantów z ziarna (nazwa) i pojemności.
// Wzory / źródła (README — „Arena plażowa”):
//  • 90% aren beach soccera to obiekty tymczasowe; BSWW: ≥ 2000 miejsc na imprezach międzynarodowych (The National, wywiad z Harlequin Arena);
//  • areny: 1600 miejsc (NUSSLI, EBSL Sanxenxo 2016), 2000 (NUSSLI, BSWW Puerto Vallarta 2017), 2820 (Luque 2019), 3500 (Paradise Arena 2024/25);
//  • reklamy pionowe ≥ 1 m od linii bocznych i od siatki bramki; nic nie maluje się na piasku (FIFA Beach Soccer LotG 2024/25, Przepis 1);
//  • siatki ochronne za bramkami, tablica wyników i zegar przy każdym boisku (FIFA Beach Soccer Competition Guide — Advanced);
//  • rząd trybuny ≥ 0,8 m, miejsce ≥ 0,5 m (FIFA Football Stadiums Guidelines 5.2 — dla trybun tymczasowych plażowych brak danych: NIEZWERYFIKOWANE).
// MODEL: przewyższenie rzędu 0,4 m, wysokość siatek za bramkami, wymiary band, stelaż rusztowania (rury Ø48 — typowa rura rusztowaniowa, model),
// rozkład trybun na bokach wg pojemności, kolory.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MIEJSCE } from "../three/trybuny3d";
import { geometriaKrzeselka, rama, obrotBoku, HALA, type Strona } from "./hala3d";
import { materialNawierzchni } from "./nawierzchnia3d";
import type { ProjektAreny } from "./generatorObiektow";
import { MGLA, morze, molo, drzewa, maszt, namiot } from "./arenaOtoczenie";
import { tlumFP, type MiejsceKibica } from "./tlumFP";
const materialPlazy = (dl: number, sz: number) => materialNawierzchni("plaza", dl, sz, true);

export const ARENA = { podest: 0.8, wznios: 0.4, odLinii: { bok: 4, koniec: 5 }, banda: { od: 1, wys: 1, dl: 4 }, siatkaZaBramka: 6, rura: 0.024, rzedyMaks: 14 };

/** Fikcyjna marka na bandę (sylaby — bez istniejących nazw i logo). */
const SYL = ["KOR", "LU", "MA", "VEN", "TA", "RI", "SOL", "NO", "PIA", "BRA", "ZE", "LIN", "MO", "DRA", "KAN", "OLA"];
function marka(r: () => number) { const n = 2 + Math.floor(r() * 2); let s = ""; for (let i = 0; i < n; i++) s += SYL[Math.floor(r() * SYL.length)]; return s + (r() < 0.4 ? [" SPORT", " MORZE", " PLAŻA", " NAPOJE"][Math.floor(r() * 4)] : ""); }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

/** Niebo (gradient) i morze aż po horyzont. */
function nieboIMorze(g: THREE.Group, P?: ProjektAreny) {
  const sl = P?.otoczenie.niebo.slonce ?? 0.6, ch = P?.otoczenie.niebo.chmury ?? 0.3; const kier = new THREE.Vector3(0.45, 0.25 + sl * 0.5, -0.6).normalize();
  const niebo = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { gora: { value: new THREE.Color(0x2f76cf) }, dol: { value: new THREE.Color(MGLA.kolor) }, slonce: { value: kier }, chmury: { value: ch } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 gora; uniform vec3 dol; uniform vec3 slonce; uniform float chmury; varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      float fbm(vec2 q){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n(q); q *= 2.03; a *= 0.5; } return s; }
      void main(){ float t = pow(clamp(p.y, 0.0, 1.0), 0.45); vec3 c = mix(dol, gora, t);
        float d = max(dot(p, slonce), 0.0); c += vec3(1.0, 0.92, 0.75) * (pow(d, 900.0) * 6.0 + pow(d, 12.0) * 0.25); // tarcza i poświata słońca
        if (p.y > 0.0) { vec2 q = p.xz / (p.y + 0.15) * 1.6; float cl = smoothstep(1.0 - chmury, 1.25 - chmury * 0.6, fbm(q)); c = mix(c, vec3(0.97) - 0.18 * fbm(q * 2.1 + 3.0), cl * smoothstep(0.0, 0.15, p.y)); } // chmury
        gl_FragColor = vec4(c, 1.0); }` }));
  niebo.name = "niebo"; g.add(niebo);
}

export function zbudujArene(o: { nazwa: string; dl: number; szer: number; pojemnosc: number }, lekka: boolean, wysPiasku: (x: number, z: number) => number, PA?: ProjektAreny): { grupa: THREE.Group; miejsca: number; rzedy: number } {
  const g = new THREE.Group(); g.name = "arenaFP"; const L = o.dl, S = o.szer; const r = los(hash(o.nazwa) ^ 0xbeac);
  nieboIMorze(g, PA); otoczenieAreny(g, o.dl, o.szer, PA, lekka, wysPiasku); g.userData.mgla = MGLA; // perspektywa powietrzna — scene.fog w widoku
  if (!PA || PA.otoczenie.tlo === "morze" || PA.otoczenie.tlo === "promenada") { const zew = new THREE.Mesh(new THREE.PlaneGeometry(600, 60), materialPlazy(600, 60)); zew.rotation.x = -Math.PI / 2; zew.position.set(0, -0.04, -(o.szer / 2 + 20) + 30 - 30 + 0); zew.position.z = -(o.szer / 2 + 20) + 30; zew.name = "plazaDalej"; g.add(zew);
    const za = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), materialPlazy(600, 300)); za.rotation.x = -Math.PI / 2; za.position.set(0, -0.05, -(o.szer / 2 + 20) + 60 + 150); g.add(za); } // plaża poza areną aż do brzegu i za plecami trybun
  // rozkład trybun: N (naprzeciw ławek) → S → końce; rzędy z pojemności
  const front: Record<Strona, number> = { N: S / 2 + ARENA.odLinii.bok, S: S / 2 + ARENA.odLinii.bok + 2, E: L / 2 + ARENA.odLinii.koniec, W: L / 2 + ARENA.odLinii.koniec };
  const dlBoku: Record<Strona, number> = { N: L + 4, S: L + 4, E: S + 6, W: S + 6 };
  const boki: { st: Strona; rz: number }[] = []; let zostalo = o.pojemnosc;
  if (PA) PA.trybuny.boki.forEach((st, i) => boki.push({ st, rz: PA.trybuny.rzedy[i] }));
  else for (const st of ["N", "S", "E", "W"] as Strona[]) { if (zostalo <= 0) break; const nr = Math.floor(dlBoku[st] / MIEJSCE) - 4; const rz = Math.max(3, Math.min(ARENA.rzedyMaks, Math.ceil(zostalo / nr))); boki.push({ st, rz }); zostalo -= rz * nr; }
  const P = HALA.krzeselka; const kolM = (PA?.trybuny.kolory ?? [P[Math.floor(r() * P.length)]]).map((c) => new THREE.Color(c).lerp(new THREE.Color(0xd8d8d0), PA?.trybuny.wyblakniecie ?? 0)); const kM = kolM[0];
  const mDeck = new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.45, metalness: 0.75 }); // pokład aluminiowy
  const mRura = new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: 0.35, metalness: 0.85 });
  const banerKol = PA?.trybuny.baner ?? [0x0b3d91, 0xd62828, 0x1b998b, 0x222831, 0xf77f00][Math.floor(r() * 5)];
  const mBaner = new THREE.MeshStandardMaterial({ color: banerKol, roughness: 0.85, side: THREE.DoubleSide, transparent: true, opacity: 0.6, depthWrite: false, alphaMap: (() => { if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d")!; x.fillStyle = "#e0e0e0"; x.fillRect(0, 0, 32, 32); x.fillStyle = "#606060"; for (let i = 0; i < 32; i += 4) for (let j = 0; j < 32; j += 4) x.fillRect(i, j, 2, 2); const t2 = new THREE.CanvasTexture(c); t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(60, 12); return t2; })() ?? undefined }); // siatka mesh (perforowana) na tyle trybuny — prześwituje rusztowanie
  const geoK = geometriaKrzeselka(lekka); const mac: THREE.Matrix4[] = []; const kolI: THREE.Color[] = []; const miejscaK: MiejsceKibica[] = [];
  const rury: [THREE.Vector3, THREE.Vector3][] = [];
  for (const b of boki) {
    const f = rama(b.st, front[b.st]); const dl = dlBoku[b.st]; const ry = obrotBoku(b.st); const y0 = 0.6; // pierwszy rząd ponad piaskiem (widoczność nad bandą)
    for (let i = 0; i < b.rz; i++) { const y = y0 + i * ARENA.wznios, u0 = i * ARENA.podest;
      const p = new THREE.Mesh(new RoundedBoxGeometry(dl, 0.05, ARENA.podest, 2, 0.01), mDeck); p.position.copy(f(0, u0 + ARENA.podest / 2, y)); p.rotation.y = ry; g.add(p);
      const n = Math.floor((dl - 2 * HALA.przejscie) / MIEJSCE); const prz = [Math.floor(n / 3), Math.floor((2 * n) / 3)];
      for (let k = 0, t = -dl / 2 + 0.3; k < n; k++, t += MIEJSCE) { const tt = t + (k >= prz[0] ? HALA.przejscie : 0) + (k >= prz[1] ? HALA.przejscie : 0); if (tt > dl / 2 - 0.3) break;
        mac.push(new THREE.Matrix4().makeRotationY(ry + Math.PI).setPosition(f(tt, u0 + 0.25, y + 0.025 + 0.25))); kolI.push(kolM[(k >= prz[0] ? 1 : 0) + (k >= prz[1] ? 1 : 0)] ?? kolM[(i + k) % kolM.length] ?? kM); const pk = f(tt, u0 + 0.3, y + 0.025 + 0.56); miejscaK.push({ p: pk, yaw: Math.atan2(-pk.x, -pk.z) }); } }
    if (PA?.trybuny.dach) { // zadaszenie trybuny: membrana na kratownicy (NUSSLI — dachy nad trybunami tymczasowymi; kształt MODEL)
      const yD = y0 + b.rz * ARENA.wznios + 2.6; const gm = new THREE.PlaneGeometry(dl, b.rz * ARENA.podest + 1.5, Math.ceil(dl / 0.5), 8); { const ps = gm.attributes.position; const gd = b.rz * ARENA.podest + 1.5;
        for (let q = 0; q < ps.count; q++) { const xq = ps.getX(q) + dl / 2, yq = ps.getY(q) / gd; const zw = Math.abs(Math.sin((xq / 6) * Math.PI)) * 0.35 * (1 - 4 * yq * yq) + 0.15 * (1 - 4 * yq * yq); ps.setZ(q, -zw); } gm.computeVertexNormals(); } // membrana napięta między kratownicami co 6 m — zwis (MODEL)
      const dm = new THREE.Mesh(gm, new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.7, side: THREE.DoubleSide }));
      dm.position.copy(f(0, (b.rz * ARENA.podest) / 2, yD)); dm.rotation.set(-Math.PI / 2 + 0.08, 0, 0); const gD = new THREE.Group(); gD.rotation.y = ry; gD.position.copy(dm.position); dm.position.set(0, 0, 0); gD.add(dm); g.add(gD);
      for (let t2 = -dl / 2; t2 <= dl / 2 + 1e-6; t2 += 6) rury.push([f(t2, b.rz * ARENA.podest + 0.2, 0), f(t2, b.rz * ARENA.podest + 0.2, yD + 0.1)]); }
    // rusztowanie: słupy w siatce 2 m × głębokość rzędu, rygle i stężenia (widoczne z boków i z tyłu)
    const dT = b.rz * ARENA.podest; const yT = y0 + (b.rz - 1) * ARENA.wznios;
    for (let t = -dl / 2; t <= dl / 2 + 1e-6; t += 2) for (let i = 0; i <= b.rz; i += 2) { const u = Math.min(i, b.rz) * ARENA.podest; const yy = y0 + Math.max(0, Math.min(i, b.rz) - 1) * ARENA.wznios;
      const dol = f(t, u, 0); dol.y = wysPiasku(dol.x, dol.z) - 0.1; rury.push([dol, f(t, u, yy)]); }
    for (let t = -dl / 2; t < dl / 2 - 1e-6; t += 2) { rury.push([f(t, dT, 0.3), f(t + 2, dT, yT * 0.8)]); rury.push([f(t, dT, yT * 0.5), f(t + 2, dT, yT * 0.5)]); }
    void mBaner; // tył trybuny otwarty — widać rusztowanie (pełne ściany banerowe zasłaniały widok z kamery TV)
    // barierka tylna i czołowa
    rury.push([f(-dl / 2, dT, yT + 1.1), f(dl / 2, dT, yT + 1.1)]); rury.push([f(-dl / 2, -0.05, y0 + 1.0), f(dl / 2, -0.05, y0 + 1.0)]);
    for (let t = -dl / 2; t <= dl / 2 + 1e-6; t += 2) rury.push([f(t, -0.05, y0), f(t, -0.05, y0 + 1.0)]);
  }
  { const RK = los(hash(o.nazwa) ^ 0x7c1c); const k1 = new THREE.Color().setHSL(RK(), 0.65, 0.42), k2 = RK() < 0.5 ? new THREE.Color(0xf4f4f2) : new THREE.Color().setHSL(RK(), 0.6, 0.3); // kibice — wspólny tłum 3D
    const tl = tlumFP(miejscaK, `${o.nazwa}|arena`, `#${k1.getHexString()}`, `#${k2.getHexString()}`, 0.45 + RK() * 0.45, lekka); if (tl.siatka) g.add(tl.siatka); }
  const im = new THREE.InstancedMesh(geoK, new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.4 }), mac.length); mac.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, kolI[i]); }); if (im.instanceColor) im.instanceColor.needsUpdate = true; im.name = "krzeselkaAreny"; g.add(im);
  { const geo = new THREE.CylinderGeometry(ARENA.rura, ARENA.rura, 1, lekka ? 6 : 10); const imR = new THREE.InstancedMesh(geo, mRura, rury.length); const up = new THREE.Vector3(0, 1, 0);
    rury.forEach(([a, c], i) => { const d = c.clone().sub(a); const m = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)); imR.setMatrixAt(i, m); });
    imR.name = "rusztowanie"; g.add(imR); }
  // bandy reklamowe ≥ 1 m od linii bocznych (Przepis 1), panele z ramą — jednolite barwy (bez logo)
  const mRamy = new THREE.MeshStandardMaterial({ color: 0x6b7178, roughness: 0.5, metalness: 0.5 }); /* rama i tył bandy (aluminium malowane) */ const B = ARENA.banda;
  const barwy = PA?.otoczenie.bandy ?? [banerKol, 0xf1faee, 0xffd23f, 0x1d3557];
  for (const zs of [-1, 1]) { const z = zs * (S / 2 + B.od + 0.05); const n = Math.floor((L + 2) / B.dl);
    for (let i = 0; i < n; i++) { const x = -((n * B.dl) / 2) + (i + 0.5) * B.dl; if (zs > 0 && Math.abs(x) < 6) continue; // strefa zmian i stolik — bez reklam pionowych
      const ram = new THREE.Mesh(new RoundedBoxGeometry(B.dl - 0.04, B.wys, 0.08, 2, 0.015), mRamy); ram.position.set(x, wysPiasku(x, z) + B.wys / 2, z); g.add(ram);
      const kolB = barwy[(i + (zs > 0 ? 1 : 0)) % barwy.length]; const napis = marka(r); const tB = typeof document !== "undefined" ? (() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const x = c.getContext("2d")!;
        x.fillStyle = `#${new THREE.Color(kolB).getHexString()}`; x.fillRect(0, 0, 1024, 256); const jas = new THREE.Color(kolB).getHSL({ h: 0, s: 0, l: 0 }).l; x.fillStyle = jas > 0.6 ? "#14213d" : "#ffffff";
        x.font = "bold 150px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(napis, 512, 136, 960); const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace; t2.anisotropy = 8; return t2; })() : null; // marki fikcyjne (bez logo)
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(B.dl - 0.16, B.wys - 0.12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tB ?? undefined, emissiveIntensity: tB ? 1.1 : 0, roughness: 0.4 })); // banda LED (świecąca grafika)
      pl.position.set(x, ram.position.y, z - zs * 0.045); pl.rotation.y = zs > 0 ? Math.PI : 0; g.add(pl); } }
  // siatki ochronne za bramkami (słupy + siatka) — wymóg FIFA; wysokość — MODEL
  const mSiatka = (() => { if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.25 });
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.strokeStyle = "rgba(25,25,25,0.85)"; x.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 }); })();
  for (const k of [-1, 1]) { const x = k * (L / 2 + 3.2); const sz = S + 4; const hS = ARENA.siatkaZaBramka;
    const m = mSiatka.clone() as THREE.MeshBasicMaterial; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(sz / 0.4, hS / 0.4); m.map.needsUpdate = true; }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(sz, hS), m); pl.position.set(x, hS / 2, 0); pl.rotation.y = Math.PI / 2; g.add(pl);
    for (let z = -sz / 2; z <= sz / 2 + 1e-6; z += sz / 4) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, hS + 0.6, 16), mRura); s.position.set(x, (hS + 0.6) / 2 - 0.5, z); g.add(s); // słup Ø168 (rura konstrukcyjna — MODEL) wkopany w piasek
      const zas = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mRura); zas.position.set(x, hS + 0.1, z); g.add(zas); }
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, sz, 10), mRura); lg.rotation.x = Math.PI / 2; lg.position.set(x, hS, 0); g.add(lg); } // rura górna siatki
  // ławki (strona S, przy strefie zmian), stolik sędziego czasowego przy wyobrażonej linii środkowej, tablica wyników z zegarem
  const pozL: THREE.Matrix4[] = []; const zL = S / 2 + 2.2;
  for (const k of [-1, 1]) for (let i = 0; i < 10; i++) { const x = k * (4 + i * 0.58); pozL.push(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(x, wysPiasku(x, zL) + 0.2, zL)); }
  const imL = new THREE.InstancedMesh(geoK, new THREE.MeshPhysicalMaterial({ color: 0xf1f1f1, roughness: 0.4, clearcoat: 0.3 }), pozL.length); pozL.forEach((m, i) => imL.setMatrixAt(i, m)); g.add(imL);
  for (const k of [-1, 1]) { const dach = new THREE.Mesh(new RoundedBoxGeometry(6.4, 0.04, 1.4, 2, 0.01), new THREE.MeshPhysicalMaterial({ color: 0xdde6ee, roughness: 0.1, transmission: 0.6, transparent: true, opacity: 0.6 })); dach.position.set(k * 6.6, 2.1, zL + 0.3); g.add(dach);
    for (const dx of [-3, 3]) for (const dz of [-0.5, 1]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 10), mRura); s.position.set(k * 6.6 + dx, 1.05, zL + 0.3 + dz); g.add(s); } }
  const blat = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.04, 0.8, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })); blat.position.set(0, 0.85, S / 2 + 2.4); g.add(blat);
  for (const [dx, dz] of [[-1.1, -0.35], [1.1, -0.35], [-1.1, 0.35], [1.1, 0.35]]) { const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 10), mRura); n2.position.set(dx, 0.4, S / 2 + 2.4 + dz); g.add(n2); }
  const tw = (() => { if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = 1024; c.height = 384; const x = c.getContext("2d")!;
    x.fillStyle = "#07090c"; x.fillRect(0, 0, 1024, 384); x.fillStyle = "#ffb000"; x.font = "bold 150px monospace"; x.textAlign = "center"; x.fillText("12:00", 512, 170);
    x.fillStyle = "#ff3b30"; x.font = "bold 170px monospace"; x.fillText("0", 170, 340); x.fillText("0", 854, 340); x.fillStyle = "#9fe870"; x.font = "bold 60px monospace"; x.fillText("1", 512, 330);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const xT = L / 2 + 6, zT = -(S / 2 + 3);
  const tab = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.7, 0.25, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.5 })); tab.position.set(xT, 4.2, zT); tab.rotation.y = -Math.PI / 4; g.add(tab);
  const ekr = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tw ?? undefined, emissiveIntensity: 1.4 })); ekr.position.copy(tab.position).add(new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2).multiplyScalar(0.13)); ekr.rotation.y = -Math.PI / 4; g.add(ekr);
  for (const dx of [-1.5, 1.5]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 12), mRura); s.position.set(xT + dx * Math.SQRT1_2, 1.7, zT + dx * Math.SQRT1_2); g.add(s); }
  return { grupa: g, miejsca: mac.length, rzedy: boki.reduce((a, b) => a + b.rz, 0) };
}

/** Otoczenie areny: tło (morze z brzegiem / morze z molo / park / jezioro), maszty oświetleniowe, namioty VIP, flagi plażowe, drzewa,
 *  krawędź piaskownicy (deski — FIFA Competition Guide BASIC: drewniana skrzynia na piasek; worki; naturalna plaża). Kształty i liczby — MODEL. */
function otoczenieAreny(g: THREE.Group, L: number, S: number, P: ProjektAreny | undefined, lekka: boolean, wys: (x: number, z: number) => number) {
  const O = P?.otoczenie; const tlo = O?.tlo ?? "morze"; let z0 = hash(P?.ziarno ?? "a") | 1; const r = () => { z0 = (Math.imul(z0 ^ (z0 >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z0 >>> 0) % 100000) / 100000; };
  const zBrzeg = -(S / 2 + 20); const sl = O?.niebo.slonce ?? 0.6; const kier = new THREE.Vector3(0.45, 0.25 + sl * 0.5, -0.6).normalize();
  if (tlo === "morze" || tlo === "promenada") { morze(g, zBrzeg, kier, lekka); if (tlo === "promenada") molo(g, (r() < 0.5 ? -1 : 1) * (L / 2 + 25 + r() * 30), zBrzeg); // promenada nadmorska z molo
    drzewa(g, { sosny: 0.85, liczba: lekka ? 40 : 110, rMin: 70, rMax: 150, zMax: 20, ziarno: hash(P?.ziarno ?? "a") ^ 0x7e, lekka }); } // sosny za wydmą (od strony lądu)
  else { // grunt: piasek areny przechodzi miękko (szum, kolory wierzchołków) w trawę; kępy trawy w strefie przejścia
    const R0 = Math.max(L, S) / 2 + 14; const gp = new THREE.PlaneGeometry(700, 700, 280, 280); gp.rotateX(-Math.PI / 2); const ps = gp.attributes.position; const kol = new Float32Array(ps.count * 3);
    const cP = new THREE.Color(0xc9b58c), cT = new THREE.Color(0x5b7a37), cT2 = new THREE.Color(0x7d8f45), c = new THREE.Color();
    const szum = (x: number, z: number) => Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * 0.5 + Math.sin(z * 0.23 - x * 0.11 + 1.7) * 0.5;
    for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), z = ps.getZ(i); const d = Math.hypot(x / ((L / 2 + 20) / R0), z / ((S / 2 + 20) / R0)); const tr = THREE.MathUtils.smoothstep(d + szum(x, z) * 4, R0, R0 + 9);
      c.copy(cP).lerp(cT, tr).lerp(cT2, tr * (0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.5)) * 0.35); c.toArray(kol, i * 3); ps.setY(i, tlo === "jezioro" && z < zBrzeg - 9 ? -2.5 : Math.min(wys(x, z), -0.03) * (1 - tr) - 0.05 * tr); } // jezioro: grunt schodzi pod wodę za linią brzegu
    gp.setAttribute("color", new THREE.Float32BufferAttribute(kol, 3)); gp.computeVertexNormals();
    const grunt = new THREE.Mesh(gp, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); grunt.position.y = -0.04; grunt.receiveShadow = true; grunt.name = "grunt"; g.add(grunt);
    kepyTrawy(g, R0, L, S, lekka, r);
    if (tlo === "jezioro") morze(g, zBrzeg - 8, kier, lekka, true);
    drzewa(g, { sosny: tlo === "park" ? 0.2 : 0.4, liczba: lekka ? 50 : 150, rMin: 48, rMax: 140, zMax: tlo === "jezioro" ? undefined : undefined, ziarno: hash(P?.ziarno ?? "a") ^ 0x7f, lekka }); }
  // maszty oświetleniowe (4 w narożnikach / 6 z dwoma środkowymi za trybuną naprzeciw kamery)
  const nM = O?.maszty ?? 4; const POZ_M: [number, number][] = [[-(L / 2 + 10), -(S / 2 + 13)], [L / 2 + 10, -(S / 2 + 13)], [-(L / 2 + 16), 2], [L / 2 + 16, 2], [-L / 4, -(S / 2 + 19)], [L / 4, -(S / 2 + 19)]]; // za trybuną naprzeciw kamery TV i za końcami — poza kadrem głównej kamery
  for (let i = 0; i < nM; i++) maszt(g, POZ_M[i][0], POZ_M[i][1], 20);
  for (let i = 0; i < (O?.namioty ?? 0); i++) { const x = (i - ((O?.namioty ?? 1) - 1) / 2) * 6.5, z = S / 2 + 13 + (i % 2) * 1.5; namiot(g, x, wys(x, z), z); }
  const mM = new THREE.MeshStandardMaterial({ color: 0xc3c9ce, roughness: 0.3, metalness: 0.85 });
  for (let i = 0; i < (O?.flagi ?? 0); i++) { const x = -L / 2 - 2 + ((i + 0.5) / (O!.flagi)) * (L + 4), z = S / 2 + 6.5; const y0 = wys(x, z); const kol = new THREE.Color().setHSL(r(), 0.7, 0.5);
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 3.2); sh.quadraticCurveTo(0.9, 3.4, 0.85, 2.2); sh.quadraticCurveTo(0.8, 0.8, 0, 0.3);
    const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), new THREE.MeshStandardMaterial({ color: kol, roughness: 0.8, side: THREE.DoubleSide })); fl.position.set(x + 0.03, y0 + 0.6, z); g.add(fl);
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 4, 8), mM); dr.position.set(x, y0 + 1.9, z); g.add(dr); }
  // krawędź piaskownicy: deski / worki z piaskiem / naturalna plaża (bez krawędzi)
  const br = P?.piasek.brzeg ?? "plaza"; if (br !== "plaza") { const mB = new THREE.MeshStandardMaterial({ color: br === "drewno" ? 0x9c7a52 : 0xc9b48a, roughness: 0.9 }); const ex = L / 2 + 6, ez = S / 2 + 6;
    for (const [a, b] of [[[-ex, -ez], [ex, -ez]], [[ex, -ez], [ex, ez]], [[ex, ez], [-ex, ez]], [[-ex, ez], [-ex, -ez]]] as [number, number][][]) { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz);
      if (br === "drewno") { const k = new THREE.Mesh(new RoundedBoxGeometry(d, 0.35, 0.05, 2, 0.01), mB); k.position.set((a[0] + b[0]) / 2, 0.08, (a[1] + b[1]) / 2); k.rotation.y = -Math.atan2(dz, dx); g.add(k); }
      else { const n = Math.floor(d / 0.6); const geo = new THREE.SphereGeometry(0.32, 12, 8); geo.scale(1, 0.45, 0.6); const im = new THREE.InstancedMesh(geo, mB, n); const m = new THREE.Matrix4();
        for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; m.makeRotationY(-Math.atan2(dz, dx) + (r() - 0.5) * 0.2).setPosition(a[0] + dx * t, 0.1, a[1] + dz * t); im.setMatrixAt(i, m); } g.add(im); } } }
}

/** Kępy trawy wydmowej (karty z kanałem alfa, instancje) w strefie przejścia piasek–trawa. MODEL. */
function kepyTrawy(g: THREE.Group, R0: number, L: number, S: number, lekka: boolean, r: () => number) {
  if (typeof document === "undefined") return; const c = document.createElement("canvas"); c.width = 128; c.height = 128; const x = c.getContext("2d")!;
  for (let i = 0; i < 34; i++) { const bx = 64 + (r() - 0.5) * 60, h = 45 + r() * 75, w = 1.2 + r() * 1.4, sk = (r() - 0.5) * 50; x.strokeStyle = `hsl(${70 + r() * 25},${30 + r() * 25}%,${28 + r() * 22}%)`; x.lineWidth = w;
    x.beginPath(); x.moveTo(bx, 128); x.quadraticCurveTo(bx + sk * 0.3, 128 - h * 0.6, bx + sk, 128 - h); x.stroke(); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const q1 = new THREE.PlaneGeometry(0.55, 0.5); q1.translate(0, 0.25, 0); const q2 = q1.clone(); q2.rotateY(Math.PI / 2); const q3 = q1.clone(); q3.rotateY(Math.PI / 4);
  const geo = mergeGeometries([q1, q2, q3])!; const n = lekka ? 500 : 1800; const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), n); const m = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) { const a = r() * Math.PI * 2, d = R0 - 4 + r() * 22; const px = Math.cos(a) * d * ((L / 2 + 20) / R0), pz = Math.sin(a) * d * ((S / 2 + 20) / R0); const s = 0.6 + r() * 0.9;
    m.compose(new THREE.Vector3(px, -0.05, pz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s * (0.7 + r() * 0.6), s)); im.setMatrixAt(k, m); im.setColorAt(k, new THREE.Color().setHSL(0.2 + r() * 0.06, 0.25, 0.75 + r() * 0.25)); k++; }
  im.count = k; im.name = "trawaWydmowa"; g.add(im);
}
