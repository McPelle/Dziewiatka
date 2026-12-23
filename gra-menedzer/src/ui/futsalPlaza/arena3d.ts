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
import { MIEJSCE, SZ, zbudujTrybuneModulowa } from "../three/trybuny3d";
import { zbudujBandy } from "../three/stadion3d";
import { zbudujLawkeRezerwowych, zbudujStanowiskoCzwartego, LAWKA, type UkladLawek } from "../three/lawkaRezerwowych3d";
import { zbudujMaszt } from "../three/maszt3d";
import { rama, obrotBoku, HALA, type Strona } from "./hala3d";
import { materialNawierzchni } from "./nawierzchnia3d";
import type { ProjektAreny } from "./generatorObiektow";
import { MGLA, morze, molo, drzewa, namiot } from "./arenaOtoczenie";
import { tlumFP, miejscaZModulu, type MiejsceKibica } from "./tlumFP";
import { teksturaTablicy } from "./tablicaFP";
const materialPlazy = (dl: number, sz: number) => materialNawierzchni("plaza", dl, sz, true);

export const ARENA = { podest: 0.8, wznios: 0.4, odLinii: { bok: 4, koniec: 5 }, banda: { od: 2, wys: 1, dl: 4 } /* od: 2 m — bandy za linią końcową ≥ 1 m od siatki (głęb. 1 m, Przepis 1): odstęp 1,15 m; boczne ≥ 1 m */, siatkaZaBramka: 6, rura: 0.024, rzedyMaks: 14 };

/** Fikcyjna marka na bandę (sylaby — bez istniejących nazw i logo). */
const SYL = ["KOR", "LU", "MA", "VEN", "TA", "RI", "SOL", "NO", "PIA", "BRA", "ZE", "LIN", "MO", "DRA", "KAN", "OLA"];
function marka(r: () => number) { const n = 2 + Math.floor(r() * 2); let s = ""; for (let i = 0; i < n; i++) s += SYL[Math.floor(r() * SYL.length)]; return s + (r() < 0.4 ? [" SPORT", " MORZE", " PLAŻA", " NAPOJE"][Math.floor(r() * 4)] : ""); }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };

/** Niebo (gradient) i morze aż po horyzont. */
function nieboIMorze(g: THREE.Group, P?: ProjektAreny) {
  const sl = P?.otoczenie.niebo.slonce ?? 0.6, ch = P?.otoczenie.niebo.chmury ?? 0.3; const kier = new THREE.Vector3(0.45, 0.25 + sl * 0.5, -0.6).normalize();
  const niebo = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    uniforms: { gora: { value: new THREE.Color(0x1f5fc4) }, dol: { value: new THREE.Color(0x8fbbe6) }, slonce: { value: kier }, chmury: { value: ch } },
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 gora; uniform vec3 dol; uniform vec3 slonce; uniform float chmury; varying vec3 p;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      float fbm(vec2 q){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * n(q); q *= 2.03; a *= 0.5; } return s; }
      void main(){ float t = pow(clamp(p.y, 0.0, 1.0), 0.32); vec3 c = mix(dol, gora, t);
        float d = max(dot(p, slonce), 0.0); c += vec3(1.0, 0.92, 0.75) * (pow(d, 900.0) * 6.0 + pow(d, 12.0) * 0.25); // tarcza i poświata słońca
        if (p.y > 0.0) { vec2 q = p.xz / (p.y + 0.15) * 1.6; float cl = smoothstep(1.0 - chmury, 1.25 - chmury * 0.6, fbm(q)); c = mix(c, vec3(0.97) - 0.18 * fbm(q * 2.1 + 3.0), cl * smoothstep(0.0, 0.15, p.y)); } // chmury
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); // barwy liniowe → mapowanie tonów i sRGB jak wszystkie materiały (zgodnie z łańcuchem OutputPass)
  niebo.name = "niebo"; g.add(niebo);
}

