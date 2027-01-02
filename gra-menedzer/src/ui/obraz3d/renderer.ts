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
import "../mecz2/silnik/obraz/sluchaczeKarty"; // 2.3.0 (pamięć): zamknięty silnik rysowania niczego nie trzyma; wprost, bo sam nowy mecz wczytuje się później niż awatary
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { morfyBezBuforow } from "../jakosc4k/morfyBezBuforow";
import { ZasobyKarty, zostajeNaKarcie } from "../jakosc4k/zasobyKarty";
import { poGpu } from "./gpu";
import { zarejestrujDiag } from "./diag";
import { czekajNaObrazy3D, meczTrzymaKarte, naWstrzymanie, obrazyWstrzymane } from "./wstrzymanie";
import { limitBajtow, odnotujPrace3D, poZwolnieniuPamieci, stanBudzetu, zwolnijPamieci3D } from "./budzet";

const CZAS_ZYCIA = 2500;
const BLEDY_MAX = 5;
let r: THREE.WebGLRenderer | null = null;
let lancuch: Promise<unknown> = Promise.resolve();
let zwolnienie: ReturnType<typeof setTimeout> | null = null;
let zajety = false, wlasneZwolnienie = false, bledy = 0, budowaPo = 0, wylaczony = false;
const sprzatacze = new Set<() => void>();
const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
/** Oddanie wątku (nowe zadanie): przeglądarka rysuje i obsługuje dotyk między obrazami 3D. Wynik obrazów bez zmian. */
export const nowyTakt = () => new Promise<void>((ok) => setTimeout(ok, 0)); const takt0 = nowyTakt;

// ——— 2.3.0 (pamięć telefonu): co renderer obrazów trzyma na karcie ———
let zasoby: ZasobyKarty | null = null, otocz: { r: THREE.WebGLRenderer; t: THREE.Texture } | null = null;
/** Mapa otoczenia (odbicia tkaniny, skóry i metalu) — jedna na kontekst dla wszystkich obrazów; dotąd każdy rodzaj obrazu budował własną (po 6 MB). */
export function otoczenieObrazow(x: THREE.WebGLRenderer): THREE.Texture {
  if (otocz?.r === x) return otocz.t; const pm = new THREE.PMREMGenerator(x), rt = pm.fromScene(new RoomEnvironment(), 0.04); pm.dispose(); zostajeNaKarcie(rt, rt.texture); otocz = { r: x, t: rt.texture }; return rt.texture;
}
/** Oddaje karcie tekstury, siatki, cienie i cele renderu wysłane przez renderer obrazów; `zostaw` — co ma poczekać na następny obraz (np. materiały: trzymają skompilowane shadery). */
export function oddajZasoby(zostaw?: (o: object) => boolean): number { return zasoby?.oddaj(zostaw) ?? 0; }
/** Obrazy z całymi postaciami: obok nich na karcie nie leży nic po innych. Miniatury strojów i herby (po kilkanaście MB, na liście klubów na przemian) zostają razem. Materiały zostają zawsze — to one trzymają shadery. */
const CIEZKIE = /^(postac|awatar|zdjecie)/, material = (o: object) => !!(o as THREE.Material).isMaterial;
/** Praca przerwana, bo otwiera się pełna scena 3D (okno 360°, stadion): kontekst obrazów znika od razu, a praca zacznie się od nowa, gdy scena zejdzie z ekranu. */
const PRZERWANA = new Error("obraz 3D przerwany: pełna scena 3D");
let przerwij = false;
/** Oddech wewnątrz pracy: jak nowyTakt, ale tu praca może zostać przerwana (jej `finally` sprząta scenę). Praca musi dać się wykonać drugi raz od początku. */
export async function oddechPracy(): Promise<void> { await nowyTakt(); if (przerwij) throw PRZERWANA; }
naWstrzymanie(() => { if (zajety) przerwij = true; else zwolnij(); });

