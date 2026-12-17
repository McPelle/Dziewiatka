// Skaner twarzy (runda 2) — cechy obrazu do rozpoznania fryzury i zarostu oraz cechy kształtu z reszt dopasowania.
// Fryzura i zarost to nie tylko kolor: włosy podobne do skóry (jasne krótkie na jasnej skórze, ciemne na ciemnej) różnią się
// od skóry TEKSTURĄ (pasma, loki — drobny kontrast jasności), a cień pod nosem różni się od wąsa tym, że ma barwę skóry
// (cień tylko przyciemnia) i jest gładki. Dlatego dla każdego obszaru liczymy: przyciemnienie, przesunięcie barwy i teksturę
// (kontrast logarytmu jasności — niezależny od siły światła — oraz spójność kierunku: gładkie zaczesane pasma mają jeden
// kierunek, loki żadnego). Rozpoznanie: mały klasyfikator (regresja logistyczna) nauczony na renderach naszej głowy
// (scripts/latka1171/runda2.ts ucz) — wagi w kalibracja.ts. Czysty TS, bez DOM.
import type { ObrazRGBA, RGB, Balans } from "./kolory";
import { lab } from "./kolory";
import { OKO_L, OKO_P, P } from "./punkty";
import type { WynikDopasowania } from "./dopasowanie";
import type { ModelPunktow } from "./model";

