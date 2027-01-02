// WSPÓLNA FABRYKA RENDERERA 3D: WebGPU tam, gdzie jest (iPhone z iOS 26 / Safari 26, Chrome i Edge na komputerze, nowe Androidy),
// klasyczny WebGL wszędzie indziej (słabsze Androidy, starsze przeglądarki) — z automatycznym przełączaniem i bez crasha.
// API i zasady dla innych agentów: $S/webgpu/api.md (skrót niżej).
//
//   const u = await utworzRenderer({ nazwa: "menu-stadion", antialias: !lekka });
//   if (anulowano) { u.zwolnij(); return; }
//   host.appendChild(u.domElement);  … budowa sceny z u.renderer (typ WebGLRenderer — w WebGPU z podkładkami) …
//   petla: u.render(scena, kamera);   // NIE u.renderer.render — tylko u.render sprawdza zgodność i łapie awarie
//   sprzątanie: u.zwolnij(scena, composer);
//
// Wybór (wybierzTryb): ustawienie gracza dz_renderer (auto | webgpu | webgl) → niedawna awaria WebGPU (auto omija 3 dni) →
// sonda navigator.gpu + adapter (programowy adapter w auto = WebGL) → pamięć scen niezgodnych (dz_webgpu_sceny) → WebGPU.
// W trakcie: pierwsza klatka i co ~1 s przegląd materiałów sceny (zgodnosc.ts) — GLSL bez portu ⇒ przelaczNaWebGL (nowe płótno
// w miejscu starego, `naZmianePlotna`), utrata urządzenia / błąd WGSL / wyjątek renderowania ⇒ przelaczNaWebGL + zapis awarii.
// Integracja z auto-jakością: lekka grafika (dz_lekka, ds/autoJakosc.ts) nie zmienia wyboru API, ale fabryka podaje `lekka`
// i limit pikseli; strażnik kontekstów (stabilnosc/strazWebgl.ts) liczy konteksty WebGL — WebGPU nie zajmuje kontekstu WebGL.
import * as THREE from "three";
import "../../mecz2/silnik/obraz/sluchaczeKarty"; // 2.3.0 (pamięć): zamknięty silnik rysowania niczego nie trzyma; wprost, bo sam nowy mecz wczytuje się później niż awatary
import "../sprzatanie"; // bezpieczne compileAsync (stabilnosc/kompilacja.ts) dla rendererów WebGL z fabryki
import { zwolnijWidok } from "../sprzatanie";
import { morfyBezBuforow } from "../../jakosc4k/morfyBezBuforow";
import { porzadkiKarty } from "../../mecz2/silnik/obraz/porzadki";
import {
  ustawienieRenderera, webgpuZablokowanePoAwarii, zapiszAwarieWebGPU, zapiszOstatniWybor, maNavigatorGpu, licznikFpsWlaczony, type TrybRenderera,
} from "./ustawienia";
import { ocenZgodnosc, opisZgodnosci, PORTY_ZNANE, type RaportZgodnosci } from "./zgodnosc";
import { zglosKlatke, odswiezLicznikFps } from "./licznikFps";
import { wykonajPoOstatniej } from "../../mecz2/silnik/obraz/koniecSceny";
/** otwarte sceny meczu (powtórka akcji ma własną nad meczem) */ let scenyMeczu = 0; const poMeczu = (nazwa: string): void => { if (nazwa === "mecz-grany" && --scenyMeczu <= 0 && !(globalThis as { __mecz3dTrwa?: boolean }).__mecz3dTrwa) { scenyMeczu = 0; wykonajPoOstatniej(); } };

export type { TrybRenderera } from "./ustawienia";

