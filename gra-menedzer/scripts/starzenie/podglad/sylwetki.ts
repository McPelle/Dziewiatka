// Generator starzenia — podgląd ciała i chodu: ta sama osoba (DNA) w wieku 14…85 obok siebie, model cywila, bok (garb, głowa)
// albo chód 1,2 m/s (krótszy, wolniejszy krok, domieszka klipów „@zmeczony” ze studia ruchu). Pomiar czasu klatki:
// N postaci starszych vs N młodych (koszt starzenia ciała = zero na klatkę — parametry liczone raz przy tworzeniu).
import * as THREE from "three";
import { ladujModele, klatkaRig } from "../../../src/ui/three/pilkarzModel";
import { stworzPostac, animuj, type Postac } from "../../../src/ui/three/zawodnik3d";
import { budowaOsoby } from "../../../src/engine/budowa";
import { dnaOsoby } from "../../../src/engine/dna";
import { starzenieCiala, rolaWZyciu } from "../../../src/engine/generatorStarzenia";

const WIEKI = [14, 18, 25, 40, 55, 65, 75, 85];

export async function start() {
  const par = new URLSearchParams(location.search);
  const widok = par.get("widok") ?? "bok";
  await ladujModele(); await new Promise((r) => setTimeout(r, 300));
  const W = 1400, H = 700;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H); renderer.setPixelRatio(1); renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.style.cssText = "margin:0;background:#0b1220;font:12px system-ui;color:#dfe8f2"; document.body.appendChild(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x9fb3c8);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6)); const sl = new THREE.DirectionalLight(0xffffff, 1.6); sl.position.set(3, 6, 8); scena.add(sl);
  const pod = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshLambertMaterial({ color: 0x4f7a3e })); pod.rotation.x = -Math.PI / 2; scena.add(pod);
  const dna = dnaOsoby("trener", "sylwetki-starzenia-" + (par.get("os") ?? "1"));
  const odst = 0.75, x0 = -((WIEKI.length - 1) * odst) / 2;
  const post: Postac[] = [], et: string[] = [];
  WIEKI.forEach((wiek, i) => {
    const rola = rolaWZyciu(wiek, "trener");
    const budowa = budowaOsoby({ id: "sylwetki", dna }, rola === "junior" || rola === "zawodnik" ? "zawodnik" : "trener", { wiek });
    const p = stworzPostac({ budowa, dna, rola, osoba: "sylwetki", koszulka: "#3d5a8a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 5, model: true, cywil: true,
      twarzOs: { dna, seed: "Jan Sylwetka", wiek, rola } } as Parameters<typeof stworzPostac>[0]);
    p.g.position.set(x0 + i * odst, 0, 0); if (widok !== "przod") p.g.rotation.y = Math.PI / 2;
    scena.add(p.g); post.push(p);
    const a = starzenieCiala(dna, wiek, { rola });
    et.push(`${wiek} l. (${rola})<br>${budowa.wzrost} cm / ${budowa.waga} kg<br>garb +${a.garb.toFixed(2)} · tempo ×${a.tempo.toFixed(2)}<br>krok ×${a.krok.toFixed(2)} · ciężki ${a.ciezkosc.toFixed(2)}`);
  });
  const cam = new THREE.PerspectiveCamera(3.4, W / H, 1, 200); cam.position.set(0, 1.0, 62); cam.lookAt(0, 0.95, 0);
  const v = widok === "chod" ? 1.2 : 0;
  for (let k = 0; k < 45; k++) {
    for (const p of post) { if (v) p.g.position.x += v / 30 * 0; animuj(p, v, 1 / 30); if (p.rig) klatkaRig(p.rig); }
    renderer.render(scena, cam); await new Promise((r) => setTimeout(r, 25));
  }
  const div = document.createElement("div"); div.style.cssText = `display:grid;grid-template-columns:repeat(${WIEKI.length},1fr);width:${W}px;text-align:center`;
  div.innerHTML = et.map((e) => `<div>${e}</div>`).join(""); document.body.appendChild(div);
  // pomiar: 16 postaci w wieku 25 vs 24 w wieku 80, po 60 klatek (SwiftShader — liczy się różnica, nie wartość bezwzględna)
  const mierz = async (wiek: number) => {
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x445566, 2)); const ps: Postac[] = [];
    for (let i = 0; i < 16; i++) { const d = dnaOsoby("trener", "pomiar-" + i); const p = stworzPostac({ dna: d, rola: "trener", osoba: "pomiar-" + i, koszulka: "#333", spodenki: "#222", getry: "#222", nr: 0, seed: i, model: true, cywil: true, lekka: true, twarzOs: { dna: d, seed: "Jan P", wiek, rola: "trener" } } as Parameters<typeof stworzPostac>[0]); p.g.position.set((i % 8) - 4, 0, Math.floor(i / 8) * 2); sc.add(p.g); ps.push(p); }
    for (let k = 0; k < 10; k++) { for (const p of ps) { animuj(p, 1.2, 1 / 30); if (p.rig) klatkaRig(p.rig); } renderer.render(sc, cam); }
    const t = performance.now();
    for (let k = 0; k < 60; k++) { for (const p of ps) { animuj(p, 1.2, 1 / 30); if (p.rig) klatkaRig(p.rig); } renderer.render(sc, cam); }
    renderer.getContext().finish(); const ms = (performance.now() - t) / 60;
    sc.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); }); return ms;
  };
  const m25 = await mierz(25), m80 = await mierz(80), m25b = await mierz(25);
  const pm = document.createElement("div"); pm.style.cssText = "padding:6px"; pm.innerHTML = `Czas klatki (16 postaci, chód): 25 l. ${((m25 + m25b) / 2).toFixed(1)} ms, 80 l. ${m80.toFixed(1)} ms`;
  document.body.appendChild(pm);
  renderer.render(scena, cam);
  (window as unknown as { wynik: unknown }).wynik = { m25, m80, m25b };
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
