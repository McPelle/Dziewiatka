// Skaner twarzy — detektor punktów twarzy w przeglądarce (część WEBOWA; silnik dopasowania: engine/skanerTwarzy — czysty TS).
// MediaPipe Face Landmarker (478 punktów + tęczówki + współczynniki mimiki), liczony LOKALNIE w urządzeniu (WebAssembly, CPU).
// Pliki detektora są w paczce gry (folder skaner/ obok index.html — skaner-modele/ w repozytorium), nie z zewnętrznego serwera;
// po pierwszym użyciu zostają w pamięci podręcznej przeglądarki (działa bez internetu).
// PRYWATNOŚĆ: zdjęcie jest tylko w pamięci (płótno), nie trafia do sieci, zapisu gry ani localStorage.
import type { ObrazRGBA } from "../../engine/skanerTwarzy";

export const CACHE_SKANERA = "dziewiatka-skaner-v1";
const PLIKI = { kod: "vision_bundle.cjs", ladowarka: "vision_wasm_internal.js", wasm: "vision_wasm_internal.wasm.gz", model: "face_landmarker.task" };
/** Rozmiar plików detektora (do komunikatu przy pierwszym pobraniu) — skaner-modele/manifest.json. */
export const ROZMIAR_SKANERA_MB = 8.4;

export { skanerDostepny } from "./dostepnosc";
export function bazaSkanera(): string { return typeof document === "undefined" ? "./skaner/" : new URL("skaner/", document.baseURI).href; }

async function plik(nazwa: string, postep?: (b: number) => void): Promise<ArrayBuffer> {
  const url = bazaSkanera() + nazwa;
  let c: Cache | null = null;
  try { c = typeof caches !== "undefined" ? await caches.open(CACHE_SKANERA) : null; } catch { c = null; }
  let r = c ? await c.match(url) : undefined;
  if (!r) {
    const z = await fetch(url);
    if (!z.ok) throw new Error(`plik skanera ${nazwa}: ${z.status}`);
    // licznik bajtów (pierwsze pobranie — kilka MB)
    const b = postep && z.body ? await (async () => { const rd = z.body!.getReader(); const cz: Uint8Array[] = []; let n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; cz.push(value); n += value.length; postep(n); } return new Blob(cz as BlobPart[]); })() : await z.blob();
    r = new Response(b);
    try { await c?.put(url, r.clone()); } catch { /* pełna pamięć — trudno, następnym razem pobierze ponownie */ }
  }
  if (!nazwa.endsWith(".gz")) return r.arrayBuffer();
  const DS = (globalThis as unknown as { DecompressionStream: new (f: string) => TransformStream }).DecompressionStream;
  return new Response((await r.blob()).stream().pipeThrough(new DS("gzip"))).arrayBuffer();
}

interface FaceLandmarkerApi {
  detect(img: HTMLCanvasElement | ImageBitmap | HTMLImageElement): {
    faceLandmarks: { x: number; y: number; z: number }[][];
    faceBlendshapes?: { categories: { categoryName: string; score: number }[] }[];
  };
  close(): void;
}
let detektor: Promise<FaceLandmarkerApi> | null = null;

/** Wczytuje detektor (raz na sesję). `postep` — 0..1 przy pobieraniu plików. */
export function przygotujDetektor(postep?: (u: number) => void): Promise<FaceLandmarkerApi> {
  detektor ??= (async () => {
    const ROZM = ROZMIAR_SKANERA_MB * 1024 * 1024; let pob = 0; const st: Record<string, number> = {};
    const p = (k: string) => (b: number) => { st[k] = b; pob = Object.values(st).reduce((a, x) => a + x, 0); postep?.(Math.min(0.99, pob / ROZM)); };
    const [kod, lad, wasm, model] = await Promise.all([plik(PLIKI.kod, p("k")), plik(PLIKI.ladowarka, p("l")), plik(PLIKI.wasm, p("w")), plik(PLIKI.model, p("m"))]);
    // biblioteka (CommonJS) uruchamiana z pamięci — bez <script> z sieci
    const modul: { exports: Record<string, unknown> } = { exports: {} };
    new Function("module", "exports", new TextDecoder().decode(kod))(modul, modul.exports); // eslint-disable-line no-new-func
    const mp = modul.exports as unknown as { FaceLandmarker: { createFromOptions(f: object, o: object): Promise<FaceLandmarkerApi> } };
    const uLad = URL.createObjectURL(new Blob([lad], { type: "text/javascript" }));
    const uWasm = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
    try {
      const fl = await mp.FaceLandmarker.createFromOptions({ wasmLoaderPath: uLad, wasmBinaryPath: uWasm }, {
        baseOptions: { modelAssetBuffer: new Uint8Array(model), delegate: "CPU" },
        runningMode: "IMAGE", numFaces: 3, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: false,
        minFaceDetectionConfidence: 0.4, minFacePresenceConfidence: 0.4,
      });
      postep?.(1);
      return fl;
    } finally { URL.revokeObjectURL(uWasm); /* ładowarka zostaje (skrypt w dokumencie) */ }
  })().catch((e) => { detektor = null; throw e; });
  return detektor;
}

