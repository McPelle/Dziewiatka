// Awatary — fryzury z kart włosów na modelach postaci w scenie 3D (ten sam generator co portret, LOD sceny) + pomiar czasu klatki.
import * as THREE from "three";
import { ladujModele, klatkaRig } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj, type Postac } from "../../../src/ui/three/zawodnik3d";
import { budowaOsoby } from "../../../src/engine/budowa";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import { parametryTwarzy } from "../../../src/ui/three/twarzParametry";
import { STYLE_KART } from "../../../src/ui/three/wlosy/karty";

const CHCE: [string, RolaOsoby, "M" | "K", string][] = [["undercut", "zawodnik", "M", "Polska"], ["boki", "zawodnik", "M", "Polska"], ["przedzialek", "trener", "M", "Polska"], ["afro", "zawodnik", "M", "Nigeria"],
  ["dlugie", "dziennikarz", "K", "Polska"], ["kucyk", "sedzia", "K", "Polska"], ["warkocz", "kibic", "K", "Polska"], ["bob", "prezes", "K", "Polska"], ["kok", "dziennikarz", "K", "Polska"], ["krecone", "kibic", "K", "Brazylia"]];
function znajdz(styl: string, rola: RolaOsoby, plec: "M" | "K", kraj: string) {
  for (let i = 0; i < 4000; i++) { const dna = dnaOsoby(rola, `scena-${styl}-${i}`); const wiek = 20 + (i % 30);
    const o = { dna, seed: plec === "K" ? "Anna Scenowa" : "Jan Scenowy", wiek, kraj, rola, plec };
    if (parametryTwarzy(o).fryzura3d === styl) return o; }
  return null;
}
export async function start() {
  await ladujModele(); await new Promise((r) => setTimeout(r, 300));
  const W = 1500, H = 560;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.style.cssText = "margin:0;background:#0b1220;font:12px system-ui;color:#dfe8f2"; document.body.appendChild(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x8fa3b8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.5)); const sl = new THREE.DirectionalLight(0xffffff, 1.7); sl.position.set(-3, 6, 8); scena.add(sl);
  const odst = 0.42, x0 = -((CHCE.length - 1) * odst) / 2; const opisy: string[] = []; const post: Postac[] = [];
  CHCE.forEach(([styl, rola, plec, kraj], i) => {
    const o = znajdz(styl, rola, plec, kraj); if (!o) { opisy.push(`(brak: ${styl})`); return; }
    const budowa = budowaOsoby({ id: "scena" + i, dna: o.dna }, rola === "zawodnik" ? "zawodnik" : "trener", { wiek: o.wiek });
    const p = stworzPostac({ budowa, dna: o.dna, rola, osoba: "scena" + i, koszulka: "#3d5a8a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 5, model: true, cywil: rola !== "zawodnik",
      twarzOs: o } as Parameters<typeof stworzPostac>[0]);
    p.g.position.set(x0 + i * odst, 0, 0); p.g.rotation.y = i % 2 ? 0.5 : -0.5; scena.add(p.g); post.push(p);
    opisy.push(`${STYLE_KART[styl as keyof typeof STYLE_KART]}<br>${rola}, ${o.wiek} l.`);
  });
  const cam = new THREE.PerspectiveCamera(2.3, W / H, 1, 200); cam.position.set(0, 1.62, 40); cam.lookAt(0, 1.52, 0);
  for (let k = 0; k < 30; k++) { for (const p of post) { animuj(p, 0, 1 / 30); if (p.rig) klatkaRig(p.rig); } renderer.render(scena, cam); await new Promise((r) => setTimeout(r, 20)); }
  const div = document.createElement("div"); div.style.cssText = `display:grid;grid-template-columns:repeat(${CHCE.length},1fr);width:${W}px;text-align:center`;
  div.innerHTML = opisy.map((e) => `<div>${e}</div>`).join(""); document.body.appendChild(div);
  // pomiar: 22 postaci z kartami (długie/kucyk/undercut…) — czas klatki i liczba trójkątów
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2)); const ps: Postac[] = [];
  for (let i = 0; i < 22; i++) { const [styl, rola, plec, kraj] = CHCE[i % CHCE.length]; const o = znajdz(styl, rola, plec, kraj)!;
    const p = stworzPostac({ dna: o.dna, rola, osoba: "pomiar-" + i, koszulka: "#333", spodenki: "#222", getry: "#222", nr: 0, seed: i, model: true, cywil: true, twarzOs: o } as Parameters<typeof stworzPostac>[0]);
    p.g.position.set((i % 11) * 0.7 - 3.5, 0, Math.floor(i / 11) * -2); sc.add(p.g); ps.push(p); }
  const cam2 = new THREE.PerspectiveCamera(30, W / H, 1, 200); cam2.position.set(0, 3, 14); cam2.lookAt(0, 1, 0);
  for (let k = 0; k < 10; k++) { for (const p of ps) { animuj(p, 1.2, 1 / 30); if (p.rig) klatkaRig(p.rig); } renderer.render(sc, cam2); }
  renderer.info.reset(); renderer.render(sc, cam2); const tris = renderer.info.render.triangles;
  let tk = 0; sc.traverse((o) => { if (o.name === "wlosyKarty") tk += ((o as THREE.Mesh).geometry.index?.count ?? 0) / 3; });
  const t = performance.now(); for (let k = 0; k < 30; k++) { for (const p of ps) { animuj(p, 1.2, 1 / 30); if (p.rig) klatkaRig(p.rig); } renderer.render(sc, cam2); }
  renderer.getContext().finish(); const ms = (performance.now() - t) / 30;
  (window as unknown as { wynik: unknown }).wynik = { trojkatyKlatki: tris, trojkatyKart: tk, msKlatki: +ms.toFixed(1) };
  renderer.render(scena, cam);
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
