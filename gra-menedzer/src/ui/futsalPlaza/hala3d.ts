// 2.1.19 (sesja 3) — budynek hali futsalowej: trybuny teleskopowe i stałe, ściany, dach z kratownicami, oprawy LED, tablica wyników,
// ławki rezerwowych, stolik sędziego czasowego. Jeden obiekt na drużynę → setki wariantów z ziarna (nazwa) i pojemności.
// Wzory / źródła (README — „Budynek hali”):
//  • strefa bezpieczeństwa: co najmniej 1,5 m od linii do ścian / barier (PZPN, uchwała IX/159 — Przepisy gry w futsal, dodatki PZPN);
//  • trybuna teleskopowa: podest 0,85 m, przewyższenie 0,35 m, 3–16 rzędów, krzesełka kubełkowe z oparciem (Sport Plus TT-BETA-P);
//    szerokość miejsca 0,55 m (wspólna stała MIEJSCE z trybuny3d; Sport Plus ≈ 0,56 m);
//  • trybuna stała: podest ≥ 0,8 m, miejsce ≥ 0,5 m, ~28 miejsc między przejściami (FIFA Football Stadiums Guidelines 5.2);
//  • wysokość w świetle: 8,5 m (Gryfino — koncepcja hali), 13 m (Arena Ursynów, 2000 miejsc), 15,5 m (Puławy, 3268 miejsc);
//  • oświetlenie: UEFA ≥ 1200 lx w pionie (regulamin U-19 Futsal EURO, art. 31) — oprawy LED nad boiskiem;
//  • sektory: hala mieszana — stałe + teleskopowe (Puławy: 1414 stałych + 1854 teleskopowych).
// MODEL (bez źródła tekstowego, opisane w README): wysokość barierek, kratownice co 6 m, okładziny ścian, kolory krzesełek (paleta),
// liczba opraw, rozkład trybun na bokach wg pojemności, tablica wyników.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MIEJSCE } from "../three/trybuny3d";
import { PRZEPIS_1 } from "../../engine/futsalPlaza/obiekty";
import type { ProjektHali } from "./generatorObiektow";
import { tlumFP, type MiejsceKibica } from "./tlumFP";

export const HALA = {
  strefa: { min: 1.5, konce: 3, lawki: 4.5, bok: 3 }, // m od linii; min — PZPN; reszta — MODEL (≥ min)
  teleskop: { podest: 0.85, wznios: 0.35, rzedy: [3, 16] as [number, number], siedzisko: 0.25 }, // Sport Plus TT-BETA-P
  stala: { podest: 0.8, wznios: 0.4, miedzyPrzejsciami: 28 }, // FIFA (podest, miejsca); wznios — MODEL
  przejscie: 1.1, // MODEL
  bariera: 1.1, // MODEL (NIEZWERYFIKOWANE — PN-EN 13200 płatna)
  wysokosc: [[0, 8.5], [2000, 13], [3268, 15.5]] as [number, number][], // pojemność → wysokość w świetle (interpolacja; źródła wyżej)
  krokKratownicy: 6, // MODEL
  // kolory krzesełek: paleta standardowych barw producenta (Hussey: 15 barw standardowych) — MODEL wyboru
  krzeselka: [0x1f4e9c, 0xc8102e, 0x2e7d32, 0xf2a900, 0x5c6670, 0x0b6e8e, 0x7a1f3d, 0xe35205, 0x101820, 0x4a2c82],
};

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const los = (z: number) => () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) | 0; return ((z >>> 0) % 100000) / 100000; };
const lerpTab = (t: [number, number][], x: number) => { for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, va] = t[i - 1], [b, vb] = t[i]; return va + (vb - va) * (x - a) / (b - a); } return t[t.length - 1][1]; };

export interface WariantHali { ziarno: number; H: number; boki: { strona: "N" | "S" | "E" | "W"; rzedy: number; typ: "teleskop" | "stala" }[]; kolMiejsc: number; kolMiejsc2: number; scianaDol: number; scianaGora: number; pojemnoscMiejsc: number }

/** Wariant hali z nazwy i pojemności (deterministycznie). N — strona przeciwna ławkom (z < 0), S — strona ławek. */
export function wariantHali(nazwa: string, L: number, S: number, pojemnosc: number): WariantHali {
  const z = hash(nazwa), r = los(z); const T = HALA.teleskop;
  const naRzad = (dl: number) => Math.floor(dl / MIEJSCE) - Math.floor(dl / (HALA.stala.miedzyPrzejsciami * MIEJSCE)) * 2; // minus przejścia
  const dlBok = L + 2 * HALA.strefa.konce, dlKoniec = S + HALA.strefa.lawki + HALA.strefa.bok;
  const boki: WariantHali["boki"] = []; let zostalo = pojemnosc;
  const dodaj = (strona: WariantHali["boki"][0]["strona"], dl: number, typ: "teleskop" | "stala", maks: number) => {
    if (zostalo <= 0) return; const nr = Math.max(1, naRzad(dl)); const rz = Math.max(T.rzedy[0], Math.min(maks, Math.ceil(zostalo / nr)));
    boki.push({ strona, rzedy: rz, typ }); zostalo -= rz * nr; };
  dodaj("N", dlBok, "teleskop", T.rzedy[1]); // strona naprzeciw ławek — zawsze (kamera TV patrzy na ławki)
  if (zostalo > 0) dodaj("S", dlBok, "teleskop", T.rzedy[1]);
  if (zostalo > 0) { dodaj(r() < 0.5 ? "E" : "W", dlKoniec, "stala", 20); }
  if (zostalo > 0) dodaj(boki.some((b) => b.strona === "E") ? "W" : "E", dlKoniec, "stala", 20);
  const P = HALA.krzeselka; const k1 = P[Math.floor(r() * P.length)]; const k2 = r() < 0.35 ? P[Math.floor(r() * P.length)] : k1;
  const sciany = [0xe9e6df, 0xdfe3e6, 0xeae4d6, 0xd9dde0, 0xf1efe9]; const dolne = [0x2b4c7e, 0x3d4a55, 0x6b2c2c, 0x2f5d50, 0x4a4f57];
  return { ziarno: z, H: lerpTab(HALA.wysokosc, pojemnosc), boki, kolMiejsc: k1, kolMiejsc2: k2, scianaDol: dolne[Math.floor(r() * dolne.length)], scianaGora: sciany[Math.floor(r() * sciany.length)],
    pojemnoscMiejsc: pojemnosc - Math.max(0, zostalo) };
}

