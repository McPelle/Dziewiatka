// SCENA ŻYWA (P9, pkt 61) — jedno uruchomienie sceny 3D poza nagłówkiem: hub klubu (biuro), stadion klubu, szatnia przed meczem,
// konferencje, rozmowy, prezentacja. Spina w jednym miejscu to, co dotąd każda scena robiła po swojemu:
//   • renderer z WSPÓLNEJ FABRYKI (utworzRenderer: WebGPU tam, gdzie jest sprzętowe, inaczej WebGL; przejście w trakcie bez crasha),
//   • PRERENDER: do pierwszej klatki w ramce widać zapamiętany kadr tej sceny (leniwe/kadrTla: zapiszKadrSceny), żywe 3D płynnie
//     z niego przechodzi; po ~1,5 s pełnej sceny kadr zapisuje się na następne wejście; brak WebGL → scena pokazuje statyczny kadr,
//   • AUTO-JAKOŚĆ i BATERIA: lekka grafika (dz_lekka) → od razu WebGL i 1× piksele; oszczędzanie baterii (poniżej 20% bez ładowania
//     albo tryb oszczędzania w przeglądarce) → limit klatek; pauza, gdy karta w tle lub ramka poza ekranem,
//   • `renderer` to zawsze BIEŻĄCY renderer (po przejściu WebGPU → WebGL fabryka podmienia go razem z płótnem).
// Użycie (scena zachowuje swoją budowę — zmienia się tylko początek i rysowanie):
//   uruchomScene(el, { nazwa: "konferencja", kadr: kluczKadruSceny("konferencja", klub.id), antialias: !lekka }).then((sz) => {
//     … budowa z sz.renderer …; petla: if (sz.czyRysowac(teraz)) sz.klatka(scena, cam); sprzątanie: sz.zwolnij(scena, composer)
//   })
import type * as THREE from "three";
import { utworzRenderer, type OpcjeRenderera, type UchwytRenderera } from "./utworzRenderer";
import { odczytajKadr, zapiszKadrSceny } from "../../leniwe/kadrTla";
import { kompilujWTle } from "../../stabilnosc/kompilacja";
import { startSceny3D, wstrzymajObrazy3D } from "../../obraz3d/wstrzymanie";
import { oznaczEkran } from "../../stabilnosc/czarnaSkrzynka";
import { miejsceNaScene3D, TELEFON_APPLE } from "../../obraz3d/renderer";
import { poGpu } from "../../obraz3d/gpu";

/** 2.2.1: sceny, przed którymi iPhone oddaje pamięć miniatur (renderer.ts → miejsceNaScene3D). */
const CIEZKIE_SCENY = /^(stadion|menu-stad|obiektFP|osrodek|baza-treningowa|szatnia|konferencja|rozmowa|prezentacja|ceremonia|losowanie)/;
/** 2.3.0: dopóki taka scena jest na ekranie iPhone'a, zdjęcia strojów i portrety w tle czekają (jak przy oknie 360°) — dwie pełne sceny naraz
 *  to ok. +200–300 MB i zamknięta karta. Poza ekranem (przewinięcie, wyjście) prace ruszają dalej. Bez tła menu — ono jest widoczne stale. */
const SAMA_NA_EKRANIE = /^(stadion|obiektFP|osrodek|baza-treningowa)$/;
const NAZWY_SCEN: Record<string, string> = { stadion: "stadion 3D", obiektFP: "hala / plaża 3D", osrodek: "ośrodek treningowy 3D", "baza-treningowa": "baza treningowa 3D" };

export interface OpcjeScenyZywej extends Omit<OpcjeRenderera, "naZmianePlotna"> {
  /** klucz kadru (kluczKadruSceny) — prerender sceny; brak = bez prerenderu */
  kadr?: string;
  /** po ilu ms od pierwszej klatki zapisać kadr (domyślnie 2500 — modele i tekstury już są; słaby telefon: co najmniej 20 klatek) */
  czasKadru?: number;
  /** styl płótna (domyślnie 100% × 100%, blok) */
  styl?: Partial<CSSStyleDeclaration>;
  /** nasłuchy wskaźnika itp. do przepięcia po podmianie płótna */
  naZmianePlotna?: (nowe: HTMLCanvasElement, stare: HTMLCanvasElement) => void;
}

