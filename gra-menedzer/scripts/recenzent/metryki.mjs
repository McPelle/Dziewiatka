// Metryki obrazu liczone w Chromium (canvas) — bez pakietów do PNG:
//  ostrość (średni |laplasjan| luminancji), kontrast (odch. std luminancji), jasność, nasycenie, udział pustych bloków,
//  udział zieleni (murawa) i czerni (noc) w scenie 3D, dHash 64-bit (do wykrywania zmian obrazu między przebiegami)
//  oraz miniatura JPEG do raportu.
import fs from "node:fs";

const dataUri = (p) => "data:image/png;base64," + fs.readFileSync(p).toString("base64");

const W_STRONIE = async ({ src, rect, szer, minSzer }) => {
  const img = await new Promise((ok, zle) => { const i = new Image(); i.onload = () => ok(i); i.onerror = zle; i.src = src; });
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, W, H).data;
  const s = W / szer;
  let x0 = 0, y0 = 0, x1 = W, y1 = H;
  if (rect) { x0 = Math.max(0, Math.round(rect.x * s)); y0 = Math.max(0, Math.round(rect.y * s)); x1 = Math.min(W, Math.round((rect.x + rect.w) * s)); y1 = Math.min(H, Math.round((rect.y + rect.h) * s)); }
  const L = (i) => d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
  // ostrość, jasność, kontrast, nasycenie, zieleń, czerń (co 2. piksel)
  let n = 0, sl = 0, sl2 = 0, lap = 0, nas = 0, ziel = 0, czern = 0;
  for (let y = y0 + 2; y < y1 - 2; y += 2) for (let xx = x0 + 2; xx < x1 - 2; xx += 2) {
    const i = (y * W + xx) * 4; const l = L(i);
    const lp = 4 * l - L(i - 8) - L(i + 8) - L(i - W * 8) - L(i + W * 8);
    lap += Math.abs(lp); sl += l; sl2 += l * l; n++;
    const r = d[i], g = d[i + 1], b = d[i + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    nas += mx ? (mx - mn) / mx : 0;
    if (g > r * 1.12 && g > b * 1.12 && g > 50) ziel++;
    if (l < 22) czern++;
  }
  const jas = sl / n; const kon = Math.sqrt(Math.max(0, sl2 / n - jas * jas));
  // puste bloki 24×24 px CSS: odchylenie luminancji < 2.5 — na ekranach UI duży udział = „puste miejsca”
  const B = Math.round(24 * s); let bl = 0, puste = 0;
  for (let by = y0; by + B <= y1; by += B) for (let bx = x0; bx + B <= x1; bx += B) {
    let a = 0, a2 = 0, m = 0;
    for (let y = by; y < by + B; y += 3) for (let xx = bx; xx < bx + B; xx += 3) { const l = L((y * W + xx) * 4); a += l; a2 += l * l; m++; }
    const sd = Math.sqrt(Math.max(0, a2 / m - (a / m) ** 2)); bl++; if (sd < 2.5) puste++;
  }
  // dHash: 9×8 skala szarości całego zrzutu
  const h = document.createElement("canvas"); h.width = 9; h.height = 8; const hx = h.getContext("2d", { willReadFrequently: true });
  hx.drawImage(img, 0, 0, 9, 8); const hd = hx.getImageData(0, 0, 9, 8).data; let bity = "";
  for (let y = 0; y < 8; y++) for (let xx = 0; xx < 8; xx++) { const i = (y * 9 + xx) * 4, j = i + 4; bity += (hd[i] + hd[i + 1] + hd[i + 2] > hd[j] + hd[j + 1] + hd[j + 2]) ? "1" : "0"; }
  const dhash = BigInt("0b" + bity).toString(16).padStart(16, "0");
  // miniatura
  const mw = minSzer, mh = Math.round(H * mw / W); const m = document.createElement("canvas"); m.width = mw; m.height = mh;
  const mx2 = m.getContext("2d"); mx2.imageSmoothingQuality = "high"; mx2.drawImage(img, 0, 0, mw, mh);
  return {
    ostrosc: +(lap / n).toFixed(2), jasnosc: +jas.toFixed(1), kontrast: +kon.toFixed(1), nasycenie: +(nas / n).toFixed(3),
    puste: bl ? +(puste / bl).toFixed(3) : 0, zielen: +(ziel / n).toFixed(3), czern: +(czern / n).toFixed(3), dhash,
    miniatura: m.toDataURL("image/jpeg", 0.78),
  };
};

/** Metryki jednego zrzutu (strona Playwrighta z dowolnym dokumentem). */
export async function metryki(strona, plik, { rect = null, szer, minSzer = 200 } = {}) {
  return strona.evaluate(W_STRONIE, { src: dataUri(plik), rect, szer, minSzer });
}

/** Odległość Hamminga dwóch dHashy (0–64). */
export function hamming(a, b) {
  if (!a || !b) return 64;
  let x = BigInt("0x" + a) ^ BigInt("0x" + b), n = 0;
  while (x) { n += Number(x & 1n); x >>= 1n; }
  return n;
}