/** Krzesełko kubełkowe z oparciem (profil boczny wyciągnięty na szerokość, zaokrąglone krawędzie) — geometria wspólna dla instancji. */
export function geometriaKrzeselka(lekka: boolean): THREE.BufferGeometry {
  const s = new THREE.Shape(); // profil: oś x — od frontu do tyłu, y — w górę
  s.moveTo(0, 0.03); s.quadraticCurveTo(0, 0, 0.04, 0); s.lineTo(0.36, 0.005); s.quadraticCurveTo(0.43, 0.01, 0.445, 0.07);
  s.lineTo(0.48, 0.4); s.quadraticCurveTo(0.482, 0.425, 0.46, 0.425); s.lineTo(0.452, 0.425); s.quadraticCurveTo(0.44, 0.425, 0.438, 0.405);
  s.lineTo(0.405, 0.085); s.quadraticCurveTo(0.395, 0.04, 0.35, 0.037); s.lineTo(0.05, 0.034); s.quadraticCurveTo(0.025, 0.036, 0.022, 0.05); s.lineTo(0, 0.03);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.42, bevelEnabled: !lekka, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 1, curveSegments: lekka ? 2 : 4 }); // ~250 trójkątów (lekka ~60) — z odległości kamery bez różnicy
  g.translate(-0.24, 0, -0.21); g.rotateY(Math.PI / 2); // szerokość wzdłuż x, front w +z (do boiska po obrocie instancji)
  g.computeVertexNormals(); return g;
}

export type Strona = "N" | "S" | "E" | "W";
/** Ramy współrzędnych boku: punkt (t wzdłuż, u od frontu w głąb, y) → świat. */
export function rama(st: Strona, front: number): (t: number, u: number, y: number) => THREE.Vector3 {
  return st === "N" ? (t, u, y) => new THREE.Vector3(t, y, -(front + u)) : st === "S" ? (t, u, y) => new THREE.Vector3(-t, y, front + u)
    : st === "E" ? (t, u, y) => new THREE.Vector3(front + u, y, t) : (t, u, y) => new THREE.Vector3(-(front + u), y, -t);
}
export const obrotBoku = (st: Strona) => (st === "N" ? 0 : st === "S" ? Math.PI : st === "E" ? -Math.PI / 2 : Math.PI / 2);