export interface WykrytaTwarz {
  /** 478×3: x, y w pikselach zdjęcia, z w pikselach (skala szerokości) */ punkty: Float32Array;
  mimika: Record<string, number>; ileTwarzy: number;
}

/** Wykrywa największą twarz na płótnie. null — brak twarzy. */
export async function wykryjTwarz(c: HTMLCanvasElement): Promise<WykrytaTwarz | null> {
  const d = await przygotujDetektor();
  const w = d.detect(c);
  const lista = w.faceLandmarks ?? []; if (!lista.length) return null;
  const pole = (l: { x: number; y: number }[]) => { let a = 1, b = 0, e = 1, f = 0; for (const q of l) { a = Math.min(a, q.x); b = Math.max(b, q.x); e = Math.min(e, q.y); f = Math.max(f, q.y); } return (b - a) * (f - e); };
  let k = 0; lista.forEach((l, i) => { if (pole(l) > pole(lista[k])) k = i; });
  const l = lista[k]; if (l.length < 478) return null;
  const punkty = new Float32Array(478 * 3);
  for (let i = 0; i < 478; i++) { punkty[i * 3] = l[i].x * c.width; punkty[i * 3 + 1] = l[i].y * c.height; punkty[i * 3 + 2] = l[i].z * c.width; }
  const mimika: Record<string, number> = {};
  for (const q of w.faceBlendshapes?.[k]?.categories ?? []) mimika[q.categoryName] = q.score;
  return { punkty, mimika, ileTwarzy: lista.length };
}

export interface ZdjecieWPamieci { plotno: HTMLCanvasElement; obraz: ObrazRGBA; podglad: string }
/** Plik/zdjęcie z aparatu → płótno (orientacja z EXIF, najdłuższy bok ≤ `maks`) + piksele RGBA. Tylko w pamięci. */
export async function wczytajZdjecie(plik: Blob, maks = 1280): Promise<ZdjecieWPamieci> {
  let zrodlo: ImageBitmap | HTMLImageElement;
  try { zrodlo = await createImageBitmap(plik, { imageOrientation: "from-image" } as ImageBitmapOptions); }
  catch {
    const u = URL.createObjectURL(plik);
    try { zrodlo = await new Promise<HTMLImageElement>((ok, nie) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => nie(new Error("Nie można odczytać zdjęcia")); im.src = u; }); }
    finally { URL.revokeObjectURL(u); }
  }
  const w0 = "naturalWidth" in zrodlo ? zrodlo.naturalWidth : zrodlo.width, h0 = "naturalHeight" in zrodlo ? zrodlo.naturalHeight : zrodlo.height;
  if (!w0 || !h0) throw new Error("Nie można odczytać zdjęcia");
  const s = Math.min(1, maks / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.round(w0 * s); c.height = Math.round(h0 * s);
  const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(zrodlo, 0, 0, c.width, c.height);
  if ("close" in zrodlo) zrodlo.close();
  const dane = g.getImageData(0, 0, c.width, c.height).data;
  return { plotno: c, obraz: { szer: c.width, wys: c.height, dane }, podglad: c.toDataURL("image/jpeg", 0.85) };
}

/** Podgląd ze siatką punktów (do ekranu skanera; tylko w pamięci). */
export function podgladZPunktami(z: ZdjecieWPamieci, punkty: ArrayLike<number> | null, maks = 520): string {
  const s = Math.min(1, maks / Math.max(z.plotno.width, z.plotno.height));
  const c = document.createElement("canvas"); c.width = Math.round(z.plotno.width * s); c.height = Math.round(z.plotno.height * s);
  const g = c.getContext("2d")!; g.drawImage(z.plotno, 0, 0, c.width, c.height);
  if (punkty) {
    g.fillStyle = "rgba(255,206,71,0.85)";
    const r = Math.max(0.8, Math.min(2, c.width / 400));
    for (let i = 0; i < 478; i++) { g.beginPath(); g.arc(punkty[i * 3] * s, punkty[i * 3 + 1] * s, i >= 468 ? r * 1.4 : r, 0, Math.PI * 2); g.fill(); }
  }
  return c.toDataURL("image/jpeg", 0.85);
}

/** Wybór zdjęcia: aparat (selfie — przedni aparat na telefonie) albo plik z galerii. null — anulowano. */
export function wybierzPlik(aparat: boolean): Promise<File | null> {
  return new Promise((ok) => {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
    if (aparat) i.setAttribute("capture", "user");
    let zrobione = false; const koniec = (f: File | null) => { if (zrobione) return; zrobione = true; ok(f); };
    i.onchange = () => koniec(i.files?.[0] ?? null);
    i.addEventListener("cancel", () => koniec(null));
    i.click();
  });
}
