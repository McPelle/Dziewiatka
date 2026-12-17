// PLANSZE OPRAWY (canvas 2D): tablice rozgrywek, sponsora tytularnego, organizatora, kampanii i flagi — rysowane w dowolnym
// prostokącie (pas LED 8:1, tablica centralna 6:1, roll-up pionowy, flaga 3:2, koło środkowe). Emblemat rozgrywek — ten sam,
// co w belce TV i na naszywkach (zrodloLogoLigi / logo edycji reprezentacji), znak sponsora tytularnego — tylko Betclic/STS,
// których gra już używa (naszywkiWektorowe, odznakiOficjalne). Obrazy wczytywane raz (pamięć uri → obraz).
import type { OpisPlanszy } from "../../../engine/oprawaStadionu";
import { zrodloLogoLigi } from "../../LogoLigi";
import { uriZasobu } from "../../uriZasobu";
import { uriZnakuBetclic } from "../../naszywkiWektorowe";
import { znakOficjalnySponsora } from "../../odznakiOficjalne";

const OBRAZY = new Map<string, { im: HTMLImageElement | null; gotowe: Promise<void> }>();
function obraz(uri: string | undefined): { im: HTMLImageElement | null; gotowe: Promise<void> } {
  if (!uri || typeof Image === "undefined") return { im: null, gotowe: Promise.resolve() };
  let o = OBRAZY.get(uri);
  if (!o) {
    const im = new Image(); const wpis: { im: HTMLImageElement | null; gotowe: Promise<void> } = { im: null, gotowe: Promise.resolve() };
    wpis.gotowe = new Promise<void>((ok) => { im.onload = () => { wpis.im = im; ok(); }; im.onerror = () => ok(); setTimeout(ok, 4000); });
    im.src = uri; o = wpis; OBRAZY.set(uri, o);
  }
  return o;
}

/** Adres emblematu / znaku planszy. */
export function uriPlanszy(op: OpisPlanszy): string | undefined {
  try {
    if (op.logoObraz) return op.logoObraz.uri;
    if (op.znak === "Betclic") return uriZnakuBetclic("#ffffff").uri;
    if (op.znak === "STS") return znakOficjalnySponsora("STS")?.uri;
    if (op.logo) { const z = zrodloLogoLigi(op.logo.nazwa, op.logo.poziom); return z ? uriZasobu(z.src) : undefined; }
  } catch { /* brak zasobu — sam napis */ }
  return undefined;
}
/** Obietnica wczytania obrazu planszy (do odświeżenia tekstur po wczytaniu). */
export const gotowaPlansza = (op: OpisPlanszy) => obraz(uriPlanszy(op)).gotowe;
const obrazPlanszy = (op: OpisPlanszy) => obraz(uriPlanszy(op)).im;

const CZ = "'Arial Black', 'Inter', Arial, sans-serif";
function dopasujTekst(g: CanvasRenderingContext2D, t: string, maxW: number, px: number, waga = "900"): number {
  let p = px; g.font = `${waga} ${p}px ${CZ}`;
  while (g.measureText(t).width > maxW && p > 6) { p -= 1; g.font = `${waga} ${p}px ${CZ}`; }
  return p;
}
function wpisz(g: CanvasRenderingContext2D, im: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const iw = im.naturalWidth || im.width || 1, ih = im.naturalHeight || im.height || 1, s = Math.min(w / iw, h / ih);
  g.drawImage(im, x + (w - iw * s) / 2, y + (h - ih * s) / 2, iw * s, ih * s);
}

/** Rysuje planszę w prostokącie. `ksztalt` „kolo” — okrągły baner koła środkowego (przezroczyste rogi). Zwraca true, gdy
 *  emblemat był już wczytany (false — narysowano wersję tekstową; warto przerysować po `gotowaPlansza`). */