/** Diagnostyka (window.__dzObraz3d.renderer): ile kontekstów powstało/zwolniono, czasy prac. */
export const diagRenderera: { utworzone: number; zwolnione: number; utraty: number; prace: number; msOstatniej: number; msSuma: number; msMaks: number; zywy: boolean; ostatnia: string; zajety: boolean; /** 2.3.0: prace przerwane przez okno 360° (zrobione drugi raz po jego zamknięciu) */ przerwane?: number; przygotowanie?: Record<string, unknown> } = { utworzone: 0, zwolnione: 0, utraty: 0, prace: 0, msOstatniej: 0, msSuma: 0, msMaks: 0, zywy: false, ostatnia: "", zajety: false };
zarejestrujDiag("renderer", () => diagRenderera);

/** Czy obrazy 3D mogą działać (WebGL2/WebGL, nie wyłączone po serii błędów). */
export function obrazy3dMozliwe(): boolean { return !wylaczony && typeof document !== "undefined"; }

/** Sprzątanie wołane przy zwolnieniu kontekstu (zasoby GPU modułu tracą ważność). Zwraca funkcję odpinającą. */
export function poZwolnieniu(f: () => void): () => void { sprzatacze.add(f); return () => sprzatacze.delete(f); }

// 2.1.25 (G24): tekstury morfów. three.js trzyma w rendererze, dla każdej geometrii z morfami (koszulka HD, skóra, warianty siatek),
// teksturę Float32 (wierzchołki × cele morfów × 16 B — 1,5–20 MB na siatkę) aż do geometry.dispose(). Siatki ze wspólnych pamięci
// (model stroju, warianty koszulki, siatki modelu) nie dostają dispose po obrazie, a przy ciągłym przeglądaniu kadr kontekst nie
// zdąży się zwolnić (CZAS_ZYCIA) — tekstury rosły do ~100 MB sterty JS. Tu: renderer odnotowuje geometrie z morfami, które rysował,
// a po każdej pracy trzyma je w limicie MB (budzet.ts: 64 MB, słaby telefon 32 MB) — najdawniej użyte dostają dispose() (bufory
// GPU i tekstura morfów; dane geometrii zostają, przy następnym obrazie wgrywają się od nowa — ten sam obraz).
// Wpisy trzymają geometrię SŁABO (WeakRef): rachunek nie przedłuża życia siatek, które ich właściciel już porzucił (wtedy tekstura
// morfów odchodzi razem z nimi przy odśmiecaniu — WeakMap three.js).
interface WpisMorfow { ref: { deref(): THREE.BufferGeometry | undefined }; b: number; f: () => void; praca: number }
const slaba = (g: THREE.BufferGeometry) => (typeof WeakRef !== "undefined" ? new WeakRef(g) : { deref: () => g });
const morfy = new Map<number, WpisMorfow>(); // geometry.id → wpis (kolejność = ostatnie użycie)
let morfyB = 0, nrPracy = 0; // nrPracy: geometrie z ostatniej pracy nie są wyrzucane (to one wrócą przy następnym obrazie)
export const diagMorfow = { wpisy: 0, MB: 0, zwolnione: 0 };
zarejestrujDiag("budzet", stanBudzetu);
zarejestrujDiag("morfy", () => ({ ...diagMorfow, wpisy: morfy.size, MB: Math.round(morfyB / 104857.6) / 10 }));
/** Bajty tekstury morfów geometrii (jak WebGLMorphtargets: szerokość = wierzchołki × 1–3, zawijana do maks. boku tekstury). */
export function bajtyMorfow(g: THREE.BufferGeometry, maxTex = 4096): number {
  const ma = g.morphAttributes, n = g.attributes.position?.count ?? 0, cele = (ma.position ?? ma.normal ?? ma.color ?? []).length;
  const vdc = ma.color ? 3 : ma.normal ? 2 : ma.position ? 1 : 0; if (!n || !cele || !vdc) return 0;
  let w = n * vdc, h = 1; if (w > maxTex) { h = Math.ceil(w / maxTex); w = maxTex; }
  return w * h * 16 * cele;
}
/** Usuwa wpis z rachunku; zwraca geometrię, jeśli jeszcze żyje. */
function zapomnijMorfy(id: number): THREE.BufferGeometry | undefined {
  const w = morfy.get(id); if (!w) return undefined; morfy.delete(id); morfyB -= w.b;
  const g = w.ref.deref(); g?.removeEventListener("dispose", w.f); return g;
}
/** Odnotowuje geometrie z morfami widoczne w scenie (wołane przy każdym render() renderera obrazów; eksport — test parytetu 292). */
export function notujMorfy(x: Pick<THREE.WebGLRenderer, "capabilities">, scena: THREE.Object3D) {
  scena.traverseVisible((o) => {
    const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!(o as THREE.Mesh).isMesh || !g?.morphAttributes) return;
    const w = morfy.get(g.id); if (w && w.ref.deref() === g) { w.praca = nrPracy; morfy.delete(g.id); morfy.set(g.id, w); return; } // świeżo użyta
    if (w) zapomnijMorfy(g.id);
    const b = bajtyMorfow(g, x.capabilities.maxTextureSize); if (!b) return;
    const id = g.id, f = () => { zapomnijMorfy(id); }; g.addEventListener("dispose", f); morfy.set(id, { ref: slaba(g), b, f, praca: nrPracy }); morfyB += b;
  });
}
/** Najdawniej rysowane geometrie z morfami dostają dispose(), aż tekstury morfów zmieszczą się w `dop` bajtach. Najpierw te spoza
 *  ostatniej pracy; geometrie ostatniej pracy (wrócą przy następnym obrazie tego rodzaju, np. kolejnym stroju) — dopiero gdy same
 *  przekraczają limit (zdjęcie drużyny: kilkanaście postaci), od najmniejszych: największa tekstura (koszulka modelu) liczy się
 *  od nowa najrzadziej. Wpisy siatek już odśmieconych tylko znikają z rachunku. */