export function zbudujArene(o: { nazwa: string; dl: number; szer: number; pojemnosc: number; zapelnienie?: number }, lekka: boolean, wysPiasku: (x: number, z: number) => number, PA?: ProjektAreny): { grupa: THREE.Group; miejsca: number; rzedy: number } {
  const g = new THREE.Group(); g.name = "arenaFP"; const L = o.dl, S = o.szer; const r = los(hash(o.nazwa) ^ 0xbeac);
  nieboIMorze(g, PA); otoczenieAreny(g, o.dl, o.szer, PA, lekka, wysPiasku); g.userData.mgla = MGLA; // perspektywa powietrzna — scene.fog w widoku
  if (!PA || PA.otoczenie.tlo === "morze" || PA.otoczenie.tlo === "promenada") { const zew = new THREE.Mesh(new THREE.PlaneGeometry(600, 60), materialPlazy(600, 60)); zew.rotation.x = -Math.PI / 2; zew.position.set(0, -0.04, -(o.szer / 2 + 20) + 30 - 30 + 0); zew.position.z = -(o.szer / 2 + 20) + 30; zew.name = "plazaDalej"; g.add(zew);
    const za = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), materialPlazy(600, 300)); za.rotation.x = -Math.PI / 2; za.position.set(0, -0.05, -(o.szer / 2 + 20) + 60 + 150); g.add(za); } // plaża poza areną aż do brzegu i za plecami trybun
  // rozkład trybun: N (naprzeciw ławek) → S → końce; rzędy z pojemności. Trybuny — wspólny moduł stadionu (sesja 7: zbudujTrybuneModulowa,
  // rusztowanie z rur, otwarty tył, krzesełka 3D z LOD); tu tylko układ areny (generator), pojemność i barwy.
  const front: Record<Strona, number> = { N: S / 2 + ARENA.odLinii.bok, S: S / 2 + ARENA.odLinii.bok + 2, E: L / 2 + ARENA.odLinii.koniec, W: L / 2 + ARENA.odLinii.koniec };
  const dlBoku: Record<Strona, number> = { N: L + 4, S: L + 4, E: S + 6, W: S + 6 };
  const boki: { st: Strona; rz: number }[] = []; let zostalo = o.pojemnosc;
  if (PA) PA.trybuny.boki.forEach((st, i) => boki.push({ st, rz: PA.trybuny.rzedy[i] }));
  else for (const st of ["N", "S", "E", "W"] as Strona[]) { if (zostalo <= 0) break; const nr = Math.floor(dlBoku[st] / MIEJSCE) - 4; const rz = Math.max(3, Math.min(ARENA.rzedyMaks, Math.ceil(zostalo / nr))); boki.push({ st, rz }); zostalo -= rz * nr; }
  const P = HALA.krzeselka; const kolM = (PA?.trybuny.kolory ?? [P[Math.floor(r() * P.length)]]).map((c) => new THREE.Color(c).lerp(new THREE.Color(0xd8d8d0), PA?.trybuny.wyblakniecie ?? 0));
  const banerKol = PA?.trybuny.baner ?? [0x0b3d91, 0xd62828, 0x1b998b, 0x222831, 0xf77f00][Math.floor(r() * 5)];
  const mRura = new THREE.MeshStandardMaterial({ color: 0xb8bec4, roughness: 0.35, metalness: 0.85 });
  const miejscaK: MiejsceKibica[] = []; let nMiejsc = 0;
  for (const b of boki) {
    const t = zbudujTrybuneModulowa({ st: b.st, front: front[b.st], dl: dlBoku[b.st], rzedy: b.rz, y0: 0.6, krzeselka: kolM.map((c) => `#${c.getHexString()}`), wzor: kolM.length > 1 ? "sektory" : "jednolity", rusztowanie: true, lekka, ziarno: hash(`${o.nazwa}|${b.st}`) });
    g.add(t.grupa); const mk = miejscaZModulu(t.miejsca); nMiejsc += mk.length; for (const m of mk) miejscaK.push(m);
    if (PA?.trybuny.dach) { // zadaszenie trybuny: membrana na kratownicy (NUSSLI — dachy nad trybunami tymczasowymi; kształt MODEL)
      const bb = new THREE.Box3().setFromObject(t.grupa); const f = rama(b.st, front[b.st]); const ry = obrotBoku(b.st); const gl = b.st === "N" || b.st === "S" ? bb.max.z - bb.min.z : bb.max.x - bb.min.x; const dl = dlBoku[b.st];
      const yD = bb.max.y + 2.6; const gm = new THREE.PlaneGeometry(dl, gl + 1.5, Math.ceil(dl / 0.5), 8); { const ps = gm.attributes.position; const gd = gl + 1.5;
        for (let q = 0; q < ps.count; q++) { const xq = ps.getX(q) + dl / 2, yq = ps.getY(q) / gd; const zw = Math.abs(Math.sin((xq / 6) * Math.PI)) * 0.35 * (1 - 4 * yq * yq) + 0.15 * (1 - 4 * yq * yq); ps.setZ(q, -zw); } gm.computeVertexNormals(); } // membrana napięta między kratownicami co 6 m — zwis (MODEL)
      const dm = new THREE.Mesh(gm, new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.7, side: THREE.DoubleSide })); dm.rotation.set(-Math.PI / 2 + 0.08, 0, 0);
      const gD = new THREE.Group(); gD.rotation.y = ry; gD.position.copy(f(0, gl / 2, yD)); gD.add(dm); g.add(gD);
      const rury: [THREE.Vector3, THREE.Vector3][] = []; for (let t2 = -dl / 2; t2 <= dl / 2 + 1e-6; t2 += 6) rury.push([f(t2, gl + 0.2, 0), f(t2, gl + 0.2, yD + 0.1)]);
      const geo = new THREE.CylinderGeometry(0.06, 0.06, 1, lekka ? 6 : 10); const imR = new THREE.InstancedMesh(geo, mRura, rury.length); const up = new THREE.Vector3(0, 1, 0);
      rury.forEach(([a, c], i) => { const d = c.clone().sub(a); imR.setMatrixAt(i, new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), new THREE.Vector3(1, d.length(), 1))); });
      imR.name = "slupyDachu"; g.add(imR); }
  }
  { const RK = los(hash(o.nazwa) ^ 0x7c1c); const k1 = new THREE.Color().setHSL(RK(), 0.65, 0.42), k2 = RK() < 0.5 ? new THREE.Color(0xf4f4f2) : new THREE.Color().setHSL(RK(), 0.6, 0.3); // kibice — wspólny tłum 3D
    const tl = tlumFP(miejscaK, `${o.nazwa}|arena`, `#${k1.getHexString()}`, `#${k2.getHexString()}`, o.zapelnienie ?? 0.45 + RK() * 0.45, lekka); if (tl.siatka) g.add(tl.siatka); g.userData.emocje = tl.emocje; }
  // ławki (strona S, przy strefie zmian — FIFA Beach Soccer LotG, Przepis 3): wiaty wspólnego modułu (sesja 7: zbudujLawkeRezerwowych),
  // 10 miejsc na stronę (MODEL), rząd foteli 2,6 m od linii (przód wiaty 1,35 m — jak bandy ≥ 1 m); bandy stają za wiatami (zZaLawkami) — strefa zmian wolna
  const zL = S / 2 + 2.6; const uL: UkladLawek = { miejsca: 10, naOsobe: 0.58, odLinii: zL - SZ / 2 + LAWKA.zPrzod, x0Gosp: -(4 + 9 * 0.58), x0Gosc: 4 };
  const lawki = ([-1, 1] as const).map((sx) => zbudujLawkeRezerwowych(sx, uL, "#f1f1f1", lekka)); for (const l of lawki) g.add(l);
  const strefa = lawki.map((l) => { l.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(l); return { x0: bb.min.x, x1: bb.max.x, zTyl: bb.max.z }; });
  { const st4 = zbudujStanowiskoCzwartego(lekka, uL); st4.position.set(0, 0, S / 2 + 1.6); g.add(st4); } // stolik sędziego czasowego i trzeciego (Przepis 6) przy wyobrażonej linii środkowej

  // bandy reklamowe ≥ 1 m od linii bocznych (Przepis 1) — wspólne bandy LED stadionu (sesja 7: zbudujBandy, emisja pod bloom, rotacja reklam);
  // marki fikcyjne (bez logo), paleta z generatora
  const barwy = (PA?.otoczenie.bandy ?? [banerKol, 0xf1faee, 0xffd23f, 0x1d3557]).map((c) => `#${new THREE.Color(c).getHexString()}`);
  { const marki = Array.from({ length: 8 }, () => marka(r)); const { g: gB, ledy } = zbudujBandy(marki, true, ARENA.banda.od, barwy, undefined, { dl: L, sz: S }, strefa); g.add(gB); g.userData.ledy = ledy; }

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
  const TB = teksturaTablicy("12:00"); const tw = TB.tex; g.userData.tablica = TB.rysuj;
  const xT = L / 2 + 6, zT = -(S / 2 + 3);
  const tab = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.7, 0.25, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.5 })); tab.position.set(xT, 4.2, zT); tab.rotation.y = -Math.PI / 4; g.add(tab);
  const ekr = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tw ?? undefined, emissiveIntensity: 1.4 })); ekr.position.copy(tab.position).add(new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2).multiplyScalar(0.13)); ekr.rotation.y = -Math.PI / 4; g.add(ekr);
  for (const dx of [-1.5, 1.5]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.4, 12), mRura); s.position.set(xT + dx * Math.SQRT1_2, 1.7, zT + dx * Math.SQRT1_2); g.add(s); }
  return { grupa: g, miejsca: nMiejsc, rzedy: boki.reduce((a, b) => a + b.rz, 0) };
}