export function rysujPlansze(g: CanvasRenderingContext2D, op: OpisPlanszy, x: number, y: number, w: number, h: number, ksztalt: "prostokat" | "kolo" = "prostokat"): boolean {
  const im = obrazPlanszy(op), maUri = !!uriPlanszy(op);
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  g.textAlign = "center"; g.textBaseline = "middle";
  if (ksztalt === "kolo") {
    g.clearRect(0, 0, w, h);
    const r = Math.min(w, h) / 2, cx = w / 2, cy = h / 2;
    const gr = g.createRadialGradient(cx, cy * 0.8, r * 0.1, cx, cy, r); gr.addColorStop(0, op.tlo2); gr.addColorStop(1, op.tlo);
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r * 0.985, 0, Math.PI * 2); g.fill();
    g.strokeStyle = op.akcent; g.lineWidth = r * 0.045; g.beginPath(); g.arc(cx, cy, r * 0.9, 0, Math.PI * 2); g.stroke();
    g.globalAlpha = 0.18; g.lineWidth = r * 0.012; for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, r * (0.9 - k * 0.12), 0, Math.PI * 2); g.stroke(); } g.globalAlpha = 1;
    if (im) wpisz(g, im, cx - r * 0.5, cy - r * 0.58, r, r * 0.86);
    const px = dopasujTekst(g, op.tytul.toUpperCase(), r * 1.4, r * 0.13); g.fillStyle = op.tekst; g.font = `900 ${px}px ${CZ}`;
    g.fillText(op.tytul.toUpperCase(), cx, im ? cy + r * 0.48 : cy, r * 1.45);
    g.restore(); return !maUri || !!im;
  }
  const pion = h > w * 1.2;
  const tlo = g.createLinearGradient(0, 0, pion ? w : 0, pion ? 0 : h); tlo.addColorStop(0, op.tlo); tlo.addColorStop(1, op.tlo2);
  g.fillStyle = tlo; g.fillRect(0, 0, w, h);
  switch (op.rodzaj) {
    case "flagaPanstwowa": {
      if (op.kraj === "POL") { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h / 2); g.fillStyle = "#dc143c"; g.fillRect(0, h / 2, w, h / 2); }
      else { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, w, h); const px = dopasujTekst(g, op.tytul, w * 0.8, h * 0.5); g.fillStyle = "#222"; g.font = `900 ${px}px ${CZ}`; g.fillText(op.tytul, w / 2, h / 2); }
      break;
    }
    case "sponsorTytularny": {
      if (im) wpisz(g, im, w * 0.08, h * 0.16, w * 0.84, h * 0.68);
      else { const px = dopasujTekst(g, op.tytul, w * 0.8, h * 0.62); g.fillStyle = op.tekst; g.font = `900 ${px}px ${CZ}`; g.fillText(op.tytul.toLowerCase() === "betclic" ? "betclic" : op.tytul, w / 2, h / 2); }
      break;
    }
    case "kampania": case "organizator": {
      g.fillStyle = op.akcent; g.fillRect(0, h * 0.9, w, h * 0.1);
      if (op.rodzaj === "organizator" && /UEFA/.test(op.tytul)) { g.fillStyle = "rgba(255,255,255,0.22)"; for (let k = 0; k < 14; k++) { const sx = ((k * 97) % 100) / 100 * w, sy = ((k * 53) % 90) / 100 * h; g.beginPath(); g.arc(sx, sy, Math.max(1, h * 0.025), 0, Math.PI * 2); g.fill(); } }
      const t = op.tytul.toUpperCase(); const px = dopasujTekst(g, t, (pion ? w : w * 0.86), (pion ? w * 0.3 : h * (op.podpis ? 0.5 : 0.62)));
      g.fillStyle = op.tekst; g.font = `900 ${px}px ${CZ}`;
      if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${Math.round(px * 0.12)}px`;
      g.fillText(t, w / 2, op.podpis ? h * 0.4 : h * 0.47);
      if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = "0px";
      if (op.podpis) { const p2 = dopasujTekst(g, op.podpis, w * 0.9, h * 0.16, "700"); g.font = `700 ${p2}px Arial, sans-serif`; g.globalAlpha = 0.85; g.fillText(op.podpis, w / 2, h * 0.74); g.globalAlpha = 1; }
      break;
    }
    case "rozgrywkiNazwa": {
      g.fillStyle = op.akcent; for (let k = 0; k < 4; k++) { g.beginPath(); const x0 = (pion ? 0 : w * 0.02) + k * h * 0.22; g.moveTo(x0, h); g.lineTo(x0 + h * 0.1, h); g.lineTo(x0 + h * 0.45, 0); g.lineTo(x0 + h * 0.35, 0); g.fill(); }
      const t = op.tytul; const x0 = pion ? 0 : h * 1.0, x1 = im && !pion ? w - h * 1.05 : w * 0.98;
      const px = dopasujTekst(g, t, pion ? w * 0.9 : x1 - x0, pion ? w * 0.22 : h * 0.5); g.fillStyle = op.tekst; g.font = `900 ${px}px ${CZ}`;
      g.fillText(t, pion ? w / 2 : (x0 + x1) / 2, pion ? h * 0.8 : h * 0.5);
      if (im) pion ? wpisz(g, im, w * 0.12, h * 0.12, w * 0.76, h * 0.5) : wpisz(g, im, w - h * 1.0, h * 0.1, h * 0.85, h * 0.8);
      break;
    }
    default: { // rozgrywki: emblemat + nazwa (+ podpis: grupa, faza)
      g.fillStyle = op.akcent; if (pion) g.fillRect(0, h * 0.94, w, h * 0.06); else g.fillRect(0, h * 0.9, w, h * 0.1);
      if (pion) {
        if (im) wpisz(g, im, w * 0.1, h * 0.08, w * 0.8, h * 0.5);
        const slowa = op.tytul.split(" "); const linie: string[] = []; let l = "";
        for (const s of slowa) { if ((l + " " + s).trim().length > 9 && l) { linie.push(l); l = s; } else l = (l + " " + s).trim(); } if (l) linie.push(l);
        const px = Math.min(...linie.map((x) => dopasujTekst(g, x.toUpperCase(), w * 0.86, w * 0.17)));
        g.fillStyle = op.tekst; g.font = `900 ${px}px ${CZ}`; linie.slice(0, 3).forEach((x, i) => g.fillText(x.toUpperCase(), w / 2, h * (im ? 0.66 : 0.4) + i * px * 1.15));
      } else {
        const lw = im ? h * 1.15 : 0; if (im) wpisz(g, im, h * 0.12, h * 0.08, lw - h * 0.12, h * 0.78);
        const x0 = lw + h * 0.15, x1 = w - h * 0.15, t = op.tytul.toUpperCase();
        const px = dopasujTekst(g, t, x1 - x0, h * (op.podpis && h > 90 ? 0.4 : 0.5)); g.fillStyle = op.tekst; g.font = `900 ${px}px ${CZ}`;
        const ty = op.podpis && h > 90 ? h * 0.38 : h * 0.47; g.fillText(t, (x0 + x1) / 2, ty);
        if (op.podpis && h > 90) { const p2 = dopasujTekst(g, op.podpis, x1 - x0, h * 0.18, "700"); g.font = `700 ${p2}px Arial, sans-serif`; g.fillStyle = op.akcent; g.fillText(op.podpis, (x0 + x1) / 2, h * 0.7); }
      }
    }
  }
  g.restore();
  return !maUri || !!im;
}
