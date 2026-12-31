// G41 (sesja 7, wzór gracza 25.12: „w tle BARWY KLUBU ORAZ HERB jako znak wodny, na wierzchu „C” i znak rozgrywek”) — rysunek na
// płótnie tekstury opaski (wyglad3d2110.teksturaOpaskiKapitana) i na płaskim nadruku rękawa (wzorStroju.malujElement „opaska”).
//   TŁO: OBIE barwy drużyny (pasy: zewnętrzne w barwie odcinającej się od rękawu, środkowy w drugiej — tloOpaski) + herb drużyny
//   jako DUŻY znak wodny TON W TON (sylwetka herbu w barwie pasu ±14%, z delikatnym rysunkiem herbu w środku) — na środku strony
//   do kamery, ZA „C” i znakiem rozgrywek, powtórzony dookoła;
//   PIERWSZY PLAN: „C” i OBOK znak rozgrywek — TEN SAM obraz co naszywka na prawym rękawie (naszywkiObraz.naszywkaProjektu ←
//   generatorNaszywek.naszywkaMeczu: sam zmienia się po awansie/spadku, w pucharze, UEFA, kadrze, futsalu, plaży), pełne kolory,
//   ostry; „C” i znak podobnej wysokości (~3 cm), razem wyśrodkowane na ZEWNĘTRZNEJ stronie ramienia (u 0,25 — do kamery).
//   Znak, który zlewa się z opaską: obwódka haftu w kształcie znaku (naszywkiWektorowe.obwodkaHaftu / rysujZnakBezTla — jak naszywka
//   na rękawie), kolory logo bez zmian. W UEFA / kadrach zamiast znaku rozgrywek — herb OSTRY (jedno oznaczenie drużyny, UEFA 42.01h).
// Czyste płótno (bez three.js) — ten sam kod rysuje teksturę w grze i arkusz (scripts/opaska-kapitana).
import { kontrastKolorow, obwodkaHaftu, rysujZnakBezTla, wariantNaPodloze } from "../naszywkiWektorowe";
import { napisNaTle } from "../../engine/generatorNaszywek/rekawy";
import { tonWTon } from "../../engine/generatorBrandinguLig/opaskaKlubowa";

/** Znak rozgrywek na opasce (z NaszywkaProjektu prawego rękawa). */
export interface ZnakRozgrywekOpaski { uri: string; prop: number; pole?: boolean; kolor?: string; warianty?: { kolor: string; uri: string }[] }
export interface ZnakiOpaski { /** herb drużyny i tryb (wodny — tło ton w ton; ostry — obok „C”) */ herb?: { uri: string; tryb: "wodny" | "ostry" }; znakR?: ZnakRozgrywekOpaski }
type Obraz = HTMLImageElement;
export interface ObrazyOpaski { herb?: Obraz; znak?: Obraz; /** kolor średni herbu / znaku (gdy znak nie ma koloru z danych) */ kHerb?: string; kZnak?: string;
  /** G59: ramka nieprzezroczystych pikseli (ułamki 0–1: x0, y0, x1, y1) — wysokość optyczna znaku bez pustego marginesu obrazu */ rHerb?: [number, number, number, number]; rZnak?: [number, number, number, number] }