export interface ScenaZywa {
  readonly u: UchwytRenderera;
  /** bieżący renderer (pośrednik — po przejściu na WebGL wskazuje nowy) */
  readonly renderer: THREE.WebGLRenderer;
  readonly plotno: () => HTMLCanvasElement;
  /** oszczędzanie baterii (limit klatek) */
  readonly bateria: () => boolean;
  /** czy ramka jest widoczna (karta na wierzchu, ramka na ekranie) */
  readonly widoczna: () => boolean;
  /** limit klatek: czy w tej chwili rysować (bateria: 20 kl./s, w tle: nic) */
  czyRysowac(teraz: number): boolean;
  /** rysowanie klatki przez fabrykę (zgodność WebGPU, awarie) + przenikanie z kadru + zapis kadru */
  klatka(scena: THREE.Object3D, kamera: THREE.Camera): void;
  /** po klatce narysowanej inaczej (EffectComposer — sceny tylko WebGL): przenikanie z kadru i zapis kadru */
  poKlatce(): void;
  zwolnij(scena?: THREE.Object3D, composer?: { dispose?: () => void; passes?: { dispose?: () => void }[] }): void;
}

// ——— oszczędzanie baterii (Battery Status API tam, gdzie jest: Chrome/Android; iOS — brak API, decyduje auto-jakość) ———
let _bateria = false;
let _sondaBaterii: Promise<void> | null = null;
function sondujBaterie() {
  if (_sondaBaterii || typeof navigator === "undefined") return;
  const nav = navigator as unknown as { getBattery?: () => Promise<{ level: number; charging: boolean; addEventListener: (t: string, f: () => void) => void }> };
  _sondaBaterii = (nav.getBattery?.() ?? Promise.reject()).then((b) => {
    const ocen = () => { _bateria = !b.charging && b.level <= 0.2; };
    ocen(); b.addEventListener("levelchange", ocen); b.addEventListener("chargingchange", ocen);
  }).catch(() => undefined);
}
/** Czy gra oszczędza baterię (niski poziom bez ładowania, wybór gracza dz_bateria=1). */
export function oszczedzanieBaterii(): boolean {
  sondujBaterie();
  try { if (typeof localStorage !== "undefined" && localStorage.getItem("dz_bateria") === "1") return true; } catch { /* */ }
  return _bateria;
}

/** Pośrednik zawsze wskazujący bieżący renderer uchwytu (WebGPU → WebGL w trakcie podmienia obiekt). */
function zywyRenderer(u: UchwytRenderera): THREE.WebGLRenderer {
  return new Proxy({} as THREE.WebGLRenderer, {
    get: (_c, k) => { const r = u.renderer as unknown as Record<PropertyKey, unknown>; const v = r[k]; return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(r) : v; },
    set: (_c, k, v) => { (u.renderer as unknown as Record<PropertyKey, unknown>)[k] = v; return true; },
  });
}

/**
 * Tworzy renderer sceny w ramce `host` (płótno dokładane do hosta). Rzuca tylko, gdy nie da się utworzyć nawet WebGL — wtedy
 * scena pokazuje statyczny kadr (KadrSceny statyczny) albo swój zapas 2D.
 */
