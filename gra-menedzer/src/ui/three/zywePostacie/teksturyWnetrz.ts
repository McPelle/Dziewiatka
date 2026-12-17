// P6: faktury wnętrz rozmów i konferencji (płótno 2D → tekstura, raz na scenę, bez plików): parkiet w jodełkę/deski, tynk
// z delikatnym ziarnem i cieniem przy podłodze, drewno z usłojeniem (biurko, rama, gablota), widok z okna na boisko (niebo,
// trybuna, murawa w pasy koszenia). Wszystko deterministyczne (ziarno), wielkości 256–512 px (tryb lekki: połowa).
import * as THREE from "three";

const los = (z: number) => () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 4294967296; };
function plotno(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); return g ? [c, g] : null;
}
function tekstura(c: HTMLCanvasElement, powt?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (powt) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(powt[0], powt[1]); }
  return t;
}
const hex = (n: number) => `#${(n >>> 0).toString(16).padStart(6, "0").slice(-6)}`;
function przyciemnij(kol: string, o: number): string {
  const n = parseInt(kol.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * (1 - o))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Parkiet z desek (różne odcienie, fugi, połysk lakieru). */
export function parkiet(lekka = false, baza = 0x8a6a4a, ziarno = 7): THREE.CanvasTexture | null {
  const S = lekka ? 256 : 512; const p = plotno(S, S); if (!p) return null; const [c, g] = p; const r = los(ziarno);
  const kol = hex(baza); const dl = S / 2, sz = S / 8;
  for (let y = 0; y < S; y += sz) {
    const prz = (y / sz) % 2 ? dl / 2 : 0;
    for (let x = -prz; x < S; x += dl) {
      g.fillStyle = przyciemnij(kol, (r() - 0.5) * 0.28); g.fillRect(x, y, dl, sz);
      g.strokeStyle = "rgba(40,22,10,0.18)"; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const yy = y + 3 + r() * (sz - 6); g.beginPath(); g.moveTo(x, yy); g.bezierCurveTo(x + dl * 0.3, yy + (r() - 0.5) * 4, x + dl * 0.7, yy + (r() - 0.5) * 4, x + dl, yy); g.stroke(); }
      g.fillStyle = "rgba(20,10,4,0.55)"; g.fillRect(x, y, 1.5, sz);
    }
    g.fillStyle = "rgba(20,10,4,0.55)"; g.fillRect(0, y, S, 1.5);
  }
  const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, "rgba(255,255,255,0.06)"); gr.addColorStop(1, "rgba(0,0,0,0.06)"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return tekstura(c, [3, 3]);
}

/** Tynk: kolor ściany z ziarnem, delikatne smugi i cień przy podłodze (listwa). */
export function tynk(kolor: number, lekka = false, ziarno = 3): THREE.CanvasTexture | null {
  const W = lekka ? 256 : 512, H = W / 2; const p = plotno(W, H); if (!p) return null; const [c, g] = p; const r = los(ziarno);
  g.fillStyle = hex(kolor); g.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H * 0.06; i++) { g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.045)" : "rgba(255,255,255,0.05)"; g.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5); }
  for (let i = 0; i < 6; i++) { const x = r() * W; const gr = g.createLinearGradient(x - 40, 0, x + 40, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(0,0,0,0.035)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - 40, 0, 80, H); }
  const cien = g.createLinearGradient(0, H * 0.82, 0, H); cien.addColorStop(0, "rgba(0,0,0,0)"); cien.addColorStop(1, "rgba(0,0,0,0.22)"); g.fillStyle = cien; g.fillRect(0, H * 0.82, W, H * 0.18);
  g.fillStyle = przyciemnij(hex(kolor), 0.45); g.fillRect(0, H - H * 0.035, W, H * 0.035); // listwa przypodłogowa
  return tekstura(c, [2, 1]);
}