const pamiec = new Map<string, Promise<Obraz | undefined>>();
function wczytaj(uri: string | undefined): Promise<Obraz | undefined> {
  if (!uri || typeof Image === "undefined") return Promise.resolve(undefined);
  let p = pamiec.get(uri);
  if (!p) { p = new Promise((ok) => { const im = new Image(); if (!/^data:/.test(uri)) im.crossOrigin = "anonymous"; im.onload = () => ok(im); im.onerror = () => ok(undefined); im.src = uri; }); pamiec.set(uri, p); if (pamiec.size > 64) pamiec.delete(pamiec.keys().next().value as string); }
  return p;
}
/** Kolor średni nieprzezroczystych pikseli (mała próbka) — do decyzji o obwódce, gdy dane nie mają koloru znaku. */
function kolorSredni(im: Obraz): string | undefined {
  try {
    const c = document.createElement("canvas"); c.width = 24; c.height = 24; const q = c.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings); if (!q) return undefined;
    q.drawImage(im, 0, 0, 24, 24); const d = q.getImageData(0, 0, 24, 24).data; let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    if (!n) return undefined; const h = (v: number) => Math.round(v / n).toString(16).padStart(2, "0"); return `#${h(r)}${h(g)}${h(b)}`;
  } catch { return undefined; } // płótno skażone (obraz z innej domeny) — bez próbki
}
/** G59: ramka treści obrazu (alfa > 24 na próbce 160 px) — znak rysowany bez pustego marginesu, „C” i znak tej samej wysokości. */
function ramkaTresci(im: Obraz): [number, number, number, number] | undefined {
  try {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; if (!iw || !ih) return undefined; const sk = 160 / Math.max(iw, ih), w = Math.max(1, Math.round(iw * sk)), h = Math.max(1, Math.round(ih * sk));
    const c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d", { willReadFrequently: true } as CanvasRenderingContext2DSettings); if (!q) return undefined;
    q.drawImage(im, 0, 0, w, h); const d = q.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return undefined; return [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h];
  } catch { return undefined; }
}
/** Obrazy znaków opaski (z pamięci podręcznej). */
export async function wczytajZnakiOpaski(z: ZnakiOpaski, kolorOpaski: string): Promise<ObrazyOpaski> {
  const uriZ = z.znakR ? (z.znakR.warianty?.length ? wariantNaPodloze(z.znakR.warianty, kolorOpaski).uri : z.znakR.uri) : undefined;
  const [herb, znak] = await Promise.all([wczytaj(z.herb?.uri), wczytaj(uriZ)]);
  return { herb, znak, kHerb: herb ? kolorSredni(herb) : undefined, kZnak: znak && !z.znakR?.kolor ? kolorSredni(znak) : undefined, rHerb: herb ? ramkaTresci(herb) : undefined, rZnak: znak ? ramkaTresci(znak) : undefined };
}
export const kluczZnakowOpaski = (z: ZnakiOpaski | undefined) => (z ? `${z.herb ? `${z.herb.tryb}:${z.herb.uri.slice(-48)}:${z.herb.uri.length}` : ""}|${z.znakR ? `${z.znakR.uri.slice(-48)}:${z.znakR.uri.length}` : ""}` : "");

/** Układ płótna opaski: szerokość/wysokość płótna (jednostki rysunku), środek zewnętrznej strony, lustro i rozciągnięcie poziome
 *  (obwód ramienia 0,29 m na W, szerokość 5 cm na H → poziomy piksel jest węższy niż pionowy o `sx`). */
export interface UkladOpaski { W: number; H: number; xC: number; sx: number; lustro: 1 | -1; font: number; /** strefy bez znaku wodnego (rzep) */ wolne: (x: number) => boolean;
  /** pion: -1 — tekstura bryły 3D (UV odwrócone w pionie), 1 — płaski nadruk rękawa */ pion?: 1 | -1;
  /** największa szerokość „C” + znak (jednostki płótna, po rozciągnięciu sx) — całość na widocznej stronie ramienia */ maxPlan?: number }

/** Tło opaski: barwa zewnętrzna (brzegi) i druga barwa (pas środkowy) — ułamki wysokości pasu środkowego. */
export interface TloOpaski { kolor: string; kolor2?: string }
export const PAS_SRODKOWY = [0.3, 0.7] as const;