export function przytnijMorfy(dop: number) {
  for (const [id, w] of [...morfy]) if (!w.ref.deref()) { morfy.delete(id); morfyB -= w.b; }
  const wyrzuc = (id: number) => { const g = zapomnijMorfy(id); if (g) { diagMorfow.zwolnione++; try { g.dispose(); } catch { /* */ } } };
  for (const [id, w] of [...morfy]) { if (morfyB <= dop) return; if (dop <= 0 || w.praca !== nrPracy) wyrzuc(id); }
  for (const [id] of [...morfy].sort((a, b) => a[1].b - b[1].b)) { if (morfyB <= dop) return; wyrzuc(id); }
}
/** Nowa praca renderera (eksport — test parytetu 292). */
export function nowaPracaMorfow() { nrPracy++; }
poZwolnieniuPamieci("morfy", () => { if (!zajety) przytnijMorfy(0); });

function zbuduj(): THREE.WebGLRenderer | null {
  // kontekst zabrany przez system, a zdarzenie webglcontextlost jeszcze nie doszło — renderer od nowa (bez rysowania w próżnię)
  if (r) { let stracony = false; try { stracony = r.getContext().isContextLost(); } catch { stracony = true; } if (!stracony) return r; diagRenderera.utraty++; r = null; diagRenderera.zywy = false; sprzataj(); }
  if (wylaczony || teraz() < budowaPo || typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas"); canvas.width = 2; canvas.height = 2;
    const nowy = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false, powerPreference: "low-power" });
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (wlasneZwolnienie) return; diagRenderera.utraty++; if (r === nowy) { r = null; diagRenderera.zywy = false; sprzataj(); } });
    (globalThis as { __sluchaczeKarty?: (r: object) => void }).__sluchaczeKarty?.(nowy); morfyBezBuforow(nowy); zasoby = new ZasobyKarty().podlacz(nowy); // 2.3.0: kształty osób tylko jako tekstura; spis wszystkiego, co ten kontekst wysłał na kartę
    const render0 = nowy.render.bind(nowy); // 2.1.25 (G24): geometrie z morfami rysowane przez ten renderer (limit MB tekstur morfów)
    nowy.render = (s: THREE.Object3D, k: THREE.Camera) => { try { notujMorfy(nowy, s); } catch { /* */ } render0(s, k); };
    r = nowy; bledy = 0; diagRenderera.utworzone++; diagRenderera.zywy = true;
    return r;
  } catch {
    bledy++; budowaPo = teraz() + Math.min(60000, 1500 * 2 ** bledy); if (bledy >= BLEDY_MAX) wylaczony = true;
    return null;
  }
}
function sprzataj() { for (const f of sprzatacze) { try { f(); } catch { /* */ } } for (const id of [...morfy.keys()]) zapomnijMorfy(id); zasoby?.koniec(); zasoby = null; otocz = null; } // tekstury morfów odchodzą z rendererem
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
export const TELEFON_APPLE = typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent ?? "") || (/Macintosh/.test(navigator.userAgent ?? "") && (navigator.maxTouchPoints ?? 0) > 1));
/** 2.2.1: iPhone/iPad zamyka grę po przekroczeniu limitu pamięci — przed ciężką sceną (stadion, mecz, strój 360°) oddajemy kontekst
 *  miniatur i ich pamięci podręczne. Gotowe obrazki zostają (dataURL), więc nic nie znika z ekranu. */
