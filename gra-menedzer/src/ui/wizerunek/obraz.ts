// Generator wizerunku — obróbka zdjęcia na urządzeniu (canvas 2D, web): kadr na twarz (przesunięcie, przybliżenie, obrót),
// wersja 512 px do 3D i dużych portretów, miniatura 128 px do list, analiza kolorów, automatyczny kadr przez FaceDetector
// (Shape Detection API przeglądarki — działa lokalnie). Żadnych zewnętrznych modeli ani zapytań sieciowych.
import { analizujKolory, KADR } from "./kolory";
import type { RekordWizerunku } from "./rejestr";

export const ROZMIAR_DUZY = 512, ROZMIAR_MINI = 128;
/** Kadr: przesunięcie środka zdjęcia (ułamek boku kadru), przybliżenie (1 = zdjęcie wypełnia kadr), obrót w stopniach. */
export interface Kadr { x: number; y: number; zoom: number; obrot: number; auto?: boolean }
export const KADR_DOMYSLNY: Kadr = { x: 0, y: 0, zoom: 1, obrot: 0 };

/** FNV-1a z napisu (klucz treści zdjęcia). */
export function haszTekstu(t: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i += 7) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return (h >>> 0).toString(36) + t.length.toString(36);
}

export function wczytajObraz(uri: string): Promise<HTMLImageElement> {
  return new Promise((ok, zle) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => zle(new Error("Nie udało się odczytać zdjęcia.")); img.src = uri; });
}

/** Rysuje kadr zdjęcia na kwadratowym płótnie N×N (ta sama geometria co podgląd w edytorze). */
export function narysujKadr(img: HTMLImageElement | HTMLCanvasElement, kadr: Kadr, N: number): HTMLCanvasElement {
  const iw = (img as HTMLImageElement).naturalWidth || img.width, ih = (img as HTMLImageElement).naturalHeight || img.height;
  const c = document.createElement("canvas"); c.width = N; c.height = N;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, N, N);
  ctx.imageSmoothingEnabled = true; (ctx as CanvasRenderingContext2D & { imageSmoothingQuality?: string }).imageSmoothingQuality = "high";
  const s0 = N / Math.min(iw, ih);
  ctx.translate(N / 2 + kadr.x * N, N / 2 + kadr.y * N);
  ctx.rotate((kadr.obrot * Math.PI) / 180);
  ctx.scale(s0 * kadr.zoom, s0 * kadr.zoom);
  ctx.drawImage(img, -iw / 2, -ih / 2);
  return c;
}

/** Kadr → rekord wizerunku (512 px + 128 px + kolory). Klucz z treści (to samo zdjęcie i kadr = ten sam klucz). */
export function rekordZKadru(img: HTMLImageElement, kadr: Kadr): RekordWizerunku {
  const duzeC = narysujKadr(img, kadr, ROZMIAR_DUZY);
  const duze = duzeC.toDataURL("image/jpeg", 0.86);
  const miniC = document.createElement("canvas"); miniC.width = ROZMIAR_MINI; miniC.height = ROZMIAR_MINI;
  const mctx = miniC.getContext("2d")!; mctx.imageSmoothingEnabled = true; mctx.drawImage(duzeC, 0, 0, ROZMIAR_MINI, ROZMIAR_MINI);
  const mini = miniC.toDataURL("image/jpeg", 0.8);
  const k = analizujKolory(mctx.getImageData(0, 0, ROZMIAR_MINI, ROZMIAR_MINI).data, ROZMIAR_MINI, ROZMIAR_MINI);
  return { klucz: "wiz:" + haszTekstu(duze), duze, mini, skora: k.skora, wlosy: k.wlosy, skoraIdx: k.skoraIdx, wlosyIdx: k.wlosyIdx, stylIdx: k.stylIdx, zarostIdx: k.zarostIdx, kadr: { ...kadr }, utworzono: Date.now() };
}

/** Czy przeglądarka ma wbudowany wykrywacz twarzy (Shape Detection API). */
export function maWykrywaczTwarzy(): boolean { return typeof window !== "undefined" && "FaceDetector" in window; }

/**
 * Automatyczny kadr: FaceDetector (lokalnie, bez sieci) → owal twarzy w kadrze (KADR). Bez wykrywacza albo bez twarzy → null
 * (edytor zostaje przy środku zdjęcia i ręcznej korekcie).
 */
export async function kadrAutomatyczny(img: HTMLImageElement): Promise<Kadr | null> {
  if (!maWykrywaczTwarzy()) return null;
  try {
    const FD = (window as unknown as { FaceDetector: new (o: object) => { detect(i: CanvasImageSource): Promise<{ boundingBox: DOMRectReadOnly; landmarks?: { type: string; locations: { x: number; y: number }[] }[] }[]> } }).FaceDetector;
    const twarze = await new FD({ fastMode: false, maxDetectedFaces: 3 }).detect(img);
    if (!twarze.length) return null;
    const t = twarze.reduce((a, b) => (b.boundingBox.width * b.boundingBox.height > a.boundingBox.width * a.boundingBox.height ? b : a));
    const iw = img.naturalWidth, ih = img.naturalHeight, s0 = 1 / Math.min(iw, ih);
    // ramka wykrywacza obejmuje brwi–brodę; owal kadru (2·ry) ma objąć czoło do linii włosów → ramka ≈ 0,8 wysokości owalu
    const bb = t.boundingBox, fh = bb.height / 0.8;
    const zoom = Math.max(0.3, Math.min(8, (2 * KADR.ry) / (fh * s0)));
    // obrót z oczu (punkty charakterystyczne, gdy przeglądarka je zwraca)
    let obrot = 0;
    const oczy = t.landmarks?.filter((l) => l.type === "eye").map((l) => l.locations[0]).filter(Boolean) ?? [];
    if (oczy.length === 2) { const [a, b] = oczy[0].x < oczy[1].x ? oczy : [oczy[1], oczy[0]]; obrot = -(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI; }
    const fx = bb.x + bb.width / 2, fy = bb.y + bb.height / 2 - bb.height * 0.08; // środek owalu nieco wyżej (czoło)
    // położenie środka twarzy po obrocie i skali względem środka zdjęcia
    const r = (obrot * Math.PI) / 180, dx = (fx - iw / 2) * s0 * zoom, dy = (fy - ih / 2) * s0 * zoom;
    const rx = dx * Math.cos(r) - dy * Math.sin(r), ry = dx * Math.sin(r) + dy * Math.cos(r);
    return { x: KADR.cx - 0.5 - rx, y: KADR.cy - 0.5 - ry, zoom, obrot, auto: true };
  } catch { return null; }
}

/** Stare zdjęcie (data URI z dawnych zapisów, ~160 px): środek kadru → rekord 512/128 z kolorami. */
export async function rekordZeStaregoZdjecia(uri: string, klucz: string): Promise<RekordWizerunku | null> {
  try { const img = await wczytajObraz(uri); const r = rekordZKadru(img, { ...KADR_DOMYSLNY }); return { ...r, klucz }; } catch { return null; }
}
