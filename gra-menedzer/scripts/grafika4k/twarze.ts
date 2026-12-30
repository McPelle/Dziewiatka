// Arkusz twarzy (grafika 4K): różne osoby z DNA obok siebie, w tym samym świetle i z tych samych ujęć — ten sam model i materiały co w grze. Uruchamia arkusz3d.mjs.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { stworzPostac } from "../../src/ui/three/zawodnik3d";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";

const par = new URLSearchParams(location.search), W = +(par.get("w") ?? 300), H = +(par.get("h") ?? 360), ILE = +(par.get("ile") ?? 8), OD = +(par.get("od") ?? 0), ROLA = par.get("rola") ?? "zawodnik";
const KRAJE = (par.get("kraje") ?? "Polska,Polska,Polska,Brazylia,Polska,Nigeria,Hiszpania,Polska").split(",");
const UJ: Record<string, number> = { przod: 0, skos: 0.62, bok: 1.5, tyl: 3.0 };
async function start() {
  document.body.style.cssText = "margin:0;background:#20242b;color:#e8edf4;font:600 13px system-ui"; if (!(await ladujModelPilkarza())) throw new Error("model postaci się nie wczytał");
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(+(par.get("dpr") ?? 1)); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = +(par.get("eks") ?? 0.9); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x59616c); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.42;
  const kl = new THREE.DirectionalLight(0xfff4e6, 2.3); kl.position.set(1.3, 3.0, 2.2); kl.target.position.set(0, 1.6, 0); kl.castShadow = true; kl.shadow.mapSize.set(2048, 2048); Object.assign(kl.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 0.5, far: 6 }); kl.shadow.bias = -0.0004; kl.shadow.normalBias = 0.004; sc.add(kl, kl.target); const wy = new THREE.DirectionalLight(0xdde8ff, 0.55); wy.position.set(-2, 1.7, 1.6); sc.add(wy);
  const kam = new THREE.PerspectiveCamera(14, W / H, 0.05, 20), uj = (par.get("uj") ?? "przod,skos").split(","), opis: string[] = [], tab = document.createElement("div"); tab.style.cssText = `display:grid;grid-template-columns:repeat(${+(par.get("kol") ?? 4)},max-content);gap:6px;padding:6px`; document.body.appendChild(tab);
  for (let i = OD; i < OD + ILE; i++) { const dna = Math.imul(i + 1, 2654435761) >>> 0, wiek = ROLA === "zawodnik" ? 18 + ((i * 7) % 18) : 26 + ((i * 11) % 40), kraj = KRAJE[i % KRAJE.length], os = { dna, seed: `osoba ${i}`, wiek, kraj, rola: ROLA, ...(par.get("plec") ? { plec: par.get("plec") } : {}) }; if (par.get("plec")) os.wiek = 18 + ((i * 13) % 50); const fr = parametryTwarzy(os as never).fryzura3d;
    const p = stworzPostac({ model: true, rola: ROLA, seed: i + 1, dna, koszulka: ["#c8102e", "#1f5bc4", "#0d7a4b", "#f0f0f0"][i % 4], spodenki: "#ffffff", getry: "#ffffff", skora: 1, twarzOs: os } as never)!; sc.add(p.g); p.g.updateMatrixWorld(true);
    const gl = p.g.getObjectByName("head") ?? p.g.getObjectByName("Head"), c = new THREE.Vector3(); if (gl) gl.getWorldPosition(c); else c.set(0, 1.72, 0); c.y += 0.035; c.z += 0.03;
    for (let k = 0; k < 5; k++) { kam.position.set(c.x, c.y, c.z + 1.6); kam.lookAt(c); r.render(sc, kam); await new Promise((ok) => setTimeout(ok, k === 0 && i === OD ? 2500 : 260)); }
    const kom = document.createElement("div"); kom.style.cssText = "background:#2b3038;padding:4px"; kom.innerHTML = `<div style="padding:2px 4px">${i + 1}. ${kraj}, ${os.wiek} lat, ${fr ?? "malowana"}</div>`; const rz = document.createElement("div"); rz.style.display = "flex"; kom.appendChild(rz); tab.appendChild(kom);
    for (const u of uj) { const a = UJ[u] ?? 0, d = +(par.get("odl") ?? 1.38); kam.position.set(c.x + Math.sin(a) * d, c.y + 0.02, c.z - 0.05 + Math.cos(a) * d); kam.lookAt(c.x, c.y, c.z - 0.05); r.render(sc, kam); const im = new Image(); im.src = r.domElement.toDataURL("image/png"); im.width = W; await im.decode(); rz.appendChild(im); }
    sc.remove(p.g); opis.push(`${i + 1}: ${kraj} ${wiek}`); }
  (window as unknown as { opis3d: string[] }).opis3d = opis; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.title = "BŁĄD " + e; console.error("start", e); });
