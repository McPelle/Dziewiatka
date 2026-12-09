// Plansze band, które NIE są markami sponsorów (engine/reklamyStadionu/bandyTV: kodujPlansze) — rozgrywki w ich barwach,
// apele fair play, plansze własne klubu (karnety, sklep, akademia), plansza ligi i „Tu może być Twoja reklama”.
// Rysowane w canvasie (bez logo i bez obrazów z zewnątrz): tło z gradientem, pasek akcentu, napis i podpis.
import { odkodujPlansze, PREFIKS_PLANSZY } from "../../../engine/reklamyStadionu/bandyTV";

export const czyPlansza = (t: string) => t.startsWith(PREFIKS_PLANSZY);

/** Rysuje planszę w prostokącie (x, y, w, h). Zwraca false, gdy napis nie jest planszą. */
export function rysujPlanszeBandy(g: CanvasRenderingContext2D, kod: string, x: number, y: number, w: number, h: number): boolean {
  const p = odkodujPlansze(kod); if (!p) return false;
  g.save();
  const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, p.tlo); gr.addColorStop(1, mieszaj(p.tlo, "#000000", 0.28));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = p.akcent;
  if (p.rodzaj === "rozgrywki" || p.rodzaj === "liga") { // klin akcentu po bokach + linia na dole — „identyfikacja rozgrywek”
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + h * 0.55, y); g.lineTo(x + h * 0.25, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x + w, y); g.lineTo(x + w - h * 0.25, y); g.lineTo(x + w - h * 0.55, y + h); g.lineTo(x + w, y + h); g.closePath(); g.fill();
  } else if (p.rodzaj === "wolne") { g.lineWidth = Math.max(2, h * 0.06); g.strokeStyle = p.akcent; g.setLineDash([h * 0.18, h * 0.12]); g.strokeRect(x + h * 0.08, y + h * 0.08, w - h * 0.16, h - h * 0.16); g.setLineDash([]); }
  else g.fillRect(x, y + h * 0.88, w, h * 0.12);
  const tekst = jasnosc(p.tlo) > 0.55 ? "#111418" : "#ffffff";
  g.fillStyle = tekst; g.textAlign = "center"; g.textBaseline = "middle";
  const mx = w * (p.rodzaj === "rozgrywki" || p.rodzaj === "liga" ? 0.8 : 0.9);
  if (p.pod) {
    g.font = `900 ${Math.round(h * 0.46)}px Arial, sans-serif`; g.fillText(p.tekst, x + w / 2, y + h * 0.38, mx);
    g.globalAlpha = 0.85; g.font = `700 ${Math.round(h * 0.22)}px Arial, sans-serif`; g.fillText(p.pod, x + w / 2, y + h * 0.76, mx); g.globalAlpha = 1;
  } else { g.font = `900 ${Math.round(h * 0.56)}px Arial, sans-serif`; g.fillText(p.tekst, x + w / 2, y + h * 0.53, mx); }
  g.restore();
  return true;
}

function rgb(h: string): [number, number, number] { const m = /^#?([0-9a-f]{6})$/i.exec(h.trim()); if (!m) return [40, 40, 40]; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function jasnosc(h: string): number { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
function mieszaj(a: string, b: string, t: number): string { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`; }