export function miejsceNaScene3D(nazwa: string) { if (!TELEFON_APPLE) return; zwolnij(); zwolnijPamieci3D("scena: " + nazwa); }
function planujZwolnienie() { if (zwolnienie) clearTimeout(zwolnienie); zwolnienie = setTimeout(zwolnij, meczTrzymaKarte() ? 150 : CZAS_ZYCIA); }
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") zwolnij(); });

/** Wykonuje pracę na wspólnym rendererze (szeregowo z innymi). Stan renderera ustawiony na domyślny obrazów:
 *  przezroczyste tło, sRGB, NeutralToneMapping, bez cieni (praca włącza je sama), piksele 1:1. null — brak WebGL / błąd. */
export function zRendererem<T>(nazwa: string, praca: (r: THREE.WebGLRenderer) => Promise<T> | T): Promise<T | null> {
  const zad = lancuch.then(async () => { for (;;) {
    await nowyTakt(); // 2.1.23 (sesja 2): każda praca w nowym zadaniu — koniec poprzedniego obrazu i początek następnego nie składają się w jedno długie zadanie (zacięcie „Mój klub”)
    await czekajNaObrazy3D(); // okno 360° otwarte — prace w tle czekają
    if (zwolnienie) { clearTimeout(zwolnienie); zwolnienie = null; }
    const x = zbuduj(); if (!x) return null;
    x.setPixelRatio(1); x.outputColorSpace = THREE.SRGBColorSpace; x.toneMapping = THREE.NeutralToneMapping; x.toneMappingExposure = 1.05;
    x.shadowMap.enabled = false; x.setClearColor(0x000000, 0); x.autoClear = true;
    if (diagRenderera.ostatnia !== nazwa && (CIEZKIE.test(nazwa) || CIEZKIE.test(diagRenderera.ostatnia))) oddajZasoby(material); // inny rodzaj obrazu niż poprzednio: jego tekstury i siatki nie przydadzą się temu
    zajety = true; przerwij = false; diagRenderera.zajety = true; nowaPracaMorfow(); const t0 = teraz();
    try { return await praca(x); }
    catch (e) { if (e !== PRZERWANA) throw e; diagRenderera.przerwane = (diagRenderera.przerwane ?? 0) + 1; continue; } // od nowa, gdy pełna scena zejdzie z ekranu
    finally {
      zajety = false; diagRenderera.zajety = false;
      const ms = Math.round(teraz() - t0);
      Object.assign(diagRenderera, { prace: diagRenderera.prace + 1, msOstatniej: ms, msSuma: diagRenderera.msSuma + ms, msMaks: Math.max(diagRenderera.msMaks, ms), ostatnia: nazwa });
      try { x.renderLists.dispose(); } catch { /* */ }
      try { przytnijMorfy(limitBajtow("morfy")); } catch { /* */ } odnotujPrace3D(); // 2.1.25 (G24): limit MB tekstur morfów; zegar bezczynności
      if (typeof document !== "undefined" && (document.visibilityState === "hidden" || obrazyWstrzymane())) zwolnij(); else planujZwolnienie();
    }
  } });
  lancuch = zad.catch(() => undefined);
  return zad.catch(() => null);
}

/** Wymiary płótna renderera (setSize bez stylu: płótno nie jest w dokumencie). */
export function ustawRozmiar(x: THREE.WebGLRenderer, w: number, h: number) { x.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), false); }