// ——— G59 (sesja 7, gracz: „opaski ładniejsze, z wysokiej półki — układ bez zmian”): WARIANTY WYKOŃCZENIA ———
// Układ G41 zostaje we wszystkich (tło w obu barwach + herb jako duży znak wodny, na wierzchu „C” i znak rozgrywek). Zmienia się
// wykończenie: A — obecny wygląd (pasy 30/70, Arial Black), B — „dzianina premium” (tło w barwie głównej z CIENKIMI pasami akcentu
// i lamówką w drugiej barwie, prążek dzianiny, sportowe „C”, nadruk z głębią), C — „żakard satynowy” (pas środkowy z przejściem
// cienkich linii, satynowy splot skośny ton w ton, lamówka, sportowe „C”, nadruk z głębią). Gracz wybiera — domyślnie A.
// Poprawki dla wszystkich: gładkie proste brzegi (geometria i morfy — wyglad3d2110), mocniejszy herb w tle (SILA_HERBU).
export type WariantOpaski = "A" | "B" | "C";
/** Wariant domyślny (2.2.0: gracz wybiera wykończenie swojego klubu w Strojach — Klub.opaskaWariant). Podgląd: window.__wariantOpaski = "B" (render3d INIT). */
export const WARIANT_OPASKI: WariantOpaski = "A";
/** 2.2.0: podgląd (window) → wybór klubu (Klub.opaskaWariant) → domyślny. */
export function wariantOpaski(wybrany?: unknown): WariantOpaski { const jest = (w: unknown): w is WariantOpaski => w === "A" || w === "B" || w === "C"; const w = (globalThis as { __wariantOpaski?: unknown }).__wariantOpaski; return jest(w) ? w : jest(wybrany) ? wybrany : WARIANT_OPASKI; }
export const NAZWY_WARIANTOW: Record<WariantOpaski, string> = { A: "Klasyczna", B: "Dzianina z lamówką", C: "Żakard satynowy" };
/** G59: siła herbu w tle (ton w ton) — w 3D światło, splot i wypukłości zjadały różnicę (Lech prawie nieczytelny); 4K mocniej. */
export const SILA_HERBU = { zwykly: 0.21, mocny: 0.23, rysunek: 0.26 } as const; // sylwetka ton w ton + rysunek herbu w niej (było 0,17 / 0,2 / 0,11–0,14)
/** Najmniejszy kontrast sylwetki herbu do pasa pod nią (MODEL, dobrany na oko z arkusza). */ export const KONTRAST_HERBU = 1.6;
/** 2.2.0: barwa sylwetki herbu wodnego. Stała siła dawała bladą sylwetkę na barwach pośrednich (czerwień 1,29 : 1, błękit 1,24 : 1 — Constract, Cracovia):
 *  ton jest wzmacniany tylko tyle, ile brakuje do KONTRAST_HERBU, w stronę (jaśniej / ciemniej), która daje go mniejszą zmianą barwy. */
export function tonHerbu(kol: string, mocny: boolean): string {
  const o0 = mocny ? SILA_HERBU.mocny : SILA_HERBU.zwykly, t0 = tonWTon(kol, o0); if (kontrastKolorow(kol, t0) >= KONTRAST_HERBU) return t0;
  const c = [1, 3, 5].map((i) => parseInt(kol.slice(i, i + 2), 16)); if (kol.length !== 7 || c.some(Number.isNaN)) return t0;
  for (let o = o0; o <= 0.46; o += 0.02) for (const cel of [0, 255]) { const k = `#${c.map((v) => Math.round(v + (cel - v) * o).toString(16).padStart(2, "0")).join("")}`; if (kontrastKolorow(kol, k) >= KONTRAST_HERBU) return k; }
  return tonWTon(kol, 0.46);
}
/** Pasy tła wzdłuż opaski: [y0, y1, kolor] w jednostkach płótna (y od brzegu tekstury). Herb wodny barwi się osobno w każdym pasie. */
export function pasyTla(u: { H: number }, t: TloOpaski, w: WariantOpaski = "A"): [number, number, string][] {
  const H = u.H, k2 = t.kolor2; if (!k2) return [[0, H, t.kolor]];
  if (w === "B") { // barwa główna + dwa cienkie pasy akcentu (≈ 3 mm) i lamówka (≈ 2,5 mm) w drugiej barwie
    return [[0, H, t.kolor], [0, H * 0.055, k2], [H * 0.945, H, k2], [H * 0.17, H * 0.235, k2], [H * 0.765, H * 0.83, k2]]; }
  if (w === "C") { // pas środkowy z przejściem: linie coraz cieńsze ku brzegom (jak przejścia barw na koszulkach), lamówka
    const r: [number, number, string][] = [[0, H, t.kolor], [H * 0.34, H * 0.66, k2], [0, H * 0.05, k2], [H * 0.95, H, k2]];
    for (const [d, sz] of [[0.045, 0.03], [0.095, 0.02], [0.135, 0.012]] as const) { r.push([H * (0.34 - d - sz), H * (0.34 - d), k2], [H * (0.66 + d), H * (0.66 + d + sz), k2]); }
    return r; }
  return [[0, H, t.kolor], [H * PAS_SRODKOWY[0], H * PAS_SRODKOWY[1], k2]];
}
/** Tło dwubarwne: pasy wzdłuż opaski (A: zewnętrzne `kolor`, środkowy `kolor2`; B/C — pasyTla). */
export function tloOpaski(g: CanvasRenderingContext2D, u: UkladOpaski, t: TloOpaski, w: WariantOpaski = "A") {
  for (const [y0, y1, k] of pasyTla(u, t, w)) { g.fillStyle = k; g.fillRect(0, y0, u.W, y1 - y0); }
}
/** Kolory tła pod pierwszym planem (barwy pasów i ich odcienie ton w ton znaku wodnego) — do kontrastu „C” i obwódki znaku. */
export function koloryTla(t: TloOpaski, wodny: boolean, mocny = false): string[] {
  const b = [t.kolor, ...(t.kolor2 ? [t.kolor2] : [])];
  return wodny ? [...b, ...b.map((k) => tonHerbu(k, mocny))] : b;
}