export interface OpcjeRenderera {
  /** nazwa sceny (diagnostyka, licznik FPS, pamięć scen niezgodnych z WebGPU), np. "menu-stadion" */
  nazwa: string;
  /** false — płótno dostaje tylko gotowy obraz z kompozytora i głębi nie potrzebuje */ glebia?: boolean; antialias?: boolean; alpha?: boolean; powerPreference?: "high-performance" | "low-power" | "default";
  preserveDrawingBuffer?: boolean; premultipliedAlpha?: boolean; failIfMajorPerformanceCaveat?: boolean;
  canvas?: HTMLCanvasElement;
  /** scena wymaga WebGL (EffectComposer, PMREM z WebGL, odczyt pikseli, własny GLSL bez portu) — bez próby WebGPU */
  tylkoWebGL?: boolean;
  /** wołane, gdy fabryka w trakcie przeszła na WebGL i podmieniła płótno (przepnij nasłuchy wskaźnika z elementu płótna) */
  naZmianePlotna?: (nowe: HTMLCanvasElement, stare: HTMLCanvasElement) => void;
}

export interface UchwytRenderera {
  readonly tryb: TrybRenderera;
  /** WebGLRenderer albo WebGPURenderer z podkładkami (capabilities, extensions, xr, forceContextLoss…). Do rysowania używaj u.render. */
  readonly renderer: THREE.WebGLRenderer;
  readonly domElement: HTMLCanvasElement;
  /** dlaczego taki tryb (ustawienia, diagnostyka) */
  readonly powod: string;
  readonly nazwa: string;
  /** czas od wywołania fabryki do gotowego renderera [ms] i do pierwszej narysowanej klatki */
  readonly czasStartuMs: number;
  readonly pierwszaKlatkaMs: number | null;
  readonly zgodnosc: RaportZgodnosci | null;
  render(scena: THREE.Object3D, kamera: THREE.Camera): void;
  setSize(w: number, h: number, styl?: boolean): void;
  setPixelRatio(p: number): void;
  /** Przejście na WebGL w trakcie (nowe płótno w miejscu starego). Bezpieczne wielokrotnie. */
  przelaczNaWebGL(powod: string, awaria?: boolean): void;
  /** Zwalnia scenę (opcjonalnie), composer i renderer (WebGL: forceContextLoss; WebGPU: dispose urządzenia). */
  zwolnij(scena?: THREE.Object3D, composer?: { dispose?: () => void; passes?: { dispose?: () => void }[] }): void;
}

// ——— sonda WebGPU (raz na sesję) ———
export interface SondaWebGPU { dostepne: boolean; programowy?: boolean; adapter?: string; powod: string; ms: number }
let _sonda: Promise<SondaWebGPU> | null = null;
export function sondaWebGPU(): Promise<SondaWebGPU> {
  return (_sonda ??= (async (): Promise<SondaWebGPU> => {
    const t0 = performance.now(); const ms = () => Math.round(performance.now() - t0);
    try {
      if (!maNavigatorGpu()) return { dostepne: false, powod: "przeglądarka bez WebGPU", ms: ms() };
      if (typeof isSecureContext !== "undefined" && !isSecureContext) return { dostepne: false, powod: "strona bez HTTPS (WebGPU wymaga bezpiecznego kontekstu)", ms: ms() };
      const gpu = (navigator as unknown as { gpu: { requestAdapter: (o?: object) => Promise<unknown> } }).gpu;
      const a = await Promise.race([gpu.requestAdapter({ powerPreference: "high-performance" }), new Promise<null>((r) => setTimeout(() => r(null), 3000))]) as
        { isFallbackAdapter?: boolean; info?: { vendor?: string; architecture?: string; description?: string; isFallbackAdapter?: boolean } } | null;
      if (!a) return { dostepne: false, powod: "brak adaptera WebGPU (sterownik / czarna lista GPU)", ms: ms() };
      const i = a.info ?? {}; const programowy = !!(a.isFallbackAdapter ?? i.isFallbackAdapter) || /swiftshader|llvmpipe|software/i.test(`${i.vendor} ${i.architecture} ${i.description}`);
      return { dostepne: true, programowy, adapter: [i.vendor, i.architecture, i.description].filter(Boolean).join(" ") || "WebGPU", powod: "WebGPU dostępne", ms: ms() };
    } catch (e) { return { dostepne: false, powod: `sonda WebGPU: ${String((e as Error)?.message ?? e).slice(0, 120)}`, ms: ms() }; }
  })());
}

