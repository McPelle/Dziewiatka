// Szyldy sklepów, remiz i hurtowni: wspólny atlas na płótnie (napis + podpis, kolory tablicy), jedna siatka na wszystkie szyldy.
// Wieczorem i nocą lekko podświetlone (emisja z tej samej tekstury).
import * as THREE from "three";
import type { SzyldNaScianie } from "./budynki3d";
import { naSrednim } from "../sredniPamiec";
import { skompresuj } from "../../jakosc4k/kompresjaNaKarcie";

const KOM_W = 512, KOM_H = 112, KOL = 2, WIER = 9;

export function siatkaSzyldow(lista: SzyldNaScianie[], ciemno: number): THREE.Mesh | null {
  if (!lista.length || typeof document === "undefined") return null;
  const n = Math.min(lista.length, KOL * WIER);
  const cv = document.createElement("canvas"); cv.width = KOM_W * KOL; cv.height = KOM_H * WIER; const g = cv.getContext("2d")!;
  for (let i = 0; i < n; i++) {
    const s = lista[i].s, x0 = (i % KOL) * KOM_W, y0 = Math.floor(i / KOL) * KOM_H;
    g.fillStyle = s.tlo; g.fillRect(x0, y0, KOM_W, KOM_H);
    g.strokeStyle = s.kolor; g.lineWidth = 5; g.strokeRect(x0 + 6, y0 + 6, KOM_W - 12, KOM_H - 12);
    g.fillStyle = s.kolor; g.textAlign = "center"; g.textBaseline = "middle";
    const glowny = s.tekst, pod = s.pod;
    let fs = pod ? 46 : 60; g.font = `bold ${fs}px Arial, Helvetica, sans-serif`;
    while (g.measureText(glowny).width > KOM_W - 40 && fs > 18) { fs -= 2; g.font = `bold ${fs}px Arial, Helvetica, sans-serif`; }
    g.fillText(glowny, x0 + KOM_W / 2, y0 + (pod ? 42 : KOM_H / 2 + 2));
    if (pod) { let f2 = 30; g.font = `italic bold ${f2}px Georgia, serif`; while (g.measureText(pod).width > KOM_W - 50 && f2 > 14) { f2 -= 2; g.font = `italic bold ${f2}px Georgia, serif`; } g.fillText(pod, x0 + KOM_W / 2, y0 + 86); }
    if (s.rodzaj === "apteka") { g.fillStyle = "#1f9a3a"; g.fillRect(x0 + 24, y0 + 36, 40, 14); g.fillRect(x0 + 37, y0 + 23, 14, 40); }
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; if (naSrednim()) void skompresuj(tex); /* „Średni”: 1,3 zamiast 5,2 MB na karcie */
  const pos: number[] = [], uv: number[] = [], nor: number[] = [];
  for (let i = 0; i < n; i++) {
    const { a, b, y0, y1, nx, nz } = lista[i], u0 = (i % KOL) / KOL, u1 = u0 + 1 / KOL, v1 = 1 - Math.floor(i / KOL) / WIER, v0 = v1 - 1 / WIER;
    const A = [a[0], y0, a[1]], B = [b[0], y0, b[1]], C = [b[0], y1, b[1]], D = [a[0], y1, a[1]];
    pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(u1, v0, u0, v0, u0, v1, u1, v0, u0, v1, u1, v1); // patrząc z zewnątrz punkt a jest po prawej
    for (let k = 0; k < 6; k++) nor.push(nx, 0, nz);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.12 + ciemno * 0.55, side: THREE.DoubleSide }));
  m.name = "szyldy"; return m;
}