/** Szerokość (jednostki pionowe) pierwszego planu: „C” + odstęp + znak — do wyśrodkowania. */
function planPierwszy(g: CanvasRenderingContext2D, u: UkladOpaski, napis: string, znak: { prop: number } | null) {
  g.font = `900 ${u.font}px 'Arial Black', Arial, sans-serif`;
  const wC = napis ? g.measureText(napis).width : 0, hZ = u.font * 0.74, wZ = znak ? Math.min(znak.prop * hZ, u.font * 1.25) : 0, hZr = znak ? wZ / znak.prop : 0, gap = napis && znak ? u.font * 0.16 : 0;
  return { wC, wZ, hZ: hZr, gap, razem: wC + gap + wZ };
}
const przyciete = (u: UkladOpaski) => u.maxPlan ?? 0.24 * u.W;
/** Znak wodny: DUŻA sylwetka herbu ton w ton (w barwie każdego pasu osobno) + rysunek herbu na ~12% w obrębie sylwetki —
 *  na środku strony do kamery (za „C” i znakiem) i powtórzony dookoła (co 1/3 obwodu), poza rzepem. */
export function herbWodny(g: CanvasRenderingContext2D, u: UkladOpaski, im: Obraz, tlo: TloOpaski | string, mocny: boolean, wariant: WariantOpaski = "A") {
  const t: TloOpaski = typeof tlo === "string" ? { kolor: tlo } : tlo;
  const prop = (im.naturalWidth || im.width) / Math.max(1, im.naturalHeight || im.height) || 1;
  const h = u.H * 1.15, w = Math.min(h * prop, u.W * 0.3 / u.sx); const hh = w / prop; // większy niż taśma (brzegi przycięte) — wystaje zza „C” i znaku
  const W = Math.ceil(w), Hh = Math.ceil(hh);
  if (typeof document === "undefined" || W < 1 || Hh < 1) return;
  const barwiona = (kol: string) => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; const q = c.getContext("2d"); if (!q) return null;
    q.drawImage(im, 0, 0, W, Hh); q.globalCompositeOperation = "source-in"; q.fillStyle = tonHerbu(kol, mocny); q.fillRect(0, 0, W, Hh);
    q.globalCompositeOperation = "source-atop"; q.globalAlpha = SILA_HERBU.rysunek; q.drawImage(im, 0, 0, W, Hh); return c; }; // rysunek herbu w sylwetce — nadal ton w ton (G59: wyraźniejszy)
  // G59: herb barwiony osobno w KAŻDYM pasie tła (pasyTla — także cienkie pasy akcentu wariantów B/C), późniejszy pas przykrywa
  const pasy = pasyTla(u, t, wariant), barw = new Map<string, HTMLCanvasElement | null>(); for (const [, , k] of pasy) if (!barw.has(k)) barw.set(k, barwiona(k));
  for (const x0 of [0, 1, 2, 3, 4].map((i) => u.xC + (i * u.W) / 5)) { // środek strony do kamery + co 1/5 obwodu (sąsiednie widać z boku)
    const x = ((x0 % u.W) + u.W) % u.W; if (x0 !== u.xC && !u.wolne(x)) continue;
    for (const [y0, y1, k] of pasy) { const c = barw.get(k); if (!c) continue;
      g.save(); g.beginPath(); g.rect(0, y0, u.W, y1 - y0); g.clip(); g.translate(x, u.H / 2); g.scale(u.lustro * u.sx, u.pion ?? -1); g.globalAlpha = 0.95; g.drawImage(c, -w / 2, -hh / 2, w, hh); g.restore(); }
  }
}