// ——— pamięć scen niezgodnych (żeby auto nie ładowało WebGPU tylko po to, by po pierwszej klatce przejść na WebGL) ———
const KLUCZ_SCEN = "dz_webgpu_sceny";
function scenyNiezgodne(): Record<string, string> { try { return JSON.parse(localStorage.getItem(KLUCZ_SCEN) || "{}") as Record<string, string>; } catch { return {}; } }
// P16: wpis ważny tylko dla bieżącego zestawu portów TSL — po dodaniu portów (postacie: rozmowa, konferencja, szatnia) auto znów próbuje WebGPU
const WERSJA_PORTOW = "r170-p20"; // P20: port getrów kompletu meczowego (opaski, taśma)
function zapamietajNiezgodna(nazwa: string, powod: string) { try { const m = scenyNiezgodne(); m[nazwa] = `${WERSJA_PORTOW}|${powod.slice(0, 80)}`; localStorage.setItem(KLUCZ_SCEN, JSON.stringify(m)); } catch { /* */ } }
function zapomnijNiezgodna(nazwa: string) { try { const m = scenyNiezgodne(); if (m[nazwa]) { delete m[nazwa]; localStorage.setItem(KLUCZ_SCEN, JSON.stringify(m)); } } catch { /* */ } }

/** Wybór trybu dla sceny (bez tworzenia renderera). */
export async function wybierzTryb(o: Pick<OpcjeRenderera, "nazwa" | "tylkoWebGL">): Promise<{ tryb: TrybRenderera; powod: string }> {
  if (typeof window === "undefined" || typeof document === "undefined") return { tryb: "webgl", powod: "poza przeglądarką" };
  if (o.tylkoWebGL) return { tryb: "webgl", powod: "scena tylko WebGL" };
  const ust = ustawienieRenderera();
  if (ust === "webgl") return { tryb: "webgl", powod: "wybór w ustawieniach: WebGL" };
  if (ust === "auto" && webgpuZablokowanePoAwarii()) return { tryb: "webgl", powod: "niedawna awaria WebGPU na tym urządzeniu" };
  if (ust === "auto" && scenyNiezgodne()[o.nazwa]?.startsWith(`${WERSJA_PORTOW}|`)) return { tryb: "webgl", powod: "scena z shaderami GLSL bez portu WebGPU" };
  const s = await sondaWebGPU();
  if (!s.dostepne) return { tryb: "webgl", powod: s.powod };
  if (ust === "auto" && s.programowy) return { tryb: "webgl", powod: "WebGPU tylko programowe — WebGL szybszy" };
  return { tryb: "webgpu", powod: ust === "webgpu" ? "wybór w ustawieniach: WebGPU" : `WebGPU (${s.adapter})` };
}

