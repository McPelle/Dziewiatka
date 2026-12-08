// Naszywki BEZ TŁA, maksymalnie ostre: wektorowy znak Betclic (czerwone pole oryginału usunięte) i wektorowe naszywki Betclic
// 1./2./3. Ligi (src/data/naszywkiWektor.ts ← scripts/naszywki-wektor/wektoryzuj.py) oraz rysowanie naszywki bez plakietki na
// tkaninie (2D płótno tekstury stroju 3D): gdy znak zlewa się z koszulką, dostaje cienką haftowaną obwódkę w kontrze —
// nigdy prostokątne tło. Dobór wariantu koloru znaku (czerwony Betclic / biały / czarny) wg kontrastu z podłożem.
import { BETCLIC_CZERWONY, UKLAD_NASZYWKI_LIGI, WARSTWY_LIG, ZNAK_BETCLIC } from "../data/naszywkiWektor";
import { KOLOR_NASZYWEK } from "../data/kolorNaszywek";

export type KluczLigiWektor = keyof typeof WARSTWY_LIG;
const uriSvg = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);

/** SVG naszywki ligi (znak Betclic nad emblematem i napisem „N LIGA”), viewBox 184×200, bez tła. */
export function svgNaszywkiLigi(k: KluczLigiWektor, kolorZnaku = BETCLIC_CZERWONY): string {
  const { W, H, znakSzer, znakY } = UKLAD_NASZYWKI_LIGI; const zw = W * znakSzer, zs = zw / ZNAK_BETCLIC.w;
  const znak = `<path fill="${kolorZnaku}" transform="translate(${((W - zw) / 2).toFixed(2)} ${(H * znakY).toFixed(2)}) scale(${zs.toFixed(5)})" d="${ZNAK_BETCLIC.d}"/>`;
  const warstwy = WARSTWY_LIG[k].map(([kol, d]) => `<path fill="${kol}" fill-rule="evenodd" d="${d}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${znak}${warstwy}</svg>`;
}
const PAMIEC = new Map<string, string>();
/** data:URI naszywki ligi (pamięć: jedno kodowanie na klucz). */
export function uriNaszywkiLigi(k: KluczLigiWektor): { uri: string; prop: number } {
  let u = PAMIEC.get(k); if (!u) { u = uriSvg(svgNaszywkiLigi(k)); PAMIEC.set(k, u); }
  return { uri: u, prop: UKLAD_NASZYWKI_LIGI.W / UKLAD_NASZYWKI_LIGI.H };
}
/** Sam znak Betclic (wordmark) w zadanym kolorze — śliniak sponsora tytularnego 1./2./3. Ligi. */
export function uriZnakuBetclic(kolor: string = BETCLIC_CZERWONY): { uri: string; prop: number } {
  const k = `znak:${kolor}`; let u = PAMIEC.get(k);
  if (!u) { u = uriSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ZNAK_BETCLIC.w} ${ZNAK_BETCLIC.h}"><path fill="${kolor}" d="${ZNAK_BETCLIC.d}"/></svg>`); PAMIEC.set(k, u); }
  return { uri: u, prop: ZNAK_BETCLIC.w / ZNAK_BETCLIC.h };
}
/** Warianty koloru znaku Betclic na koszulkę (kolejność = preferencja marki: czerwony, potem biały, czarny). */
export function wariantyZnakuBetclic(): { kolor: string; uri: string }[] {
  return [BETCLIC_CZERWONY, "#ffffff", "#141414"].map((kolor) => ({ kolor, uri: uriZnakuBetclic(kolor).uri }));
}
export { BETCLIC_CZERWONY };

// ——— kontrast WCAG ———
const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
function lum(hex: string): number {
  const x = hex.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6);
  const n = parseInt(f, 16); if (!Number.isFinite(n)) return 0.5;
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}
export function kontrastKolorow(a: string, b: string): number { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

/** Wariant znaku dla podłoża: pierwszy z kontrastem ≥ 3:1 (czytelny znak), inaczej najbardziej kontrastowy. */
export function wariantNaPodloze<T extends { kolor: string }>(warianty: T[], podloze: string): T {
  return warianty.find((w) => kontrastKolorow(w.kolor, podloze) >= 3) ?? warianty.reduce((a, b) => (kontrastKolorow(b.kolor, podloze) > kontrastKolorow(a.kolor, podloze) ? b : a));
}
/** Kolor dominujący sylwetki emblematu z pliku assets/ligi (scripts/naszywki-wektor/kolory.py). */
export function kolorEmblematu(plik: string | undefined): string | undefined { return plik ? KOLOR_NASZYWEK[plik] : undefined; }

/** Obwódka haftu dla znaku bez tła: null, gdy znak odcina się od podłoża (≥ 2:1); inaczej biel albo czerń — ta, która
 *  lepiej odcina się JEDNOCZEŚNIE od znaku i od tkaniny. */
export function obwodkaHaftu(kolorZnaku: string | undefined, podloze: string): string | null {
  if (!kolorZnaku || kontrastKolorow(kolorZnaku, podloze) >= 2) return null;
  const ocena = (k: string) => Math.min(kontrastKolorow(k, kolorZnaku), kontrastKolorow(k, podloze));
  return ocena("#ffffff") >= ocena("#141414") ? "#ffffff" : "#141414";
}

type Obraz = CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width?: number | SVGAnimatedLength; height?: number | SVGAnimatedLength };
/** Rysuje znak naszywki bez tła w prostokącie (x, y, w, h) płótna; z obwódką haftu `obw` (grubość ~4% wysokości). Obwódka =
 *  sylwetka znaku przebarwiona na `obw` (osobne małe płótno, source-in) narysowana 12 razy wokół — kształt znaku, nie prostokąt. */
export function rysujZnakBezTla(g: CanvasRenderingContext2D, im: Obraz, x: number, y: number, w: number, h: number, obw: string | null) {
  if (obw && typeof document !== "undefined") {
    const r = Math.max(1, h * 0.04), W = Math.ceil(w), H = Math.ceil(h);
    if (W > 0 && H > 0) {
      const c = document.createElement("canvas"); c.width = W; c.height = H; const q = c.getContext("2d");
      if (q) {
        q.imageSmoothingEnabled = true; q.imageSmoothingQuality = "high";
        q.drawImage(im, 0, 0, W, H); q.globalCompositeOperation = "source-in"; q.fillStyle = obw; q.fillRect(0, 0, W, H);
        for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; g.drawImage(c, x + Math.cos(t) * r, y + Math.sin(t) * r, w, h); }
      }
    }
  }
  g.drawImage(im, x, y, w, h);
}