/** 2.1.23: pierwszy render sceny w krótkich zadaniach. Bez tego jedno render() wysyłało naraz wszystkie tekstury, geometrie, szkielety
 *  i shadery cieni i czekało na nie synchronicznie (0,6–2 s jednego zadania: zacięcie „Kariera trenera” i „Album kart”). Tu: tekstury po
 *  jednej, shadery (compileAsync), potem siatki porcjami w wycinku 1×1 px, a między krokami płot GPU. Właściwy render zaraz po tym czyści
 *  płótno i rysuje całość z gotowych zasobów, więc obraz jest ten sam. */
/** Przybliżony klucz programu WebGL siatki (bez świateł i mgły — te są wspólne dla sceny). Pomyłka grupowania nie zmienia obrazu:
 *  co nie skompiluje się w porcji, skompiluje końcowe compileAsync. */
function kluczProgramu(m: THREE.Mesh): string {
  const ms = Array.isArray(m.material) ? m.material : [m.material], g = m.geometry?.attributes ?? {};
  const mat = ms.map((mt) => { if (!mt) return ""; const r = mt as unknown as Record<string, unknown>;
    let ck = ""; try { ck = mt.customProgramCacheKey?.() ?? ""; } catch { ck = mt.uuid; }
    return [mt.type, ck, JSON.stringify(mt.defines ?? {}), Object.keys(r).filter((k) => (r[k] as THREE.Texture | null)?.isTexture).sort().join(","), mt.vertexColors ? 1 : 0, mt.side, r.flatShading ? 1 : 0,
      mt.transparent ? 1 : 0, mt.alphaTest > 0 ? 1 : 0, (mt.clippingPlanes ?? []).length, (r as { isShaderMaterial?: boolean }).isShaderMaterial ? mt.uuid : ""].join("~"); }).join("+");
  const s = m as unknown as { isSkinnedMesh?: boolean; isInstancedMesh?: boolean; isPoints?: boolean; isLine?: boolean };
  return `${mat}|${s.isSkinnedMesh ? 1 : 0}${s.isInstancedMesh ? 1 : 0}|${m.morphTargetInfluences?.length ?? 0}|${Object.keys(g).sort().join(",")}`;
}
/** Opcje przygotujRender (2.1.25, prośby S4 — mecz po „GRAJ”): budżet czasu porcji zamiast stałej liczby, przejścia kompozytora,
 *  obiekty odsłaniane tylko na czas rozgrzania (np. poziomy LOD, które pokażą się dopiero z bliska). */
