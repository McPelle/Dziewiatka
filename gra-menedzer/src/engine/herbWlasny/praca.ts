// Własny herb — przeglądarka: wczytanie pliku (bez sieci), Web Worker z silnikiem, zapis wyniku do data URI.
// Silnik (silnik.ts) trafia do workera jako tekst funkcji — bez osobnego pliku i bez zmian w konfiguracji Metro.
// Gdy Worker niedostępny (stara przeglądarka, blokada blob:), ten sam silnik działa w wątku głównym.
// PRYWATNOŚĆ: obraz nigdy nie opuszcza urządzenia — tylko File/Blob → canvas → tablice → data URI; zero fetch/XHR.
import { silnikHerbu, type ObrazRGBA, type OpcjeHerbu, type PostepHerbu, type WynikHerbu } from "./silnik";

export type { ObrazRGBA, OpcjeHerbu, PociagniecieHerbu, WynikHerbu } from "./silnik";
export const ETAPY_HERBU = ["Wczytuję…", "Rozpoznaję tło…", "Wycinam tło…", "Wygładzam krawędzie…", "Wyostrzam…", "Kadruję…", "Gotowe"];
/** Limit pliku (zdjęcie z aparatu ~5–15 MB) i boku po dekodowaniu (większe obrazy zmniejszane od razu — oszczędność pamięci). */
export const LIMIT_PLIKU = 30 * 1024 * 1024;
export const MAKS_BOK_DEKODU = 1024;
/** Limit zapisu herbu w grze (data URI w zapisie gry). 256 px + margines jak oryginały — typowo 15–60 KB. */
export const LIMIT_ZAPISU = 180 * 1024;
export const AKCEPTOWANE = "image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg";

export type RodzajPliku = "png" | "jpg" | "webp" | "svg" | "gif" | "bmp";
/** Rozpoznanie po zawartości (nie po rozszerzeniu): PNG, JPEG, WebP, SVG (+ GIF/BMP, które przeglądarka i tak dekoduje). */
export function rodzajPliku(b: Uint8Array): RodzajPliku | null {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "gif";
  if (b.length >= 2 && b[0] === 0x42 && b[1] === 0x4d) return "bmp";
  let t = ""; for (let i = 0; i < Math.min(b.length, 2048); i++) t += String.fromCharCode(b[i]);
  if (/<svg[\s>]/i.test(t)) return "svg";
  return null;
}

export class BladHerbu extends Error {}

function plotno(w: number, h: number): HTMLCanvasElement { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function obrazZUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, zle) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = () => zle(new BladHerbu("Nie udało się odczytać obrazu.")); i.src = url; });
}

