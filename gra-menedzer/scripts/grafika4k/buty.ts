// Arkusz butów (grafika 4K): pary z prawdziwego generatora korków — cztery rodziny (korki ze skarpetą, korki niskie, halowe ze skarpetą, halowe niskie) po trzy
// modele, każdy z boku i od spodu; ten sam model i materiały co w grze (pilkarzModel → korki3d → korki4k). Uruchamia arkusz3d.mjs.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { stworzPostac } from "../../src/ui/three/zawodnik3d";
import { butyZawodnika, wzorButa3d } from "../../src/engine/generatorKorkow";

const par = new URLSearchParams(location.search), W = +(par.get("w") ?? 460), H = +(par.get("h") ?? 230);
/** [kategoria, krój, podeszwa] — reszta (marka, kolory, znak, materiał) z pierwszej osoby, której generator dał taką parę */
const RODZINY: [string, [string, string, string][]][] = [
  ["Korki ze skarpetą", [["szybkosc", "skarpeta", "FG"], ["kontrola", "skarpeta", "AG"], ["sila", "skarpeta", "SG"]]],
  ["Korki niskie", [["klasyka", "niski", "FG"], ["szybkosc", "boczneSznurowanie", "MG"], ["sila", "niski", "SG"]]],
  ["Halowe ze skarpetą", [["kontrola", "skarpeta", "IC"], ["szybkosc", "skarpeta", "IC"], ["sila", "skarpeta", "IC"]]],
  ["Halowe niskie", [["klasyka", "niski", "IC"], ["komfort", "niski", "IC"], ["kontrola", "bezSznurowek", "IC"]]],
];
const DOD: [string, [string, string, string][]] = ["Pozostałe", [["szybkosc", "niski", "TF"], ["klasyka", "boczneSznurowanie", "FG"], ["szybkosc", "bezSznurowek", "FG"], ["komfort", "boczneSznurowanie", "AG"], ["kontrola", "niski", "MG"], ["budzet", "niski", "TF"]]];
const UJ: Record<string, [number, number, number, number, number]> = { bok: [90, 4, 0.068, 0.36, 1], spod: [90, -84, 0.0, 0.36, 1], wew: [-90, 6, 0.068, 0.36, 1], przod34: [38, 22, 0.05, 0.36, 1], tyl34: [148, 14, 0.06, 0.34, 1], gora: [90, 80, 0.05, 0.40, 1] }; // kąt, pochylenie, wysokość celu, szerokość kadru (m)

async function start() {
  document.body.style.cssText = "margin:0;background:#20242b;color:#e8edf4;font:600 13px system-ui"; const wcz = await ladujModelPilkarza(); if (!wcz) throw new Error("model postaci się nie wczytał");
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(+(par.get("dpr") ?? 1)); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.localClippingEnabled = true; r.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)]; r.shadowMap.enabled = true;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x5b626d); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; sc.environmentIntensity = 0.55;
  const kl = new THREE.DirectionalLight(0xffffff, 2.4); kl.position.set(1.6, 2.2, 1.0); sc.add(kl); const od = new THREE.DirectionalLight(0xdfe8ff, 0.9); od.position.set(0.6, -1.6, 0.8); sc.add(od); const ty = new THREE.DirectionalLight(0xffffff, 0.7); ty.position.set(-1.5, 1.2, -1.2); sc.add(ty);
  const kam = new THREE.PerspectiveCamera(12, W / H, 0.05, 20), uj = (par.get("uj") ?? "bok,spod").split(","), rodz = par.get("dod") ? [DOD] : RODZINY, tylko = par.get("r") ? par.get("r")!.split(",").map(Number) : null;
  const znajdz = (kat: string, kroj: string) => { for (let i = +(par.get("od") ?? 0); i < 60000; i++) { const b = butyZawodnika({ id: `z${i}`, dna: (i * 2654435761) >>> 0, wiek: 24, poziom: 1 + (i % 4), umiej: 78 } as never, { sezon: 2025 } as never); if (b.kategoria === kat && b.kroj === kroj && b.kolorystyka.wzor !== undefined) { const w = wzorButa3d(b); if (w.zuzycie < 0.35) return { b, w }; } } return null; };
  const tab = document.createElement("div"); tab.style.cssText = `display:grid;grid-template-columns:repeat(${rodz[0][1].length > 3 ? 3 : 3},max-content);gap:6px;padding:6px`; document.body.appendChild(tab); const opis: string[] = [];
  for (const [ri, [nazwa, pary]] of rodz.entries()) { if (tylko && !tylko.includes(ri)) continue; for (const [pi, [kat, kroj, pod]] of pary.entries()) { const q = znajdz(kat, kroj); if (!q) { opis.push(`BRAK ${kat}/${kroj}`); continue; } const { b, w } = q;
    const p = stworzPostac({ model: true, rola: "zawodnik", seed: 1, dna: 12345, koszulka: "#c8102e", spodenki: "#ffffff", getry: "#e8e8ea", skora: 1, buty: b.kolorystyka.baza, butyAkcent: b.kolorystyka.akcent, korki: pod, butyWzor: w } as never)!; sc.add(p.g); p.g.updateMatrixWorld(true);
    p.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const cz = m.userData.czesc as string; if (!/^(Buty|Sznurowki|KolnierzButa|Korki)$/.test(cz) && !(par.get("getr") && /^(Skarpety|Getry)$/.test(cz))) m.visible = false; m.frustumCulled = false; } else if ((o as THREE.Sprite).isSprite) o.visible = false; });
    for (let k = 0; k < 3; k++) { r.render(sc, kam); await new Promise((ok) => setTimeout(ok, k ? 350 : 900)); }
    const bb = new THREE.Box3(), v = new THREE.Vector3(); p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.czesc !== "Buty") return; const P = m.geometry.getAttribute("position"); for (let i = 0; i < P.count; i += 3) if (P.getX(i) > 0) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); bb.expandByPoint(v); } }); const sr = bb.getCenter(new THREE.Vector3()); sr.y = bb.min.y - 0.006;
    const kom = document.createElement("div"); kom.style.cssText = "background:#2b3038;padding:4px"; kom.innerHTML = `<div style="padding:2px 4px">${nazwa} · ${({ szybkosc: "szybkość", sila: "siła", budzet: "budżet", dziecieca: "dziecięca" } as Record<string, string>)[kat] ?? kat} · ${kroj === "bezSznurowek" ? "bez sznurówek" : kroj === "boczneSznurowanie" ? "sznurowanie z boku" : kroj} · ${pod} · ${b.material === "skoraKangura" ? "skóra kangurza" : b.material === "skora" ? "skóra" : b.material}</div>`; tab.appendChild(kom);
    for (const u of uj) { const [kat0, po, y, sz] = UJ[u] ?? UJ.bok, a = (kat0 * Math.PI) / 180, e = (po * Math.PI) / 180, d = sz / (2 * Math.tan((12 * Math.PI) / 360) * (W / H)), c = new THREE.Vector3(sr.x, y + sr.y, sr.z); kam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); kam.up.set(0, 1, 0); kam.lookAt(c); kam.updateProjectionMatrix(); r.render(sc, kam);
      const im = new Image(); im.src = r.domElement.toDataURL("image/png"); im.width = W; im.style.display = "block"; await im.decode(); kom.appendChild(im); }
    sc.remove(p.g); opis.push(`${kat}/${kroj}/${pod}: ${b.model}, ${b.material}`); void pi; } }
  (window as unknown as { opis3d: string[] }).opis3d = opis; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.title = "BŁĄD " + e; console.error("start", e); });
