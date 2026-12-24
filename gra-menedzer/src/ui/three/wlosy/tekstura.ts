// Atlas pasm włosów (karty z alfą) rysowany w przeglądarce na płótnie — własny, deterministyczny, 0 bajtów w paczce.
// 6 kolumn (KOLUMNY w karty.ts): 0 cienkie proste, 1 pasma (kępki), 2 fale, 3 loki/afro, 4 warkocz, 5 dredy.
// Kanał R — jasność pojedynczego włosa (shader mnoży kolor włosów), A — pokrycie; końcówki przerzedzone, brzegi kolumn miękkie.
import { KOLUMNY } from "./karty";

export const ATLAS_W = 384, ATLAS_H = 256;
let atlas: HTMLCanvasElement | null = null, atlas4k: HTMLCanvasElement | null = null;

function los(z: number) { let a = z >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Płótno atlasu (tworzone raz). null bez DOM. `skala` 3 — atlas postaci 4K (1152×768: 3× więcej i węższy zakres jasności nitek,
 *  półprzezroczysty podkład kosmyka w środku karty — z bliska bez ziarna jasnych nitek i prześwitów między kartami, vs Gra B N10). */
export function atlasWlosow(skala = 1): HTMLCanvasElement | null {
  if (skala === 1 && atlas) return atlas;
  if (skala !== 1 && atlas4k) return atlas4k;
  if (typeof document === "undefined") return null;
  const S = skala, c = document.createElement("canvas"); c.width = ATLAS_W * S; c.height = ATLAS_H * S;
  const g = c.getContext("2d"); if (!g) return null;
  g.clearRect(0, 0, ATLAS_W * S, ATLAS_H * S); g.lineCap = "round";
  const W = ATLAS_W * S / KOLUMNY, H = ATLAS_H * S;
  const r = los(0x5eed1234);
  const wlos = (x0: number, kol: number, f: (t: number) => number, gr: number, jas: number, alfa: number, dlug = 1) => {
    const n = 24; let px = x0 + f(0), py = 0;
    for (let i = 1; i <= n; i++) {
      const t = i / n; if (t > dlug) break;
      const x = x0 + f(t), y = t * H;
      const brzeg = Math.min(1, Math.min(x - kol * W, (kol + 1) * W - x) / (W * 0.18)); // miękkie brzegi karty
      const a = alfa * Math.max(0, brzeg) * (t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3 * 0.85);
      g.strokeStyle = `rgba(${jas},${jas},${jas},${a.toFixed(3)})`; g.lineWidth = gr * S * (1 - t * 0.35);
      g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke(); px = x; py = y;
    }
  };
  for (let kol = 0; kol < KOLUMNY; kol++) {
    const x0 = kol * W;
    if (S > 1 && kol <= 3) { // 4K: podkład kosmyka — miękka masa włosów pod nitkami (środek karty, zanika ku brzegom i końcówce)
      // sesja 5 (24.12, B2): podkład z pasm, nie z prostokąta — każda kolumna pikseli ma własną długość (koniec w szpic, nierówno)
      // i jasność; dawniej równy prostokąt alfy 0,42 przy progu 0,3 dawał twardą „płytkę” z płaskim, poziomym końcem
      const im = g.createImageData(Math.ceil(W), H), nx = Math.ceil(W); let n0 = r(), n1 = r();
      for (let x = 0; x < nx; x++) {
        if (x % 3 === 0) { n0 = n1; n1 = r(); } const n = n0 + (n1 - n0) * (x % 3) / 3, xc = Math.abs((x + 0.5) / nx - 0.5) * 2; // 0 środek … 1 brzeg
        const koniec = 0.62 + 0.3 * n - 0.32 * xc * xc; // brzegi kończą się wcześniej — szpic
        for (let y = 0; y < H; y++) { const t = y / H, prof = Math.max(0, 1 - Math.pow(xc / 0.78, 2.2)), zan = t < koniec - 0.12 ? 1 : Math.max(0, (koniec - t) / 0.12);
          const al = 0.5 * prof * zan * (0.75 + 0.25 * n); if (al <= 0) continue; const k = (y * nx + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.round(140 + 30 * n); im.data[k + 3] = Math.round(al * 255); }
      }
      g.putImageData(im, Math.round(x0), 0);
    }
    if (S > 1 && kol === 5) { // 4K: dred jako sznur (tuba w zbliżeniu, karty na krzyż dalej): pełny rdzeń, skośne zwoje, puszek na brzegu, koniec zaokrąglony
      const im = g.createImageData(Math.ceil(W), H), nx = Math.ceil(W);
      for (let y = 0; y < H; y++) for (let x = 0; x < nx; x++) { const t = y / H, xu = (x + 0.5) / nx, xc = Math.abs(xu - 0.5) * 2;
        const kon = t < 0.92 ? 1 : Math.max(0, 1 - (t - 0.92) / 0.08), szer = 0.9 * Math.sqrt(kon);
        const zw = 0.5 + 0.5 * Math.sin((xu * 2.2 + t * 38) * 6.283), al = xc < szer ? 1 : Math.max(0, 1 - (xc - szer) / 0.08) * (r() < 0.5 ? 1 : 0);
        if (al <= 0) continue; const k = (y * nx + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = Math.round(115 + 70 * zw * zw + r() * 30); im.data[k + 3] = Math.round(al * 255); }
      g.putImageData(im, Math.round(x0), 0); continue;
    }
    if (kol === 4) { // warkocz: zachodzące na siebie „ogniwa” splotu z pasmami
      for (let s = 0; s < 9; s++) { const yc = (s + 0.5) * H / 9, strona = s % 2 ? 1 : -1;
        for (let k = 0; k < 26; k++) { const o = (r() - 0.5) * 6, j = Math.round(120 + r() * 135);
          g.strokeStyle = `rgba(${j},${j},${j},${(0.55 + r() * 0.45).toFixed(2)})`; g.lineWidth = 0.8 + r() * 0.9;
          g.beginPath(); g.moveTo(x0 + W / 2 - strona * W * 0.36 + o, yc - H / 18 + o); g.quadraticCurveTo(x0 + W / 2 + strona * W * 0.1, yc + o, x0 + W / 2 + strona * W * 0.34 + o * 0.5, yc + H / 14 + o); g.stroke(); } }
      continue;
    }
    const ile = [70, 46, 56, 60, 0, 34][kol] * (S > 1 ? 3 : 1);
    for (let k = 0; k < ile; k++) {
      const kepka = kol === 1 ? Math.floor(r() * 5) : -1;
      const xs = kepka >= 0 ? x0 + W * (0.18 + kepka * 0.16) + (r() - 0.5) * W * 0.12 : x0 + W * (0.12 + r() * 0.76);
      const faza = r() * 6.28, dr = (r() - 0.5) * W * 0.12, jas = Math.round(S > 1 ? 135 + r() * 85 : 110 + r() * 145), alfa = 0.55 + r() * 0.45;
      const f = kol === 0 ? (t: number) => dr * t + Math.sin(t * 3 + faza) * 0.6
        : kol === 1 ? (t: number) => dr * t * 0.6 + (W * 0.5 + x0 - xs) * t * t * 0.25
        : kol === 2 ? (t: number) => Math.sin(t * 9 + faza) * W * 0.08 + dr * t
        : kol === 3 ? (t: number) => Math.sin(t * 34 + faza) * W * 0.09 + Math.sin(t * 13 + faza * 2) * W * 0.04
        : (t: number) => Math.sin(t * 22 + faza) * W * 0.12 * (0.6 + 0.4 * Math.sin(t * 5));
      wlos(xs, kol, f, kol === 5 ? 2.2 + r() * 1.6 : kol === 3 ? 1.1 + r() * 0.7 : 0.7 + r() * 0.7, jas, alfa, kol === 0 || kol === 1 ? 0.75 + r() * 0.25 : 1);
    }
  }
  if (S === 1) atlas = c; else atlas4k = c; return c;
}