// ——— diagnostyka (window.__dzRenderer, pomiary studia) ———
interface WpisDiag { nazwa: string; tryb: TrybRenderera; powod: string; startMs: number; pierwszaKlatkaMs: number | null; klatki: number; zgodnosc: string; zywy: boolean; przelaczenia: string[]; /** P16: materiały blokujące WebGPU (do 40, opis do diagnostyki) */ blokujace?: string[] }
const diag: { wpisy: WpisDiag[]; sonda: () => Promise<SondaWebGPU>; /** studio: kadr ostatniej sceny z WebGPU (zrzut ekranu headless nie widzi płótna WebGPU) */ kadr?: () => Promise<string | null> } = { wpisy: [], sonda: sondaWebGPU };
// studio (zrzuty headless): kopia płótna zaraz po narysowaniu klatki, w tym samym zadaniu (płótno WebGPU po prezentacji jest puste)
let _prosbaKadru: ((u: string | null) => void) | null = null;
diag.kadr = () => new Promise<string | null>((ok) => { _prosbaKadru = ok; setTimeout(() => { if (_prosbaKadru === ok) { _prosbaKadru = null; ok(null); } }, 4000); });
function oddajKadr(c: HTMLCanvasElement) {
  const ok = _prosbaKadru; if (!ok) return; _prosbaKadru = null;
  try { const k = document.createElement("canvas"); k.width = c.width; k.height = c.height; k.getContext("2d")!.drawImage(c, 0, 0); ok(k.toDataURL("image/png")); } catch { ok(null); }
}
if (typeof window !== "undefined") (window as unknown as { __dzRenderer?: unknown }).__dzRenderer = diag;

function nowyWebGL(o: OpcjeRenderera, canvas?: HTMLCanvasElement): THREE.WebGLRenderer {
  const r = new THREE.WebGLRenderer({
    canvas, depth: o.glebia ?? true, antialias: o.antialias, alpha: o.alpha, powerPreference: o.powerPreference ?? "default", preserveDrawingBuffer: o.preserveDrawingBuffer,
    premultipliedAlpha: o.premultipliedAlpha, failIfMajorPerformanceCaveat: o.failIfMajorPerformanceCaveat,
  });
  (globalThis as { __sluchaczeKarty?: (r: object) => void }).__sluchaczeKarty?.(r); morfyBezBuforow(r); if (o.nazwa === "mecz-grany") porzadkiKarty(r); return r; // kształty osób tylko jako tekstura (three.js wysyłał je drugi raz jako nieczytane bufory)
}

/** Przenosi stan renderera (rozmiar, piksele, ton, kolory, cienie) na nowy — przy przejściu WebGPU → WebGL. */
function przeniesStan(z: THREE.WebGLRenderer, na: THREE.WebGLRenderer) {
  try { const v = z.getSize(new THREE.Vector2()); na.setPixelRatio(z.getPixelRatio()); na.setSize(v.x, v.y, false); } catch { /* */ }
  try { na.toneMapping = z.toneMapping; na.toneMappingExposure = z.toneMappingExposure; na.outputColorSpace = z.outputColorSpace; } catch { /* */ }
  try { na.shadowMap.enabled = z.shadowMap.enabled; na.shadowMap.type = z.shadowMap.type; } catch { /* */ }
  try { const c = new THREE.Color(); z.getClearColor(c); na.setClearColor(c, z.getClearAlpha()); na.autoClear = z.autoClear; na.sortObjects = z.sortObjects; } catch { /* */ }
}

/** Przywraca materiały WebGL podmienione przez porty TSL / ukrywanie (webgpuModul.zastosujWebGPU). */
export function przywrocWebGL(scena: THREE.Object3D) {
  scena.traverse((o) => {
    const ud = o.userData; if (!ud.__webgpuGotowe) return;
    if (ud.__matWebGL) {
      const mesh = o as THREE.Mesh, port = mesh.material as THREE.Material;
      if (port !== ud.__matWebGL && !port.userData?.wspolny) { try { port.dispose(); } catch { /* */ } }
      mesh.material = ud.__matWebGL as THREE.Material;
    }
    delete ud.__matWebGL; delete ud.__webgpuGotowe; delete ud.__matTSL;
  });
}

type ModulWebGPU = typeof import("./webgpuModul");
let _modul: Promise<ModulWebGPU> | null = null;
const zaladujModul = () => (_modul ??= import("./webgpuModul").catch((e) => { _modul = null; throw e; }));

