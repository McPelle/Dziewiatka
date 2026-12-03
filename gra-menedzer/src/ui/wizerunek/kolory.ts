// Generator wizerunku — analiza kolorów zdjęcia (czysty TypeScript, bez DOM): karnacja i kolor włosów
// z wykadrowanego zdjęcia twarzy → najbliższe indeksy palet modelu 3D (twarzParametry: KOLORY_SKORY, KOLORY_WLOSOW).
// Dzięki temu model 3D (dłonie, szyja, kark, włosy, szerokie ujęcia meczu) ma tę samą karnację i kolor włosów co zdjęcie.
import { KOLORY_SKORY, KOLORY_WLOSOW } from "../three/twarzParametry";

/** Układ kadru zdjęcia (512 px, 1:1): owal twarzy i linia oczu — ten sam w edytorze kadru, w analizie i w projekcji na głowę 3D. */
export const KADR = {
  /** środek owalu twarzy (ułamek szerokości/wysokości kadru) */ cx: 0.5, cy: 0.5,
  /** półosie owalu (ułamek kadru): szerokość czoło–policzki, wysokość broda–linia włosów */ rx: 0.28, ry: 0.37,
  /** linia oczu (ułamek wysokości od góry) */ oczy: 0.43,
} as const;

export interface KoloryWizerunku {
  /** średnia karnacja (#rrggbb) */ skora: string;
  /** średni kolor włosów (#rrggbb); przy łysinie/krótkim zaroście — ciemniejsza skóra */ wlosy: string;
  /** indeks palety karnacji 0–7 (TwarzCechy.skora) */ skoraIdx: number;
  /** indeks palety włosów 0–9 (TwarzCechy.wlosy) */ wlosyIdx: number;
  /** ile pikseli wzięto do średniej skóry (0 = zdjęcie bez rozpoznawalnej skóry — zostaje kolor domyślny) */ probki: number;
  /** fryzura z obrysu (TwarzCechy.stylWlosow 0–7: 0 krótka, 1 bardzo krótka/fade, 2 średnia, 3 łysy/ogolony, 4 objętość/afro, 5 dłuższa) */ stylIdx: number;
  /** zarost z dolnej części twarzy (TwarzCechy.zarost: 0 gładko, 1 kilkudniowy, 2 broda, 3 wąsy + zarost) */ zarostIdx: number;
  /** pomiary obrysu (do testów i strojenia): pokrycie włosami nad czołem, wysokość włosów nad linią owalu (ułamek kadru),
   *  włosy po bokach poniżej oczu, zakola (skóra w kątach czoła), zarost na brodzie/żuchwie i nad wargą */
  obrys: { pokrycie: number; objetosc: number; boki: number; zakola: number; broda: number; wasy: number };
}

const hex2 = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
export const naHex = (r: number, g: number, b: number) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
export const zHex = (h: string): [number, number, number] => { const x = parseInt(h.replace("#", ""), 16) || 0; return [(x >> 16) & 255, (x >> 8) & 255, x & 255]; };

/** Odległość barw w przybliżonej przestrzeni percepcyjnej („redmean”). */
export function odlegloscBarw(a: [number, number, number], b: [number, number, number]): number {
  const rm = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
}
export function najblizszyIndeks(kolor: [number, number, number], paleta: readonly string[]): number {
  let best = 0, bd = Infinity;
  paleta.forEach((p, i) => { const d = odlegloscBarw(kolor, zHex(p)); if (d < bd) { bd = d; best = i; } });
  return best;
}

/** Odległość barwy od odcinka a–b w RGB (piksele będące mieszanką dwóch barw). */
function odcinek(p: [number, number, number], a: [number, number, number], b: [number, number, number]): number {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const l2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1, tt = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / l2));
  // tylko „prawdziwe” mieszaniny (środek odcinka) — barwy tuż przy skórze (blond) czy tle rozstrzygają inne progi
  return tt < 0.2 || tt > 0.8 ? Infinity : Math.hypot(ap[0] - ab[0] * tt, ap[1] - ab[1] * tt, ap[2] - ab[2] * tt);
}
/** Czy piksel wygląda na skórę (reguła RGB Kovača/Peera, poszerzona dla ciemnej karnacji i półcienia). */
function skoraPiksel(r: number, g: number, b: number): boolean {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (r > 95 && g > 40 && b > 20 && mx - mn > 15 && Math.abs(r - g) > 12 && r > g && r > b) return true;
  return r > 45 && g > 28 && b > 15 && r >= g && g >= b * 0.9 && r - b > 12 && mx - mn < 140; // ciemna karnacja / cień
}

/**
 * Analiza kadru (RGBA, w×h — zwykle 128×128 miniatura): karnacja ze środka owalu (policzki, nos, czoło bez oczu i ust),
 * włosy z pasa nad czołem (piksele wyraźnie inne niż skóra), przycięcie skrajnych wartości (średnia z 20–80 percentyla jasności).
 */