/** Otoczenie areny: tło (morze z brzegiem / morze z molo / park / jezioro), maszty oświetleniowe, namioty VIP, flagi plażowe, drzewa,
 *  krawędź piaskownicy (deski — FIFA Competition Guide BASIC: drewniana skrzynia na piasek; worki; naturalna plaża). Kształty i liczby — MODEL. */
function otoczenieAreny(g: THREE.Group, L: number, S: number, P: ProjektAreny | undefined, lekka: boolean, wys: (x: number, z: number) => number) {
  const O = P?.otoczenie; const tlo = O?.tlo ?? "morze"; let z0 = hash(P?.ziarno ?? "a") | 1; const r = () => { z0 = (Math.imul(z0 ^ (z0 >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z0 >>> 0) % 100000) / 100000; };
  const zBrzeg = -(S / 2 + 20); const sl = O?.niebo.slonce ?? 0.6; const kier = new THREE.Vector3(0.45, 0.25 + sl * 0.5, -0.6).normalize();
  if (tlo === "morze" || tlo === "promenada") { morze(g, zBrzeg, kier, lekka); if (tlo === "promenada") molo(g, (r() < 0.5 ? -1 : 1) * (L / 2 + 25 + r() * 30), zBrzeg); // promenada nadmorska z molo
    drzewa(g, { sosny: 0.85, liczba: lekka ? 24 : 110, rMin: 70, rMax: 150, zMax: 20, ziarno: hash(P?.ziarno ?? "a") ^ 0x7e, lekka }); } // sosny za wydmą (od strony lądu)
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
    drzewa(g, { sosny: tlo === "park" ? 0.2 : 0.4, liczba: lekka ? 30 : 150, rMin: 85, rMax: 170, zMax: tlo === "jezioro" ? undefined : undefined, ziarno: hash(P?.ziarno ?? "a") ^ 0x7f, lekka }); }
  // maszty oświetleniowe (4 w narożnikach / 6 z dwoma środkowymi za trybuną naprzeciw kamery)
  const nM = O?.maszty ?? 4; const POZ_M: [number, number][] = [[-(L / 2 + 10), -(S / 2 + 13)], [L / 2 + 10, -(S / 2 + 13)], [-(L / 2 + 16), 2], [L / 2 + 16, 2], [-L / 4, -(S / 2 + 19)], [L / 4, -(S / 2 + 19)]]; // za trybuną naprzeciw kamery TV i za końcami — poza kadrem głównej kamery
  for (let i = 0; i < nM; i++) { const m = zbudujMaszt(20, 3, 4, lekka); m.position.set(POZ_M[i][0], 0, POZ_M[i][1]); m.rotation.y = Math.atan2(POZ_M[i][0], POZ_M[i][1]); g.add(m); } // wspólny maszt stadionu (sesja 7)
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
  const geo = mergeGeometries([q1, q2, q3])!; const n = lekka ? 250 : 1800; const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: tx, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), n); const m = new THREE.Matrix4(); let k = 0;
  for (let i = 0; i < n * 3 && k < n; i++) { const a = r() * Math.PI * 2, d = R0 - 4 + r() * 22; const px = Math.cos(a) * d * ((L / 2 + 20) / R0), pz = Math.sin(a) * d * ((S / 2 + 20) / R0); const s = 0.6 + r() * 0.9;
    m.compose(new THREE.Vector3(px, -0.05, pz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28), new THREE.Vector3(s, s * (0.7 + r() * 0.6), s)); im.setMatrixAt(k, m); im.setColorAt(k, new THREE.Color().setHSL(0.2 + r() * 0.06, 0.25, 0.75 + r() * 0.25)); k++; }
  im.count = k; im.name = "trawaWydmowa"; g.add(im);
}
