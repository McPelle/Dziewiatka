// Podgląd korków 3D (bundlowany esbuildem przez scripts/korki3d/zrzuty.mjs): ten sam model i kod co gra (pilkarzModel → korki3d).
// Wiersze: zawodnik FG / SG / AG / TF, bramkarz, trener (buty bez kołków). Kolumny: sylwetka, stopy z boku, stopy od przodu,
// podeszwa od spodu. Na dole: miniatury kompletu 3D (stroj3d) — pole i bramkarz.
import * as THREE from "three";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { animuj, stworzPostac, type Postac } from "../../src/ui/three/zawodnik3d";
import { stroj3d } from "../../src/ui/three/stroj3d";
import type { RodzajKorkow } from "../../src/ui/three/korki3d";

type Wiersz = { opis: string; rola: "zawodnik" | "bramkarz" | "trener"; buty?: string; akcent?: string; korki?: RodzajKorkow | null; kosz: string; getry: string; skarpety?: string };
const WIERSZE: Wiersz[] = [
  { opis: "zawodnik — FG, neon", rola: "zawodnik", buty: "#d4ff1e", akcent: "#111111", korki: "FG", kosz: "#c8102e", getry: "#c8102e" },
  { opis: "zawodnik — SG (wkręty), czarne", rola: "zawodnik", buty: "#111111", akcent: "#f4f4f4", korki: "SG", kosz: "#1e4fa0", getry: "#f4f4f4" },
  { opis: "zawodnik — AG, niebieskie", rola: "zawodnik", buty: "#1e88e5", akcent: "#f4f4f4", korki: "AG", kosz: "#f4f4f4", getry: "#111111", skarpety: "#f4f4f4" },
  { opis: "zawodnik — TF (turfy), białe", rola: "zawodnik", buty: "#f4f4f4", akcent: "#111111", korki: "TF", kosz: "#2e7d32", getry: "#2e7d32" },
  { opis: "bramkarz — domyślne (z DNA)", rola: "bramkarz", kosz: "#ffb300", getry: "#ffb300" },
  { opis: "trener — buty bez kołków", rola: "trener", buty: "#1d2638", kosz: "#1d2536", getry: "#1d2536" },
];
const W = 220, H = 260;

export async function start() {
  document.body.style.cssText = "margin:0;background:#1b2330;font:12px system-ui;color:#cfd8e3";
  await ladujModelPilkarza();
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x56606e);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x3a4048, 1.2)); const sl = new THREE.DirectionalLight(0xffffff, 2.2); sl.position.set(1.5, 3, 2.5); scena.add(sl);
  const ziemia = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 1 })); ziemia.rotation.x = -Math.PI / 2; scena.add(ziemia);
  const kam = new THREE.PerspectiveCamera(30, W / H, 0.01, 20);
  const tab = document.createElement("div"); tab.style.cssText = "display:grid;grid-template-columns:repeat(4," + W + "px) 1fr;gap:4px;padding:6px"; document.body.appendChild(tab);
  const kadr = (pos: [number, number, number], cel: [number, number, number], fov: number, zie = true) => {
    kam.fov = fov; kam.position.set(...pos); kam.lookAt(...cel); kam.updateProjectionMatrix(); ziemia.visible = zie; r.render(scena, kam);
    const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d")!.drawImage(r.domElement, 0, 0); tab.appendChild(c);
  };
  for (const w of WIERSZE) {
    const mk = (): Postac => stworzPostac({ model: true, rola: w.rola, osoba: "korki:" + w.opis, seed: 7, koszulka: w.kosz, dodatek: "#ffffff", spodenki: "#ffffff", getry: w.getry, nr: 9,
      ...(w.buty ? { buty: w.buty } : {}), ...(w.akcent ? { butyAkcent: w.akcent } : {}), ...(w.korki !== undefined ? { korki: w.korki } : {}), ...(w.skarpety ? { skarpety: w.skarpety } : {}), dlugiRekaw: w.rola === "bramkarz" } as Parameters<typeof stworzPostac>[0]);
    const p = mk(); scena.add(p.g); animuj(p, 0, 0.016); p.g.updateMatrixWorld(true);
    kadr([1.4, 1.0, 3.2], [0, 0.9, 0], 38);
    kadr([0.9, 0.12, 0.25], [0.12, 0.07, 0.05], 22);
    kadr([0.15, 0.25, 0.75], [0.0, 0.06, 0.05], 26);
    kadr([0.55, -0.35, 0.35], [0.11, 0.0, 0.06], 30, false); // od spodu: podeszwa i kołki
    scena.remove(p.g);
    const o = document.createElement("div"); o.textContent = w.opis; o.style.cssText = "align-self:center"; tab.appendChild(o);
  }
  const min = document.createElement("div"); min.style.cssText = "display:flex;gap:12px;padding:8px;align-items:flex-end"; document.body.appendChild(min);
  for (const br of [false, true]) {
    try { const url = await stroj3d({ baza: br ? "#ffb300" : "#c8102e", dodatek: "#111111", wzor: "jednolity", spodenki: "#111111", getry: br ? "#ffb300" : "#c8102e", bramkarz: br, piksele: 360 });
      const im = document.createElement("img"); im.src = url ?? ""; im.style.cssText = "width:180px;background:#2a3442"; min.appendChild(im); await new Promise((ok) => (im.onload = im.onerror = ok)); }
    catch (e) { const d = document.createElement("div"); d.textContent = "stroj3d: " + String(e); min.appendChild(d); }
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.body.append("BŁĄD: " + String(e?.stack ?? e)); (window as unknown as { gotowe: boolean }).gotowe = true; });
