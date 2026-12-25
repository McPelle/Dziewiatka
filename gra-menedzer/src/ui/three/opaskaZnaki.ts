// G41 (sesja 7, wybór gracza 25.12): znaki na opasce kapitana — rysunek na płótnie tekstury opaski (wyglad3d2110.teksturaOpaskiKapitana).
//   TŁO: herb drużyny jako znak wodny TON W TON (sylwetka herbu w kolorze opaski ±12%, z delikatnym rysunkiem herbu w środku);
//   PIERWSZY PLAN: „C” i OBOK znak rozgrywek — TEN SAM obraz co naszywka na prawym rękawie (naszywkiObraz.naszywkaProjektu ←
//   generatorNaszywek.naszywkaMeczu: sam zmienia się po awansie/spadku, w pucharze, UEFA, kadrze, futsalu, plaży), pełne kolory,
//   ostry; „C” i znak podobnej wysokości (~3 cm), razem wyśrodkowane na ZEWNĘTRZNEJ stronie ramienia (u 0,25 — do kamery).
//   Znak, który zlewa się z opaską: obwódka haftu w kształcie znaku (naszywkiWektorowe.obwodkaHaftu / rysujZnakBezTla — jak naszywka
//   na rękawie), kolory logo bez zmian. W UEFA / kadrach zamiast znaku rozgrywek — herb OSTRY (jedno oznaczenie drużyny, UEFA 42.01h).
// Czyste płótno (bez three.js) — ten sam kod rysuje teksturę w grze i arkusz (scripts/opaska-kapitana).
import { kontrastKolorow, obwodkaHaftu, rysujZnakBezTla, wariantNaPodloze } from "../naszywkiWektorowe";
import { tonWTon } from "../../engine/generatorBrandinguLig/opaskaKlubowa";

/** Znak rozgrywek na opasce (z NaszywkaProjektu prawego rękawa). */
export interface ZnakRozgrywekOpaski { uri: string; prop: number; pole?: boolean; kolor?: string; warianty?: { kolor: string; uri: string }[] }
export interface ZnakiOpaski { /** herb drużyny i tryb (wodny — tło ton w ton; ostry — obok „C”) */ herb?: { uri: string; tryb: "wodny" | "ostry" }; znakR?: ZnakRozgrywekOpaski }
type Obraz = HTMLImageElement;
export interface ObrazyOpaski { herb?: Obraz; znak?: Obraz; /** kolor średni herbu / znaku (gdy znak nie ma koloru z danych) */ kHerb?: string; kZnak?: string }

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
/** Obrazy znaków opaski (z pamięci podręcznej). */
export async function wczytajZnakiOpaski(z: ZnakiOpaski, kolorOpaski: string): Promise<ObrazyOpaski> {
  const uriZ = z.znakR ? (z.znakR.warianty?.length ? wariantNaPodloze(z.znakR.warianty, kolorOpaski).uri : z.znakR.uri) : undefined;
  const [herb, znak] = await Promise.all([wczytaj(z.herb?.uri), wczytaj(uriZ)]);
  return { herb, znak, kHerb: herb ? kolorSredni(herb) : undefined, kZnak: znak && !z.znakR?.kolor ? kolorSredni(znak) : undefined };
}
export const kluczZnakowOpaski = (z: ZnakiOpaski | undefined) => (z ? `${z.herb ? `${z.herb.tryb}:${z.herb.uri.slice(-48)}:${z.herb.uri.length}` : ""}|${z.znakR ? `${z.znakR.uri.slice(-48)}:${z.znakR.uri.length}` : ""}` : "");

/** Układ płótna opaski: szerokość/wysokość płótna (jednostki rysunku), środek zewnętrznej strony, lustro i rozciągnięcie poziome
 *  (obwód ramienia 0,29 m na W, szerokość 5 cm na H → poziomy piksel jest węższy niż pionowy o `sx`). */
export interface UkladOpaski { W: number; H: number; xC: number; sx: number; lustro: 1 | -1; font: number; /** strefy bez znaku wodnego */ wolne: (x: number) => boolean }

