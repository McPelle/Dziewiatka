// Skaner twarzy — kolory ze zdjęcia: skóra, tęczówki, włosy, brwi, zarost. Balans bieli i ekspozycja z białek oczu (twardówka
// jest u ludzi prawie biała — najlepszy wzorzec światła na samej twarzy), awaryjnie „szary świat” z twarzy; próbki odporne
// (mediany, odcięcie odblasków i cieni). Wynik to wybory i suwaki NASZEGO edytora (palety gry), nie piksele zdjęcia.
// Czysty TS: obraz jako tablica RGBA (bez DOM) — ta sama funkcja w przeglądarce, w testerze (Node) i w aplikacji natywnej.
import { KALIBRACJA } from "./kalibracja";
import { cechyWlosow, cechyZarostu } from "./cechy";
import { BREW_L_DOL, BREW_L_GORA, BREW_P_DOL, BREW_P_GORA, OKO_L, OKO_P, P, TECZOWKA_L, TECZOWKA_P } from "./punkty";

export interface ObrazRGBA { szer: number; wys: number; dane: ArrayLike<number> }
export type RGB = [number, number, number];

// ——— przestrzenie barw ———
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const nielin = (c: number) => { c = Math.max(0, Math.min(1, c)); return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; };
export const doLiniowego = (c: RGB): RGB => [lin(c[0]), lin(c[1]), lin(c[2])];
export const doSRGB = (c: RGB): RGB => [nielin(c[0]), nielin(c[1]), nielin(c[2])];
export function hex(h: string): RGB { const n = parseInt(h.replace("#", ""), 16); return [((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255]; }
/** sRGB 0..1 → CIELAB (D65). */
export function lab(c: RGB): RGB {
  const [r, g, b] = doLiniowego(c);
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const dE = (a: RGB, b: RGB, wL = 1) => Math.hypot((a[0] - b[0]) * wL, a[1] - b[1], a[2] - b[2]);
const lum = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

// ——— próbkowanie ———
type Pkt = [number, number];
const pkt = (p: ArrayLike<number>, i: number): Pkt => [p[i * 3], p[i * 3 + 1]];
const odl = (a: Pkt, b: Pkt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const sr = (a: Pkt[]): Pkt => [a.reduce((s, x) => s + x[0], 0) / a.length, a.reduce((s, x) => s + x[1], 0) / a.length];
function wWielokacie(x: number, y: number, w: Pkt[]): boolean {
  let c = false; for (let i = 0, j = w.length - 1; i < w.length; j = i++) if ((w[i][1] > y) !== (w[j][1] > y) && x < ((w[j][0] - w[i][0]) * (y - w[i][1])) / (w[j][1] - w[i][1]) + w[i][0]) c = !c;
  return c;
}
/** Piksele (liniowe RGB) spełniające warunek w prostokącie [x0,x1]×[y0,y1] (krok dla dużych zdjęć). */
function zbierz(o: ObrazRGBA, x0: number, y0: number, x1: number, y1: number, war: (x: number, y: number) => boolean, maks = 4000): RGB[] {
  x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(o.szer - 1, Math.ceil(x1)); y1 = Math.min(o.wys - 1, Math.ceil(y1));
  const pole = Math.max(1, (x1 - x0 + 1) * (y1 - y0 + 1)); const krok = Math.max(1, Math.floor(Math.sqrt(pole / maks)));
  const out: RGB[] = [];
  for (let y = y0; y <= y1; y += krok) for (let x = x0; x <= x1; x += krok) {
    if (!war(x + 0.5, y + 0.5)) continue;
    const i = (y * o.szer + x) * 4; if (o.dane[i + 3] !== undefined && o.dane[i + 3] < 128) continue; // przezroczystość (render bez tła)
    out.push([lin(o.dane[i] / 255), lin(o.dane[i + 1] / 255), lin(o.dane[i + 2] / 255)]);
  }
  return out;
}
const kolo = (o: ObrazRGBA, c: Pkt, r: number, war: (x: number, y: number) => boolean = () => true) => zbierz(o, c[0] - r, c[1] - r, c[0] + r, c[1] + r, (x, y) => (x - c[0]) ** 2 + (y - c[1]) ** 2 <= r * r && war(x, y));
/** Odporna średnia: piksele z przedziału kwantyli jasności [a, b]. */
function srednia(px: RGB[], a = 0.25, b = 0.75): RGB | null {
  if (px.length < 4) return null;
  const s = px.map((c) => [lum(c), c] as const).sort((x, y) => x[0] - y[0]);
  const w = s.slice(Math.floor(s.length * a), Math.max(Math.floor(s.length * a) + 1, Math.ceil(s.length * b)));
  const m: RGB = [0, 0, 0]; for (const [, c] of w) for (let j = 0; j < 3; j++) m[j] += c[j] / w.length;
  return m;
}

// ——— kalibracja (scripts/latka1171/tester.ts: te same pomiary na renderach NASZEJ głowy ze znanymi parametrami) ———

export interface Balans { mnoz: RGB; pewny: boolean; ekspozycja: number }
/** Białko oka (liniowe RGB, średnia najjaśniejszych mało nasyconych pikseli oka poza tęczówką) i liczba pikseli. */
export function bialkoOka(o: ObrazRGBA, p: ArrayLike<number>): { kolor: RGB | null; n: number } {
  const px: RGB[] = [];
  for (const [oko, tecz] of [[OKO_P, TECZOWKA_P], [OKO_L, TECZOWKA_L]] as const) {
    const w = otwarteOko(p, oko, 0.94, 0.72); const c = pkt(p, tecz[0]); const r = promienTeczowki(p, tecz);
    const xs = w.map((q) => q[0]), ys = w.map((q) => q[1]);
    px.push(...zbierz(o, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => wWielokacie(x, y, w) && Math.hypot(x - c[0], y - c[1]) > r * 1.12));
  }
  // twardówka: najjaśniejsze, mało nasycone piksele oka (bez rzęs, skóry powiek, cieni i tęczówki)
  const kand = px.filter((c) => Math.max(...c) - Math.min(...c) < 0.38 * Math.max(...c) + 0.004).sort((a, b) => lum(b) - lum(a));
  const gora = kand.slice(0, Math.max(1, Math.floor(kand.length * 0.4)));
  return { kolor: gora.length >= 6 ? srednia(gora, 0.1, 0.9) : null, n: gora.length };
}
/** Kontur oka MediaPipe obejmuje brzeg powiek — zwężamy go do środka (sx, sy), żeby próbkować tylko otwartą szparę oka. */
function otwarteOko(p: ArrayLike<number>, oko: readonly number[], sx: number, sy: number): Pkt[] {
  const w = oko.map((i) => pkt(p, i)); const c = sr(w);
  return w.map((q): Pkt => [c[0] + (q[0] - c[0]) * sx, c[1] + (q[1] - c[1]) * sy]);
}
const promienTeczowki = (p: ArrayLike<number>, t: readonly number[]) => { const c = pkt(p, t[0]); return t.slice(1).reduce((s, i) => s + odl(pkt(p, i), c), 0) / 4; };

/** Balans bieli i ekspozycja z białek oczu; gdy oczy za małe/zamknięte — bez korekty (uwaga dla gracza). */
export function balansBieli(o: ObrazRGBA, p: ArrayLike<number>): Balans {
  const { kolor: s, n } = bialkoOka(o, p);
  if (s) {
    const BIALKO_WZORZEC = KALIBRACJA.bialko; // białko oka na renderze gry (liniowe RGB) — wzorzec balansu bieli i ekspozycji
    const L = lum(s), Lw = lum(BIALKO_WZORZEC);
    const eksp = Math.max(0.45, Math.min(2.6, Lw / Math.max(1e-4, L)));
    // barwa: korekta ograniczona (białko bywa lekko żółte/zaczerwienione — nie przesadzamy)
    const m = [0, 1, 2].map((j) => Math.max(0.8, Math.min(1.25, (BIALKO_WZORZEC[j] / Lw) / Math.max(1e-4, s[j] / L)))) as RGB;
    return { mnoz: [m[0] * eksp, m[1] * eksp, m[2] * eksp], pewny: n >= 20, ekspozycja: eksp };
  }
  return { mnoz: [1, 1, 1], pewny: false, ekspozycja: 1 };
}
const popraw = (c: RGB, b: Balans): RGB => [c[0] * b.mnoz[0], c[1] * b.mnoz[1], c[2] * b.mnoz[2]];

export interface KoloryTwarzy {
  /** sRGB 0..1 po korekcie światła */ skora: RGB | null; oczy: RGB | null; wlosy: RGB | null; brwi: RGB | null;
  /** udział włosów w pasie nad czołem 0..1 (0 = łysy/ogolony) */ pokrycieWlosow: number;
  /** wysokość linii włosów nad punktem czoła (ułamek wysokości twarzy; ujemna — włosy na czole/grzywka) */ liniaWlosow: number;
  /** objętość włosów nad czaszką (ułamek wysokości twarzy) i włosy po bokach poniżej uszu (0..1) */ objetosc: number; boki: number;
  /** zarost: ciemnienie obszarów względem policzków (0..1) */ zarost: { warga: number; broda: number; zuchwa: number; policzki: number };
  /** brwi: grubość (ułamek rozstawu oczu) i gęstość 0..1 */ brwiGrubosc: number; brwiGestosc: number;
  balans: Balans;
  /** (runda 2) cechy obrazu dla klasyfikatorów fryzury i zarostu (cechy.ts) */ cechyWlosow: number[]; cechyZarostu: number[];
  /** (runda 2) kolor pasa nad czołem bez odrzucania pikseli podobnych do skóry — kolor włosów, gdy są podobne do skóry */ wlosyPas: RGB | null;
}

/** Wszystkie kolory twarzy z jednego zdjęcia (widok z przodu). `p` — 478×3 punktów w pikselach. */
export function koloryTwarzy(o: ObrazRGBA, p: ArrayLike<number>): KoloryTwarzy {
  const b = balansBieli(o, p);
  const oL = sr(OKO_L.map((i) => pkt(p, i))), oP = sr(OKO_P.map((i) => pkt(p, i)));
  const ro = odl(oL, oP); // rozstaw oczu [px] — jednostka długości na zdjęciu
  const czolo = pkt(p, P.czolo), broda = pkt(p, P.broda); const hTw = odl(czolo, broda);
  const gora: Pkt = [(czolo[0] - broda[0]) / hTw, (czolo[1] - broda[1]) / hTw]; // kierunek „w górę twarzy” na zdjęciu
  const bok: Pkt = [-gora[1], gora[0]];
  const przes = (q: Pkt, u: number, v: number): Pkt => [q[0] + gora[0] * u + bok[0] * v, q[1] + gora[1] * u + bok[1] * v];
  // skóra: policzki (pod kośćmi policzkowymi) i środek czoła
  const sk = [50, 280, 151, 9, 101, 330].flatMap((i) => kolo(o, pkt(p, i), ro * 0.11));
  const skLin = srednia(sk, 0.3, 0.8);
  const skora = skLin ? doSRGB(popraw(skLin, b)) : null;
  const skLab = skora ? lab(skora) : null;
  // tęczówki: koło tęczówki w otwartej szparze oka, bez skóry powiek (inny kolor niż skóra), twardówki, źrenicy i odblasku
  const tec: RGB[] = [];
  const bialko = bialkoOka(o, p).kolor;
  for (const [oko, t] of [[OKO_P, TECZOWKA_P], [OKO_L, TECZOWKA_L]] as const) {
    const w = otwarteOko(p, oko, 1, 0.85); const c = pkt(p, t[0]); const r = promienTeczowki(p, t);
    tec.push(...kolo(o, c, r * 0.92, (x, y) => wWielokacie(x, y, w) && Math.hypot(x - c[0], y - c[1]) > r * 0.32));
  }
  const tecCzyste = tec.filter((q) => {
    if (skLab && dE(lab(doSRGB(q)), lab(doSRGB(skLin!)), 0.7) < 16) return false; // skóra powieki
    if (bialko && lum(q) > lum(bialko) * 0.8 && Math.max(...q) - Math.min(...q) < 0.38 * Math.max(...q)) return false; // twardówka
    return true;
  });
  const tLin = srednia(tecCzyste.length >= 8 ? tecCzyste : tec, 0.25, 0.85); const oczy = tLin ? doSRGB(popraw(tLin, b)) : null;
  // brwi: obszar między górną i dolną krawędzią brwi (poszerzony); ciemne piksele względem skóry
  let brwiPx: RGB[] = [], gr = 0, gest = 0;
  for (const [g, d] of [[BREW_P_GORA, BREW_P_DOL], [BREW_L_GORA, BREW_L_DOL]] as const) {
    const w = [...g.map((i) => pkt(p, i)), ...d.slice().reverse().map((i) => pkt(p, i))];
    const c = sr(w); const pow = w.map((q): Pkt => [c[0] + (q[0] - c[0]) * 1.35, c[1] + (q[1] - c[1]) * 1.6]);
    const xs = pow.map((q) => q[0]), ys = pow.map((q) => q[1]);
    const px = zbierz(o, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => wWielokacie(x, y, pow));
    if (skLin && px.length) {
      const Ls = lum(skLin); const ciem = px.filter((q) => lum(q) < Ls * 0.62);
      brwiPx = brwiPx.concat(ciem);
      gest += ciem.length / px.length / 2;
      // grubość: pole ciemnych pikseli / długość brwi
      const dl = odl(pkt(p, g[0]), pkt(p, g[g.length - 1])); const krok = Math.max(1, Math.floor(Math.sqrt(((Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))) / 4000)));
      gr += (ciem.length * krok * krok) / Math.max(1, dl) / ro / 2;
    }
  }
  const bLin = srednia(brwiPx, 0.1, 0.6); const brwi = bLin ? doSRGB(popraw(bLin, b)) : null;
  // włosy: pas nad czołem (0,06–0,22 wysokości twarzy nad punktem czoła), szerokość ±0,55 rozstawu oczu
  const pas: RGB[] = []; const N = 14;
  for (let u = 0; u < N; u++) for (let v = -3; v <= 3; v++) pas.push(...kolo(o, przes(czolo, hTw * (0.06 + (0.16 * u) / N), ro * 0.18 * v), ro * 0.05));
  let pokrycie = 0, wlosy: RGB | null = null;
  if (skLab && pas.length) {
    const nieSkora = pas.filter((q) => dE(lab(doSRGB(popraw(q, b))), skLab, 0.6) > 14);
    pokrycie = nieSkora.length / pas.length;
    // jaśniejsza część próbki niesie barwę włosów (cienie między pasmami ściemniają każdy kolor)
    const wl = srednia(nieSkora, 0.4, 0.92); if (wl && pokrycie > 0.25) wlosy = doSRGB(popraw(wl, b));
  }
  // linia włosów: pierwsze miejsce nad czołem, gdzie przeważają włosy
  let linia = 0.3;
  if (skLab && wlosy) {
    const wLab = lab(wlosy);
    for (let u = -0.08; u < 0.3; u += 0.01) {
      const px = kolo(o, przes(czolo, hTw * u, 0), ro * 0.12).map((q) => lab(doSRGB(popraw(q, b))));
      const ileW = px.filter((q) => dE(q, wLab, 0.6) < dE(q, skLab, 0.6)).length;
      if (px.length && ileW / px.length > 0.5) { linia = u; break; }
    }
  }
  // objętość: jak wysoko nad czołem wciąż są włosy (czaszka kończy się ok. 0,3 wysokości twarzy nad punktem czoła)
  let objetosc = 0, boki = 0;
  if (wlosy) {
    const wLab = lab(wlosy);
    const jestW = (q: Pkt) => { const px = kolo(o, q, ro * 0.08).map((c) => lab(doSRGB(popraw(c, b)))); return px.length ? px.filter((c) => dE(c, wLab, 0.6) < 18).length / px.length : 0; };
    for (let u = 0.25; u < 0.9; u += 0.02) { if (jestW(przes(czolo, hTw * u, 0)) < 0.35) break; objetosc = u - 0.25; }
    // boki: obok żuchwy, poniżej linii uszu (długie włosy)
    const pk = [przes(pkt(p, P.zuchwaP), hTw * 0.05, -ro * 0.35), przes(pkt(p, P.zuchwaL), hTw * 0.05, ro * 0.35)];
    boki = (jestW(pk[0]) + jestW(pk[1])) / 2;
  }
  // zarost: ciemnienie i spadek nasycenia względem policzków
  const ciemn = (ids: number[], r: number) => {
    if (!skLin) return 0;
    const px = ids.flatMap((i) => kolo(o, pkt(p, i), ro * r)); const m = srednia(px, 0.2, 0.8); if (!m) return 0;
    const d = 1 - lum(m) / lum(skLin);
    return Math.max(0, Math.min(1, d));
  };
  const zarost = { warga: ciemn([164, 167, 393, 37, 267], 0.07), broda: ciemn([199, 175, 152, 200, 421], 0.1), zuchwa: ciemn([172, 397, 136, 365, 150, 379], 0.1), policzki: ciemn([207, 427, 206, 426], 0.08) };
  return { skora, oczy, wlosy, brwi, pokrycieWlosow: pokrycie, liniaWlosow: linia, objetosc, boki, zarost, brwiGrubosc: gr, brwiGestosc: Math.min(1, gest), balans: b,
    wlosyPas: (() => { const m = srednia(pas, 0.4, 0.92); return m ? doSRGB(popraw(m, b)) : null; })(),
    cechyWlosow: cechyWlosow(o, p, b), cechyZarostu: cechyZarostu(o, p, b) };
}

/** Najbliższy kolor palety (Lab; wL — waga jasności). Zwraca indeks i odległość. */
export function najblizszy(c: RGB, paleta: (string | RGB)[], wL = 1): { i: number; d: number } {
  const a = lab(c); let i = 0, d = Infinity;
  paleta.forEach((x, k) => { const e = dE(a, lab(typeof x === "string" ? hex(x) : x), wL); if (e < d) { d = e; i = k; } });
  return { i, d };
}
