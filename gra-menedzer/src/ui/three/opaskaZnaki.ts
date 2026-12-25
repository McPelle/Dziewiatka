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
export interface UkladOpaski { W: number; H: number; xC: number; sx: number; lustro: 1 | -1; font: number; /** strefy bez znaku wodnego (rzep) */ wolne: (x: number) => boolean;
  /** pion: -1 — tekstura bryły 3D (UV odwrócone w pionie), 1 — płaski nadruk rękawa */ pion?: 1 | -1;
  /** największa szerokość „C” + znak (jednostki płótna, po rozciągnięciu sx) — całość na widocznej stronie ramienia */ maxPlan?: number }

/** Tło opaski: barwa zewnętrzna (brzegi) i druga barwa (pas środkowy) — ułamki wysokości pasu środkowego. */
export interface TloOpaski { kolor: string; kolor2?: string }
export const PAS_SRODKOWY = [0.3, 0.7] as const;
/** Tło dwubarwne: pasy wzdłuż opaski (zewnętrzne `kolor`, środkowy `kolor2`). */
export function tloOpaski(g: CanvasRenderingContext2D, u: UkladOpaski, t: TloOpaski) {
  g.fillStyle = t.kolor; g.fillRect(0, 0, u.W, u.H);
  if (t.kolor2) { g.fillStyle = t.kolor2; g.fillRect(0, u.H * PAS_SRODKOWY[0], u.W, u.H * (PAS_SRODKOWY[1] - PAS_SRODKOWY[0])); }
}
/** Kolory tła pod pierwszym planem (barwy pasów i ich odcienie ton w ton znaku wodnego) — do kontrastu „C” i obwódki znaku. */
export function koloryTla(t: TloOpaski, wodny: boolean, mocny = false): string[] {
  const b = [t.kolor, ...(t.kolor2 ? [t.kolor2] : [])];
  return wodny ? [...b, ...b.map((k) => tonWTon(k, mocny ? 0.2 : 0.17))] : b;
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
export function herbWodny(g: CanvasRenderingContext2D, u: UkladOpaski, im: Obraz, tlo: TloOpaski | string, mocny: boolean) {
  const t: TloOpaski = typeof tlo === "string" ? { kolor: tlo } : tlo;
  const prop = (im.naturalWidth || im.width) / Math.max(1, im.naturalHeight || im.height) || 1;
  const h = u.H * 1.15, w = Math.min(h * prop, u.W * 0.3 / u.sx); const hh = w / prop; // większy niż taśma (brzegi przycięte) — wystaje zza „C” i znaku
  const W = Math.ceil(w), Hh = Math.ceil(hh);
  if (typeof document === "undefined" || W < 1 || Hh < 1) return;
  const barwiona = (kol: string) => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; const q = c.getContext("2d"); if (!q) return null;
    q.drawImage(im, 0, 0, W, Hh); q.globalCompositeOperation = "source-in"; q.fillStyle = tonWTon(kol, mocny ? 0.2 : 0.17); q.fillRect(0, 0, W, Hh);
    q.globalCompositeOperation = "source-atop"; q.globalAlpha = mocny ? 0.14 : 0.11; q.drawImage(im, 0, 0, W, Hh); return c; }; // rysunek herbu w sylwetce — nadal ton w ton
  const c1 = barwiona(t.kolor), c2 = t.kolor2 ? barwiona(t.kolor2) : null; if (!c1) return;
  const pas = [u.H * PAS_SRODKOWY[0], u.H * PAS_SRODKOWY[1]];
  for (const x0 of [0, 1, 2, 3, 4].map((i) => u.xC + (i * u.W) / 5)) { // środek strony do kamery + co 1/5 obwodu (sąsiednie widać z boku)
    const x = ((x0 % u.W) + u.W) % u.W; if (x0 !== u.xC && !u.wolne(x)) continue;
    for (const [c, klip] of [[c1, (q: CanvasRenderingContext2D) => { q.rect(0, 0, u.W, pas[0]); q.rect(0, pas[1], u.W, u.H - pas[1]); }], [c2, (q: CanvasRenderingContext2D) => q.rect(0, pas[0], u.W, pas[1] - pas[0])]] as const) {
      if (!c) continue; const kc = c2 ? klip : (q: CanvasRenderingContext2D) => q.rect(0, 0, u.W, u.H);
      g.save(); g.beginPath(); kc(g); g.clip(); g.translate(x, u.H / 2); g.scale(u.lustro * u.sx, u.pion ?? -1); g.globalAlpha = 0.95; g.drawImage(c, -w / 2, -hh / 2, w, hh); g.restore();
      if (!c2) break;
    }
  }
}

/** Wynik pierwszego planu (pomiar arkusza): ramka „C” w pikselach płótna, kolor i obwódka „C”, szerokość całości. */
export interface PomiarPlanu { ramkaC?: [number, number, number, number]; kolorNapisu: string; obwodkaNapisu?: string; szerokosc: number; skala: number;
  /** litera do maski pomiaru: macierz płótna, środek, krój; połowa grubości obwódki w pikselach płótna */ litera?: { m: [number, number, number, number, number, number]; cx: number; font: string; napis: string; obwodkaPx: number } }
/** Pierwszy plan: „C” (kolor z kontrastem ≥ 4,5 do KAŻDEJ barwy tła pod nim — inaczej obwódka w kontrze) i znak obok (obwódka
 *  haftu, gdy zlewa się z którąś barwą tła), razem wyśrodkowane na u.xC i zmniejszone tak, by całość mieściła się na widocznej stronie. */
export function pierwszyPlan(g: CanvasRenderingContext2D, u: UkladOpaski, o: { napis: string; kolorNapisu: string; kolor: string; kolor2?: string; obwodkaNapisu?: string; tla?: string[] }, z: ZnakiOpaski, ob: ObrazyOpaski): PomiarPlanu {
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