/**
 * Tworzy renderer dla sceny: WebGPU albo WebGL (patrz nagłówek). Nigdy nie rzuca z powodu WebGPU — w razie kłopotu oddaje WebGL.
 * Rzuca tylko, gdy nie da się utworzyć nawet WebGL (jak dotychczas `new THREE.WebGLRenderer` — scena pokazuje zapas 2D).
 */
export async function utworzRenderer(o: OpcjeRenderera): Promise<UchwytRenderera> {
  const t0 = performance.now();
  if (licznikFpsWlaczony()) odswiezLicznikFps(true);
  const wybor = await wybierzTryb(o);
  if (wybor.tryb === "webgpu") {
    let uchwyt: Uchwyt | null = null; const awarie: string[] = [];
    try {
      const m = await zaladujModul();
      const w = await m.utworzWebGPU({ canvas: o.canvas, antialias: o.antialias, alpha: o.alpha, powerPreference: o.powerPreference === "low-power" ? "low-power" : "high-performance", naAwarie: (p) => { if (uchwyt) uchwyt.awaria = p; else awarie.push(p); } });
      uchwyt = new Uchwyt(o, "webgpu", `${wybor.powod}`, w.renderer as unknown as THREE.WebGLRenderer, t0, m);
      if (awarie.length) uchwyt.awaria = awarie[0];
      return uchwyt;
    } catch (e) {
      const powod = `start WebGPU nieudany: ${String((e as Error)?.message ?? e).slice(0, 140)}`;
      if (!/własny WebGL2/.test(powod)) zapiszAwarieWebGPU(powod);
      return new Uchwyt(o, "webgl", powod, nowyWebGL(o, o.canvas), t0, null);
    }
  }
  return new Uchwyt(o, "webgl", wybor.powod, nowyWebGL(o, o.canvas), t0, null);
}

/** Wersja synchroniczna — zawsze WebGL (sceny jeszcze nieprzepięte na async, prerender, zdjęcia). Ten sam uchwyt i diagnostyka. */
export function utworzRendererWebGL(o: OpcjeRenderera): UchwytRenderera {
  if (licznikFpsWlaczony()) odswiezLicznikFps(true);
  return new Uchwyt(o, "webgl", o.tylkoWebGL ? "scena tylko WebGL" : "ścieżka synchroniczna (WebGL)", nowyWebGL(o, o.canvas), performance.now(), null);
}

class Uchwyt implements UchwytRenderera {
  tryb: TrybRenderera; renderer: THREE.WebGLRenderer; powod: string; nazwa: string;
  czasStartuMs: number; pierwszaKlatkaMs: number | null = null; zgodnosc: RaportZgodnosci | null = null;
  /** ustawiane asynchronicznie przez webgpuModul (utrata urządzenia, błąd WGSL) — obsłużone przy następnej klatce */
  awaria: string | null = null;
  /** scena niezgodna z WebGPU, a przejście na WebGL się nie udało — nic nie rysujemy do udanej kolejnej próby */
  private niezgodna = false;
  private sceny = new Set<THREE.Object3D>(); private ostPrzeglad = new WeakMap<THREE.Object3D, number>();
  private klatki = 0; private zwolniony = false; private wpis: WpisDiag;
  constructor(private o: OpcjeRenderera, tryb: TrybRenderera, powod: string, r: THREE.WebGLRenderer, private t0: number, private modul: ModulWebGPU | null) {
    this.tryb = tryb; this.renderer = r; this.powod = powod; this.nazwa = o.nazwa; if (o.nazwa === "mecz-grany") scenyMeczu++;
    this.czasStartuMs = Math.round(performance.now() - t0);
    this.wpis = { nazwa: o.nazwa, tryb, powod, startMs: this.czasStartuMs, pierwszaKlatkaMs: null, klatki: 0, zgodnosc: "", zywy: true, przelaczenia: [] };
    diag.wpisy.push(this.wpis); if (diag.wpisy.length > 40) diag.wpisy.shift();
    zapiszOstatniWybor({ tryb, powod, scena: o.nazwa, t: Date.now() });
  }
  get domElement() { return this.renderer.domElement; }
  setSize(w: number, h: number, styl = true) { this.renderer.setSize(w, h, styl); }
  setPixelRatio(p: number) { this.renderer.setPixelRatio(p); }