export function analizujKolory(px: ArrayLike<number>, w: number, h: number): KoloryWizerunku {
  const skora: [number, number, number, number][] = [];
  const pik = (x: number, y: number) => { const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2]] as [number, number, number]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    const dx = (u - KADR.cx) / (KADR.rx * 0.72), dy = (v - (KADR.cy + 0.02)) / (KADR.ry * 0.7);
    if (dx * dx + dy * dy > 1) continue;
    if (Math.abs(v - KADR.oczy) < 0.045) continue; // oczy i brwi
    if (v > KADR.cy + KADR.ry * 0.42 && Math.abs(u - 0.5) < 0.09) continue; // usta
    const [r, g, b] = pik(x, y);
    if (skoraPiksel(r, g, b)) skora.push([r, g, b, 0.3 * r + 0.59 * g + 0.11 * b]);
  }
  const srednia = (l: [number, number, number, number][]): [number, number, number] => {
    if (!l.length) return [227, 176, 139];
    const s = [...l].sort((a, b) => a[3] - b[3]);
    const a = Math.floor(s.length * 0.2), b = Math.max(a + 1, Math.ceil(s.length * 0.8));
    const z = s.slice(a, b); const n = z.length;
    return [z.reduce((t, p) => t + p[0], 0) / n, z.reduce((t, p) => t + p[1], 0) / n, z.reduce((t, p) => t + p[2], 0) / n];
  };
  const sk = srednia(skora);
  // włosy: pas od góry kadru do linii włosów (nad owalem twarzy) i skronie
  const wl: [number, number, number, number][] = [];
  const gornaTwarzy = KADR.cy - KADR.ry;
  let nSrodek = 0, wSrodek = 0;
  // tło: górne narożniki kadru (poza owalem i włosami) — piksele podobne do tła nie są włosami
  const tlo: [number, number, number, number][] = [];
  for (let y = 0; y < Math.max(1, Math.floor(h * 0.08)); y++) for (const x0 of [0, w - Math.max(1, Math.floor(w * 0.08))]) for (let x = x0; x < x0 + Math.max(1, Math.floor(w * 0.08)); x++) { const p = pik(x, y); tlo.push([p[0], p[1], p[2], 0]); }
  const tloK: [number, number, number] = tlo.length ? [tlo.reduce((s, p) => s + p[0], 0) / tlo.length, tlo.reduce((s, p) => s + p[1], 0) / tlo.length, tlo.reduce((s, p) => s + p[2], 0) / tlo.length] : [-999, -999, -999];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    const pas = v > gornaTwarzy - 0.12 && v < gornaTwarzy + 0.06 && Math.abs(u - 0.5) < KADR.rx * 0.95;
    const skron = v > gornaTwarzy && v < KADR.oczy && Math.abs(Math.abs(u - 0.5) - KADR.rx * 1.02) < 0.04;
    if (!pas && !skron) continue;
    const srodek = v > gornaTwarzy - 0.05 && v < gornaTwarzy + 0.03 && Math.abs(u - 0.5) < KADR.rx * 0.6; // nad środkiem czoła
    if (srodek) nSrodek++;
    const p = pik(x, y);
    if (odlegloscBarw(p, sk) < 30) continue; // to jeszcze skóra (czoło, łysina); blond bywa blisko skóry — próg ciasny
    if (odlegloscBarw(p, tloK) < 60) continue; // tło za głową
    if (tlo.length && odcinek(p, sk, tloK) < 22) continue; // brzeg twarzy: mieszanina skóry i tła (miniatura, kompresja), nie włosy
    const jas = 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2];
    wl.push([p[0], p[1], p[2], jas]); if (srodek) wSrodek++;
  }
  const maloWlosow = wSrodek < nSrodek * 0.25; // nad środkiem czoła skóra albo tło → łysy/ogolony (brzegi po bokach to mieszanina, nie włosy)
  // łysy/ogolony: kolor włosów z zarostu (broda, wąsy) — piksele dolnej części owalu wyraźnie inne niż skóra i tło
  const zar: [number, number, number, number][] = [];
  if (maloWlosow) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h; if (v < KADR.cy + KADR.ry * 0.2 || v > KADR.cy + KADR.ry * 1.0 || Math.abs(u - 0.5) > KADR.rx * 0.8) continue;
    const p = pik(x, y); if (odlegloscBarw(p, sk) < 60 || odlegloscBarw(p, tloK) < 60) continue;
    zar.push([p[0], p[1], p[2], 0.3 * p[0] + 0.59 * p[1] + 0.11 * p[2]]);
  }
  const wlK: [number, number, number] = !maloWlosow ? srednia(wl) : zar.length > (w * h) * 0.01 ? srednia(zar) : [sk[0] * 0.55, sk[1] * 0.5, sk[2] * 0.48];
  const ob = obrysWlosow(pik, w, h, sk, wlK, tloK, maloWlosow && zar.length <= (w * h) * 0.01);
  return {
    ...ob,
    skora: naHex(...sk), wlosy: naHex(...wlK),
    skoraIdx: najblizszyIndeks(sk, KOLORY_SKORY), wlosyIdx: najblizszyIndeks(wlK, KOLORY_WLOSOW),
    probki: skora.length,
  };
}

