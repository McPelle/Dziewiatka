// Twarze w meczu — strona testowa (bundlowana esbuildem przez scripts/twarze-mecz/zrzuty.mjs).
// Ten sam kod co gra: stworzPostac → stworzModel → ustawTwarz (twarz z DNA, karnacja, włosy, zarost, wiek) → emocja().
// Zbliżenie jak kamera TV (teleobiektyw, głowa i barki), światło dzienne stadionu, piłka jako cel wzroku.
// API dla Playwrighta: window.scena(osoba, emocja, opcje) → renderuje i czeka; window.pomiar(...) — koszt klatki.
import * as THREE from "three";
import { ladujModele } from "../../../src/ui/three/pilkarzModel";
import { emocja, stworzPostac, animuj, type Postac } from "../../../src/ui/three/zawodnik3d";
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import type { OsobaTwarzy } from "../../../src/ui/three/twarzParametry";
import { statTwarzy, ustawCelWzroku } from "../../../src/ui/three/twarzMeczu/twarzZywa";
import { kadrTwarzy } from "../../../src/ui/three/twarzMeczu/zblizeniaTwarzy";

type Os = { seed: string; wiek: number; kraj: string; rola: RolaOsoby; kol: string; dod: string; cywil?: boolean; nr: number };
export const OSOBY: Os[] = [
  { seed: "Kacper Zieliński", wiek: 20, kraj: "Polska", rola: "zawodnik", kol: "#c8102e", dod: "#ffffff", nr: 9 },
  { seed: "Grzegorz Wójcik", wiek: 34, kraj: "Polska", rola: "zawodnik", kol: "#1b4fa3", dod: "#ffffff", nr: 6 },
  { seed: "Moussa Traoré", wiek: 25, kraj: "Senegal", rola: "zawodnik", kol: "#0f7a3c", dod: "#ffffff", nr: 11 },
  { seed: "Paweł Kubiak", wiek: 30, kraj: "Polska", rola: "bramkarz", kol: "#f2c230", dod: "#111111", nr: 1 },
  { seed: "Marek Lis", wiek: 41, kraj: "Polska", rola: "sedzia", kol: "#111111", dod: "#f2c230", nr: 0 },
  { seed: "Andrzej Pawlak", wiek: 56, kraj: "Polska", rola: "trener", kol: "#1d2536", dod: "#1d2536", cywil: true, nr: 0 },
];
const osobaTwarzy = (o: Os, i: number): OsobaTwarzy => ({ dna: dnaOsoby(o.rola, `twarze-mecz-${i}`), seed: o.seed, wiek: o.wiek, kraj: o.kraj, rola: o.rola });

const W = innerWidth, H = innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(devicePixelRatio); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.style.cssText = "margin:0;background:#000"; document.body.appendChild(renderer.domElement);
const scena = new THREE.Scene();
{ // tło: rozmyta trybuna (teleobiektyw) i murawa
  const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2a3140"); gr.addColorStop(0.45, "#4b4f5a"); gr.addColorStop(0.62, "#3b6b35"); gr.addColorStop(1, "#2f5a2a");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scena.background = t;
}
scena.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a5a2a, 1.1));
const slonce = new THREE.DirectionalLight(0xfff1dc, 2.6); slonce.position.set(-4, 7, 6); scena.add(slonce);
const kontra = new THREE.DirectionalLight(0xbfd4ff, 0.9); kontra.position.set(5, 4, -6); scena.add(kontra);
const pod = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshLambertMaterial({ color: 0x3f7a35 })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
const pilka = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 })); pilka.position.set(1.6, 0.11, 3); scena.add(pilka);
const cam = new THREE.PerspectiveCamera(28, W / H, 0.05, 400);

