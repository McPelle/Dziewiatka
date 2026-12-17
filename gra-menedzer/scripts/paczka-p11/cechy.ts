// Paczka P11 (pkt 42c) — pomiar włosów, zarostu i skóry na kadrze zdjęcia-wzoru (pamięć narzędzia, poza repozytorium).
// Runda 2 gracza: „kolor włosów często zły” — skaner brał pas nad czołem razem z tłem i czapką. Tu SEGMENTACJA włosów:
// piksel jest włosem, gdy leży w czaszce nad/obok twarzy (z punktów detektora), NIE przypomina skóry (policzki) ani tła
// (rogi kadru, kilka skupień) i łączy się z linią czoła. Kolor włosów = mediana segmentu w przestrzeni Lab po korekcie
// światła (biały punkt z białek oczu, jak skaner); łysienie i długość z kształtu segmentu; zarost z ciemnienia i faktury
// brody, wargi i żuchwy względem policzków. Wynik: same liczby (p11_cache/cechy.json).
//   npx tsx scripts/paczka-p11/cechy.ts
import fs from "node:fs";
import path from "node:path";
import { KADRY, P11, PLIK_PUNKTOW, punktyZapisu, type ZapisPunktow } from "./wspolne";

export const PLIK_CECH = path.join(P11, "cechy.json");
type RGB = [number, number, number];
const lin = (u: number) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4);
/** sRGB 0..1 → Lab (D65). */
export function lab(c: RGB): RGB {
  const [r, g, b] = c.map(lin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const OWAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
function wWielokacie(x: number, y: number, w: number[][]): boolean {
  let c = false; for (let i = 0, j = w.length - 1; i < w.length; j = i++) { const [xi, yi] = w[i], [xj, yj] = w[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) c = !c; }
  return c;
}
const med = (a: number[]) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const kw = (a: number[], q: number) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const dE = (a: RGB, b: RGB, wl = 0.5) => Math.hypot((a[0] - b[0]) * wl, a[1] - b[1], a[2] - b[2]);

export interface CechyP11 {
  /** kolor włosów (Lab po korekcie światła) — mediana segmentu, jasność względem skóry, udział włosów w pasie nad czołem */
  wl: number[]; /** skóra policzków Lab po korekcie */ sk: number[]; /** kształt segmentu włosów */ ks: number[]; /** zarost */ za: number[]; /** białka oczu (L) */ bi: number;
}

export function mierz(o: { szer: number; wys: number; dane: Uint8Array | Buffer }, p: number[], znacz?: (x: number, y: number, k: number) => void): CechyP11 | null {
  const P = (i: number) => [p[i * 3], p[i * 3 + 1]];
  const W = o.szer, Hh = o.wys;
  const px = (x: number, y: number): RGB | null => { const xi = Math.round(x), yi = Math.round(y); if (xi < 0 || yi < 0 || xi >= W || yi >= Hh) return null; const j = (yi * W + xi) * 4; return [o.dane[j] / 255, o.dane[j + 1] / 255, o.dane[j + 2] / 255]; };
  const [x10, y10] = P(10), [, y152] = P(152), [xl] = P(234), [xr] = P(454);
  const fh = Math.max(20, y152 - y10), fw = Math.max(20, Math.abs(xr - xl)), cx = (xl + xr) / 2;
  const owal = OWAL.map(P);
  // białka oczu → biały punkt (korekta światła: mnożniki kanałów, ograniczone)
  const bial: RGB[] = [];
  for (const [kac, tecz] of [[33, 468], [133, 468], [263, 473], [362, 473]]) { const [ax, ay] = P(kac), [bx, by] = P(tecz); for (let t = 0.35; t <= 0.65; t += 0.1) { const c = px(ax + (bx - ax) * t, ay + (by - ay) * t); if (c) bial.push(c); } }
  bial.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  const bTop = bial.slice(Math.floor(bial.length * 0.6));
  const bw = bTop.length ? ([0, 1, 2].map((k) => bTop.reduce((a, c) => a + c[k], 0) / bTop.length) as RGB) : null;
  const sz = bw ? (bw[0] + bw[1] + bw[2]) / 3 : 1;
  const mn = bw && sz > 0.25 ? bw.map((v) => Math.max(0.8, Math.min(1.25, sz / Math.max(0.05, v)))) : [1, 1, 1];
  const kor = (c: RGB): RGB => [Math.min(1, c[0] * mn[0]), Math.min(1, c[1] * mn[1]), Math.min(1, c[2] * mn[2])];
  // skóra: policzki i czoło (kwantyle jasności 15–60%, bez odblasków)
  const skP: RGB[] = [];
  const ro = fw * 0.07;
  for (const i of [50, 280, 101, 330, 205, 425, 151, 9]) { const [qx, qy] = P(i); for (let y = qy - ro; y <= qy + ro; y += 1.5) for (let x = qx - ro; x <= qx + ro; x += 1.5) { const c = px(x, y); if (c) skP.push(c); } }
  if (skP.length < 20) return null;
  const L = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  skP.sort((a, b) => L(a) - L(b));
  const skS = skP.slice(Math.floor(skP.length * 0.15), Math.floor(skP.length * 0.6)).map((c) => lab(kor(c)));
  const skLab: RGB = [0, 1, 2].map((k) => med(skS.map((c) => c[k]))) as RGB;
  const skSd = Math.max(3, Math.sqrt(skS.reduce((a, c) => a + dE(c, skLab, 1) ** 2, 0) / skS.length));
  // tło: rogi i boki kadru powyżej brody (kilka skupień — k-średnie)
  const tl: RGB[] = [];
  for (let y = 4; y < Math.min(Hh * 0.55, y152); y += 6) for (const x of [4, 14, 24, W - 25, W - 15, W - 5]) { const c = px(x, y); if (c) tl.push(lab(kor(c))); }
  for (let x = 4; x < W; x += 8) for (const y of [4, 12]) { const c = px(x, y); if (c) tl.push(lab(kor(c))); }
  let cent: RGB[] = [tl[0], tl[Math.floor(tl.length / 3)], tl[Math.floor((2 * tl.length) / 3)], tl[tl.length - 1]].filter(Boolean);
  for (let it = 0; it < 6; it++) {
    const s = cent.map(() => [0, 0, 0, 0]);
    for (const c of tl) { let b = 0, bd = Infinity; cent.forEach((q, i) => { const d = dE(c, q, 1); if (d < bd) { bd = d; b = i; } }); s[b][0] += c[0]; s[b][1] += c[1]; s[b][2] += c[2]; s[b][3]++; }
    cent = s.filter((q) => q[3] > 2).map((q) => [q[0] / q[3], q[1] / q[3], q[2] / q[3]] as RGB);
    if (!cent.length) break;
  }
  const odTla = (c: RGB) => (cent.length ? Math.min(...cent.map((q) => dE(c, q, 1))) : 99);
  const czySkora = (c: RGB) => dE(c, skLab, 0.8) < Math.max(8, 2 * skSd);
  // promienie od górnego łuku twarzy (punkty 54…10…284) na zewnątrz: najpierw skóra czoła (długość = wysokość czoła / łysina),
  // potem PIERWSZY ciągły odcinek nie-skóry o spójnym kolorze = włosy (tło i czapka zaczynają się dopiero za nim).
  const gorny = [54, 103, 67, 109, 10, 338, 297, 332, 284];
  const [ocx, ocy] = [cx, (y10 + y152) / 2];
  const kier = (i: number) => { const [qx, qy] = P(i); const vx = qx - ocx, vy = qy - ocy, vn = Math.hypot(vx, vy) || 1; return [qx, qy, vx / vn, vy / vn]; };
  const krok = Math.max(1, fh / 100);
  const wlP: RGB[] = []; const skRun: number[] = [], wlRun: number[] = [];
  const promien = (i: number, maks: number, zbieraj: boolean) => {
    const [qx, qy, ux, uy] = kier(i);
    let t = 0.01 * fh, sk = 0; const run: RGB[] = []; let zle = 0, sr: RGB | null = null, start = -1, ost = -1;
    while (t < maks * fh) {
      const x = qx + ux * t, y = qy + uy * t; const c0 = px(x, y); if (!c0) break; const c = lab(kor(c0));
      if (start < 0) { if (czySkora(c)) { sk = t; if (znacz) znacz(x, y, 2); } else { start = t; sr = c; run.push(c); ost = t; } }
      else {
        if (dE(c, sr!, 0.6) < 14 && !czySkora(c)) { run.push(c); ost = t; zle = 0; const n = run.length; sr = [sr![0] + (c[0] - sr![0]) / n, sr![1] + (c[1] - sr![1]) / n, sr![2] + (c[2] - sr![2]) / n]; if (znacz) znacz(x, y, 0); }
        else if (++zle > 3) break;
      }
      t += krok;
    }
    const runSr = run.length ? ([0, 1, 2].map((k) => med(run.map((c) => c[k]))) as RGB) : null;
    if (zbieraj && run.length >= 3 && runSr && odTla(runSr) > 9) for (const c of run.slice(0, 40)) wlP.push(c);
    return [sk / fh, start < 0 ? 0 : (ost - start) / fh];
  };
  for (const i of gorny) { const [a1, b1] = promien(i, 1.0, true); skRun.push(a1); wlRun.push(b1); }
  const wlL = wlP.map((c) => c[0]).sort((x, y) => x - y);
  const zs = wlP.filter((c) => c[0] <= (wlL[Math.floor(wlL.length * 0.8)] ?? 100)); // bez odblasków
  const wlLab: RGB = zs.length >= 6 ? ([0, 1, 2].map((k) => med(zs.map((c) => c[k]))) as RGB) : [NaN, NaN, NaN];
  const wysCzola = med(skRun), wysGora = med(wlRun.slice(2, 7));
  const boki = med([127, 356, 162, 389].map((i) => promien(i, 0.6, false)[1]));
  const uszy = med([234, 454, 93, 323].map((i) => promien(i, 0.5, false)[1]));
  const dol = med([132, 361, 58, 288].map((i) => promien(i, 0.6, false)[1]));
  const nZ = 1, nZs = wysCzola, ziarno = zs;
  const nTop = 1, nTopW = wysGora, nBok = 1, nBokW = uszy, nNisko = 1, nNiskoW = dol, nCap = 1, nWl = boki; const gora = y10 - wysGora * fh;
  const pas = zs;
  const wlL25 = kw(pas.map((c) => c[0]), 0.25), wlL75 = kw(pas.map((c) => c[0]), 0.75);
  // zarost: broda (pod wargą do podbródka), warga górna, żuchwa — ciemnienie (ΔL) i faktura względem policzków
  const obszar = (pkt: number[][], r: number) => { const a: RGB[] = []; let tex = 0, nt = 0; for (const [qx, qy] of pkt) for (let y = qy - r; y <= qy + r; y += 1.5) for (let x = qx - r; x <= qx + r; x += 1.5) { const c = px(x, y); if (!c) continue; a.push(lab(kor(c))); const d = px(x + 2, y); if (d) { tex += Math.abs(L(c) - L(d)); nt++; } } return { L: med(a.map((c) => c[0])), a: med(a.map((c) => c[1])), b: med(a.map((c) => c[2])), t: nt ? tex / nt : 0, n: a.length }; };
  const mid = (i: number, j: number, t = 0.5) => { const [a, b] = [P(i), P(j)]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const r = fw * 0.05;
  const pol = obszar([P(50), P(280), P(205), P(425)], r);
  const broda = obszar([mid(17, 152), mid(17, 152, 0.75), mid(83, 148), mid(313, 377)], r);
  const warga = obszar([mid(0, 2, 0.45), mid(37, 98, 0.5), mid(267, 327, 0.5)], r * 0.7);
  const zuch = obszar([mid(172, 150), mid(397, 379), mid(58, 172), mid(288, 397)], r);
  const bialL = bw ? lab(bw)[0] : NaN;
  const r4 = (x: number) => (Number.isFinite(x) ? Math.round(x * 1000) / 1000 : 0);
  return {
    wl: [wlLab[0], wlLab[1], wlLab[2], wlLab[0] - skLab[0], Math.hypot(wlLab[1], wlLab[2]), zs.length / 100, wlL25, wlL75].map(r4),
    sk: [...skLab, skSd].map(r4),
    ks: [nWl / Math.max(1, nCap), nTopW / Math.max(1, nTop), nZs / Math.max(1, nZ), nBokW / Math.max(1, nBok), nNiskoW / Math.max(1, nNisko), (y10 - gora) / fh].map(r4),
    za: [pol.L - broda.L, pol.L - warga.L, pol.L - zuch.L, broda.t - pol.t, warga.t - pol.t, zuch.t - pol.t, pol.a - broda.a, pol.b - broda.b, broda.L, pol.L].map(r4),
    bi: r4(bialL),
  };
}

async function main() {
  const Jimp = require("jimp-compact");
  const zap = JSON.parse(fs.readFileSync(PLIK_PUNKTOW, "utf8")) as Record<string, ZapisPunktow>;
  const wyn: Record<string, CechyP11> = {};
  let n = 0;
  for (const [id, z] of Object.entries(zap)) {
    if (!z.ok || !fs.existsSync(path.join(KADRY, id + ".jpg"))) continue;
    const im = await Jimp.read(path.join(KADRY, id + ".jpg"));
    const c = mierz({ szer: im.bitmap.width, wys: im.bitmap.height, dane: im.bitmap.data }, punktyZapisu(z));
    if (c) wyn[id] = c;
    if (++n % 100 === 0) console.log(`  ${n}`);
  }
  fs.writeFileSync(PLIK_CECH, JSON.stringify(wyn));
  console.log(`cechy: ${Object.keys(wyn).length} → ${PLIK_CECH}`);
}
if (require.main === module) void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