export interface OpcjePrzygotowania {
  budzetMs?: number; kompozytor?: { render: () => void; renderTarget1?: THREE.WebGLRenderTarget }; odslon?: THREE.Object3D[];
  /** 2.1.25 (S4): cel renderu przy kompilacji i porcjach. Z kompozytorem scena idzie do jego celu (HalfFloat, srgb-linear, bez tone mappingu),
   *  a nie na ekran — programy kompilowane przy ekranie byłyby innym wariantem i kompilowały się drugi raz w 1. klatce. Domyślnie
   *  kompozytor.renderTarget1, gdy jest; null = ekran. */
  cel?: THREE.WebGLRenderTarget | null;
  /** 2.1.25 (S4): wołane przed każdym compile/render rozgrzewki — np. włączenie cięcia (clipping), którego compile() sam nie zna. */
  przedRenderem?: () => void;
}
export async function przygotujRender(x: THREE.WebGLRenderer, scena: THREE.Scene, kam: THREE.Camera, porcja = 3, porcjaMaterialow = 4, opcje: OpcjePrzygotowania = {}) {
  const gl = x.getContext(), siatki: THREE.Object3D[] = [], tekstury = new Set<THREE.Texture>();
  const odsl = (opcje.odslon ?? []).map((o) => [o, o.visible] as const); for (const [o] of odsl) o.visible = true; // LOD itp. — tylko na czas rozgrzania
  // budżet: porcja rośnie (×2, do 64), gdy krok trwał < połowy budżetu, maleje (÷2, od 1), gdy przekroczył — mniej płotów GPU przy setkach siatek
  const B = opcje.budzetMs ?? 0, dopasuj = (n: number, ms: number) => (!B ? n : ms < B / 2 ? Math.min(64, n * 2) : ms > B ? Math.max(1, Math.floor(n / 2)) : n);
  const cel = opcje.cel !== undefined ? opcje.cel : opcje.kompozytor?.renderTarget1, zmienCel = cel !== undefined, celPrzed = zmienCel ? x.getRenderTarget() : null;
  const przed = () => { if (zmienCel) x.setRenderTarget(cel ?? null); try { opcje.przedRenderem?.(); } catch { /* hak wywołującego */ } };
  const fz: Record<string, unknown> = {}; let tF = teraz(), maksT = 0; diagRenderera.przygotowanie = fz; // 2.1.25: czasy faz (prośba S4)
  const nowyTakt = x === r ? oddechPracy : takt0; // 2.3.0: obraz z menu ustępuje oknu 360° także w trakcie wysyłania i kompilacji
  try {
  scena.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; siatki.push(m);
    for (const mt of Array.isArray(m.material) ? m.material : [m.material]) for (const v of Object.values(mt ?? {})) if ((v as THREE.Texture | null)?.isTexture) tekstury.add(v as THREE.Texture);
  });
  // z budżetem (mecz S4: setki tekstur): tyle tekstur na zadanie, ile mieści się w budżecie; bez budżetu — po jednej (portrety, jak dotąd)
  let tT = teraz();
  for (const t of tekstury) { if (gl.isContextLost()) return; const t1 = teraz(); try { x.initTexture(t); } catch { /* wyśle render */ } maksT = Math.max(maksT, teraz() - t1); if (!B || teraz() - tT > B) { await nowyTakt(); tT = teraz(); } }
  await poGpu(gl);
  fz.tekstury = { ms: Math.round(teraz() - tF), n: tekstury.size, maks: Math.round(maksT) }; tF = teraz();
  // 2.1.25 (sesja 2, wspólne z S4 — mecz po „GRAJ”): shadery PORCJAMI. three 0.17x: compile(obiekt, kamera, scenaDocelowa) zbiera
  // MATERIAŁY z poddrzewa `obiekt` (traverse — także niewidoczne), a światła, mgłę i otoczenie ze sceny docelowej — te same klucze
  // programów co przy renderze całej sceny. Dotąd porcja wołała compile(całaScena) — kompilowała wszystko naraz w pierwszej porcji
  // (ukrywanie siatek nic nie dawało: compile nie patrzy na visible), skąd jedno zadanie 8 s w meczu.
  // Z KHR_parallel_shader_compile kompilacja idzie poza wątkiem: wtedy samo compileAsync(scena), bez porcji.
  const khr = (() => { try { return !!x.extensions?.has?.("KHR_parallel_shader_compile"); } catch { return false; } })();
  fz.khr = khr; fz.programyPrzed = x.info?.programs?.length ?? -1;
  const kompilujPorcjami = async (lista: THREE.Object3D[][], n0: number, faza: string) => {
    let porcji = 0, maks = 0; const t0F = teraz();
    for (let i = 0, n = n0; i < lista.length; ) {
      if (gl.isContextLost()) return false;
      przed(); const t0 = teraz();
      for (const g of lista.slice(i, i + n)) for (const o of g) { try { x.compile(o, kam, scena); } catch { /* skompiluje się przy renderze */ } }
      const ms = teraz() - t0; porcji++; maks = Math.max(maks, ms);
      if (!B) await poGpu(gl); await nowyTakt();
      i += n; n = dopasuj(n, ms);
    }
    fz[faza] = { ms: Math.round(teraz() - t0F), porcje: porcji, maks: Math.round(maks) };
    return true;
  };
  if (porcjaMaterialow > 0 && !(B && khr)) {
    if (B) {
      // z budżetem: najpierw po jednej siatce na przybliżony klucz programu (tu kompilują się programy — stadion meczu: ~48 na 742
      // materiały), potem reszta siatek (programy już są: tylko przygotowanie materiałów, tanie) — obie fazy w budżecie czasu
      const grupy = new Map<string, THREE.Object3D[]>(); for (const o of siatki) { const k = kluczProgramu(o as THREE.Mesh); (grupy.get(k) ?? grupy.set(k, []).get(k)!).push(o); }
      const rep = [...grupy.values()].map((g) => g.find((o) => o.visible) ?? g[0]), juz = new Set(rep);
      if (!(await kompilujPorcjami(rep.map((o) => [o]), porcjaMaterialow, "programy"))) return;
      fz.klucze = grupy.size; fz.programyPoKluczach = x.info?.programs?.length ?? -1;
      if (!(await kompilujPorcjami(siatki.filter((o) => !juz.has(o)).map((o) => [o]), 8, "materialy"))) return;
      await poGpu(gl); // z budżetem płot GPU raz na fazę, nie po każdej porcji
    } else {
      // bez budżetu (portrety, zdjęcie): porcje po materiale jak dotąd
      const grupy = new Map<string, THREE.Object3D[]>(); for (const o of siatki) { const m = (o as THREE.Mesh).material; const k = (Array.isArray(m) ? m : [m]).map((q) => q?.uuid ?? "").join("+"); (grupy.get(k) ?? grupy.set(k, []).get(k)!).push(o); }
      if (!(await kompilujPorcjami([...grupy.values()], porcjaMaterialow, "programy"))) return;
    }
  }
  tF = teraz();
  // końcowe compileAsync: z KHR (kompilacja równoległa) albo bez budżetu (portrety — jak dotąd). Z budżetem bez KHR pomijane: porcje
  // objęły już wszystkie siatki, a bez KHR compileAsync kompiluje synchronicznie (jedno długie zadanie)
  if (!B || khr || porcjaMaterialow <= 0) { przed(); try { if (x.compileAsync) await Promise.race([x.compileAsync(scena, kam), new Promise((ok) => setTimeout(ok, 4000))]); else x.compile(scena, kam); } catch { /* skompiluje się przy renderze */ } }
  fz.compileAsync = { ms: Math.round(teraz() - tF), pominiete: !!B && !khr && porcjaMaterialow > 0 }; fz.programyPo = x.info?.programs?.length ?? -1;
  await poGpu(gl); tF = teraz();
  // haczyki klatki (mikser szkieletu, mimika) wyłączone na czas porcji: poza postaci idzie dalej tylko przy właściwym renderze, jak dotąd
  const maski = siatki.map((o) => o.layers.mask), haki = siatki.map((o) => (Object.prototype.hasOwnProperty.call(o, "onBeforeRender") ? o.onBeforeRender : null));
  try {
    siatki.forEach((o, k) => { if (haki[k]) o.onBeforeRender = () => { /* rozgrzewka */ }; });
    x.setScissorTest(true); x.setScissor(0, 0, 1, 1);
    let porcjiR = 0, maksR = 0;
    for (let i = 0, n = porcja; i < siatki.length; ) {
      if (gl.isContextLost()) return;
      siatki.forEach((o, k) => { o.layers.mask = k >= i && k < i + n ? maski[k] : 0; });
      przed(); const t0 = teraz(); x.render(scena, kam); const ms = teraz() - t0; porcjiR++; maksR = Math.max(maksR, ms); if (B) await nowyTakt(); else await poGpu(gl);
      i += n; n = dopasuj(n, ms);
    }
    if (B) await poGpu(gl);
    fz.render = { ms: Math.round(teraz() - tF), porcje: porcjiR, maks: Math.round(maksR) }; fz.programyPoRenderze = x.info?.programs?.length ?? -1;
  } catch { /* wyśle właściwy render */ } finally { siatki.forEach((o, k) => { o.layers.mask = maski[k]; if (haki[k]) o.onBeforeRender = haki[k]!; }); x.setScissorTest(false); if (zmienCel) x.setRenderTarget(celPrzed); }
  // przejścia kompozytora (poświata, korekta, wyjście): ich programy kompilują się przy pierwszym render() kompozytora — raz tutaj
  if (opcje.kompozytor && !gl.isContextLost()) { await nowyTakt(); const tK = teraz(); try { opcje.przedRenderem?.(); opcje.kompozytor.render(); } catch { /* skompiluje pierwsza klatka */ } fz.kompozytor = { ms: Math.round(teraz() - tK) }; await poGpu(gl); fz.programyKoniec = x.info?.programs?.length ?? -1; }
  } finally { for (const [o, v] of odsl) o.visible = v; if (zmienCel) x.setRenderTarget(celPrzed); }
}