const postacie = new Map<number, Postac>();
function postac(i: number): Postac {
  let p = postacie.get(i); if (p) return p;
  const o = OSOBY[i], tw = osobaTwarzy(o, i);
  p = stworzPostac({ twarzOs: tw, dna: tw.dna, rola: o.rola, osoba: `twarze-mecz-${i}`, koszulka: o.kol, dodatek: o.dod, spodenki: o.cywil ? "#1d2536" : "#111111", getry: o.kol, nr: o.nr, seed: i * 31 + 5, model: true, cywil: o.cywil, naszywka: o.rola === "sedzia" });
  postacie.set(i, p); scena.add(p.g); p.g.visible = false; return p;
}
const glowa = (p: Postac, v: THREE.Vector3) => { p.g.updateMatrixWorld(true); const h = p.rig?.korzen.getObjectByName("head"); if (h) h.getWorldPosition(v); else v.set(p.g.position.x, 1.7, p.g.position.z); return v; };
const czekaj = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface OpcjeSceny { /** stan zmęczenia (rig) */ zmeczenie?: number; wysilek?: number; /** mrugnięcie w kadrze */ mrug?: boolean; /** piłka: lewo/prawo/góra */ pilka?: "lewo" | "prawo" | "gora" | "dol"; /** kamera z boku [rad] */ bok?: number; odl?: number }
/** Zbliżenie TV jednej osoby z emocją. */
async function scenaZblizenia(i: number, em: string, op: OpcjeSceny = {}) {
  for (const q of postacie.values()) q.g.visible = false;
  const p = postac(i); p.g.visible = true; p.g.position.set(0, 0, 0); p.g.rotation.y = 0;
  if (p.rig) { p.rig.zmeczenie = op.zmeczenie ?? 0; p.rig.wysilek = op.wysilek ?? 0.1; }
  const pp = { lewo: [1.8, 1.2, 2.6], prawo: [-1.8, 1.2, 2.6], gora: [0.3, 3.2, 2.2], dol: [0.6, 0.11, 2.4] }[op.pilka ?? "dol"];
  pilka.position.set(pp[0], pp[1], pp[2]);
  ustawCelWzroku(scena, pilka);
  emocja(p, "neutralna", 0.05); p.emocjaT = undefined; emocja(p, em, 0.15);
  const v = new THREE.Vector3();
  for (let k = 0; k < 14; k++) {
    animuj(p, 0, 1 / 30); if (p.rig) { p.rig.zmeczenie = op.zmeczenie ?? 0; p.rig.wysilek = op.wysilek ?? 0.1; }
    // kadr jak w meczu: zblizeniaTwarzy.kadrTwarzy (ta sama odległość, kąt i cel co realizacja TV), obiektyw 28° (Mecz3D: lawkaTV)
    cam.fov = 28; cam.aspect = W / H; cam.updateProjectionMatrix();
    if (!kadrTwarzy(p, cam.position, v, { bok: op.bok ?? 0.32, odl: op.odl })) glowa(p, v);
    cam.lookAt(v);
    if (op.mrug && k === 13) { p.twarzM?.mrugnij(); await czekaj(75); }
    renderer.render(scena, cam);
    await czekaj(k === 13 ? 10 : 45);
  }
  // położenie głowy na ekranie [0..1] i jej wysokość (ułamek kadru) — arkusz wycina kadr wokół twarzy
  glowa(p, v); const s = v.clone().project(cam), g2 = v.clone().add(new THREE.Vector3(0, 0.125, 0)).project(cam);
  return { x: (s.x + 1) / 2, y: (1 - s.y) / 2, h: Math.abs(g2.y - s.y) };
}
/** Plan ogólny: 22 zawodników jak w kadrze TV (do LOD i pomiaru kosztu). */
async function scenaOgolna(klatki = 30, blisko = false) {
  for (let i = 0; i < OSOBY.length; i++) postac(i);
  const dod: Postac[] = (window as unknown as { _dod?: Postac[] })._dod ?? [];
  if (!dod.length) for (let i = 0; i < 22; i++) { const o = OSOBY[i % 3]; const id = `twarze-mecz-tlum-${i}`; const p = stworzPostac({ dna: dnaOsoby("zawodnik", id), rola: "zawodnik", osoba: id, koszulka: i % 2 ? "#c8102e" : "#1b4fa3", dodatek: "#ffffff", spodenki: "#111111", getry: o.kol, nr: 2 + i, seed: 900 + i, model: true }); scena.add(p.g); dod.push(p); }
  (window as unknown as { _dod?: Postac[] })._dod = dod;
  for (const q of postacie.values()) q.g.visible = false;
  dod.forEach((p, i) => { p.g.visible = true; p.g.position.set((i % 11) * 1.3 - 6.5, 0, Math.floor(i / 11) * 4 - 2); p.g.rotation.y = 0.4; });
  ustawCelWzroku(scena, pilka); pilka.position.set(0, 0.11, 2);
  cam.fov = blisko ? 26 : 18; cam.updateProjectionMatrix();
  if (blisko) { cam.position.set(-4, 1.8, 7); cam.lookAt(-5, 1.5, -1); } else { cam.position.set(0, 30, 80); cam.lookAt(0, 0.5, 0); }
  const czasy: number[] = []; statTwarzy.ms = 0; statTwarzy.klatki = 0;
  for (let k = 0; k < klatki; k++) { for (const p of dod) animuj(p, 0, 1 / 30); const t = performance.now(); renderer.render(scena, cam); renderer.getContext().finish(); czasy.push(performance.now() - t); await czekaj(5); }
  czasy.sort((a, b) => a - b);
  return { p50: czasy[czasy.length >> 1], sr: czasy.reduce((a, b) => a + b, 0) / czasy.length, lod: [...statTwarzy.lod], msTwarzyNaKlatke: statTwarzy.ms / klatki, wywolania: renderer.info.render.calls, trojkaty: renderer.info.render.triangles };
}
/** Atrybuty wierzchołków w programach twarzy (limit iOS: 16) i liczba morfów. */
function atrybuty() {
  const gl = renderer.getContext(); const wynik: { program: string; atrybuty: number }[] = [];
  for (const pr of (renderer.info.programs ?? []) as unknown as { name: string; program: WebGLProgram }[]) wynik.push({ program: pr.name, atrybuty: gl.getProgramParameter(pr.program, gl.ACTIVE_ATTRIBUTES) as number });
  return { max: Math.max(0, ...wynik.map((w) => w.atrybuty)), limit: gl.getParameter(gl.MAX_VERTEX_ATTRIBS), programy: wynik.length };
}

