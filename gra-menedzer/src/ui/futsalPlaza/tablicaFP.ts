// Tablica wyników hali / areny (wyświetlacz LED): skróty drużyn, wynik, czas gry — przerysowywana tylko przy zmianie (jak tablica stadionu,
// Stadion3D.tablica). Futsal: zegar 20:00 w dół (czas efektywny — Przepis 7 futsalu); plaża: 12:00 tercji (Przepis 7 beach soccera).
import * as THREE from "three";

export function teksturaTablicy(zegar: string): { tex: THREE.CanvasTexture | null; rysuj: (dom: string, gosc: string, gd: number, gg: number, czas: string, okres?: number) => void } {
  if (typeof document === "undefined") return { tex: null, rysuj: () => undefined };
  const c = document.createElement("canvas"); c.width = 1024; c.height = 384; const x = c.getContext("2d")!; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const rysuj = (dom: string, gosc: string, gd: number, gg: number, czas: string, okres = 1) => {
    x.fillStyle = "#07090c"; x.fillRect(0, 0, 1024, 384); x.textAlign = "center";
    x.fillStyle = "#ffb000"; x.font = "bold 150px monospace"; x.fillText(czas, 512, 160);
    x.fillStyle = "#e8eaf0"; x.font = "bold 64px monospace"; x.fillText(dom.slice(0, 3).toUpperCase(), 170, 250); x.fillText(gosc.slice(0, 3).toUpperCase(), 854, 250);
    x.fillStyle = "#ff3b30"; x.font = "bold 120px monospace"; x.fillText(String(gd), 170, 360); x.fillText(String(gg), 854, 360);
    x.fillStyle = "#9fe870"; x.font = "bold 60px monospace"; x.fillText(String(okres), 512, 330); tex.needsUpdate = true; };
  rysuj("DOM", "GOS", 0, 0, zegar); return { tex, rysuj };
}