  render(scena: THREE.Object3D, kamera: THREE.Camera) {
    if (this.zwolniony) return;
    if (this.tryb === "webgpu") {
      if (this.awaria) { const p = this.awaria; this.awaria = null; this.przelaczNaWebGL(p, true); }
      else {
        const t = performance.now(), ost = this.ostPrzeglad.get(scena);
        if (ost === undefined || t - ost > 1000) { // sceny dokładają obiekty później (liście, opady, kibice po wczytaniu modeli)
          this.ostPrzeglad.set(scena, t); this.sceny.add(scena);
          const z = ocenZgodnosc(scena, this.modul!.maPort); this.zgodnosc = z; this.wpis.zgodnosc = opisZgodnosci(z);
          if (!z.zgodna) this.wpis.blokujace = z.blokujace.slice(0, 40).map((b) => `${b.obiekt}: ${b.opis ?? b.material}`);
          if (!z.zgodna) { zapamietajNiezgodna(this.nazwa, this.wpis.zgodnosc); this.przelaczNaWebGL(this.wpis.zgodnosc, false); this.niezgodna = this.tryb === "webgpu"; }
          else { this.niezgodna = false; this.modul!.zastosujWebGPU(scena); }
        }
      }
    }
    // 2.1.23: telefon odmówił kontekstu WebGL (limit kontekstów na iPhonie) — sceny z shaderami GLSL nie wolno rysować przez WebGPU:
    // pomija on onBeforeCompile i np. murawa wychodziła jako gładka biała płyta. Zostaje zapamiętany kadr, przejście ponawiane co ~1 s.
    if (this.tryb === "webgpu" && this.niezgodna) return;
    try {
      this.renderer.render(scena as THREE.Scene, kamera);
    } catch (e) {
      if (this.tryb !== "webgpu") throw e;
      this.przelaczNaWebGL(`wyjątek renderowania WebGPU: ${String((e as Error)?.message ?? e).slice(0, 140)}`, true);
      this.renderer.render(scena as THREE.Scene, kamera);
    }
    if (_prosbaKadru) oddajKadr(this.renderer.domElement);
    this.klatki++; this.wpis.klatki = this.klatki;
    if (this.pierwszaKlatkaMs === null && this.tryb === "webgl" && !this.wpis.zgodnosc) { try { const z = ocenZgodnosc(scena, (r) => PORTY_ZNANE.has(r)); this.wpis.zgodnosc = "WebGPU: " + opisZgodnosci(z); if (!z.zgodna) this.wpis.blokujace = z.blokujace.slice(0, 40).map((b) => `${b.obiekt}: ${b.opis ?? b.material}`); } catch { /* */ } }
    if (this.pierwszaKlatkaMs === null) { this.pierwszaKlatkaMs = Math.round(performance.now() - this.t0); this.wpis.pierwszaKlatkaMs = this.pierwszaKlatkaMs; if (this.tryb === "webgpu" && this.zgodnosc?.zgodna) zapomnijNiezgodna(this.nazwa); }
    zglosKlatke(this.nazwa, this.tryb);
  }

