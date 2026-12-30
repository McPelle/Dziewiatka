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
const UJ: Record<string, [number, number, number, number, number]> = { bok: [90, 4, 0.068, 0.36, 1], spod: [90, -89.9, 0.0, 0.36, 1], wew: [-90, 6, 0.068, 0.36, 1], przod34: [38, 22, 0.05, 0.36, 1], tyl34: [148, 14, 0.06, 0.34, 1], gora: [90, 80, 0.05, 0.40, 1], jezyk: [55, 30, 0.10, 0.17, 1] }; // kąt, pochylenie, wysokość celu, szerokość kadru (m)

async function start() {
  document.body.style.cssText = "margin:0;background:#20242b;color:#e8edf4;font:600 13px system-ui"; const wcz = await ladujModelPilkarza(); if (!wcz) throw new Error("model postaci się nie wczytał");
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(+(par.get("dpr") ?? 1)); r.setSize(W, H); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.localClippingEnabled = true; r.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)]; r.shadowMap.enabled = true;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x5b626d); sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.03).texture; sc.environmentIntensity = 0.55;
  const kl = new THREE.DirectionalLight(0xffffff, 2.4); kl.position.set(1.6, 2.2, 1.0); sc.add(kl); const od = new THREE.DirectionalLight(0xdfe8ff, 0.9); od.position.set(0.6, -1.6, 0.8); sc.add(od); const ty = new THREE.DirectionalLight(0xffffff, 0.7); ty.position.set(-1.5, 1.2, -1.2); sc.add(ty);
  const kam = new THREE.PerspectiveCamera(12, W / H, 0.05, 20), uj = (par.get("uj") ?? "bok,spod").split(","), rodz = par.get("dod") ? [DOD] : RODZINY, tylko = par.get("r") ? par.get("r")!.split(",").map(Number) : null;
  const znajdz = (kat: string, kroj: string) => { for (let i = +(par.get("od") ?? 0); i < 60000; i++) { const b = butyZawodnika({ id: `z${i}`, dna: (i * 2654435761) >>> 0, wiek: 24, poziom: 1 + (i % 4), umiej: 78 } as never, { sezon: 2025 } as never); if (b.kategoria === kat && b.kroj === kroj && b.kolorystyka.wzor !== undefined) { const w = wzorButa3d(b); if (w.zuzycie < 0.35) return { b, w }; } } return null; };
  interface Para { tytul: string; opis: string; buty: string; butyAkcent: string; korki: string; butyWzor: unknown } const zMeczu = par.get("pary") ? ((await (await fetch("pary.json")).json()) as Record<string, Para[]>)[par.get("ktore") ?? "korki"].slice(+(par.get("od") ?? 0), +(par.get("od") ?? 0) + +(par.get("ile") ?? 12)) : null;
  const tab = document.createElement("div"); tab.style.cssText = `display:grid;grid-template-columns:repeat(${zMeczu ? +(par.get("kol") ?? 4) : 3},max-content);gap:6px;padding:6px`; document.body.appendChild(tab); const opis: string[] = [];
  const zadania: { para: Para; naglowek: string }[] = zMeczu ? zMeczu.map((p) => ({ para: p, naglowek: `${p.tytul}<br><span style="font-weight:400;opacity:.75">${p.opis}</span>` })) : rodz.flatMap(([nazwa, pary], ri) => (tylko && !tylko.includes(ri) ? [] : pary.flatMap(([kat, kroj, pod]) => { const q = znajdz(kat, kroj); if (!q) { opis.push(`BRAK ${kat}/${kroj}`); return []; } const { b, w } = q;
    return [{ para: { tytul: `${kat}/${kroj}/${pod}: ${b.model}`, opis: b.material, buty: b.kolorystyka.baza, butyAkcent: b.kolorystyka.akcent, korki: pod, butyWzor: w }, naglowek: `${nazwa} · ${({ szybkosc: "szybkość", sila: "siła", budzet: "budżet", dziecieca: "dziecięca" } as Record<string, string>)[kat] ?? kat} · ${kroj === "bezSznurowek" ? "bez sznurówek" : kroj === "boczneSznurowanie" ? "sznurowanie z boku" : kroj} · ${pod} · ${b.material}` }]; })));
  for (const { para: pr, naglowek } of zadania) {
    const tP = performance.now(); const p = stworzPostac({ model: true, rola: "zawodnik", seed: 1, dna: 12345, koszulka: "#c8102e", spodenki: "#ffffff", getry: "#e8e8ea", skora: 1, buty: pr.buty, butyAkcent: pr.butyAkcent, korki: pr.korki, butyWzor: pr.butyWzor } as never)!; const ms = performance.now() - tP; sc.add(p.g); p.g.updateMatrixWorld(true);
    p.g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const cz = m.userData.czesc as string; if (!/^(Buty|Sznurowki|KolnierzButa|Korki)$/.test(cz) && !(par.get("getr") && /^(Skarpety|Getry)$/.test(cz))) m.visible = false; m.frustumCulled = false; } else if ((o as THREE.Sprite).isSprite) o.visible = false; });
    for (let k = 0; k < 3; k++) { r.render(sc, kam); await new Promise((ok) => setTimeout(ok, k ? 350 : 900)); }
    const bb = new THREE.Box3(), v = new THREE.Vector3(); p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || m.userData.czesc !== "Buty") return; const P = m.geometry.getAttribute("position"); for (let i = 0; i < P.count; i += 3) if (P.getX(i) > 0) { m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld); bb.expandByPoint(v); } }); const sr = bb.getCenter(new THREE.Vector3()); sr.y = bb.min.y - 0.006;
    const kom = document.createElement("div"); kom.style.cssText = "background:#2b3038;padding:4px"; kom.innerHTML = `<div style="padding:2px 4px;width:${W - 8}px;font-size:${par.get("pismo") ?? 13}px">${naglowek}</div>`; tab.appendChild(kom);
    for (const u of uj) { const [kat0, po, y, sz] = UJ[u] ?? UJ.bok, a = (kat0 * Math.PI) / 180, e = (po * Math.PI) / 180, d = sz / (2 * Math.tan((12 * Math.PI) / 360) * (W / H)), c = new THREE.Vector3(sr.x, y + sr.y, sr.z); kam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d); kam.up.set(0, 1, 0); kam.lookAt(c); kam.updateProjectionMatrix(); r.render(sc, kam);
      const im = new Image(); im.src = r.domElement.toDataURL("image/png"); im.width = W; im.style.display = "block"; await im.decode(); kom.appendChild(im); }
    if (par.get("morfy")) p.g.traverse((o) => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !/^(Buty|Korki|Sznurowki|KolnierzButa)$/.test(m.userData.czesc)) return; const mp = m.geometry.morphAttributes.position ?? [], nz = mp.map((a, i) => { let x = 0; for (let k = 0; k < a.count * 3; k++) x = Math.max(x, Math.abs(a.array[k])); return [i, x] as [number, number]; }).filter((e) => e[1] > 1e-6), nazwy = Object.entries(m.morphTargetDictionary ?? {}); opis.push(`${m.userData.czesc}: wierzchołków ${m.geometry.getAttribute("position").count}, trójkątów ${(m.geometry.index?.count ?? 0) / 3}, morfów ${mp.length}, działa ${nz.length}: ${nz.slice(0, 12).map(([i, x]) => `${nazwy.find((e) => e[1] === i)?.[0] ?? i} ${(x * 1000).toFixed(1)} mm`).join(", ")}`); });
    sc.remove(p.g); opis.push(`${pr.tytul}, ${pr.opis}${par.get("czas") ? ` [${ms.toFixed(0)} ms]` : ""}`); }
  (window as unknown as { opis3d: string[] }).opis3d = opis; (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start().catch((e) => { document.title = "BŁĄD " + e; console.error("start", e); });