/** Drewno z usłojeniem (biurko, rama, gablota). */
export function drewno(kolor = 0x5a3c22, lekka = false, ziarno = 11): THREE.CanvasTexture | null {
  const S = lekka ? 128 : 256; const p = plotno(S, S); if (!p) return null; const [c, g] = p; const r = los(ziarno);
  g.fillStyle = hex(kolor); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 46; i++) {
    const y = r() * S, a = 0.05 + r() * 0.12; g.strokeStyle = r() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,220,170,${a * 0.6})`; g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 3 + (r() - 0.5) * 1.5); g.stroke();
  }
  for (let i = 0; i < 3; i++) { const x = r() * S, y = r() * S; g.strokeStyle = "rgba(40,20,8,0.25)"; g.lineWidth = 1; for (let k = 1; k < 5; k++) { g.beginPath(); g.ellipse(x, y, k * 4, k * 1.6, 0, 0, 7); g.stroke(); } } // sęki
  return tekstura(c);
}

/** Widok z okna: niebo (pora dnia), dach trybuny z kibicami, murawa w pasy koszenia, linie boiska. */
export function widokZOkna(o: { noc?: boolean; kolorKlubu?: string; lekka?: boolean } = {}): THREE.CanvasTexture | null {
  const W = o.lekka ? 256 : 512, H = W * 0.6; const p = plotno(W, H); if (!p) return null; const [c, g] = p; const r = los(19);
  const nb = g.createLinearGradient(0, 0, 0, H * 0.45); nb.addColorStop(0, o.noc ? "#0b1830" : "#7fb6ea"); nb.addColorStop(1, o.noc ? "#24365a" : "#d7ecfb"); g.fillStyle = nb; g.fillRect(0, 0, W, H * 0.45);
  if (!o.noc) for (let i = 0; i < 5; i++) { g.fillStyle = "rgba(255,255,255,0.7)"; const x = r() * W, y = r() * H * 0.25; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 14, y + (k % 2) * 4, 18, 8, 0, 0, 7); g.fill(); } }
  // trybuna: dach, rzędy krzesełek w barwie klubu z kibicami
  g.fillStyle = "#3a4048"; g.fillRect(0, H * 0.3, W, H * 0.04);
  g.fillStyle = o.kolorKlubu ?? "#2a5fa8"; g.fillRect(0, H * 0.34, W, H * 0.16);
  for (let i = 0; i < W * 1.2; i++) { g.fillStyle = ["#e9d6c0", "#c99b7a", "#202020", "#f4f4f4", "#8a3030"][Math.floor(r() * 5)]; g.fillRect(r() * W, H * 0.35 + r() * H * 0.14, 2, 2); }
  if (o.noc) for (const x of [0.15, 0.85]) { const gl = g.createRadialGradient(W * x, H * 0.28, 0, W * x, H * 0.28, W * 0.18); gl.addColorStop(0, "rgba(255,250,220,0.95)"); gl.addColorStop(1, "rgba(255,250,220,0)"); g.fillStyle = gl; g.fillRect(0, 0, W, H * 0.5); }
  // murawa w pasy koszenia (perspektywa), linie
  const pas = 8; for (let i = 0; i < pas; i++) { const y0 = H * 0.5 + (H * 0.5 * i) / pas; g.fillStyle = i % 2 ? "#3f8f3c" : "#4aa046"; g.fillRect(0, y0, W, H * 0.5 / pas + 1); }
  g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, H * 0.56); g.lineTo(W, H * 0.56); g.stroke();
  g.beginPath(); g.ellipse(W * 0.5, H * 0.8, W * 0.16, H * 0.08, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(W * 0.5, H * 0.56); g.lineTo(W * 0.5, H); g.stroke();
  // szyba: delikatny refleks
  const sz = g.createLinearGradient(0, 0, W, H); sz.addColorStop(0, "rgba(255,255,255,0.10)"); sz.addColorStop(0.45, "rgba(255,255,255,0)"); sz.addColorStop(0.55, "rgba(255,255,255,0.08)"); sz.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = sz; g.fillRect(0, 0, W, H);
  return tekstura(c);
}