Object.assign(window, {
  scena: scenaZblizenia, ogolna: scenaOgolna, atrybuty,
  portret: async (i: number) => portret3dTeraz(osobaTwarzy(OSOBY[i], i)),
  osoby: OSOBY.map((o) => o.seed),
});
(async () => { await ladujModele(); await czekaj(300); (window as unknown as { gotowe: boolean }).gotowe = true; })();
// diagnostyka: uniformy twarzy żywej osoby i
Object.assign(window, { uniformy: (i: number) => { const p = postac(i); const o: Record<string, unknown> = {}; p.g.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; const u = m?.userData?.twarz as Record<string, { value: unknown }> | undefined; if (u && !o.skora) for (const [k, v] of Object.entries(u)) if (k.startsWith("uZ")) o[k] = JSON.stringify(v.value); }); o.skora = true; return o; } });
// diagnostyka: górna krawędź koszulki i dolna krawędź skóry szyi (pozycje spoczynkowe) w przedziałach kąta wokół szyi
Object.assign(window, { szyja: (i: number) => {
  const p = postac(i); const out: Record<string, number[]> = {};
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const mat = m.material as THREE.Material; const pos = m.geometry.getAttribute("position") as THREE.BufferAttribute;
    const nazwa = `${m.userData.czesc ?? mat.name}${mat.userData?.kolorSkoryDekoltu ? "*" : ""}`;
    const b = Array(12).fill(nazwa.startsWith("Skora") ? 9 : -9);
    for (let k = 0; k < pos.count; k++) { const X = pos.getX(k), Y = pos.getY(k), Z = pos.getZ(k); if (Y < 1.4 || Y > 1.7 || Math.abs(X) > 0.17) continue;
      const kat = Math.atan2(X, Z - 0.005); const j = Math.min(11, Math.floor((kat + Math.PI) / (Math.PI * 2) * 12));
      b[j] = nazwa.startsWith("Skora") ? Math.min(b[j], Y) : Math.max(b[j], Y); }
    out[nazwa] = b.map((v: number) => +v.toFixed(3)); });
  return out; } });