export async function uruchomScene(host: HTMLElement, o: OpcjeScenyZywej): Promise<ScenaZywa> {
  const kadr = o.kadr ? odczytajKadr(o.kadr) : null;
  // prerender w ramce od razu (zanim fabryka wybierze API i scena zbuduje modele)
  if (kadr) Object.assign(host.style, { backgroundImage: `url("${kadr}")`, backgroundSize: "cover", backgroundPosition: "center" });
  let zwolniona = false;
  const styl = (c: HTMLCanvasElement, widac: boolean) => Object.assign(c.style, { width: "100%", height: "100%", display: "block", ...(o.styl ?? {}), ...(o.kadr ? { opacity: widac ? "1" : "0", transition: "opacity 0.4s ease-out" } : {}) });
  let pokazana = false;
  const wystartowala = startSceny3D(); // obrazy 3D w tle czekają na pierwsze klatki tej sceny
  if (CIEZKIE_SCENY.test(o.nazwa)) miejsceNaScene3D(o.nazwa);
  const u = await utworzRenderer({
    ...o,
    naZmianePlotna: (nowe, stare) => { styl(nowe, pokazana); try { o.naZmianePlotna?.(nowe, stare); } catch { /* */ } },
  }).catch((e) => { wystartowala(); throw e; });
  styl(u.domElement, false);
  host.appendChild(u.domElement);
  // widoczność: karta w tle (document.hidden) i ramka poza ekranem (IntersectionObserver)
  let naEkranie = true;
  const obs = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((w) => { naEkranie = w[w.length - 1]?.isIntersecting ?? true; pilnujObrazow(); }) : null;
  let puscObrazy: (() => void) | null = null;
  const zEkranu = SAMA_NA_EKRANIE.test(o.nazwa) ? oznaczEkran(NAZWY_SCEN[o.nazwa] ?? o.nazwa) : null; // czarna skrzynka: gdzie był gracz, gdy telefon zamknął grę
  const pilnujObrazow = () => { if (!TELEFON_APPLE || !SAMA_NA_EKRANIE.test(o.nazwa)) return; if (naEkranie && !zwolniona) puscObrazy ??= wstrzymajObrazy3D(); else { puscObrazy?.(); puscObrazy = null; } };
  pilnujObrazow(); obs?.observe(host);
  const widoczna = () => naEkranie && !(typeof document !== "undefined" && document.hidden);
  let klatki = 0, zapisany = !o.kadr, ostRys = 0, t1 = 0, proby = 0, ostProba = 0;
  const progKadru = o.czasKadru ?? 2500;
  // 2.1.23: pierwsza klatka (wgrywanie tekstur, cienie) trwa na GPU najdłużej — płótno pokazuje się dopiero, gdy GPU ją skończy
  // (płot), a do tego czasu nie wysyłamy kolejnych klatek; ekran i dotyk nie czekają na kartę graficzną, w ramce widać kadr/tło
  let czekaGpu = false;
  const pierwszaKlatka = () => {
    if (u.tryb !== "webgl") { wystartowala(); return; }
    const c = u.domElement, koniec = () => { czekaGpu = false; c.style.visibility = ""; wystartowala(); };
    czekaGpu = true; c.style.visibility = "hidden";
    try { poGpu((u.renderer as THREE.WebGLRenderer).getContext()).then(koniec, koniec); } catch { koniec(); }
  };
  const renderer = zywyRenderer(u);
  const gotoweSceny = new WeakSet<object>(), wToku = new WeakSet<object>();
  const sz: ScenaZywa = {
    u, renderer, plotno: () => u.domElement, bateria: oszczedzanieBaterii, widoczna,
    czyRysowac(teraz: number) {
      if (zwolniona || czekaGpu || !widoczna()) return false;
      if (oszczedzanieBaterii() && teraz - ostRys < 1000 / 20) return false;
      ostRys = teraz; return true;
    },
    klatka(scena, kamera) {
      if (zwolniona || czekaGpu) return;
      // 2.1.8: pierwsza klatka sceny WebGL dopiero po łączeniu shaderów rozłożonym na krótkie zadania (kompilujWTle) — wcześniej
      // wszystkie programy sceny łączyły się w pierwszym renderze w JEDNYM zadaniu (menu: ~1,6 s zacięcia na słabym telefonie);
      // do tego czasu w ramce widać prerender (kadr) albo tło ramki
      if (u.tryb === "webgl" && !gotoweSceny.has(scena)) {
        if (!wToku.has(scena)) {
          wToku.add(scena);
          const koniec = () => { wToku.delete(scena); gotoweSceny.add(scena); };
          kompilujWTle(u.renderer as THREE.WebGLRenderer, scena, kamera, () => zwolniona).then(koniec, koniec);
        }
        return;
      }
      u.render(scena, kamera); sz.poKlatce();
    },
    poKlatce() {
      if (zwolniona) return;
      klatki++; if (klatki === 1) pierwszaKlatka();
      if (!pokazana && klatki >= 2) { pokazana = true; u.domElement.style.opacity = "1"; }
      // kadr: zaraz po narysowaniu (bufor płótna jeszcze ważny); ponawiany co ~1 s (do 8 prób), gdy klatka wyszła za ciemna/pusta
      const teraz = performance.now(); if (klatki === 1) t1 = teraz;
      if (!zapisany && klatki >= 20 && teraz - t1 >= progKadru && teraz - ostProba > 1000 && proby < 8) { proby++; ostProba = teraz; zapisany = zapiszKadrSceny(u.domElement, o.kadr!); }
    },
    zwolnij(scena, composer) {
      if (zwolniona) return; zwolniona = true; wystartowala();
      obs?.disconnect(); pilnujObrazow(); zEkranu?.();
      try { u.zwolnij(scena, composer); } catch { /* */ }
      try { u.domElement.remove(); } catch { /* */ }
    },
  };
  return sz;
}

/**
 * Wygodna postać uruchomScene dla useEffect (P9, runda 2): zwraca sprzątanie OD RAZU (synchronicznie), buduje scenę, gdy fabryka
 * odda renderer. `buduj` zwraca swoje sprzątanie (pętla, nasłuchy, sz.zwolnij); `naBrak` — nie da się utworzyć nawet WebGL
 * (scena pokazuje wtedy statyczny kadr KadrSceny albo swój zapas 2D).
 */
export function startujScene(host: HTMLElement, o: OpcjeScenyZywej, buduj: (sz: ScenaZywa) => (() => void) | void, naBrak?: () => void): () => void {
  let anul = false, sprzataj: (() => void) | void = undefined;
  uruchomScene(host, o).then((sz) => {
    if (anul) { sz.zwolnij(); return; }
    try { sprzataj = buduj(sz); } catch (e) { sz.zwolnij(); console.warn("[3D] budowa sceny", o.nazwa, e); naBrak?.(); }
  }, () => { if (!anul) naBrak?.(); });
  return () => { anul = true; try { sprzataj?.(); } catch { /* */ } };
}