type Pkt = [number, number];
const pkt = (p: ArrayLike<number>, i: number): Pkt => [p[i * 3], p[i * 3 + 1]];
const odl = (a: Pkt, b: Pkt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const srP = (a: Pkt[]): Pkt => [a.reduce((s, x) => s + x[0], 0) / a.length, a.reduce((s, x) => s + x[1], 0) / a.length];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LIN = Array.from({ length: 256 }, (_, i) => lin(i / 255));
const nielin = (c: number) => { c = Math.max(0, Math.min(1, c)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
const lum = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/** Układ twarzy na zdjęciu: jednostki (rozstaw oczu, wysokość twarzy) i przesunięcie „w górę twarzy / w bok”. */
export interface UkladTwarzy { ro: number; hTw: number; gora: Pkt; bok: Pkt; przes: (q: Pkt, u: number, v: number) => Pkt }
export function ukladTwarzy(p: ArrayLike<number>): UkladTwarzy {
  const oL = srP(OKO_L.map((i) => pkt(p, i))), oP = srP(OKO_P.map((i) => pkt(p, i)));
  const ro = odl(oL, oP); const czolo = pkt(p, P.czolo), broda = pkt(p, P.broda); const hTw = Math.max(1, odl(czolo, broda));
  const gora: Pkt = [(czolo[0] - broda[0]) / hTw, (czolo[1] - broda[1]) / hTw]; const bok: Pkt = [-gora[1], gora[0]];
  return { ro, hTw, gora, bok, przes: (q, u, v) => [q[0] + gora[0] * u + bok[0] * v, q[1] + gora[1] * u + bok[1] * v] };
}

/** Pomiar obszaru (zbiór kół): średni kolor (liniowy, po balansie), kontrast tekstury i spójność kierunku. */
export interface PomiarObszaru { kolor: RGB | null; kontrast: number; spojnosc: number; n: number;
  /** kierunek tekstury w układzie twarzy: +1 — pasma pionowe (zaczesane do tyłu), −1 — poziome */ pion: number;
  /** kontrast w skali grubszej (2× dalej) — loki i kępki vs drobne pasma */ kontrast2: number; /** odchylenie jasności (log) */ rozrzut: number }
export function zmierzObszar(o: ObrazRGBA, srodki: Pkt[], r: number, ro: number, b?: Balans, gora: Pkt = [0, -1]): PomiarObszaru {
  const h = Math.max(1, Math.round(ro / 55)); // skala tekstury ≈ 1/55 rozstawu oczu (niezależna od rozdzielczości zdjęcia)
  const krok = Math.max(1, Math.round(h * 0.7));
  const W = o.szer, H = o.wys, d = o.dane;
  const Lg = (x: number, y: number) => { const i = (y * W + x) * 4; return Math.log(0.2126 * LIN[d[i]] + 0.7152 * LIN[d[i + 1]] + 0.0722 * LIN[d[i + 2]] + 0.01); };
  const pr: number[] = []; const m: RGB = [0, 0, 0]; let n = 0, sg = 0, jxx = 0, jyy = 0, jxy = 0, ng = 0, sg2 = 0, ng2 = 0, sl = 0, sl2 = 0, su = 0, sv = 0;
  const h2 = 2 * h;
  for (const c of srodki) {
    for (let y = Math.round(c[1] - r); y <= c[1] + r; y += krok) for (let x = Math.round(c[0] - r); x <= c[0] + r; x += krok) {
      if ((x - c[0]) ** 2 + (y - c[1]) ** 2 > r * r || x < h || y < h || x >= W - h || y >= H - h) continue;
      const i = (y * W + x) * 4; if (d[i + 3] !== undefined && d[i + 3] < 128) continue;
      const px: RGB = [LIN[d[i]], LIN[d[i + 1]], LIN[d[i + 2]]]; pr.push(lum(px)); m[0] += px[0]; m[1] += px[1]; m[2] += px[2]; n++;
      const gx = (Lg(x + h, y) - Lg(x - h, y)) / 2, gy = (Lg(x, y + h) - Lg(x, y - h)) / 2;
      sg += Math.hypot(gx, gy); jxx += gx * gx; jyy += gy * gy; jxy += gx * gy; ng++;
      const gu = gx * gora[0] + gy * gora[1], gv = -gx * gora[1] + gy * gora[0]; su += gu * gu; sv += gv * gv;
      const l = Lg(x, y); sl += l; sl2 += l * l;
      if (x >= h2 && y >= h2 && x < W - h2 && y < H - h2) { sg2 += Math.hypot(Lg(x + h2, y) - Lg(x - h2, y), Lg(x, y + h2) - Lg(x, y - h2)) / 2; ng2++; }
    }
  }
  if (n < 6) return { kolor: null, kontrast: 0, spojnosc: 0, n, pion: 0, kontrast2: 0, rozrzut: 0 };
  const mn = b ? b.mnoz : [1, 1, 1];
  const kolor: RGB = [m[0] / n * mn[0], m[1] / n * mn[1], m[2] / n * mn[2]];
  return { kolor, kontrast: sg / ng, spojnosc: Math.sqrt((jxx - jyy) ** 2 + 4 * jxy * jxy) / (jxx + jyy + 1e-9), n,
    pion: (sv - su) / (sv + su + 1e-9), kontrast2: ng2 ? sg2 / ng2 : 0, rozrzut: Math.sqrt(Math.max(0, sl2 / n - (sl / n) ** 2)) };
}
const doLab = (c: RGB) => lab([nielin(c[0]), nielin(c[1]), nielin(c[2])]);
/** Przesunięcie barwy (a*, b* oraz nasycenie względnie) i przyciemnienie (log) obszaru względem skóry. */
function wzgledem(a: PomiarObszaru, skora: PomiarObszaru): [number, number, number, number] {
  if (!a.kolor || !skora.kolor) return [0, 0, 0, 0];
  const A = doLab(a.kolor), S = doLab(skora.kolor);
  return [Math.log(lum(a.kolor) / Math.max(1e-4, lum(skora.kolor))), Math.hypot(A[1] - S[1], A[2] - S[2]) / 20, Math.log((a.kontrast + 0.01) / (skora.kontrast + 0.01)), (A[0] - S[0]) / 50];
}

/** Cechy zarostu (kolejność = wagi klasyfikatora w kalibracji). Obszary: wąs (boki nad wargą — tam cień spod nosa już
 *  nie sięga — i środek pod nosem), pod dolną wargą, broda, żuchwa, dolne policzki; dla każdego przyciemnienie, przesunięcie
 *  barwy i tekstura względem skóry policzków. Do tego kontrast włosów względem skóry (zarost ma kolor włosów: jasny zarost
 *  na jasnej skórze ledwo widać) i jasność skóry. */
export const CECHY_ZAROSTU = ["wasB_d", "wasB_c", "wasB_t", "wasS_d", "wasS_c", "wasS_t", "podW_d", "podW_c", "podW_t", "broda_d", "broda_c", "broda_t", "zuchwa_d", "zuchwa_c", "zuchwa_t", "polik_d", "polik_c", "polik_t", "wlosy_d", "wlosy_c", "skora_L", "wasB_minus_polik"];
export function cechyZarostu(o: ObrazRGBA, p: ArrayLike<number>, b: Balans): number[] {
  const u = ukladTwarzy(p);
  const mid = (i: number, j: number, t: number): Pkt => { const a = pkt(p, i), c = pkt(p, j); return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]; };
  const ob = (s: Pkt[], r: number) => zmierzObszar(o, s, u.ro * r, u.ro, b, u.gora);
  const skora = ob([50, 280, 101, 330].map((i) => pkt(p, i)), 0.11);
  // wąs: między górną wargą (40/270, 39/269) a podstawą nosa (skrzydełka 98/327, 2) — boki i środek
  const wasB = ob([mid(40, 98, 0.45), mid(270, 327, 0.45), mid(185, 98, 0.4), mid(409, 327, 0.4)], 0.05);
  const wasS = ob([mid(0, 2, 0.5), mid(37, 2, 0.5), mid(267, 2, 0.5)], 0.04);
  const podW = ob([mid(17, 152, 0.3), mid(84, 152, 0.3), mid(314, 152, 0.3)], 0.05);
  const broda = ob([199, 175, 152, 200, 421].map((i) => pkt(p, i)), 0.09);
  const zuchwa = ob([172, 397, 136, 365, 150, 379].map((i) => pkt(p, i)), 0.08);
  const polik = ob([207, 427, 212, 432, 147, 376].map((i) => pkt(p, i)), 0.07);
  const cz = pkt(p, P.czolo); const pas: Pkt[] = []; for (let k = 0; k < 3; k++) for (const v of [-0.3, 0, 0.3]) pas.push(u.przes(cz, u.hTw * (0.08 + 0.05 * k), u.ro * v));
  const wl = ob(pas, 0.07);
  const W = [wasB, wasS, podW, broda, zuchwa, polik].flatMap((x) => wzgledem(x, skora).slice(0, 3));
  const h = wzgledem(wl, skora);
  return [...W, h[0], h[1], skora.kolor ? Math.log(lum(skora.kolor)) : 0, W[0] - W[15]];
}

/** Tło zdjęcia: mediana kolorów górnej krawędzi i górnych części boków kadru. */
function tlo(o: ObrazRGBA): RGB {
  const px: RGB[] = []; const k = Math.max(1, Math.floor(o.szer / 40));
  const wez = (x: number, y: number) => { const i = (y * o.szer + x) * 4; px.push([LIN[o.dane[i]], LIN[o.dane[i + 1]], LIN[o.dane[i + 2]]]); };
  for (let x = 0; x < o.szer; x += k) wez(x, 1);
  for (let y = 0; y < o.wys * 0.6; y += k) { wez(1, y); wez(o.szer - 2, y); }
  const med = (j: number) => px.map((c) => c[j]).sort((a, b) => a - b)[px.length >> 1];
  return [med(0), med(1), med(2)];
}
/** Cechy fryzury: pas nad czołem i czubek (barwa, tekstura w dwóch skalach, kierunek pasm, podobieństwo do skóry), skronie,
 *  boki poniżej uszu, oraz obrys głowy względem tła (wysokość nad czołem, szerokość na wysokości skroni i przy żuchwie). */
export const CECHY_WLOSOW = ["pas_d", "pas_c", "pas_t", "pas_sp", "pas_L", "pas_pion", "pas_t2", "pas_roz", "czub_d", "czub_c", "czub_t", "czub_pion", "czub_t2", "skron_d", "skron_c", "skron_t",
  "boki_d", "boki_c", "boki_t", "czolo_t", "obrys_wys", "obrys_szer", "obrys_dol", "pas_tlo", "skora_L",
  "skron_pion", "ucho_d", "ucho_c", "ucho_t", "ucho_pion", "obrys_szer2", "obrys_szer3", "pasB_pion", "pasB_t"];
export function cechyWlosow(o: ObrazRGBA, p: ArrayLike<number>, b: Balans): number[] {
  const u = ukladTwarzy(p); const cz = pkt(p, P.czolo);
  const ob = (s: Pkt[], r: number) => zmierzObszar(o, s, u.ro * r, u.ro, b, u.gora);
  const skora = ob([50, 280, 101, 330].map((i) => pkt(p, i)), 0.11);
  const siatka = (u0: number, u1: number, vs: number[]) => { const out: Pkt[] = []; for (let k = 0; k < 4; k++) for (const v of vs) out.push(u.przes(cz, u.hTw * (u0 + ((u1 - u0) * k) / 3), u.ro * v)); return out; };
  const pas = ob(siatka(0.06, 0.18, [-0.5, -0.25, 0, 0.25, 0.5]), 0.07);
  const czub = ob(siatka(0.22, 0.32, [-0.4, 0, 0.4]), 0.07);
  const skron = ob([u.przes(pkt(p, 127), u.hTw * 0.08, -u.ro * 0.12), u.przes(pkt(p, 356), u.hTw * 0.08, u.ro * 0.12), u.przes(pkt(p, 127), u.hTw * 0.16, 0), u.przes(pkt(p, 356), u.hTw * 0.16, 0)], 0.07);
  const boki = ob([u.przes(pkt(p, P.zuchwaP), u.hTw * 0.05, -u.ro * 0.38), u.przes(pkt(p, P.zuchwaL), u.hTw * 0.05, u.ro * 0.38)], 0.08);
  const czolo = ob([9, 151, 108, 337].map((i) => pkt(p, i)), 0.07);
  // nad uszami (włosy zaczesane do tyłu zakrywają, krótkie boki — skóra/cień) i boczne części pasa nad czołem
  const ucho = ob([u.przes(pkt(p, 234), u.hTw * 0.1, -u.ro * 0.05), u.przes(pkt(p, 454), u.hTw * 0.1, u.ro * 0.05)], 0.06);
  const pasB = ob([u.przes(cz, u.hTw * 0.1, -u.ro * 0.75), u.przes(cz, u.hTw * 0.1, u.ro * 0.75), u.przes(cz, u.hTw * 0.16, -u.ro * 0.65), u.przes(cz, u.hTw * 0.16, u.ro * 0.65)], 0.06);
  const uh = wzgledem(ucho, skora);
  // obrys względem tła
  const T = tlo(o); const TL = doLab(T);
  const jestTlo = (q: Pkt) => { const m = zmierzObszar(o, [q], u.ro * 0.05, u.ro); return !m.kolor || (dLab(doLab(m.kolor), TL) < 10 && m.kontrast < 0.04); };
  let wys = 1.2; for (let t = 0.1; t <= 1.2; t += 0.02) { if (jestTlo(u.przes(cz, u.hTw * t, 0)) && jestTlo(u.przes(cz, u.hTw * (t + 0.03), 0))) { wys = t; break; } }
  const szer = (q0: Pkt, du: number) => { let s = 0; for (const zn of [-1, 1]) { let w = 3; for (let v = 0.6; v <= 3; v += 0.05) { if (jestTlo(u.przes(q0, u.hTw * du, zn * u.ro * v))) { w = v; break; } } s += w / 2; } return s; };
  const ocz = srP([...OKO_L, ...OKO_P].map((i) => pkt(p, i)));
  const a = wzgledem(pas, skora), c = wzgledem(czub, skora), sk = wzgledem(skron, skora), bk = wzgledem(boki, skora), cl = wzgledem(czolo, skora);
  return [a[0], a[1], a[2], pas.spojnosc, a[3], pas.pion, Math.log((pas.kontrast2 + 0.01) / (skora.kontrast2 + 0.01)), pas.rozrzut, c[0], c[1], c[2], czub.pion, Math.log((czub.kontrast2 + 0.01) / (skora.kontrast2 + 0.01)),
    sk[0], sk[1], sk[2], bk[0], bk[1], bk[2], cl[2], wys, szer(ocz, 0.12), szer(pkt(p, P.broda), 0.25), pas.kolor ? dLab(doLab(pas.kolor), TL) / 50 : 0, skora.kolor ? Math.log(lum(skora.kolor)) : 0,
    skron.pion, uh[0], uh[1], uh[2], ucho.pion, szer(ocz, 0.25), szer(ocz, 0.35), pasB.pion, wzgledem(pasB, skora)[2]];
}
const dLab = (a: RGB, c: RGB) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);

/** Klasyfikator: kilka małych sieci (jedna warstwa ukryta tanh → softmax), uśrednionych. Cechy standaryzowane (mu, sd);
 *  W1[j] = [wyraz wolny, wagi cech], W2[c] = [wyraz wolny, wagi neuronów ukrytych]. Wynik: prawdopodobieństwa klas `klasy`. */
export interface Klasyfikator { klasy: number[]; mu: number[]; sd: number[]; sieci: { W1: number[][]; W2: number[][] }[] }
export function klasyfikuj(x: number[], k: Klasyfikator): number[] {
  const z = x.map((v, i) => (Number.isFinite(v) ? (v - k.mu[i]) / (k.sd[i] || 1) : 0));
  const p = new Array(k.klasy.length).fill(0);
  for (const s of k.sieci) {
    const h = s.W1.map((w) => Math.tanh(w[0] + z.reduce((a, v, i) => a + v * w[i + 1], 0)));
    const o = s.W2.map((w) => w[0] + h.reduce((a, v, i) => a + v * w[i + 1], 0));
    const mx = Math.max(...o); const e = o.map((v) => Math.exp(v - mx)); const S = e.reduce((a, v) => a + v, 0);
    e.forEach((v, c) => { p[c] += v / S / k.sieci.length; });
  }
  return p;
}
/** Prawdopodobieństwa w układzie pola edytora (indeks = wartość klasy). */
export function rozklad(x: number[], k: Klasyfikator, ileKlas: number): number[] {
  const pr = klasyfikuj(x, k); const p = new Array(ileKlas).fill(0); k.klasy.forEach((c, i) => { p[c] += pr[i]; }); return p;
}

/** Pary punktów (prawa/lewa strona osoby) i punkty środkowe, których reszty dopasowania niosą informację o rysach, których
 *  morfy słabo ruszają punktami (żuchwa, kości policzkowe, skrzydełka i grzbiet nosa, broda). */
const PARY: [number, number][] = [[172, 397], [136, 365], [150, 379], [58, 288], [132, 361], [234, 454], [93, 323], [227, 447], [50, 280], [64, 294], [48, 278], [98, 327], [129, 358], [102, 331], [176, 400], [148, 377], [21, 251], [54, 284]];
const SRODEK = [1, 4, 5, 6, 168, 197, 195, 2, 94, 152, 199, 175, 10, 151, 9];
/** Cechy kształtu z reszt dopasowania (zdjęcie − model, układ głowy, mm): dla par — szerokość (x) i wysokość (y),
 *  dla punktów środkowych — y; z drugiego zdjęcia (bok) — głębia (z) punktów środkowych. */
export function cechyKsztaltu(ks: WynikDopasowania, M: ModelPunktow): number[] {
  const out: number[] = []; const r = ks.reszty;
  const R = (v: number, id: number, j: number) => { const i = M.wiersz[id]; return r && r[v] && i >= 0 ? r[v][i * 3 + j] * 1000 : 0; };
  for (const [a, c] of PARY) { out.push((R(0, c, 0) - R(0, a, 0)) / 2, (R(0, a, 1) + R(0, c, 1)) / 2); }
  for (const id of SRODEK) out.push(R(0, id, 1));
  for (const id of SRODEK) out.push(r && r.length > 1 ? R(1, id, 2) : 0);
  return out;
}
export const LICZBA_CECH_KSZTALTU = PARY.length * 2 + SRODEK.length * 2;