// diagnostyka: wierzchołki skóry głowy w prostokącie układu portretu (x0,x1,y0,y1) — pozycja, normalna
Object.assign(window, { wierzcholki: (i: number, x0: number, x1: number, y0: number, y1: number) => {
  const p = postac(i); const S = 0.8568, T = [0.0005, 1.7764, 0.1336]; const w: number[][] = [];
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || (m.userData.czesc ?? (m.material as THREE.Material).name) !== "Skora") return;
    const pos = m.geometry.getAttribute("position"), nor = m.geometry.getAttribute("normal");
    for (let k = 0; k < pos.count; k++) { const X = (pos.getX(k) - T[0]) * S, Y = (pos.getY(k) - T[1]) * S, Z = (pos.getZ(k) - T[2]) * S;
      if (X >= x0 && X <= x1 && Y >= y0 && Y <= y1 && Z > -0.04) w.push([X, Y, Z, nor.getX(k), nor.getY(k), nor.getZ(k)].map((v) => +v.toFixed(4))); } });
  return w; } });
// diagnostyka: przesunięcia morfów mimiki dla wierzchołków ust (układ portretu)
Object.assign(window, { morfUst: (i: number, nazwy: string[]) => {
  const p = postac(i); const S = 0.8568, T = [0.0005, 1.7764, 0.1336]; const w: unknown[] = [];
  p.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || (m.userData.czesc ?? (m.material as THREE.Material).name) !== "Skora") return;
    const pos = m.geometry.getAttribute("position"), ma = m.geometry.morphAttributes.position!, d = m.morphTargetDictionary!; const rel = m.geometry.morphTargetsRelative;
    for (let k = 0; k < pos.count; k++) { const X = (pos.getX(k) - T[0]) * S, Y = (pos.getY(k) - T[1]) * S, Z = (pos.getZ(k) - T[2]) * S;
      if (X < -0.001 || X > 0.012 || Y < -0.09 || Y > -0.055 || Z < 0.0) continue;
      const r: unknown[] = [+X.toFixed(4), +Y.toFixed(4), +Z.toFixed(4)];
      for (const n of nazwy) { const a = ma[d[n]]; r.push(n, +(((a.getY(k) - (rel ? 0 : pos.getY(k))) * S) * 1000).toFixed(1), +(((a.getZ(k) - (rel ? 0 : pos.getZ(k))) * S) * 1000).toFixed(1)); }
      w.push(r); } });
  return w; } });
// diagnostyka: poziom szczegółu twarzy, gęstość kart włosów i otwarcie ust osoby i
Object.assign(window, { stanTwarzy: (i: number) => { const p = postac(i); const k = p.g.getObjectByName("wlosyKarty") as THREE.Mesh | undefined;
  let usta: unknown = null; p.g.traverse((x) => { const u = ((x as THREE.Mesh).material as THREE.Material | undefined)?.userData?.twarz as Record<string, { value: THREE.Vector4 }> | undefined; if (u?.uZUsta && usta == null) usta = u.uZUsta.value.toArray(); });
  return { lod: p.twarzM?.zywa?.lod, karty: k ? (k.geometry.getAttribute("position").count) : null, usta }; } });