/** Szerokość (jednostki pionowe) pierwszego planu: „C” + odstęp + znak — do wyśrodkowania. */
function planPierwszy(g: CanvasRenderingContext2D, u: UkladOpaski, napis: string, znak: { prop: number } | null) {
  g.font = `900 ${u.font}px 'Arial Black', Arial, sans-serif`;
  const wC = napis ? g.measureText(napis).width : 0, hZ = u.font * 0.74, wZ = znak ? Math.min(znak.prop * hZ, u.font * 1.25) : 0, hZr = znak ? wZ / znak.prop : 0, gap = napis && znak ? u.font * 0.16 : 0;
  return { wC, wZ, hZ: hZr, gap, razem: wC + gap + wZ };
}
/** Znak wodny: sylwetka herbu ton w ton + rysunek herbu na 10% (tylko w obrębie sylwetki) — w kilku miejscach obwodu, poza „C”. */
export function herbWodny(g: CanvasRenderingContext2D, u: UkladOpaski, im: Obraz, kolorOpaski: string, mocny: boolean) {
  const prop = (im.naturalWidth || im.width) / Math.max(1, im.naturalHeight || im.height) || 1;
  const h = u.H * 0.7, w = h * prop; const W = Math.ceil(w), Hh = Math.ceil(h);
  if (typeof document === "undefined" || W < 1 || Hh < 1) return;
  const c = document.createElement("canvas"); c.width = W; c.height = Hh; const q = c.getContext("2d"); if (!q) return;
  q.drawImage(im, 0, 0, W, Hh); q.globalCompositeOperation = "source-in"; q.fillStyle = tonWTon(kolorOpaski, mocny ? 0.16 : 0.11); q.fillRect(0, 0, W, Hh);
  q.globalCompositeOperation = "source-atop"; q.globalAlpha = mocny ? 0.14 : 0.1; q.drawImage(im, 0, 0, W, Hh); // rysunek herbu w sylwetce — nadal ton w ton
  for (const x of [0.5 * u.W, 0.08 * u.W, 0.66 * u.W]) {
    if (!u.wolne(x)) continue;
    g.save(); g.translate(x, u.H / 2); g.scale(u.lustro * u.sx, -1); g.globalAlpha = 0.95; g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
  }
}

/** Pierwszy plan: „C” (kolor napisu z kontrastem ≥ 4,5 — rekawy.napisNa) i znak obok, razem wyśrodkowane na u.xC. */
export function pierwszyPlan(g: CanvasRenderingContext2D, u: UkladOpaski, o: { napis: string; kolorNapisu: string; kolor: string }, z: ZnakiOpaski, ob: ObrazyOpaski) {
  const ostry = z.herb?.tryb === "ostry" && ob.herb ? ob.herb : null;
  const im = ob.znak ?? ostry; const zr = ob.znak ? z.znakR : undefined;
  const prop = im ? (zr?.prop ?? ((im.naturalWidth || im.width) / Math.max(1, im.naturalHeight || im.height) || 1)) : 0;
  const p = planPierwszy(g, u, o.napis, im ? { prop } : null);
  g.save(); g.translate(u.xC, u.H / 2); g.scale(u.lustro * u.sx, -1);
  let x = -p.razem / 2;
  if (o.napis) { g.font = `900 ${u.font}px 'Arial Black', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = o.kolorNapisu; g.fillText(o.napis, x + p.wC / 2, 0); x += p.wC + p.gap; }
  if (im) {
    const kz = zr ? (zr.warianty?.length ? wariantNaPodloze(zr.warianty, o.kolor).kolor : zr.kolor ?? ob.kZnak) : ob.kHerb;
    const pole = !!zr?.pole;
    // znak zlewa się z opaską → obwódka haftu w kształcie znaku (jak naszywka na rękawie); pole własne — bez obwódki
    const obw = pole ? null : obwodkaHaftu(kz, o.kolor) ?? (kz ? null : kontrastKolorow("#ffffff", o.kolor) >= kontrastKolorow("#141414", o.kolor) ? "#ffffff" : "#141414");
    // ten sam układ co „C” (lustro i odwrócenie w pionie — mapowanie UV opaski oddaje obraz prosto na ramieniu)
    g.save(); g.translate(x + p.wZ / 2, 0); rysujZnakBezTla(g, im, -p.wZ / 2, -p.hZ / 2, p.wZ, p.hZ, obw, pole); g.restore();
  }
  g.restore();
}