/** Wynik pierwszego planu (pomiar arkusza): ramka „C” w pikselach płótna, kolor i obwódka „C”, szerokość całości. */
export interface PomiarPlanu { ramkaC?: [number, number, number, number]; kolorNapisu: string; obwodkaNapisu?: string; szerokosc: number; skala: number;
  /** litera do maski pomiaru: macierz płótna, środek, krój; połowa grubości obwódki w pikselach płótna */ litera?: { m: [number, number, number, number, number, number]; cx: number; font: string; napis: string; obwodkaPx: number } }
/** Pierwszy plan: „C” (kolor z kontrastem ≥ 4,5 do KAŻDEJ barwy tła pod nim — inaczej obwódka w kontrze) i znak obok (obwódka
 *  haftu, gdy zlewa się z którąś barwą tła), razem wyśrodkowane na u.xC i zmniejszone tak, by całość mieściła się na widocznej stronie. */
export function pierwszyPlan(g: CanvasRenderingContext2D, u: UkladOpaski, o: { napis: string; kolorNapisu: string; kolor: string; kolor2?: string; obwodkaNapisu?: string; tla?: string[]; wariant?: WariantOpaski }, z: ZnakiOpaski, ob: ObrazyOpaski): PomiarPlanu {
  if (o.wariant === "B" || o.wariant === "C") return pierwszyPlanPremium(g, u, o, z, ob);
  const ostry = z.herb?.tryb === "ostry" && ob.herb ? ob.herb : null;
  const im = ob.znak ?? ostry; const zr = ob.znak ? z.znakR : undefined;
  const prop = im ? (zr?.prop ?? ((im.naturalWidth || im.width) / Math.max(1, im.naturalHeight || im.height) || 1)) : 0;
  const p = planPierwszy(g, u, o.napis, im ? { prop } : null);
  const tla = o.tla ?? [o.kolor, ...(o.kolor2 ? [o.kolor2] : [])];
  // „C”: kolor i obwódka do najgorszej barwy tła (pasy + ton w ton znaku wodnego)
  const nt = (() => { const naj = Math.min(...tla.map((k) => kontrastKolorow(o.kolorNapisu, k))); if (naj >= 4.5 && !o.obwodkaNapisu) return { kolor: o.kolorNapisu };
    const a = napisNaTle(tla[0], tla[1]); const ocena = (k: string) => Math.min(...tla.map((x) => kontrastKolorow(k, x)));
    return ocena(a.kolor) >= 4.5 ? { kolor: a.kolor } : { kolor: a.kolor, obwodka: a.kolor === "#ffffff" ? "#141414" : "#ffffff" }; })();
  const skala = Math.min(1, przyciete(u) / Math.max(1, p.razem * u.sx));
  g.save(); g.translate(u.xC, u.H / 2); g.scale(u.lustro * u.sx * skala, (u.pion ?? -1) * skala);
  let x = -p.razem / 2; let ramkaC: PomiarPlanu["ramkaC"]; let litera: PomiarPlanu["litera"];
  if (o.napis) { g.font = `900 ${u.font}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    if (nt.obwodka) { g.strokeStyle = nt.obwodka; g.lineWidth = u.font * 0.1; g.strokeText(o.napis, x + p.wC / 2, 0); }
    g.fillStyle = nt.kolor; g.fillText(o.napis, x + p.wC / 2, 0);
    try { const m = g.getTransform(); const pk = [[x, -u.font * 0.42], [x + p.wC, u.font * 0.42]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]);
      ramkaC = [Math.min(pk[0][0], pk[1][0]), Math.min(pk[0][1], pk[1][1]), Math.max(pk[0][0], pk[1][0]), Math.max(pk[0][1], pk[1][1])];
      litera = { m: [m.a, m.b, m.c, m.d, m.e, m.f], cx: x + p.wC / 2, font: g.font, napis: o.napis, obwodkaPx: nt.obwodka ? Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * u.font * 0.05 : 0 }; } catch { /* płótno bez getTransform */ }
    x += p.wC + p.gap; }
  if (im) {
    const kz = zr ? (zr.warianty?.length ? wariantNaPodloze(zr.warianty, o.kolor).kolor : zr.kolor ?? ob.kZnak) : ob.kHerb;
    const pole = !!zr?.pole;
    // znak zlewa się z którąś barwą tła → obwódka haftu w kształcie znaku (jak naszywka na rękawie); pole własne — bez obwódki
    const obw = pole ? null : tla.map((k) => obwodkaHaftu(kz, k)).find((k) => !!k) ?? (kz ? null : kontrastKolorow("#ffffff", o.kolor) >= kontrastKolorow("#141414", o.kolor) ? "#ffffff" : "#141414");
    // ten sam układ co „C” (lustro i odwrócenie w pionie — mapowanie UV opaski oddaje obraz prosto na ramieniu)
    g.save(); g.translate(x + p.wZ / 2, 0); rysujZnakBezTla(g, im, -p.wZ / 2, -p.hZ / 2, p.wZ, p.hZ, obw, pole); g.restore();
  }
  g.restore();
  return { ramkaC, ...(litera ? { litera } : {}), kolorNapisu: nt.kolor, ...(nt.obwodka ? { obwodkaNapisu: nt.obwodka } : {}), szerokosc: p.razem * u.sx * skala, skala };
}

/** G59: sportowe „C” — własny krój blokowy, środek w (0, 0), wysokość h. 2.2.0: zaokrąglone też z prawej i z zagiętymi końcami
 *  (pierścień z przerwą) — wcześniej proste ramiona bez zagięcia z daleka wyglądały jak położone „U”. */
export function sciezkaC(g: CanvasRenderingContext2D, h: number): number {
  const H = h, W = h * 0.84, T = h * 0.24, ro = h * 0.36, ri = ro - T * 0.8, x0 = -W / 2, y0 = -H / 2, x1 = W / 2, y1 = H / 2, k = h * 0.17; // k — połowa przerwy
  g.beginPath(); g.moveTo(x1, -k); g.arcTo(x1, y0, x1 - ro, y0, ro); g.arcTo(x0, y0, x0, y0 + ro, ro); g.arcTo(x0, y1, x0 + ro, y1, ro); g.arcTo(x1, y1, x1, y1 - ro, ro); g.lineTo(x1, k);
  g.lineTo(x1 - T, k); g.arcTo(x1 - T, y1 - T, x1 - T - ri, y1 - T, Math.min(ri, H / 2 - T - k)); g.arcTo(x0 + T, y1 - T, x0 + T, y1 - T - ri, ri); g.arcTo(x0 + T, y0 + T, x0 + T + ri, y0 + T, ri); g.arcTo(x1 - T, y0 + T, x1 - T, -k, Math.min(ri, H / 2 - T - k)); g.lineTo(x1 - T, -k); g.closePath();
  return W;
}
/** G59 (warianty B/C): pierwszy plan „z wysokiej półki” — „C” sportowym krojem z cienką równą obwódką i znak rozgrywek TEJ SAMEJ
 *  wysokości optycznej (znak bez pustego marginesu obrazu — ramka treści), na jednej osi, odstęp = 0,22 wysokości, całość wyśrodkowana
 *  na zewnętrznej stronie ramienia i zmieszczona na widocznej stronie (nic nieucięte). Nadruk z głębią: miękki cień pod „C” i znakiem
 *  (światło z góry — w teksturze 3D „w dół ręki” to −y płótna). Kolory i obwódki — te same reguły kontrastu co wariant A. */
function pierwszyPlanPremium(g: CanvasRenderingContext2D, u: UkladOpaski, o: { napis: string; kolorNapisu: string; kolor: string; kolor2?: string; obwodkaNapisu?: string; tla?: string[] }, z: ZnakiOpaski, ob: ObrazyOpaski): PomiarPlanu {
  const ostry = z.herb?.tryb === "ostry" && ob.herb ? ob.herb : null;
  const im = ob.znak ?? ostry; const zr = ob.znak ? z.znakR : undefined; const rm = ob.znak ? ob.rZnak : ob.rHerb;
  const tla = o.tla ?? [o.kolor, ...(o.kolor2 ? [o.kolor2] : [])];
  const nt = (() => { const naj = Math.min(...tla.map((k) => kontrastKolorow(o.kolorNapisu, k))); if (naj >= 4.5 && !o.obwodkaNapisu) return { kolor: o.kolorNapisu } as { kolor: string; obwodka?: string };
    const a = napisNaTle(tla[0], tla[1]); const ocena = (k: string) => Math.min(...tla.map((x) => kontrastKolorow(k, x)));
    return ocena(a.kolor) >= 4.5 ? { kolor: a.kolor } : { kolor: a.kolor, obwodka: a.kolor === "#ffffff" ? "#141414" : "#ffffff" }; })();
  const h = u.font * 0.7; // 2.2.0: font 250 → ok. 68% taśmy; wysokość „C” = wysokość treści znaku (≈ 2/3 taśmy — margines na lamówkę i pasy)
  const sport = o.napis === "C";
  g.font = `900 ${u.font}px 'Arial Black', Arial, sans-serif`;
  const wC = !o.napis ? 0 : sport ? h * 0.84 : g.measureText(o.napis).width;
  // znak: wycinek treści (bez marginesu), szerokość z proporcji treści, najwyżej 1,6 h
  const iw = im ? im.naturalWidth || im.width : 0, ih = im ? im.naturalHeight || im.height : 0, r = rm ?? [0, 0, 1, 1];
  const propT = im ? (zr?.prop && !rm ? zr.prop : ((r[2] - r[0]) * iw) / Math.max(1e-6, (r[3] - r[1]) * ih)) : 0;
  const wZ = im ? Math.min(h * propT, h * 1.6) : 0, hZ = im ? wZ / propT : 0, gap = o.napis && im ? h * 0.22 : 0, razem = wC + gap + wZ;
  const skala = Math.min(1, przyciete(u) / Math.max(1, razem * u.sx));
  const kier = u.pion ?? -1; // „w dół ręki” na płótnie tekstury 3D: −y (flipY: górny wiersz płótna = v 1 = brzeg od łokcia)
  g.save(); g.translate(u.xC, u.H / 2); g.scale(u.lustro * u.sx * skala, (u.pion ?? -1) * skala);
  let x = -razem / 2; let ramkaC: PomiarPlanu["ramkaC"]; let litera: PomiarPlanu["litera"];
  const cien = (f: () => void) => { g.save(); g.shadowColor = "rgba(0,0,0,0.38)"; const m = g.getTransform?.(); const sc = m ? Math.hypot(m.a, m.b) : 1; g.shadowBlur = Math.max(1, h * 0.05 * sc); g.shadowOffsetY = h * 0.03 * sc * kier; g.shadowOffsetX = 0; f(); g.restore(); };
  if (o.napis) {
    const ow = h * 0.045; g.lineJoin = "miter"; g.miterLimit = 3;
    g.save(); g.translate(x + wC / 2, 0);
    const rysujNapis = (tryb: "obw" | "lit") => { if (sport) { sciezkaC(g, h); if (tryb === "obw") { g.lineWidth = ow * 2; g.stroke(); } else g.fill(); }
      else { g.textAlign = "center"; g.textBaseline = "middle"; if (tryb === "obw") { g.lineWidth = ow * 2; g.strokeText(o.napis, 0, 0); } else g.fillText(o.napis, 0, 0); } };
    const obw = nt.obwodka ?? null;
    cien(() => { if (obw) { g.strokeStyle = obw; rysujNapis("obw"); } else { g.fillStyle = nt.kolor; rysujNapis("lit"); } });
    if (obw) { g.strokeStyle = obw; rysujNapis("obw"); }
    g.fillStyle = nt.kolor; rysujNapis("lit");
    try { const m = g.getTransform(); const pk = [[-wC / 2, -h / 2], [wC / 2, h / 2]].map(([a, b]) => [m.a * a + m.c * b + m.e, m.b * a + m.d * b + m.f]);
      ramkaC = [Math.min(pk[0][0], pk[1][0]), Math.min(pk[0][1], pk[1][1]), Math.max(pk[0][0], pk[1][0]), Math.max(pk[0][1], pk[1][1])];
      if (!sport) litera = { m: [m.a, m.b, m.c, m.d, m.e, m.f], cx: 0, font: g.font, napis: o.napis, obwodkaPx: obw ? Math.min(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * ow : 0 }; } catch { /* płótno bez getTransform */ }
    g.restore(); x += wC + gap; }
  if (im && typeof document !== "undefined") {
    const kz = zr ? (zr.warianty?.length ? wariantNaPodloze(zr.warianty, o.kolor).kolor : zr.kolor ?? ob.kZnak) : ob.kHerb;
    const pole = !!zr?.pole;
    const obw = pole ? null : tla.map((k) => obwodkaHaftu(kz, k)).find((k) => !!k) ?? (kz ? null : kontrastKolorow("#ffffff", o.kolor) >= kontrastKolorow("#141414", o.kolor) ? "#ffffff" : "#141414");
    // wycinek treści obrazu (bez marginesu) w rozdzielczości rysunku
    const m = g.getTransform?.(); const sc = m ? Math.max(1, Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) : 1;
    const cw = Math.max(1, Math.ceil(wZ * sc * 1.5)), ch = Math.max(1, Math.ceil(hZ * sc * 1.5)), wyc = document.createElement("canvas"); wyc.width = cw; wyc.height = ch; const q = wyc.getContext("2d");
    // najpierw cały obraz na płótno o znanym rozmiarze (SVG bez stałego rozmiaru własnego — wycinek w ułamkach jak w ramkaTresci)
    const fw = Math.max(1, Math.round(cw / Math.max(0.01, r[2] - r[0]))), fh = Math.max(1, Math.round(ch / Math.max(0.01, r[3] - r[1]))), pel = document.createElement("canvas"); pel.width = fw; pel.height = fh; const qp = pel.getContext("2d");
    if (q && qp) { qp.imageSmoothingEnabled = true; qp.imageSmoothingQuality = "high"; qp.drawImage(im, 0, 0, fw, fh); q.drawImage(pel, r[0] * fw, r[1] * fh, (r[2] - r[0]) * fw, (r[3] - r[1]) * fh, 0, 0, cw, ch);
      g.save(); g.translate(x + wZ / 2, 0); cien(() => rysujZnakBezTla(g, wyc as unknown as Obraz, -wZ / 2, -hZ / 2, wZ, hZ, obw, pole)); g.restore(); }
  }
  g.restore();
  return { ramkaC, ...(litera ? { litera } : {}), kolorNapisu: nt.kolor, ...(nt.obwodka ? { obwodkaNapisu: nt.obwodka } : {}), szerokosc: razem * u.sx * skala, skala };
}