/** Plik gracza → obraz RGBA (≤ 1024 px). SVG: render 1024 px (jak proces: wektor → ostre krawędzie). Błędy po polsku. */
export async function wczytajPlik(f: Blob): Promise<{ obraz: ObrazRGBA; rodzaj: RodzajPliku; wymiary: [number, number] }> {
  if (f.size > LIMIT_PLIKU) throw new BladHerbu(`Plik jest za duży (${Math.round(f.size / 1048576)} MB). Wybierz obraz do 30 MB.`);
  if (f.size < 16) throw new BladHerbu("Plik jest pusty albo uszkodzony.");
  const glowa = new Uint8Array(await f.slice(0, 2048).arrayBuffer());
  const rodzaj = rodzajPliku(glowa);
  if (!rodzaj) throw new BladHerbu("To nie jest obraz. Wybierz plik PNG, JPG, WebP albo SVG.");
  let zrodlo: CanvasImageSource, w: number, h: number, zwolnij = () => {};
  if (rodzaj === "svg") {
    const url = URL.createObjectURL(new Blob([await f.arrayBuffer()], { type: "image/svg+xml" })); // <img> nie pobiera zasobów zewnętrznych SVG
    zwolnij = () => URL.revokeObjectURL(url);
    try {
      const img = await obrazZUrl(url);
      const w0 = img.naturalWidth || 512, h0 = img.naturalHeight || 512, s = 1024 / Math.max(w0, h0);
      w = Math.max(1, Math.round(w0 * s)); h = Math.max(1, Math.round(h0 * s)); zrodlo = img;
    } catch { zwolnij(); throw new BladHerbu("Nie udało się odczytać pliku SVG."); }
  } else {
    try {
      if (typeof createImageBitmap === "function") {
        const bm = await createImageBitmap(f, { imageOrientation: "from-image" } as ImageBitmapOptions);
        zrodlo = bm; w = bm.width; h = bm.height; zwolnij = () => bm.close();
      } else {
        const url = URL.createObjectURL(f); zwolnij = () => URL.revokeObjectURL(url);
        const img = await obrazZUrl(url); zrodlo = img; w = img.naturalWidth; h = img.naturalHeight;
      }
    } catch { zwolnij(); throw new BladHerbu("Nie udało się odczytać obrazu — plik może być uszkodzony."); }
    if (w < 24 || h < 24) { zwolnij(); throw new BladHerbu("Obraz jest za mały (min. 24 px)."); }
  }
  const wymiary: [number, number] = [w, h];
  // duże zdjęcia: zmniejszanie po połowie (jakość jak filtr wygładzający), potem do ≤ 1024 px (silnik i tak liczy na ≤ 640 px)
  let src: CanvasImageSource = zrodlo, sw = w, sh = h;
  while (Math.max(sw, sh) > MAKS_BOK_DEKODU * 2) {
    const c = plotno(Math.round(sw / 2), Math.round(sh / 2)), g = c.getContext("2d")!;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(src, 0, 0, c.width, c.height);
    src = c; sw = c.width; sh = c.height;
  }
  const s = Math.min(1, MAKS_BOK_DEKODU / Math.max(sw, sh));
  const c = plotno(Math.max(1, Math.round(sw * s)), Math.max(1, Math.round(sh * s))), g = c.getContext("2d", { willReadFrequently: true })!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.drawImage(src, 0, 0, c.width, c.height);
  zwolnij();
  const id = g.getImageData(0, 0, c.width, c.height);
  return { obraz: { w: c.width, h: c.height, d: id.data }, rodzaj, wymiary };
}

/** RGBA → data URI (podglądy: PNG). */
export function obrazDoUri(o: ObrazRGBA, typ = "image/png", jakosc?: number): string {
  const c = plotno(o.w, o.h), g = c.getContext("2d")!;
  g.putImageData(new ImageData(new Uint8ClampedArray(o.d), o.w, o.h), 0, 0);
  return c.toDataURL(typ, jakosc);
}
/** Mały podgląd „przed” (≤ maks px, JPEG/PNG) — bez wysyłania gdziekolwiek, tylko do pokazania na ekranie. */
export function podgladUri(o: ObrazRGBA, maks = 360): string {
  const c0 = plotno(o.w, o.h); c0.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(o.d), o.w, o.h), 0, 0);
  const s = Math.min(1, maks / Math.max(o.w, o.h)), c = plotno(Math.max(1, Math.round(o.w * s)), Math.max(1, Math.round(o.h * s))), g = c.getContext("2d")!;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c0, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
/** Wynik do zapisu gry: WebP (z alfą) albo PNG — mniejszy z nich, nie więcej niż LIMIT_ZAPISU. */
export function herbDoZapisu(o: ObrazRGBA): string {
  const png = obrazDoUri(o, "image/png");
  let najl = png;
  for (const q of [0.92, 0.85, 0.75]) {
    const webp = obrazDoUri(o, "image/webp", q);
    if (webp.startsWith("data:image/webp") && webp.length < najl.length) najl = webp;
    if (najl.length <= LIMIT_ZAPISU) break;
  }
  return najl;
}

