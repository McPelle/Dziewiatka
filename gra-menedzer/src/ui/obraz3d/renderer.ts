// Obrazy 3D — JEDEN współdzielony, krótko żyjący renderer offscreen dla wszystkiego, co gra pokazuje jako „grafikę z 3D”:
// stroje (stroj3d), strój na zawodniku (postac.ts), zdjęcie drużyny (zdjecie/scena3d). Zasady (iPhone ubija kartę przy kilku
// kontekstach WebGL i dużej pamięci GPU — gracza wyrzucało do ekranu startu):
//  • najwyżej jeden kontekst offscreen naraz — prace idą szeregowo (zRendererem),
//  • kontekst żyje tylko, gdy są prace: po CZAS_ZYCIA ms bezczynności dispose() + forceContextLoss() (pamięć GPU oddana od razu,
//    nie „przy odśmiecaniu”), tak samo natychmiast po zejściu karty w tło,
//  • utrata kontekstu (system go zabrał) — renderer budowany od nowa przy następnej pracy; seria porażek wyłącza obrazy 3D
//    do restartu (UI zostaje przy rysunku 2D),
//  • moduły z zasobami związanymi z kontekstem (mapa otoczenia PMREM, płótna tekstur) rejestrują sprzątanie (poZwolnieniu).
import * as THREE from "three";
import { zarejestrujDiag } from "./diag";
import { czekajNaObrazy3D, obrazyWstrzymane } from "./wstrzymanie";

const CZAS_ZYCIA = 2500;
const BLEDY_MAX = 5;
let r: THREE.WebGLRenderer | null = null;
let lancuch: Promise<unknown> = Promise.resolve();
let zwolnienie: ReturnType<typeof setTimeout> | null = null;
let zajety = false, wlasneZwolnienie = false, bledy = 0, budowaPo = 0, wylaczony = false;
const sprzatacze = new Set<() => void>();
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
/** Oddanie wątku (nowe zadanie): przeglądarka rysuje i obsługuje dotyk między obrazami 3D. Wynik obrazów bez zmian. */
export const nowyTakt = () => new Promise<void>((ok) => setTimeout(ok, 0));

/** Diagnostyka (window.__dzObraz3d.renderer): ile kontekstów powstało/zwolniono, czasy prac. */
export const diagRenderera = { utworzone: 0, zwolnione: 0, utraty: 0, prace: 0, msOstatniej: 0, msSuma: 0, msMaks: 0, zywy: false, ostatnia: "" };
zarejestrujDiag("renderer", () => diagRenderera);

/** Czy obrazy 3D mogą działać (WebGL2/WebGL, nie wyłączone po serii błędów). */
export function obrazy3dMozliwe(): boolean { return !wylaczony && typeof document !== "undefined"; }

/** Sprzątanie wołane przy zwolnieniu kontekstu (zasoby GPU modułu tracą ważność). Zwraca funkcję odpinającą. */
export function poZwolnieniu(f: () => void): () => void { sprzatacze.add(f); return () => sprzatacze.delete(f); }

function zbuduj(): THREE.WebGLRenderer | null {
  // kontekst zabrany przez system, a zdarzenie webglcontextlost jeszcze nie doszło — renderer od nowa (bez rysowania w próżnię)
  if (r) { let stracony = false; try { stracony = r.getContext().isContextLost(); } catch { stracony = true; } if (!stracony) return r; diagRenderera.utraty++; r = null; diagRenderera.zywy = false; sprzataj(); }
  if (wylaczony || teraz() < budowaPo || typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas"); canvas.width = 2; canvas.height = 2;
    const nowy = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false, powerPreference: "low-power" });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (wlasneZwolnienie) return; diagRenderera.utraty++; if (r === nowy) { r = null; diagRenderera.zywy = false; sprzataj(); } });
    r = nowy; bledy = 0; diagRenderera.utworzone++; diagRenderera.zywy = true;
    return r;
  } catch {
    bledy++; budowaPo = teraz() + Math.min(60000, 1500 * 2 ** bledy); if (bledy >= BLEDY_MAX) wylaczony = true;
    return null;
  }
}
function sprzataj() { for (const f of sprzatacze) { try { f(); } catch { /* */ } } }
function zwolnij() {
  if (zwolnienie) { clearTimeout(zwolnienie); zwolnienie = null; }
  const x = r; if (!x || zajety) return;
  r = null; diagRenderera.zywy = false; diagRenderera.zwolnione++;
  sprzataj();
  try { x.renderLists.dispose(); } catch { /* */ }
  try { x.dispose(); } catch { /* */ }
  wlasneZwolnienie = true; try { x.forceContextLoss(); } catch { /* */ } wlasneZwolnienie = false;
  try { x.domElement.width = x.domElement.height = 1; } catch { /* */ }
}
/** Oddaje kontekst offscreen od razu, jeśli nie rysuje (otwiera się pełna scena 3D — telefon nie trzyma obu naraz). */
export function zwolnijObrazy3D() { zwolnij(); }
function planujZwolnienie() { if (zwolnienie) clearTimeout(zwolnienie); zwolnienie = setTimeout(zwolnij, CZAS_ZYCIA); }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") zwolnij(); });

/** Wykonuje pracę na wspólnym rendererze (szeregowo z innymi). Stan renderera ustawiony na domyślny obrazów:
 *  przezroczyste tło, sRGB, NeutralToneMapping, bez cieni (praca włącza je sama), piksele 1:1. null — brak WebGL / błąd. */
export function zRendererem<T>(nazwa: string, praca: (r: THREE.WebGLRenderer) => Promise<T> | T): Promise<T | null> {
  const zad = lancuch.then(async () => {
    await nowyTakt(); // 2.1.23 (sesja 2): każda praca w nowym zadaniu — koniec poprzedniego obrazu i początek następnego nie składają się w jedno długie zadanie (zacięcie „Mój klub”)
    await czekajNaObrazy3D(); // okno 360° otwarte — prace w tle czekają
    if (zwolnienie) { clearTimeout(zwolnienie); zwolnienie = null; }
    const x = zbuduj(); if (!x) return null;
    x.setPixelRatio(1); x.outputColorSpace = THREE.SRGBColorSpace; x.toneMapping = THREE.NeutralToneMapping; x.toneMappingExposure = 1.05;
    x.shadowMap.enabled = false; x.setClearColor(0x000000, 0); x.autoClear = true;
    zajety = true; const t0 = teraz();
    try { return await praca(x); }
    finally {
      zajety = false;
      const ms = Math.round(teraz() - t0);
      Object.assign(diagRenderera, { prace: diagRenderera.prace + 1, msOstatniej: ms, msSuma: diagRenderera.msSuma + ms, msMaks: Math.max(diagRenderera.msMaks, ms), ostatnia: nazwa });
      try { x.renderLists.dispose(); } catch { /* */ }
      if (typeof document !== "undefined" && (document.visibilityState === "hidden" || obrazyWstrzymane())) zwolnij(); else planujZwolnienie();
    }
  });
  lancuch = zad.catch(() => undefined);
  return zad.catch(() => null);
}

/** Wymiary płótna renderera (setSize bez stylu: płótno nie jest w dokumencie). */
export function ustawRozmiar(x: THREE.WebGLRenderer, w: number, h: number) { x.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), false); }