export function zbudujHale(o: { nazwa: string; dl: number; szer: number; pojemnosc: number }, lekka: boolean, P?: ProjektHali): { grupa: THREE.Group; wariant: WariantHali; wymiary: { X: number; Zn: number; Zs: number; H: number }; miejsca: number; lampy: [number, number][] } {
  const g = new THREE.Group(); g.name = "halaFP"; const L = o.dl, S = o.szer; const W = wariantHali(o.nazwa, L, S, o.pojemnosc); const r = los(W.ziarno ^ 0x51);
  const B = P?.budynek; const TR = P?.trybuny; const H = B?.H ?? W.H; const plotno = typeof document !== "undefined";
  const st = HALA.strefa; const front: Record<Strona, number> = { N: S / 2 + st.bok, S: S / 2 + st.lawki, E: L / 2 + st.konce, W: L / 2 + st.konce };
  const dlBoku: Record<Strona, number> = { N: L + 2 * st.konce, S: L + 2 * st.konce, E: S + st.lawki + st.bok, W: S + st.lawki + st.bok };
  const glebia = (b: WariantHali["boki"][0]) => b.rzedy * (b.typ === "teleskop" ? HALA.teleskop.podest : HALA.stala.podest) + 1.2;
  const gl: Record<Strona, number> = { N: 0, S: 0, E: 0, W: 0 }; for (const b of W.boki) gl[b.strona] = glebia(b);
  const X = L / 2 + st.konce + Math.max(gl.E, gl.W, 1.5), Zn = S / 2 + st.bok + Math.max(gl.N, 1.5), Zs = S / 2 + st.lawki + Math.max(gl.S, 1.5); const zC = (Zs - Zn) / 2, GL = Zn + Zs;
  // ——— materiały
  const mDeck = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.6, metalness: 0.3 });
  const mFascia = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.5, metalness: 0.2 });
  const mStal = new THREE.MeshStandardMaterial({ color: 0xc9cdd2, roughness: 0.35, metalness: 0.8 });
  const mKrz = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.4, clearcoatRoughness: 0.3 });
  const rura = (a: THREE.Vector3, c: THREE.Vector3, rr: number, m: THREE.Material = mStal, seg = 10) => { const Lr = a.distanceTo(c); const ms = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, Lr, seg), m); ms.position.copy(a).add(c).multiplyScalar(0.5); ms.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize()); g.add(ms); };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  // ——— trybuny (krzesełka kubełkowe albo ławki; układ kolorów — projekt)
  const geoK = geometriaKrzeselka(lekka); let nK = 0; const poz: THREE.Matrix4[] = []; const kol: THREE.Color[] = []; const miejscaK: MiejsceKibica[] = [];
  const kolory = (TR?.kolory ?? [W.kolMiejsc, W.kolMiejsc2]).map((c) => new THREE.Color(c).lerp(new THREE.Color(0xd8d8d0), TR?.wyblakniecie ?? 0)); /* wyblaknięcie od światła */ const uklad = TR?.uklad ?? "sektory"; const lawka = TR?.siedzisko === "lawka";
  const kolorMiejsca = (s: number, i: number, rz: number) => kolory.length === 1 ? kolory[0] : uklad === "sektory" ? kolory[s % kolory.length] : uklad === "gora-dol" ? kolory[i >= Math.ceil(rz / 2) ? 1 : 0] : kolory[Math.floor(r() * kolory.length)];
  const mLawka = new THREE.MeshPhysicalMaterial({ color: kolory[0], roughness: 0.4, clearcoat: 0.3 });
  for (const b of W.boki) {
    const T = b.typ === "teleskop" ? HALA.teleskop : HALA.stala; const dl = dlBoku[b.strona] - (b.typ === "stala" ? 0.4 : 1.0); const f = rama(b.strona, front[b.strona]);
    const nPrz = Math.floor(dl / (HALA.stala.miedzyPrzejsciami * MIEJSCE)); const sekcje = nPrz + 1; const dlS = (dl - nPrz * HALA.przejscie) / sekcje;
    for (let i = 0; i < b.rzedy; i++) {
      const y = (i + 1) * T.wznios, u0 = i * T.podest;
      const p = new THREE.Mesh(new RoundedBoxGeometry(dl, 0.06, T.podest, 2, 0.01), mDeck); p.position.copy(f(0, u0 + T.podest / 2, y - 0.03)); p.rotation.y = obrotBoku(b.strona); g.add(p);
      const c = new THREE.Mesh(new THREE.PlaneGeometry(dl, T.wznios), mFascia); c.position.copy(f(0, u0, y - T.wznios / 2)); c.rotation.y = obrotBoku(b.strona); g.add(c);
      for (let s = 0; s < sekcje; s++) { const t0 = -dl / 2 + s * (dlS + HALA.przejscie); const n = Math.floor(dlS / MIEJSCE);
        if (lawka) { const lw = new THREE.Mesh(new RoundedBoxGeometry(dlS - 0.1, 0.05, 0.3, 2, 0.015), mLawka); lw.position.copy(f(t0 + dlS / 2, u0 + 0.3, y + 0.38)); lw.rotation.y = obrotBoku(b.strona); g.add(lw); // ławka (Hussey: moduły ławki)
          for (let k = 0; k <= Math.floor(dlS / 1.5); k++) rura(f(t0 + 0.1 + k * 1.5, u0 + 0.3, y), f(t0 + 0.1 + k * 1.5, u0 + 0.3, y + 0.36), 0.02); nK += n; continue; }
        for (let k = 0; k < n; k++) { const t = t0 + (k + 0.5) * (dlS / n); const m = new THREE.Matrix4().makeRotationY(obrotBoku(b.strona) + Math.PI).setPosition(f(t, u0 + 0.22, y + (b.typ === "teleskop" ? HALA.teleskop.siedzisko : 0.42) - 0.21));
          poz.push(m); kol.push(kolorMiejsca(s, i, b.rzedy)); nK++; const pk = f(t, u0 + 0.3, y + 0.56); miejscaK.push({ p: pk, yaw: Math.atan2(-pk.x, -pk.z) }); } }
      if (i > 0) for (let s = 1; s < sekcje; s++) { const t = -dl / 2 + s * (dlS + HALA.przejscie) - HALA.przejscie / 2; const sch = new THREE.Mesh(new RoundedBoxGeometry(HALA.przejscie - 0.1, 0.05, T.podest / 2, 2, 0.01), mDeck);
        sch.position.copy(f(t, u0 + T.podest * 0.25, y - T.wznios / 2 - 0.025)); sch.rotation.y = obrotBoku(b.strona); g.add(sch); }
    }
    const yb = HALA.bariera; const n = Math.ceil(dl / 2);
    rura(f(-dl / 2, -0.1, yb), f(dl / 2, -0.1, yb), 0.024); rura(f(-dl / 2, -0.1, yb * 0.5), f(dl / 2, -0.1, yb * 0.5), 0.014);
    for (let i = 0; i <= n; i++) { const t = -dl / 2 + (dl * i) / n; rura(f(t, -0.1, 0), f(t, -0.1, yb), 0.02); }
    for (let s = 1; s < sekcje; s++) { const t = -dl / 2 + s * (dlS + HALA.przejscie) - HALA.przejscie / 2; for (const d of [-1, 1]) { const tt = t + d * (HALA.przejscie / 2 - 0.05);
      rura(f(tt, T.podest * 0.5, T.wznios + 0.9), f(tt, (b.rzedy - 0.5) * T.podest, b.rzedy * T.wznios + 0.9), 0.02); } }
    const yT = b.rzedy * T.wznios; const tyl = new THREE.Mesh(new THREE.PlaneGeometry(dl, yT + 1.1), mFascia); tyl.position.copy(f(0, b.rzedy * T.podest + 0.05, (yT + 1.1) / 2)); tyl.rotation.y = obrotBoku(b.strona) + Math.PI; g.add(tyl);
    rura(f(-dl / 2, b.rzedy * T.podest, yT + 1.1), f(dl / 2, b.rzedy * T.podest, yT + 1.1), 0.024);
  }
  { // kibice (wspólny tłum 3D gry) — zapełnienie i barwy z ziarna hali (MODEL; frekwencja meczu — silnik H35, do podpięcia w widoku meczu)
    const RK = los(W.ziarno ^ 0x7c1b); const k1 = new THREE.Color().setHSL(RK(), 0.65, 0.42), k2 = RK() < 0.5 ? new THREE.Color(0xf4f4f2) : new THREE.Color().setHSL(RK(), 0.6, 0.3);
    const tl = tlumFP(miejscaK, `${o.nazwa}|${W.ziarno}`, `#${k1.getHexString()}`, `#${k2.getHexString()}`, 0.5 + RK() * 0.4, lekka); if (tl.siatka) g.add(tl.siatka); }
  if (poz.length) { const im = new THREE.InstancedMesh(geoK, mKrz, poz.length); im.name = "krzeselkaHali"; poz.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, kol[i]); }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; g.add(im); }
  // ——— ściany: cokół (maty ochronne z listwą albo deska odbojowa), okładzina górna (pionowa / pozioma / kaseton), okna (pas górny)
  const tekst = (w: number, h: number, rys: (x: CanvasRenderingContext2D) => void) => { if (!plotno) return null; const c = document.createElement("canvas"); c.width = w; c.height = h; rys(c.getContext("2d")!); const t2 = new THREE.CanvasTexture(c); t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.anisotropy = 8; return t2; };
  const cokol = B?.cokol ?? "mata"; const hC = cokol === "mata" ? 2 : 1.2; // wysokość cokołu — MODEL
  const tekCok = cokol === "mata" ? tekst(256, 256, (x) => { const gr = x.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgb(128,128,255)"); gr.addColorStop(0.04, "rgb(40,128,235)"); gr.addColorStop(0.12, "rgb(118,128,252)"); gr.addColorStop(0.88, "rgb(138,128,252)"); gr.addColorStop(0.96, "rgb(216,128,235)"); gr.addColorStop(1, "rgb(128,128,255)"); x.fillStyle = gr; x.fillRect(0, 0, 256, 256); })
    : tekst(64, 256, (x) => { x.fillStyle = "rgb(128,128,255)"; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 256; i += 32) { x.fillStyle = "rgb(128,60,235)"; x.fillRect(0, i, 64, 3); x.fillStyle = "rgb(128,200,240)"; x.fillRect(0, i + 3, 64, 2); } }); // deska: poziome pióra co 15 cm
  const kolCok = cokol === "mata" ? (B?.scianaDol ?? W.scianaDol) : 0xb08a5a; // deska odbojowa — sklejka sosnowa lakierowana (MODEL barwy)
  const mDol = new THREE.MeshStandardMaterial({ color: kolCok, roughness: cokol === "mata" ? 0.6 : 0.45, normalMap: tekCok ?? undefined });
  const okl = B?.okladzina ?? "pionowa";
  const tekPanel = tekst(256, 256, (x) => { x.fillStyle = "#fff"; x.fillRect(0, 0, 256, 256); x.fillStyle = "rgba(0,0,0,0.10)"; if (okl !== "pozioma") x.fillRect(0, 0, 4, 256); if (okl !== "pionowa") x.fillRect(0, 0, 256, 4); x.fillStyle = "rgba(255,255,255,0.6)"; if (okl !== "pozioma") x.fillRect(4, 0, 2, 256); if (okl !== "pionowa") x.fillRect(0, 4, 256, 2); });
  const tekTrap = tekst(128, 4, (x) => { for (let i = 0; i < 128; i++) { const u = i / 128; const s = u < 0.15 ? 0 : u < 0.25 ? 1 : u < 0.55 ? 0 : u < 0.65 ? -1 : 0; x.fillStyle = `rgb(${Math.round(128 + s * 100)},128,${Math.round(255 - Math.abs(s) * 60)})`; x.fillRect(i, 0, 1, 4); } }); // blacha trapezowa (fałdy co ~0,25 m)
  const mGora = new THREE.MeshStandardMaterial({ color: B?.scianaGora ?? W.scianaGora, roughness: 0.6, metalness: 0.15, map: tekPanel ?? undefined, normalMap: okl === "kaseton" ? undefined : tekTrap ?? undefined, normalScale: new THREE.Vector2(0.9, 0.9) });
  const mListwa = new THREE.MeshStandardMaterial({ color: 0xb5bbc0, roughness: 0.35, metalness: 0.8 });
  const sciana = (dl: number, x: number, z: number, ry: number) => {
    const md = mDol.clone(); if (md.normalMap) { md.normalMap = md.normalMap.clone(); md.normalMap.repeat.set(dl / 1.2, 1); md.normalMap.needsUpdate = true; }
    const d = new THREE.Mesh(new THREE.PlaneGeometry(dl, hC), md); d.position.set(x, hC / 2, z); d.rotation.y = ry; g.add(d);
    const n = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)); // normalna ściany (do środka hali)
    const lis = new THREE.Mesh(new RoundedBoxGeometry(dl, 0.05, 0.06, 2, 0.01), mListwa); lis.position.set(x + n.x * 0.03, hC, z + n.z * 0.03); lis.rotation.y = ry; g.add(lis); // listwa zamykająca cokołu
    const m2 = mGora.clone(); if (m2.map) { m2.map = m2.map.clone(); m2.map.repeat.set(dl / (okl === "kaseton" ? 2.4 : 1.0), okl === "pionowa" ? 1 : (H - hC) / 1.0); m2.map.needsUpdate = true; }
    if (m2.normalMap) { m2.normalMap = m2.normalMap.clone(); if (okl === "pozioma") { m2.normalMap.rotation = Math.PI / 2; m2.normalMap.repeat.set((H - hC) / 0.25, dl / 4); } else m2.normalMap.repeat.set(dl / 0.25, 1); m2.normalMap.needsUpdate = true; }
    const hU = H + 1.7 + (B?.dach === "lukowy" ? Math.min(4, GL * 0.12) : 0) - hC; // ściana aż pod poszycie dachu (bez szczeliny pod dachem)
    const u = new THREE.Mesh(new THREE.PlaneGeometry(dl, hU), m2); u.position.set(x, hC + hU / 2, z); u.rotation.y = ry; g.add(u); return n; };
  sciana(2 * X, 0, -Zn, 0); sciana(2 * X, 0, Zs, Math.PI); sciana(GL, -X, zC, Math.PI / 2); sciana(GL, X, zC, -Math.PI / 2);
  if ((B?.okna ?? "brak") === "pas-gorny") { // pas okien pod dachem na ścianach podłużnych (światło dzienne), słupki ram
    const mSzk = new THREE.MeshStandardMaterial({ color: 0x0b1620, emissive: 0xcfe3f5, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.2 }); const hO = Math.min(2.2, H * 0.18), yO = H - hO / 2 - 0.6;
    for (const [z, ry] of [[-Zn + 0.02, 0], [Zs - 0.02, Math.PI]] as [number, number][]) { const ok = new THREE.Mesh(new THREE.PlaneGeometry(2 * X - 2, hO), mSzk); ok.position.set(0, yO, z); ok.rotation.y = ry; g.add(ok);
      for (let x = -X + 1; x <= X - 1 + 1e-6; x += 1.5) { const sl = new THREE.Mesh(new RoundedBoxGeometry(0.08, hO, 0.08, 2, 0.01), mListwa); sl.position.set(x, yO, z + (ry ? -0.03 : 0.03)); g.add(sl); } } }
  // (posadzka betonowa usunięta — nawierzchnia boiska pokrywa całą arenę; dwie płaszczyzny 1 cm od siebie dawały migotanie głębi z daleka)
  // ——— dach: kratownice stalowe / dźwigary klejone (drewno) / łuk; poszycie z blachy trapezowej; świetliki
  const dach = B?.dach ?? "kratownica"; const krok = B?.krokDzwigara ?? HALA.krokKratownicy; const nKr = Math.max(2, Math.round((2 * X) / krok));
  const tekBlacha = tekst(64, 4, (x) => { for (let i = 0; i < 64; i++) { const a = Math.cos((i / 64) * Math.PI * 2); x.fillStyle = `rgb(${Math.round(128 + a * 90)},128,255)`; x.fillRect(i, 0, 1, 4); } });
  if (tekBlacha) tekBlacha.repeat.set((2 * X) / 0.25, 1);
  const mSufit = new THREE.MeshStandardMaterial({ color: dach === "dzwigar-klejony" ? 0xd9c7a8 : 0xcfd3d6, roughness: 0.55, metalness: dach === "dzwigar-klejony" ? 0 : 0.4, normalMap: tekBlacha ?? undefined, side: THREE.DoubleSide });
  const strzalka = dach === "lukowy" ? Math.min(4, GL * 0.12) : 0; // wzniesienie łuku — MODEL
  const yDach = (z: number) => H + 1.6 + (strzalka ? strzalka * (1 - Math.pow((z - zC) / (GL / 2), 2)) : 0);
  { const seg = strzalka ? 24 : 1; const gs = new THREE.PlaneGeometry(2 * X, GL, 1, seg); const ps = gs.attributes.position; for (let i = 0; i < ps.count; i++) { const z = zC - ps.getY(i); ps.setZ(i, -(yDach(z) - (H + 1.6))); } gs.computeVertexNormals();
    const sufit = new THREE.Mesh(gs, mSufit); sufit.rotation.x = Math.PI / 2; sufit.position.set(0, H + 1.6, zC); g.add(sufit); }
  if (B?.okna === "swietliki") { const mSw = new THREE.MeshStandardMaterial({ color: 0x0b1620, emissive: 0xe6f1fb, emissiveIntensity: 1.2 }); for (let i = 0; i < nKr; i++) { const x = -X + (2 * X * (i + 0.5)) / nKr; const sw = new THREE.Mesh(new THREE.PlaneGeometry(krok * 0.45, GL * 0.5), mSw); sw.rotation.x = Math.PI / 2; sw.position.set(x, yDach(zC) - 0.02, zC); g.add(sw); } }
  const mKr = new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.45, metalness: 0.6 }); const mDrew = new THREE.MeshStandardMaterial({ color: 0xc9a36b, roughness: 0.55 });
  const zA = -Zn, zB = Zs, wys = 1.6;
  for (let i = 1; i < nKr; i++) { const x = -X + (2 * X * i) / nKr; const v = (z: number, y: number) => V(x, y, z);
    if (dach === "kratownica") { rura(v(zA, H), v(zB, H), 0.07, mKr, 8); rura(v(zA, H + wys), v(zB, H + wys), 0.07, mKr, 8); const nd = Math.round((zB - zA) / 1.6);
      for (let j = 0; j < nd; j++) { const z0 = zA + ((zB - zA) * j) / nd, z1 = zA + ((zB - zA) * (j + 1)) / nd; rura(v(z0, j % 2 ? H + wys : H), v(z1, j % 2 ? H : H + wys), 0.035, mKr, 8); rura(v(z0, H), v(z0, H + wys), 0.03, mKr, 8); } }
    else if (dach === "dzwigar-klejony") { const dz = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.3, GL, 2, 0.02), mDrew); dz.position.set(x, H + 1.6 - 0.65, zC); g.add(dz); } // dźwigar z drewna klejonego warstwowo
    else { const nS = 20; for (let j = 0; j < nS; j++) { const z0 = zA + (GL * j) / nS, z1 = zA + (GL * (j + 1)) / nS; const bx = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.6, Math.hypot(z1 - z0, yDach(z1) - yDach(z0)) + 0.02, 2, 0.02), mDrew);
      bx.position.set(x, (yDach(z0) + yDach(z1)) / 2 - 0.3, (z0 + z1) / 2); bx.rotation.x = -Math.atan2(yDach(z1) - yDach(z0), z1 - z0); g.add(bx); } } } // łuk z drewna klejonego
  if (dach !== "kratownica") for (let z = zA + 1.5; z < zB; z += 3) rura(V(-X, yDach(z) - 0.12, z), V(X, yDach(z) - 0.12, z), 0.06, dach === "lukowy" ? mDrew : mDrew, 8); // płatwie
  // ——— konstrukcja ścian: słupy stalowe (dwuteownik) pod każdym dźwigarem i rygle poziome co 2 m — głębia ścian (MODEL rozstawu)
  { const mSl = new THREE.MeshStandardMaterial({ color: dach === "kratownica" ? 0xdfe2e5 : 0xb9bec3, roughness: 0.45, metalness: 0.6 });
    const dwuteownik = (x: number, z: number, kz: number) => { const gr = new THREE.Group(); gr.position.set(x, 0, z + kz * 0.16);
      const srod = new THREE.Mesh(new THREE.BoxGeometry(0.012, H + 1.6, 0.26), mSl); srod.position.y = (H + 1.6) / 2; gr.add(srod);
      for (const dz of [-0.13, 0.13]) { const p2 = new THREE.Mesh(new RoundedBoxGeometry(0.28, H + 1.6, 0.018, 1, 0.004), mSl); p2.position.set(0, (H + 1.6) / 2, dz); gr.add(p2); } g.add(gr); };
    for (let i = 0; i <= nKr; i++) { const x = -X + (2 * X * i) / nKr; for (const [z, kz] of [[-Zn, 1], [Zs, -1]] as [number, number][]) dwuteownik(Math.max(-X + 0.2, Math.min(X - 0.2, x)), z, kz); }
    for (let y = hC + 1.8; y < H; y += 2) for (const [z, kz] of [[-Zn, 1], [Zs, -1]] as [number, number][]) rura(V(-X, y, z + kz * 0.05), V(X, y, z + kz * 0.05), 0.04, mSl, 8); } // rygle
  // ——— wentylacja: kanały wzdłuż ścian podłużnych pod dachem (okrągłe spiro z dyszami / prostokątne)
  const went = B?.wentylacja ?? "brak"; if (went !== "brak") { const mW = new THREE.MeshStandardMaterial({ color: 0xc4c9ce, roughness: 0.3, metalness: 0.85 });
    for (const z of [-Zn + 2.5, Zs - 2.5]) { if (went === "kanaly-okragle") { rura(V(-X + 1, H - 0.6, z), V(X - 1, H - 0.6, z), 0.4, mW, 24); for (let x = -X + 3; x < X - 2; x += 3) { const dy = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.25, 16), mW); dy.rotation.z = Math.PI / 2; dy.rotation.y = z < 0 ? -Math.PI / 2 : Math.PI / 2; dy.position.set(x, H - 0.6, z + (z < 0 ? 0.45 : -0.45)); g.add(dy); } }
      else { const k = new THREE.Mesh(new RoundedBoxGeometry(2 * X - 2, 0.5, 0.8, 2, 0.04), mW); k.position.set(0, H - 0.5, z); g.add(k); } } }
  // ——— oprawy LED (panele / okrągłe wysokiego składowania / liniowe) — odbijają się w lakierze; natężenie wg luksów (UEFA ≥ 1200 lx w rozgrywkach UEFA)
  const lampy: [number, number][] = []; const opr = B?.oprawy ?? "panele"; const mLed = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xfff6e8, emissiveIntensity: 3.2, roughness: 0.3 }); const mObud = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.4, metalness: 0.7 });
  for (let i = 0; i < nKr; i++) { const x = -X + (2 * X * (i + 0.5)) / nKr; if (Math.abs(x) > L / 2 + st.konce + 1) continue;
    const zs = opr === "liniowe" ? [-S * 0.25, S * 0.25] : [-S * 0.33, 0, S * 0.33];
    for (const z of zs) { const yL = Math.min(H, yDach(z) - 1.4) - 0.4; lampy.push([x, z]);
      if (opr === "panele") { const ob = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.12, 1.2, 2, 0.03), mObud); ob.position.set(x, yL, z); g.add(ob); const led = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.1), mLed); led.rotation.x = Math.PI / 2; led.position.set(x, yL - 0.065, z); g.add(led); }
      else if (opr === "okragle") { const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.25, 24), mObud); ob.position.set(x, yL, z); g.add(ob); const led = new THREE.Mesh(new THREE.CircleGeometry(0.27, 24), mLed); led.rotation.x = Math.PI / 2; led.position.set(x, yL - 0.13, z); g.add(led); rura(V(x, yL + 0.12, z), V(x, yL + 1.2, z), 0.01); }
      else { const ob = new THREE.Mesh(new RoundedBoxGeometry(krok * 0.7, 0.08, 0.2, 2, 0.02), mObud); ob.position.set(x, yL, z); g.add(ob); const led = new THREE.Mesh(new THREE.PlaneGeometry(krok * 0.68, 0.14), mLed); led.rotation.x = Math.PI / 2; led.position.set(x, yL - 0.045, z); g.add(led); } } }
  g.add(new THREE.HemisphereLight(0xf2f6ff, 0x6f675c, 0.8)); /* światło rozproszone słabsze — boisko jaśniejsze od otoczenia (wzorzec obrazu) */ const lx = (B?.luxy ?? 1200) / 1200; // LED ~5000 K — chłodne, jasne światło hali (wzorzec obrazu: Gra B)
  for (const [x, z] of [[-L / 4, -S / 4], [L / 4, -S / 4], [-L / 4, S / 4], [L / 4, S / 4]]) { const s = new THREE.SpotLight(0xf6f8ff, 560 * Math.max(0.6, Math.min(1.5, lx)), H * 3, Math.PI / 3.4, 0.7, 2); s.position.set(x, H - 0.5, z); s.target.position.set(x, 0, z); g.add(s, s.target); }
  // ——— tablica: ścienna albo kostka wideo nad środkiem (większe areny)
  const tw = tekst(1024, 384, (x) => { x.fillStyle = "#07090c"; x.fillRect(0, 0, 1024, 384); x.fillStyle = "#ffb000"; x.font = "bold 150px monospace"; x.textAlign = "center"; x.fillText("20:00", 512, 170);
    x.fillStyle = "#ff3b30"; x.font = "bold 170px monospace"; x.fillText("0", 170, 340); x.fillText("0", 854, 340); x.fillStyle = "#9fe870"; x.font = "bold 60px monospace"; x.fillText("1", 512, 330); });
  if (tw) { tw.wrapS = tw.wrapT = THREE.ClampToEdgeWrapping; tw.colorSpace = THREE.SRGBColorSpace; }
  const mEkr = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tw ?? undefined, emissiveIntensity: 1.4 }); const mObTab = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.5 });
  if ((B?.tablica ?? "scienna") === "kostka" && H >= 11) { const yk = H - 1.6; // kostka wideo pod dachem — tylko w wysokich halach const k = new THREE.Mesh(new RoundedBoxGeometry(4.4, 2.4, 4.4, 2, 0.06), mObTab); k.position.set(0, yk, 0); g.add(k);
    for (let i = 0; i < 4; i++) { const e = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.1), mEkr); const a = (i * Math.PI) / 2; e.position.set(Math.sin(a) * 2.21, yk, Math.cos(a) * 2.21); e.rotation.y = a; g.add(e); }
    for (const [dx, dz] of [[-1.8, -1.8], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8]]) rura(V(dx, yk + 1.2, dz), V(dx * 0.3, H, dz * 0.3), 0.012); }
  else { const tab = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.7, 0.25, 2, 0.04), mObTab); tab.position.set(-X + 0.2, Math.min(H - 2, 6.5), 0); tab.rotation.y = Math.PI / 2; g.add(tab);
    const ekr = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.5), mEkr); ekr.position.set(-X + 0.33, tab.position.y, 0); ekr.rotation.y = Math.PI / 2; g.add(ekr); }
  // ——— wejścia (tunele / drzwi w ścianach szczytowych i narożnikach): ościeżnica, skrzydła drzwi dwuskrzydłowych, tunel w głąb (ciemny)
  const mDrzwi = new THREE.MeshStandardMaterial({ color: 0x5a6068, roughness: 0.4, metalness: 0.6 }); const mTunel = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.9 });
  const nWej = B?.wejscia ?? 2; const pozW: [number, number, number][] = [[X - 0.02, zC - GL * 0.3, -Math.PI / 2], [-X + 0.02, zC + GL * 0.3, Math.PI / 2], [X - 0.02, zC + GL * 0.3, -Math.PI / 2], [-X + 0.02, zC - GL * 0.3, Math.PI / 2]];
  for (let i = 0; i < Math.min(nWej, 4); i++) { const [x, z, ry] = pozW[i]; const gr = new THREE.Group(); gr.position.set(x, 0, z); gr.rotation.y = ry; g.add(gr);
    const tun = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.7), mTunel); tun.position.set(0, 1.35, 0.005); gr.add(tun);
    for (const dx of [-1.35, 1.35]) { const sl = new THREE.Mesh(new RoundedBoxGeometry(0.1, 2.8, 0.14, 2, 0.01), mDrzwi); sl.position.set(dx, 1.4, 0.04); gr.add(sl); }
    const nad = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.12, 0.14, 2, 0.01), mDrzwi); nad.position.set(0, 2.76, 0.04); gr.add(nad);
    for (const dx of [-0.65, 0.65]) { const sk = new THREE.Mesh(new RoundedBoxGeometry(1.24, 2.6, 0.05, 2, 0.01), mDrzwi); sk.position.set(dx + (dx > 0 ? 0.55 : -0.55), 1.32, 0.6); sk.rotation.y = dx > 0 ? -1.2 : 1.2; gr.add(sk); } } // skrzydła otwarte
  // ——— banery (flagi klubowe z kratownic — pasy w barwach, bez herbów) i reklamy na ścianach (panele w jednolitych barwach, bez logo)
  const RB = los(W.ziarno ^ 0xba7e);
  const hsv = () => new THREE.Color().setHSL(RB(), 0.55 + RB() * 0.35, 0.35 + RB() * 0.25);
  const miasto = (o.nazwa.split(" w ").pop() ?? "").toUpperCase();
  for (let i = 0; i < (B?.banery ?? 0); i++) { // flagi kibiców / klubu na ścianach: płótno 1,6 × 3,5–5 m z fałdami, pasy w barwach + nazwa miasta (bez herbów), drążek na wspornikach
    const naN = i % 2 === 1; const x = -X + 4 + (i + 0.5) * ((2 * X - 8) / Math.max(1, B!.banery)); const zw = naN ? -Zn : Zs; const kz = naN ? 1 : -1; const h = 3.5 + RB() * 1.5; const yG = Math.min(H - 0.5, H * 0.9);
    const a = hsv(), b2 = RB() < 0.5 ? new THREE.Color(0xf4f4f2) : hsv();
    const c = plotno ? tekst(256, 768, (xx) => { for (let k = 0; k < 5; k++) { xx.fillStyle = `#${(k % 2 ? b2 : a).getHexString()}`; xx.fillRect(0, (k * 768) / 5, 256, 768 / 5 + 1); }
      xx.save(); xx.translate(128, 384); xx.rotate(-Math.PI / 2); xx.fillStyle = `#${(a.getHSL({ h: 0, s: 0, l: 0 }).l > 0.6 ? new THREE.Color(0x111111) : new THREE.Color(0xffffff)).getHexString()}`; xx.font = "bold 120px sans-serif"; xx.textAlign = "center"; xx.textBaseline = "middle"; xx.fillText(miasto, 0, 0, 720); xx.restore(); }) : null;
    if (c) { c.wrapS = c.wrapT = THREE.ClampToEdgeWrapping; c.colorSpace = THREE.SRGBColorSpace; }
    const pg = new THREE.PlaneGeometry(1.6, h, 24, 20); { const ps = pg.attributes.position; for (let q = 0; q < ps.count; q++) { const u = ps.getX(q) / 1.6 + 0.5, v = 0.5 - ps.getY(q) / h; ps.setZ(q, 0.07 * Math.sin(u * Math.PI * 6) * (0.4 + 0.6 * v) + 0.12 * v * v); ps.setX(q, ps.getX(q) * (1 - 0.06 * v)); } pg.computeVertexNormals(); } // fałdy pionowe, płótno odstaje u dołu
    const fl = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: c ?? undefined, color: c ? 0xffffff : 0x888888, roughness: 0.9, side: THREE.DoubleSide })); fl.position.set(x, yG - h / 2, zw + kz * 0.16); fl.rotation.y = naN ? 0 : Math.PI; g.add(fl);
    rura(V(x - 0.9, yG, zw + kz * 0.16), V(x + 0.9, yG, zw + kz * 0.16), 0.02, mListwa); for (const dx of [-0.75, 0.75]) rura(V(x + dx, yG, zw), V(x + dx, yG, zw + kz * 0.18), 0.014, mListwa); }
  for (let i = 0; i < (B?.reklamyScienne ?? 0); i++) { const naN = i % 2 === 0; const x = -X + 3 + ((i >> 1) + 0.5) * ((2 * X - 6) / Math.max(1, Math.ceil(B!.reklamyScienne / 2)));
    const zz = naN ? -Zn + 0.04 : Zs - 0.04; const yy = Math.max(hC + 1.2, Math.min(H - 3, (naN ? gl.N : gl.S) * 0.45 + 2.8));
    const rk = new THREE.Mesh(new RoundedBoxGeometry(4, 1, 0.06, 2, 0.01), new THREE.MeshStandardMaterial({ color: hsv(), roughness: 0.6 })); rk.position.set(x, yy, zz); rk.rotation.y = naN ? 0 : Math.PI; g.add(rk);
    const pas = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.22), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })); pas.position.set(x, yy - 0.2, zz + (naN ? 0.035 : -0.035)); pas.rotation.y = naN ? 0 : Math.PI; g.add(pas); }
  // ——— bandy LED przed trybuną naprzeciw ławek (liga centralna i rozgrywki UEFA) — reklamy pionowe ≥ 1 m od linii bocznej (Przepis 1); marki fikcyjne
  if ((P?.poziom ?? 3) <= 2 && plotno) { const zB = -(S / 2 + 1.6); const n = Math.floor((L + 2) / 6); const SY = ["KOR", "LU", "MA", "VEN", "TA", "RI", "SOL", "NO", "BRA", "ZE", "LIN", "MO", "DRA", "KAN"];
    for (let i = 0; i < n; i++) { const x = -(n * 6) / 2 + (i + 0.5) * 6; const RB2 = los(W.ziarno ^ (0x1ed + i)); const nm = SY[Math.floor(RB2() * SY.length)] + SY[Math.floor(RB2() * SY.length)] + (RB2() < 0.5 ? SY[Math.floor(RB2() * SY.length)] : "");
      const kb = new THREE.Color().setHSL(RB2(), 0.75, 0.42); const tx = tekst(1024, 160, (xx) => { const gr = xx.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, `#${kb.getHexString()}`); gr.addColorStop(1, `#${kb.clone().offsetHSL(0.06, 0, -0.12).getHexString()}`); xx.fillStyle = gr; xx.fillRect(0, 0, 1024, 160);
        xx.fillStyle = "#ffffff"; xx.font = "bold 110px sans-serif"; xx.textAlign = "center"; xx.textBaseline = "middle"; xx.fillText(nm, 512, 84, 980); });
      if (tx) { tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping; tx.colorSpace = THREE.SRGBColorSpace; }
      const ob = new THREE.Mesh(new RoundedBoxGeometry(5.96, 0.9, 0.18, 2, 0.02), mObTab); ob.position.set(x, 0.45, zB); g.add(ob);
      const ek = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.76), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tx ?? undefined, emissiveIntensity: 1.25 })); ek.position.set(x, 0.47, zB + 0.095); g.add(ek); } }
  // ——— wstęga LED nad trybuną naprzeciw ławek (pas reklamowy na całej długości) — hale ligi centralnej i I–II ligi; marki fikcyjne
  if ((P?.poziom ?? 3) <= 3 && plotno) { const bN = W.boki.find((b) => b.strona === "N"); const T = HALA.teleskop; const yW = (bN ? bN.rzedy * T.wznios + 1.6 : 2.6) + 0.6; const dlW = dlBoku.N - 1; const nn = ["SOLVEN", "KORDA", "LUMARI", "VENTA", "NOKOR", "BRAZE", "LINMO", "TAKAN"];
    const tw2 = tekst(4096, 128, (xx) => { const RL = los(W.ziarno ^ 0x1ed1); let x0 = 0; while (x0 < 4096) { const kb = new THREE.Color().setHSL(RL(), 0.8, 0.45); const w = 520 + RL() * 300; xx.fillStyle = `#${kb.getHexString()}`; xx.fillRect(x0, 0, w, 128);
      xx.fillStyle = "#ffffff"; xx.font = "bold 84px sans-serif"; xx.textAlign = "center"; xx.textBaseline = "middle"; xx.fillText(nn[Math.floor(RL() * nn.length)], x0 + w / 2, 68, w - 40); x0 += w; } });
    if (tw2) { tw2.wrapS = tw2.wrapT = THREE.ClampToEdgeWrapping; tw2.colorSpace = THREE.SRGBColorSpace; }
    const ob = new THREE.Mesh(new RoundedBoxGeometry(dlW, 0.95, 0.2, 2, 0.03), mObTab); ob.position.set(0, yW, -Zn + 0.2); g.add(ob);
    const ek = new THREE.Mesh(new THREE.PlaneGeometry(dlW - 0.2, 0.8), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tw2 ?? undefined, emissiveIntensity: 1.2 })); ek.position.set(0, yW, -Zn + 0.31); g.add(ek); }
  // znaki ewakuacyjne „WYJŚCIE” (zielone, podświetlone) nad drzwiami — oznakowanie dróg ewakuacyjnych (wymóg przepisów ppoż.; wygląd wg PN-EN ISO 7010 E001 — MODEL rysunku)
  if (plotno) { const zn = tekst(256, 128, (xx) => { xx.fillStyle = "#0a8a3a"; xx.fillRect(0, 0, 256, 128); xx.fillStyle = "#ffffff"; xx.font = "bold 46px sans-serif"; xx.textAlign = "center"; xx.textBaseline = "middle"; xx.fillText("WYJŚCIE", 150, 66);
      xx.beginPath(); xx.arc(42, 34, 10, 0, 7); xx.fill(); xx.lineWidth = 9; xx.strokeStyle = "#fff"; xx.beginPath(); xx.moveTo(42, 46); xx.lineTo(36, 78); xx.lineTo(22, 104); xx.moveTo(36, 78); xx.lineTo(56, 100); xx.moveTo(40, 56); xx.lineTo(60, 66); xx.moveTo(40, 56); xx.lineTo(22, 64); xx.stroke(); });
    if (zn) zn.colorSpace = THREE.SRGBColorSpace; const mZn = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: zn ?? undefined, emissiveIntensity: 1.3 });
    for (let i = 0; i < Math.min(nWej, 4); i++) { const [x, z, ry] = pozW[i]; const s2 = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), mZn); s2.position.set(x + Math.sin(ry) * 0.06, 3.15, z + Math.cos(ry) * 0.06); s2.rotation.y = ry; g.add(s2); } }
  // ——— ławki rezerwowych i stolik sędziego czasowego
  const Z = PRZEPIS_1.futsal.znaki; const zL = S / 2 + 1 + 0.5; const pozL: THREE.Matrix4[] = [];
  for (const k of [-1, 1]) { const xs = k * (Z.zmianaOd + Z.zmianaDl / 2); const rama2 = new THREE.Mesh(new RoundedBoxGeometry(5.2, 0.05, 0.5, 2, 0.01), mStal); rama2.position.set(xs, 0.4, zL + 0.25); g.add(rama2);
    for (const dx of [-2.4, 0, 2.4]) { const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 10), mStal); n2.position.set(xs + dx, 0.2, zL + 0.25); g.add(n2); }
    for (let i = 0; i < 9; i++) pozL.push(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(xs - 2.3 + i * 0.575, 0.425, zL + 0.25)); }
  const imL = new THREE.InstancedMesh(geoK, new THREE.MeshPhysicalMaterial({ color: 0x23272b, roughness: 0.4, clearcoat: 0.3 }), pozL.length); pozL.forEach((m, i) => imL.setMatrixAt(i, m)); g.add(imL);
  const blat = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.04, 0.8, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 })); blat.position.set(0, 0.75, S / 2 + 2.1); g.add(blat);
  for (const [dx, dz] of [[-1.1, -0.35], [1.1, -0.35], [-1.1, 0.35], [1.1, 0.35]]) { const n2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.73, 10), mStal); n2.position.set(dx, 0.365, S / 2 + 2.1 + dz); g.add(n2); }
  return { grupa: g, wariant: W, wymiary: { X, Zn, Zs, H }, miejsca: nK, lampy };
}