// ─────────── Web Worker ───────────
function kodWorkera(): string {
  return `var __name = function (f) { return f; };
var silnikHerbu = (${silnikHerbu.toString()});
var S = silnikHerbu(), ses = null;
onmessage = function (e) {
  var m = e.data;
  try {
    if (m.typ === "start") { ses = S.sesja({ w: m.w, h: m.h, d: new Uint8ClampedArray(m.buf) }); postMessage({ typ: "gotowy", w: ses.w, h: ses.h }); return; }
    if (m.typ === "przetworz") {
      var r = ses.przetworz(m.opcje, function (etap, u) { postMessage({ typ: "postep", id: m.id, etap: etap, ulamek: u }); });
      postMessage({ typ: "wynik", id: m.id, wynik: r }, [r.obraz.d.buffer, r.maska.d.buffer]);
    }
  } catch (err) { postMessage({ typ: "blad", id: m.id, tekst: String((err && err.message) || err) }); }
};`;
}

export interface ObrobkaHerbu {
  /** wymiary obrazu roboczego (pędzel: współrzędne w ułamkach tego obrazu) */ w: number; h: number;
  /** true — Web Worker; false — zapas w wątku głównym */ worker: boolean;
  przetworz(o: OpcjeHerbu, postep?: PostepHerbu): Promise<WynikHerbu>;
  zakoncz(): void;
}

/** Start obróbki: obraz idzie do workera (przeniesienie bufora, bez kopii), który trzyma sesję dla poprawek ręcznych. */
export function uruchomObrobke(obraz: ObrazRGBA): Promise<ObrobkaHerbu> {
  let w: Worker | null = null, url = "";
  try {
    if (typeof Worker !== "undefined" && typeof Blob !== "undefined") { url = URL.createObjectURL(new Blob([kodWorkera()], { type: "text/javascript" })); w = new Worker(url); }
  } catch { w = null; }
  if (!w) return Promise.resolve(obrobkaLokalna(obraz));
  const worker = w;
  return new Promise((ok) => {
    let licznik = 0; const czeka = new Map<number, { ok: (r: WynikHerbu) => void; zle: (e: Error) => void; postep?: PostepHerbu }>();
    let start = true;
    worker.onerror = () => { if (start) { start = false; worker.terminate(); URL.revokeObjectURL(url); ok(obrobkaLokalna(obraz)); } };
    worker.onmessage = (e: MessageEvent) => {
      const m = e.data;
      if (m.typ === "gotowy") {
        start = false;
        ok({
          w: m.w, h: m.h, worker: true,
          przetworz: (o, postep) => new Promise((ok2, zle2) => { const id = ++licznik; czeka.set(id, { ok: ok2, zle: zle2, postep }); worker.postMessage({ typ: "przetworz", id, opcje: o }); }),
          zakoncz: () => { worker.terminate(); URL.revokeObjectURL(url); czeka.forEach((c) => c.zle(new BladHerbu("Przerwano."))); czeka.clear(); },
        });
        return;
      }
      const c = czeka.get(m.id); if (!c) return;
      if (m.typ === "postep") c.postep?.(m.etap, m.ulamek);
      else if (m.typ === "wynik") { czeka.delete(m.id); c.ok(m.wynik); }
      else if (m.typ === "blad") { czeka.delete(m.id); c.zle(new BladHerbu("Obróbka nie powiodła się: " + m.tekst)); }
    };
    const kopia = new Uint8ClampedArray(obraz.d); // oryginał zostaje do podglądu „przed”
    worker.postMessage({ typ: "start", w: obraz.w, h: obraz.h, buf: kopia.buffer }, [kopia.buffer]);
  });
}

function obrobkaLokalna(obraz: ObrazRGBA): ObrobkaHerbu {
  const ses = silnikHerbu().sesja(obraz);
  return {
    w: ses.w, h: ses.h, worker: false,
    // setTimeout: interfejs zdąży pokazać „Wycinam tło…” zanim wątek główny zajmie się liczeniem
    przetworz: (o, postep) => new Promise((ok, zle) => setTimeout(() => { try { ok(ses.przetworz(o, postep)); } catch (e) { zle(e as Error); } }, 30)),
    zakoncz: () => {},
  };
}