  przelaczNaWebGL(powod: string, awaria = false) {
    if (this.tryb === "webgl" || this.zwolniony) return;
    if (awaria) zapiszAwarieWebGPU(powod);
    const stary = this.renderer, stare = stary.domElement;
    let nowy: THREE.WebGLRenderer;
    try { nowy = nowyWebGL(this.o); } catch (e) { console.warn("[renderer] brak WebGL przy przejściu z WebGPU", e); this.awaria = null; return; }
    przeniesStan(stary, nowy);
    const plotno = nowy.domElement;
    try { plotno.style.cssText = stare.style.cssText; if (stare.parentNode) stare.replaceWith(plotno); } catch { /* */ }
    for (const s of this.sceny) { try { przywrocWebGL(s); } catch { /* */ } }
    try { (stary as unknown as { dispose: () => void }).dispose(); } catch { /* */ }
    this.renderer = nowy; this.tryb = "webgl"; this.powod = `przejście na WebGL: ${powod}`;
    this.wpis.tryb = "webgl"; this.wpis.przelaczenia.push(powod); this.wpis.powod = this.powod;
    zapiszOstatniWybor({ tryb: "webgl", powod: this.powod, scena: this.nazwa, t: Date.now() });
    try { this.o.naZmianePlotna?.(plotno, stare); } catch { /* */ }
  }

  zwolnij(scena?: THREE.Object3D, composer?: { dispose?: () => void; passes?: { dispose?: () => void }[] }) {
    if (this.zwolniony) return; this.zwolniony = true; this.wpis.zywy = false;
    if (scena && this.tryb === "webgpu") { try { przywrocWebGL(scena); } catch { /* */ } }
    if (this.tryb === "webgl") { zwolnijWidok(this.renderer, scena, composer); poMeczu(this.nazwa); return; }
    // WebGPU: te same zasoby sceny (zwolnijScene przez zwolnijWidok bez renderera), potem renderer i urządzenie
    zwolnijWidok(undefined, scena, composer);
    const r = this.renderer as unknown as { dispose?: () => void; backend?: { device?: { destroy?: () => void } }; domElement: HTMLCanvasElement };
    try { r.dispose?.(); } catch { /* */ }
    try { r.backend?.device?.destroy?.(); } catch { /* */ } // iOS: oddaj pamięć GPU od razu
    try { r.domElement.remove(); } catch { /* */ }
  }
}

/**
 * MAŁY HAK dla scen z własnym `new THREE.WebGLRenderer` (Mecz3D, Konferencja3D — prace w toku innych agentów): podpina renderer
 * pod diagnostykę fabryki (licznik klatek: tryb i nazwa sceny, window.__dzRenderer: start, klatki, ocena zgodności z WebGPU)
 * bez zmiany sposobu rysowania. Jedna linia po utworzeniu renderera: `podepnijDiagnostyke(renderer, "mecz")`.
 */
export function podepnijDiagnostyke(renderer: THREE.WebGLRenderer, nazwa: string): void {
  try {
    if (licznikFpsWlaczony()) odswiezLicznikFps(true);
    const t0 = performance.now();
    const wpis: WpisDiag = { nazwa, tryb: "webgl", powod: "scena z własnym WebGLRenderer (bez fabryki)", startMs: 0, pierwszaKlatkaMs: null, klatki: 0, zgodnosc: "", zywy: true, przelaczenia: [] };
    diag.wpisy.push(wpis); if (diag.wpisy.length > 40) diag.wpisy.shift();
    const oryg = renderer.render.bind(renderer);
    renderer.render = (scena: THREE.Object3D, kamera: THREE.Camera) => {
      oryg(scena, kamera);
      // render do celu (cienie, poświata, pieczenie) liczymy tylko przy rysowaniu na ekran
      if (renderer.getRenderTarget() !== null) return;
      wpis.klatki++;
      if (wpis.pierwszaKlatkaMs === null) { wpis.pierwszaKlatkaMs = Math.round(performance.now() - t0); try { wpis.zgodnosc = "WebGPU: " + opisZgodnosci(ocenZgodnosc(scena, (r) => PORTY_ZNANE.has(r))); } catch { /* */ } }
      zglosKlatke(nazwa, "webgl");
    };
    renderer.domElement.addEventListener("webglcontextlost", () => { wpis.zywy = false; }, { once: true });
  } catch { /* diagnostyka nie może zepsuć sceny */ }
}
