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
import { MIEJSCE } from "../three/trybuny3d";
import { geometriaKrzeselka, rama, obrotBoku, HALA, type Strona } from "./hala3d";
import { materialNawierzchni } from "./nawierzchnia3d";
const materialPlazy = (dl: number, sz: number) => materialNawierzchni("plaza", dl, sz, true);

export const ARENA = { podest: 0.8, wznios: 0.4, odLinii: { bok: 4, koniec: 5 }, banda: { od: 1, wys: 1, dl: 4 }, siatkaZaBramka: 6, rura: 0.024, rzedyMaks: 14 };

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

/** Niebo (gradient) i morze aż po horyzont. */
function nieboIMorze(g: THREE.Group) {
  const niebo = new THREE.Mesh(new THREE.SphereGeometry(520, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { gora: { value: new THREE.Color(0x3d7fd1) }, dol: { value: new THREE.Color(0xcfe6f7) } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 gora; uniform vec3 dol; varying vec3 p; void main(){ float t = pow(clamp(p.y, 0.0, 1.0), 0.45); gl_FragColor = vec4(mix(dol, gora, t), 1.0); }" }));
  niebo.name = "niebo"; g.add(niebo);
  const fale = (() => { if (typeof document === "undefined") return null; const N = 256; const c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d")!; const d = x.createImageData(N, N);
    // drobna fala wiatrowa: suma kilkunastu fal o losowych kierunkach (okresowa w kaflu), bez regularnego wzoru
    const fl: [number, number, number, number][] = []; let z = 12345; const rr = () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
    for (let i = 0; i < 14; i++) fl.push([Math.round((rr() - 0.5) * 16), Math.round(1 + rr() * 10), rr() * 6.28, 1 / (1 + i * 0.35)]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let dx = 0, dy = 0; for (const [kx, ky, f, a] of fl) { const ph = (2 * Math.PI * (kx * i + ky * j)) / N + f; const cz = Math.cos(ph) * a; dx += cz * kx; dy += cz * ky; }
      const k = (j * N + i) * 4; d.data[k] = 128 + Math.max(-120, Math.min(120, dx * 2.2)); d.data[k + 1] = 128 + Math.max(-120, Math.min(120, dy * 2.2)); d.data[k + 2] = 255; d.data[k + 3] = 255; }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 30); t.anisotropy = 8; return t; })();
  const morze = new THREE.Mesh(new THREE.PlaneGeometry(1000, 480), new THREE.MeshStandardMaterial({ color: 0x1d5f86, roughness: 0.12, metalness: 0.2, normalMap: fale ?? undefined, normalScale: new THREE.Vector2(0.12, 0.12) }));
  morze.rotation.x = -Math.PI / 2; morze.position.set(0, -0.35, -270); morze.name = "morze"; g.add(morze);
}

export function zbudujArene(o: { nazwa: string; dl: number; szer: number; pojemnosc: number }, lekka: boolean, wysPiasku: (x: number, z: number) => number): { grupa: THREE.Group; miejsca: number; rzedy: number } {
  const g = new THREE.Group(); g.name = "arenaFP"; const L = o.dl, S = o.szer; const r = los(hash(o.nazwa) ^ 0xbeac);
  nieboIMorze(g);
  { const zew = new THREE.Mesh(new THREE.PlaneGeometry(600, 60), materialPlazy(600, 60)); zew.rotation.x = -Math.PI / 2; zew.position.set(0, -0.04, -(o.szer / 2 + 20) + 30 - 30 + 0); zew.position.z = -(o.szer / 2 + 20) + 30; zew.name = "plazaDalej"; g.add(zew);
    const za = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), materialPlazy(600, 300)); za.rotation.x = -Math.PI / 2; za.position.set(0, -0.05, -(o.szer / 2 + 20) + 60 + 150); g.add(za); } // plaża poza areną aż do brzegu i za plecami trybun
  // rozkład trybun: N (naprzeciw ławek) → S → końce; rzędy z pojemności
  const front: Record<Strona, number> = { N: S / 2 + ARENA.odLinii.bok, S: S / 2 + ARENA.odLinii.bok + 2, E: L / 2 + ARENA.odLinii.koniec, W: L / 2 + ARENA.odLinii.koniec };
  const dlBoku: Record<Strona, number> = { N: L + 4, S: L + 4, E: S + 6, W: S + 6 };
  const boki: { st: Strona; rz: number }[] = []; let zostalo = o.pojemnosc;
  for (const st of ["N", "S", "E", "W"] as Strona[]) { if (zostalo <= 0) break; const nr = Math.floor(dlBoku[st] / MIEJSCE) - 4; const rz = Math.max(3, Math.min(ARENA.rzedyMaks, Math.ceil(zostalo / nr))); boki.push({ st, rz }); zostalo -= rz * nr; }
  const P = HALA.krzeselka; const kM = new THREE.Color(P[Math.floor(r() * P.length)]);
  const mDeck = new THREE.MeshStandardMaterial({ color: 0xa7adb3, roughness: 0.45, metalness: 0.75 }); // pokład aluminiowy
  const mRura = new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: 0.35, metalness: 0.85 });
  const banerKol = [0x0b3d91, 0xd62828, 0x1b998b, 0x222831, 0xf77f00][Math.floor(r() * 5)];
  const mBaner = new THREE.MeshStandardMaterial({ color: banerKol, roughness: 0.85, side: THREE.DoubleSide }); // siatka banerowa na tyle i bokach (bez logo)
  const geoK = geometriaKrzeselka(lekka); const mac: THREE.Matrix4[] = [];
  const rury: [THREE.Vector3, THREE.Vector3][] = [];
  for (const b of boki) {
    const f = rama(b.st, front[b.st]); const dl = dlBoku[b.st]; const ry = obrotBoku(b.st); const y0 = 0.6; // pierwszy rząd ponad piaskiem (widoczność nad bandą)
    for (let i = 0; i < b.rz; i++) { const y = y0 + i * ARENA.wznios, u0 = i * ARENA.podest;
      const p = new THREE.Mesh(new RoundedBoxGeometry(dl, 0.05, ARENA.podest, 2, 0.01), mDeck); p.position.copy(f(0, u0 + ARENA.podest / 2, y)); p.rotation.y = ry; g.add(p);
      const n = Math.floor((dl - 2 * HALA.przejscie) / MIEJSCE); const prz = [Math.floor(n / 3), Math.floor((2 * n) / 3)];
      for (let k = 0, t = -dl / 2 + 0.3; k < n; k++, t += MIEJSCE) { const tt = t + (k >= prz[0] ? HALA.przejscie : 0) + (k >= prz[1] ? HALA.przejscie : 0); if (tt > dl / 2 - 0.3) break;
        mac.push(new THREE.Matrix4().makeRotationY(ry + Math.PI).setPosition(f(tt, u0 + 0.25, y + 0.025 + 0.25))); } }
    // rusztowanie: słupy w siatce 2 m × głębokość rzędu, rygle i stężenia (widoczne z boków i z tyłu)
    const dT = b.rz * ARENA.podest; const yT = y0 + (b.rz - 1) * ARENA.wznios;
    for (let t = -dl / 2; t <= dl / 2 + 1e-6; t += 2) for (let i = 0; i <= b.rz; i += 2) { const u = Math.min(i, b.rz) * ARENA.podest; const yy = y0 + Math.max(0, Math.min(i, b.rz) - 1) * ARENA.wznios;
      const dol = f(t, u, 0); dol.y = wysPiasku(dol.x, dol.z) - 0.1; rury.push([dol, f(t, u, yy)]); }
    for (let t = -dl / 2; t < dl / 2 - 1e-6; t += 2) { rury.push([f(t, dT, 0.3), f(t + 2, dT, yT * 0.8)]); rury.push([f(t, dT, yT * 0.5), f(t + 2, dT, yT * 0.5)]); }
    const tyl = new THREE.Mesh(new THREE.PlaneGeometry(dl, yT + 1.2), mBaner); tyl.position.copy(f(0, dT + 0.05, (yT + 1.2) / 2)); tyl.rotation.y = ry + Math.PI; g.add(tyl);
    // barierka tylna i czołowa
    rury.push([f(-dl / 2, dT, yT + 1.1), f(dl / 2, dT, yT + 1.1)]); rury.push([f(-dl / 2, -0.05, y0 + 1.0), f(dl / 2, -0.05, y0 + 1.0)]);
    for (let t = -dl / 2; t <= dl / 2 + 1e-6; t += 2) rury.push([f(t, -0.05, y0), f(t, -0.05, y0 + 1.0)]);
  }
  const im = new THREE.InstancedMesh(geoK, new THREE.MeshPhysicalMaterial({ color: kM, roughness: 0.38, clearcoat: 0.4 }), mac.length); mac.forEach((m, i) => im.setMatrixAt(i, m)); im.name = "krzeselkaAreny"; g.add(im);
  { const geo = new THREE.CylinderGeometry(ARENA.rura, ARENA.rura, 1, lekka ? 6 : 10); const imR = new THREE.InstancedMesh(geo, mRura, rury.length); const up = new THREE.Vector3(0, 1, 0);
    rury.forEach(([a, c], i) => { const d = c.clone().sub(a); const m = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), new THREE.Vector3(1, d.length(), 1)); imR.setMatrixAt(i, m); });
    imR.name = "rusztowanie"; g.add(imR); }
  // bandy reklamowe ≥ 1 m od linii bocznych (Przepis 1), panele z ramą — jednolite barwy (bez logo)
  const mRamy = new THREE.MeshStandardMaterial({ color: 0x6b7178, roughness: 0.5, metalness: 0.5 }); /* rama i tył bandy (aluminium malowane) */ const B = ARENA.banda;
  const barwy = [banerKol, 0xf1faee, 0xffd23f, 0x1d3557];
  for (const zs of [-1, 1]) { const z = zs * (S / 2 + B.od + 0.05); const n = Math.floor((L + 2) / B.dl);
    for (let i = 0; i < n; i++) { const x = -((n * B.dl) / 2) + (i + 0.5) * B.dl; if (zs > 0 && Math.abs(x) < 6) continue; // strefa zmian i stolik — bez reklam pionowych
      const ram = new THREE.Mesh(new RoundedBoxGeometry(B.dl - 0.04, B.wys, 0.08, 2, 0.015), mRamy); ram.position.set(x, wysPiasku(x, z) + B.wys / 2, z); g.add(ram);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(B.dl - 0.16, B.wys - 0.12), new THREE.MeshStandardMaterial({ color: barwy[(i + (zs > 0 ? 1 : 0)) % barwy.length], roughness: 0.6 }));
      pl.position.set(x, ram.position.y, z - zs * 0.045); pl.rotation.y = zs > 0 ? Math.PI : 0; g.add(pl); } }
  // siatki ochronne za bramkami (słupy + siatka) — wymóg FIFA; wysokość — MODEL
  const mSiatka = (() => { if (typeof document === "undefined") return new THREE.MeshBasicMaterial({ color: 0x222222, transparent: true, opacity: 0.25 });
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!; x.strokeStyle = "rgba(25,25,25,0.85)"; x.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, alphaTest: 0.05 }); })();
  for (const k of [-1, 1]) { const x = k * (L / 2 + 3.2); const sz = S + 4; const hS = ARENA.siatkaZaBramka;
    const m = mSiatka.clone() as THREE.MeshBasicMaterial; if (m.map) { m.map = m.map.clone(); m.map.repeat.set(sz / 0.4, hS / 0.4); m.map.needsUpdate = true; }
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(sz, hS), m); pl.position.set(x, hS / 2, 0); pl.rotation.y = Math.PI / 2; g.add(pl);
    for (let z = -sz / 2; z <= sz / 2 + 1e-6; z += sz / 4) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, hS + 0.4, 12), mRura); s.position.set(x, (hS + 0.4) / 2 - 0.3, z); g.add(s); } }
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