/**
 * Fryzura i zarost z obrysu zdjęcia (bez modeli ML): maska włosów = piksele bliżej koloru włosów niż skóry i tła.
 * Długość/objętość — jak wysoko nad linią owalu sięgają włosy; dłuższe — włosy po bokach poniżej linii oczu;
 * zakola — skóra w kątach czoła przy włosach na środku; zarost — ciemne (włosowe) piksele na brodzie i nad wargą.
 */
function obrysWlosow(pik: (x: number, y: number) => [number, number, number], w: number, h: number, sk: [number, number, number], wl: [number, number, number], tlo: [number, number, number], brak: boolean): Pick<KoloryWizerunku, "stylIdx" | "zarostIdx" | "obrys"> {
  const wlos = (p: [number, number, number]) => {
    const dW = odlegloscBarw(p, wl), dS = odlegloscBarw(p, sk), dT = odlegloscBarw(p, tlo);
    return !brak && dW < dS && dW < dT && dW < 140;
  };
  const udzial = (f: (u: number, v: number) => boolean, g: (p: [number, number, number]) => boolean) => {
    let n = 0, t = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h; if (!f(u, v)) continue; n++; if (g(pik(x, y))) t++; }
    return n ? t / n : 0;
  };
  const gora = KADR.cy - KADR.ry;
  const pokrycie = udzial((u, v) => v > gora - 0.03 && v < gora + 0.07 && Math.abs(u - 0.5) < KADR.rx * 0.6, wlos);
  // wysokość: najwyższy wiersz w pasie środkowym z >35% włosów
  let szczyt = gora;
  for (let y = 0; y < h; y++) { const v = y / h; if (v > gora + 0.05) break; let n = 0, t = 0; for (let x = Math.floor(w * (0.5 - KADR.rx * 0.5)); x < w * (0.5 + KADR.rx * 0.5); x++) { n++; if (wlos(pik(x, y))) t++; } if (n && t / n > 0.35) { szczyt = v; break; } }
  const objetosc = Math.max(0, gora - szczyt);
  const boki = udzial((u, v) => v > KADR.oczy + 0.05 && v < KADR.cy + KADR.ry * 0.7 && Math.abs(u - 0.5) > KADR.rx * 1.02 && Math.abs(u - 0.5) < KADR.rx * 1.4, wlos);
  const katy = udzial((u, v) => v > gora + 0.02 && v < gora + 0.09 && Math.abs(Math.abs(u - 0.5) - KADR.rx * 0.62) < 0.05, (p) => odlegloscBarw(p, sk) < 45);
  const zakola = pokrycie > 0.25 ? katy : 0;
  const broda = udzial((u, v) => v > KADR.cy + KADR.ry * 0.62 && v < KADR.cy + KADR.ry * 0.95 && Math.abs(u - 0.5) < KADR.rx * 0.6, wlos);
  const wasy = udzial((u, v) => v > KADR.cy + KADR.ry * 0.22 && v < KADR.cy + KADR.ry * 0.36 && Math.abs(u - 0.5) < 0.07, wlos);
  let stylIdx: number;
  if (pokrycie < 0.18 && objetosc < 0.02) stylIdx = 3; // łysy / ogolony
  else if (boki > 0.4) stylIdx = 5; // dłuższe włosy (do żuchwy i niżej)
  else if (objetosc > 0.1 && pokrycie > 0.6) stylIdx = 4; // objętość (afro, loki, wysoka fryzura)
  else if (objetosc < 0.025) stylIdx = zakola > 0.5 ? 3 : 1; // przy skórze; mocne zakola → ogolona
  else if (objetosc < 0.06) stylIdx = 0;
  else stylIdx = zakola > 0.5 ? 0 : 2;
  const zarostIdx = broda > 0.45 ? 2 : wasy > 0.5 && broda > 0.15 ? 3 : broda > 0.18 || wasy > 0.35 ? 1 : 0;
  const z2 = (x: number) => Math.round(x * 100) / 100;
  return { stylIdx, zarostIdx, obrys: { pokrycie: z2(pokrycie), objetosc: z2(objetosc), boki: z2(boki), zakola: z2(zakola), broda: z2(broda), wasy: z2(wasy) } };
}
