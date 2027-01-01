// Stadion 3D do oglądania: w zakładce klubu (zwiedzanie: obracanie, przybliżanie, przesuwanie, gotowe ujęcia, spacer,
// pora dnia — zwiedzanie/; widać trwające budowy) i jako tło menu
// (wolno krążąca kamera, pora dnia wg zegara w telefonie, lekki ruch obrazu przy przechylaniu telefonu).
import { pojemnoscObiektu } from "../../data/obiektyDomowe";
import { EKSPOZYCJA_PODGLADU, powietrzePodgladu } from "./powietrzePodgladu";
import { useEffect, useRef, useState } from "react";
import { warunkiWidokuStadionu } from "./warunkiWidoku";
import { TloStadion } from "../TloStadion";
import { WidokStadionu } from "../WidokStadionu";
import { Text, View } from "react-native";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { Klub, StanGry } from "../../engine/types";
import { objmijCieniemStadion, swiatla, uproscMaterialy, wysokoscKameryOrbity, zbudujStadion } from "./stadion3d";
import { kluczKadruSceny } from "../leniwe/kadrTla"; // P9: prerender stadionu (kadr do następnego wejścia) — od P16 przez fabrykę scen
import { kompilujWTle } from "../stabilnosc/kompilacja";
import { uruchomZwiedzanie, type ApiZwiedzania } from "./zwiedzanie";
import { oznaczLampy } from "./zwiedzanie/pora";
import { NakladkaZwiedzania, UjeciaZwiedzania } from "./zwiedzanie/PanelZwiedzania";
import { stworzDucha, type DuchTrybuny } from "./duchTrybuny";
import { startujScene } from "./renderer/scenaZywa";
import { lekkaDomyslna, parametryAktywne, dprSceny } from "../jakosc4k/profil"; // 2.1.18: fundament 4K

/** Obrys trybuny ze sceny 3D (prostokąt osiowy) — do walidacji położenia nowej trybuny w projekcie. */
export interface ObrysSceny { cx: number; cz: number; dl: number; gl: number; rot: number; nazwa: string }
const NAZWA_OBRYSU: Record<string, string> = { S: "trybuna główna", N: "trybuna naprzeciw głównej", W: "trybuna za bramką", E: "trybuna za bramką" };

/** Lekka grafika: włączona ręcznie, albo domyślnie na iPhonie/iPadzie (tam ciężkie shadery przygotowują się bardzo długo). */
export const jestIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1));
export const lekkaGrafika = () => { if (typeof window === "undefined") return false; const v = window.localStorage?.getItem("dz_lekka"); return v === "1" || (v === null && lekkaDomyslna(jestIOS())); }; // 2.1.18: iPhone klasy Pro Max (profil 4K/wysoki) — pełna grafika
/** Leniwy start podglądu (scena tworzona przy zbliżeniu do ekranu); tylko web z IntersectionObserver. */
const leniwyStart = () => typeof window !== "undefined" && typeof IntersectionObserver !== "undefined";
export const grafika3D = () => typeof window !== "undefined" && !!window.WebGLRenderingContext && window.localStorage?.getItem("dz_3d") !== "0";

/** `s` — stan gry, gdy to klub gracza (budowy, sponsorzy); `swiat` — stan gry przy oglądaniu cudzego klubu (data, pogoda, pora roku). */
export function Stadion3DWidok({ s, swiat, klub, tlo, wysokosc, noc, duch, onPrzesunDucha, onObrysy }: { s: StanGry | null; swiat?: StanGry | null; klub: Klub; tlo?: boolean; wysokosc?: number; noc?: boolean;
  /** projekt nowej trybuny: podświetlona bryła („duch”) — przesuwana palcem w scenie (onPrzesunDucha) */ duch?: DuchTrybuny | null; onPrzesunDucha?: (x: number, z: number) => void;
  /** obrysy istniejących trybun ze sceny (walidacja kolizji w projekcie) */ onObrysy?: (o: ObrysSceny[]) => void }) {
  const host = useRef<any>(null);
  const duchRef = useRef<DuchTrybuny | null | undefined>(duch); duchRef.current = duch;
  const przesunRef = useRef(onPrzesunDucha); przesunRef.current = onPrzesunDucha;
  const obrysyRef = useRef(onObrysy); obrysyRef.current = onObrysy;
  const duch3d = useRef<ReturnType<typeof stworzDucha> | null>(null);
  useEffect(() => { duch3d.current?.ustaw(duch ?? null); }, [duch?.cx, duch?.cz, duch?.rot, duch?.dl, duch?.gl, duch?.wys, duch?.ok, duch?.dach, !!duch]);
  const [awaria, ustawAwarie] = useState<false | string>(false); // 3D nie ruszyło → rysunek 2D zamiast czarnego tła
  const setAwaria = (a: false | string) => { if (a && typeof window !== "undefined") { (window as any).__dzAwaria3D = a; console.warn("Stadion3DWidok: " + a); } ustawAwarie(a); }; // powód widoczny w studiu grafiki (stadionWGrze.mjs)
  const [proba, setProba] = useState(0);
  const [start, setStart] = useState(!tlo && !leniwyStart()); // tło menu: start 3D dopiero gdy gra jest już gotowa do klikania
  // podgląd w karcie klubu leży nisko na liście: scenę (budowa stadionu, kompilacja shaderów, kontekst WebGL) tworzymy dopiero,
  // gdy podgląd zbliża się do ekranu — na średnich telefonach z Androidem wejście w „Mój klub” nie zamraża już dotyku na kilka sekund
  useEffect(() => {
    if (tlo || start) return;
    const el = host.current as HTMLElement | null;
    if (!el || typeof IntersectionObserver === "undefined") { setStart(true); return; }
    const io = new IntersectionObserver((w) => { if (w.some((x) => x.isIntersecting)) { io.disconnect(); setStart(true); } }, { rootMargin: "250px 0px" });
    io.observe(el); return () => io.disconnect();
  }, [tlo, start]);
  const [widoczny, setWidoczny] = useState(!tlo);
  const [diag, setDiag] = useState(false);
  const [api, setApi] = useState<ApiZwiedzania | null>(null); // zwiedzanie (podgląd poza tłem menu)
  const [pelny, setPelny] = useState(false);
  useEffect(() => { if (!pelny || typeof window === "undefined") return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") setPelny(false); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [pelny]);
  const etap = useRef("czeka na start");
  const info = useRef({ gpu: "?", w: 0, h: 0, klatki: 0, blad: "" });
  const [, przerysuj] = useState(0);
  useEffect(() => { if (!tlo) return; const iv = setInterval(() => przerysuj((x) => x + 1), 1500); return () => clearInterval(iv); }, [tlo]);
  useEffect(() => {
    if (!tlo) return;
    const t = setTimeout(() => setStart(true), 700); // bez requestIdleCallback — na iPhonie potrafi nigdy nie zadziałać
    const diag = setTimeout(() => setDiag(true), 6000);
    return () => { clearTimeout(t); clearTimeout(diag); };
  }, [tlo]);
  useEffect(() => {
    const el = host.current as HTMLElement | null;
    if (!el || typeof document === "undefined" || !start) return;
    etap.current = "tworzenie grafiki";
    const lekka = lekkaGrafika();
    // P16 (pkt 3): renderer ze WSPÓLNEJ FABRYKI scen (scenaZywa: diagnostyka, prerender kadru, pauza poza ekranem, bateria).
    // Poświata (EffectComposer + UnrealBloom) działa tylko na WebGL → tylkoWebGL przy bloomie; tryb lekki — WebGL jak tło menu.
    // Nasłuchy zwiedzania i ducha trybuny siedzą na RAMCE (el), nie na płótnie — płótno może się podmienić (WebGPU → WebGL).
    const zBloomem = !lekka;
    const klKadru = kluczKadruSceny(tlo ? "stadion-tlo" : "stadion", klub.id);
    let naNowePlotno: ((nowe: HTMLCanvasElement, stare: HTMLCanvasElement) => void) | null = null;
    return startujScene(el, { nazwa: tlo ? "stadion-tlo" : "stadion", kadr: klKadru, antialias: !lekka || !tlo || parametryAktywne().profil === "ultra", failIfMajorPerformanceCaveat: false, tylkoWebGL: zBloomem || lekka,
      styl: { touchAction: "none" }, naZmianePlotna: (n, st) => naNowePlotno?.(n, st) }, (sz) => {
    // 2.1.24 (sesja 2): budowa sceny w trzech zadaniach (renderer i światła → stadion → kamera, zwiedzanie, pętla) — wejście w
    // „Mój klub” i przewijanie do podglądu bez jednego kilkusekundowego zadania na słabym telefonie. Te same kroki w tej samej
    // kolejności (ten sam obraz); między zadaniami nic nie rysuje (pętla rusza na końcu). Przerwanie (odmontowanie) w trakcie
    // budowy sprząta to, co już powstało.
    let przerwane = false; let sprzataj: (() => void) | null = null; const czesciowe: (() => void)[] = [];
    let zwolniona = false; const zwolnijRaz = (...a: Parameters<typeof sz.zwolnij>) => { if (zwolniona) return; zwolniona = true; sz.zwolnij(...a); };
    const oddech = () => new Promise<void>((ok) => setTimeout(ok, 0));
    void (async () => {
    const renderer = sz.renderer; // pośrednik: zawsze bieżący renderer fabryki
    let klatki = 0, zEfektami = zBloomem, naEkranie = true;
    try { const gl = renderer.getContext(); const dbg = gl.getExtension("WEBGL_debug_renderer_info"); info.current.gpu = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 28) + (renderer.capabilities.isWebGL2 ? " ·GL2" : " ·GL1"); } catch { /* */ }
    const strata = (e: Event) => { e.preventDefault(); setTimeout(() => setProba((p) => p + 1), 800); }; // iPhone wyłączył grafikę → start od nowa
    sz.plotno().addEventListener("webglcontextlost", strata);
    naNowePlotno = (n, st) => { st.removeEventListener("webglcontextlost", strata); n.addEventListener("webglcontextlost", strata); };
    // strażnik startu liczy WYŁĄCZNIE czas, gdy podgląd jest na ekranie: w karcie klubu stadion leży nisko na liście, a pętla
    // nie rysuje poza ekranem — dawniej po 30 s przewijania gra uznawała 3D za zepsute i pokazywała rysunek tła menu (płaska
    // murawa, jedna postać, bez trybun) zamiast stadionu klubu
    let widoczneMs = 0, ostStr = performance.now();
    const straznik = setInterval(() => { const n = performance.now(); if (!document.hidden && naEkranie) widoczneMs += n - ostStr; ostStr = n;
      if (klatki > 0) clearInterval(straznik); else if (widoczneMs > 30000) { clearInterval(straznik); setAwaria("grafika nie ruszyła w 30 s"); } }, 500);
    czesciowe.push(() => { clearInterval(straznik); sz.plotno().removeEventListener("webglcontextlost", strata); naNowePlotno = null; });
    const W = () => el.clientWidth || 360, H = () => el.clientHeight || 240;
    renderer.setPixelRatio(dprSceny(parametryAktywne(), window.devicePixelRatio || 1, W(), H(), tlo ? (lekka ? 1 : 1.5) : lekka ? 1.5 : 2)); // lekka (iPhone, średni Android): 1,5× — ~45% mniej pikseli przy prawie tej samej ostrości // podgląd klubu: ostry obraz na ekranach Retina (dawniej 1× → poszarpane piksele)
      renderer.setSize(W(), H());
    renderer.shadowMap.enabled = !tlo && !lekka; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
    if (tlo) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    // P9: do pierwszej klatki w ramce widać ostatni kadr tego stadionu (prerender) — fabryka (opcja kadr): tło ramki, przenikanie, zapis
    const stan = s ?? swiat ?? null;
    const war = warunkiWidokuStadionu(stan, klub, { noc }); // pora roku i aura z daty gry + generatora pogody (nie z zegara telefonu)
    const jestNoc = war.noc, jestWieczor = war.wieczor;
    const scena = new THREE.Scene();
    const swiatlaS = swiatla(scena, jestNoc, false, lekka, jestWieczor);
    powietrzePodgladu(scena, swiatlaS, jestNoc ? "noc" : jestWieczor ? "wieczor" : "dzien"); renderer.toneMappingExposure = EKSPOZYCJA_PODGLADU;
    czesciowe.push(() => zwolnijRaz(scena));
    await oddech(); if (przerwane) return; // zadanie 2: stadion
    etap.current = "budowa stadionu";
    let stad: ReturnType<typeof zbudujStadion>;
    try { stad = zbudujStadion(stan, klub, { noc: jestNoc, wieczor: jestWieczor, snieg: war.snieg, deszcz: war.deszcz, widzowie: tlo ? klub.pojemnosc * 0.5 : 0, lekka: lekka || !!tlo, budowy: s?.budowy, miniMiasto: !tlo && !lekka && !!s }); } catch (e) { clearInterval(straznik); zwolnijRaz(); setAwaria("budowa sceny: " + String((e as Error)?.message ?? e).slice(0, 60)); return; }
    if (!tlo) (window as any).__dzStadionInfo = { klub: klub.nazwa, poj: klub.pojemnosc, trybuny: stad.obrysy?.length ?? 0, maxWys: +(stad.obrysy ?? []).reduce((m, o) => Math.max(m, o.max.y), 0).toFixed(1) }; // studio grafiki (macierzStadionow.mjs): czy są trybuny
    oznaczLampy(stad.grupa); // przed uproszczeniem materiałów — przełączanie pory dnia w zwiedzaniu
    if (lekka) { uproscMaterialy(stad.grupa); renderer.shadowMap.enabled = false; }
    scena.add(stad.grupa); objmijCieniemStadion(swiatlaS.slonce, stad);
    const du = stworzDucha(); scena.add(du.grupa); du.ustaw(duchRef.current ?? null); duch3d.current = du;
    obrysyRef.current?.((stad.obrysy ?? []).map((o) => ({ cx: (o.min.x + o.max.x) / 2, cz: (o.min.z + o.max.z) / 2, dl: o.max.x - o.min.x, gl: o.max.z - o.min.z, rot: 0, nazwa: NAZWA_OBRYSU[o.klucz] ?? "narożnik trybun" })));
    await oddech(); if (przerwane) return; // zadanie 3: kamera, poświata, zwiedzanie, pętla
    const cam = new THREE.PerspectiveCamera(40, W() / H(), 0.5, 1000);
    const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scena, cam));
    const bloom = lekka ? null : new UnrealBloomPass(new THREE.Vector2(W(), H()), jestNoc ? 0.8 : 0.15, 0.6, jestNoc ? 0.8 : 0.95);
    if (bloom) composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const d0 = duchRef.current; // projekt trybuny: kadr obejmuje boisko i ducha (mały stadion + duża dobudowa)
    const rozmiar = Math.max(70 + Math.sqrt(pojemnoscObiektu(klub)) * 0.9, d0 ? Math.max(Math.abs(d0.cz) + Math.max(d0.gl, d0.dl) / 2 + 8, (Math.max(Math.abs(d0.cx) + Math.max(d0.gl, d0.dl) / 2, 60) + 8) / 1.2) * 2.2 : 0); // ujęcie „z lotu ptaka” na wys. 1,25·r przy polu widzenia 40°
    let kat = 0.6, tiltX = 0, tiltY = 0; const wys = tlo ? 0.45 : 0.6;
    // podgląd (nie tło menu): zwiedzanie — gesty, przybliżanie, ujęcia, spacer, pora dnia (zwiedzanie/)
    const zw = tlo ? null : uruchomZwiedzanie({ cam, el, scena, stad, swiatla: swiatlaS, klub, s: stan, lekka, cienie: renderer.shadowMap.enabled, rozmiar,
      pora: jestNoc ? "noc" : jestWieczor ? "wieczor" : "dzien", mokro: war.deszcz || war.snieg, snieg: war.snieg, bloom });
    if (zw) { setApi(zw.api); (window as any).__dzZwiedzanie = zw.api; }
    const ray = new THREE.Raycaster(), ziemia = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pkt = new THREE.Vector3(); let ciagnie: { dx: number; dz: number; id: number } | null = null;
    const naZiemi = (e: PointerEvent) => { const r = el.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam); return ray.ray.intersectPlane(ziemia, pkt) ? pkt : null; };
    const dDol = (e: PointerEvent) => { const d = duchRef.current; if (!d || !przesunRef.current) return; const q = naZiemi(e); if (!q || !du.trafienie(ray)) return;
      e.stopPropagation(); e.preventDefault(); ciagnie = { dx: d.cx - q.x, dz: d.cz - q.z, id: e.pointerId }; };
    const dRuch = (e: PointerEvent) => { if (!ciagnie || e.pointerId !== ciagnie.id) return; e.stopPropagation(); const q = naZiemi(e); if (q) przesunRef.current?.(q.x + ciagnie.dx, q.z + ciagnie.dz); };
    const dGora = (e: PointerEvent) => { if (ciagnie && e.pointerId === ciagnie.id) { e.stopPropagation(); ciagnie = null; } };
    if (!tlo) (window as any).__dzScena3D = { scena, cam, renderer, stad }; // studio grafiki: liczenie trójkątów (generatory/trojkatyStadionu.mjs)
    if (!tlo) (window as any).__dzRzut = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(cam), r = renderer.domElement.getBoundingClientRect(); return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; }; // studio grafiki: punkt sceny → ekran (test przeciągania ducha)
    el.addEventListener("pointerdown", dDol, true); window.addEventListener("pointermove", dRuch, true); window.addEventListener("pointerup", dGora, true); window.addEventListener("pointercancel", dGora, true);
    // oszczędzanie baterii: pauza, gdy karta w tle albo podgląd poza ekranem; limit klatek (iPhone 30/s), w spoczynku 12/s
    const fpsMax = lekka || jestIOS() ? 30 : 60;
    const io = typeof IntersectionObserver !== "undefined" && zw ? new IntersectionObserver((w) => { naEkranie = w.some((x) => x.isIntersecting); }) : null; io?.observe(el);
    // przechylanie telefonu → delikatna paralaksa (iPhone pyta o zgodę przy pierwszym dotknięciu)
    const orient = (e: DeviceOrientationEvent) => { tiltX = Math.max(-1, Math.min(1, (e.gamma ?? 0) / 30)); tiltY = Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 30)); };
    window.addEventListener("deviceorientation", orient);
    const zgoda = () => { const D = (window as any).DeviceOrientationEvent; if (D?.requestPermission) D.requestPermission().catch(() => {}); };
    if (tlo) el.addEventListener("click", zgoda, { once: true }); // podgląd: bez pytania o czujniki przy pierwszym dotknięciu
    let raf = 0, ost = performance.now(), t = 0;
    const petla = () => {
      raf = requestAnimationFrame(petla);
      const n = performance.now();
      if (zw) { if (document.hidden || !naEkranie) { ost = n; return; } if (n - ost < 1000 / (zw.wRuchu() ? fpsMax : 12) - 1.5) return; }
      if (!sz.czyRysowac(n)) return; // fabryka: pauza w tle / poza ekranem, limit klatek przy oszczędzaniu baterii
      const dt = Math.min(zw ? 0.1 : 0.05, (n - ost) / 1000); ost = n; t += dt;
      if (zw) zw.aktualizuj(dt, t);
      else {
        kat += dt * 0.05;
        const r = rozmiar * 1.15;
        cam.position.set(Math.cos(kat + tiltX * 0.25) * r, wysokoscKameryOrbity(stad.grupa, r, 18 + wys * r * 0.55) + tiltY * 6, Math.sin(kat + tiltX * 0.25) * r);
        cam.lookAt(0, 2, 0);
      }
      // stadion i słońce stoją: mapa cieni odświeżana co 15. klatkę (i w pierwszych klatkach), nie w każdej
      if (renderer.shadowMap.enabled) { renderer.shadowMap.autoUpdate = false; if (klatki < 4 || klatki % 15 === 0) renderer.shadowMap.needsUpdate = true; }
      stad.aktualizuj(t, tlo ? 0.15 : 0); du.aktualizuj(t);
      try { if (zEfektami) { composer.render(dt); sz.poKlatce(); } else sz.klatka(scena, cam); klatki++; info.current.klatki = klatki; info.current.w = renderer.domElement.width; info.current.h = renderer.domElement.height; if (klatki === 3) etap.current = "OK"; }
      catch (e) { info.current.blad = String((e as Error)?.message ?? e).slice(0, 50); if (zEfektami) zEfektami = false; else { cancelAnimationFrame(raf); setAwaria("rysowanie: " + String((e as Error)?.message ?? e).slice(0, 60)); } } // bez poświaty, a gdy i to nie działa — 2D
    };
    let anulowano = false;
    etap.current = "kompilacja";
    const uruchom = () => { etap.current = "rysowanie"; if (anulowano) return; raf = requestAnimationFrame(petla); setTimeout(() => !anulowano && setWidoczny(true), 120); };
    let tKompilacji: ReturnType<typeof setTimeout> | undefined;
    { let ruszyl = false; const raz = () => { if (!ruszyl && !anulowano) { ruszyl = true; clearTimeout(tKompilacji); uruchom(); } };
      tKompilacji = setTimeout(raz, 2000); // iPhone: gdy kompilacja w tle się nie kończy — startujemy i tak (jak dawniej)
      kompilujWTle(renderer, scena, cam, () => anulowano).then(raz, raz); } // przerywana przy odmontowaniu (bez TypeError „isReady”)
    const resize = () => { renderer.setSize(W(), H()); composer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); };
    window.addEventListener("resize", resize); setTimeout(resize, 60);
    const ro = typeof ResizeObserver !== "undefined" && zw ? new ResizeObserver(() => resize()) : null; ro?.observe(el); // pełny ekran zwiedzania
    sprzataj = () => {
      anulowano = true; clearTimeout(tKompilacji); clearInterval(straznik); sz.plotno().removeEventListener("webglcontextlost", strata); naNowePlotno = null;
      cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("deviceorientation", orient);
      io?.disconnect(); ro?.disconnect();
      el.removeEventListener("pointerdown", dDol, true); window.removeEventListener("pointermove", dRuch, true); window.removeEventListener("pointerup", dGora, true); window.removeEventListener("pointercancel", dGora, true); du.zwolnij(); duch3d.current = null;
      if ((window as any).__dzScena3D?.scena === scena) (window as any).__dzScena3D = undefined;
      if (zw) { zw.zwolnij(); setApi(null); if ((window as any).__dzZwiedzanie === zw.api) (window as any).__dzZwiedzanie = undefined; }
      if (tlo) el.removeEventListener("click", zgoda);
      zwolnijRaz(scena, composer);
    };
    })().catch((e) => { for (const f of czesciowe.reverse()) { try { f(); } catch { /* */ } } if (!przerwane) setAwaria("budowa sceny: " + String((e as Error)?.message ?? e).slice(0, 60)); });
    return () => { przerwane = true; if (sprzataj) sprzataj(); else for (const f of czesciowe.reverse()) { try { f(); } catch { /* */ } } };
    }, () => setAwaria("brak WebGL"));
  }, [klub.id, klub.pojemnosc, klub.pojemnoscObiektu, s?.budowy?.length, noc, tlo, proba, awaria, start, !!(s ?? swiat)]);
  if (awaria) return tlo ? <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any}><TloStadion /><Text style={{ position: "absolute", left: 6, bottom: 4, color: "rgba(255,255,255,0.55)", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ }}>3D: {awaria}</Text></View> : <View style={{ width: "100%", borderRadius: 10, overflow: "hidden" }}><WidokStadionu klub={klub} oswietlenie={klub.oswietlenie ?? klub.poziom <= 3} budowy={s?.budowy} /></View>; // zapas: plan 2D TEGO stadionu (nigdy obraz tła menu)
  if (tlo) return (
    <View style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any}>
      {/* grafika 3D zawsze w pełni widoczna (Safari na iPhonie nie pokazuje 3D pod przezroczystością) — to rysunek 2D na wierzchu znika */}
      <View ref={host} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any} />
      {!widoczny && <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any}><TloStadion /></View>}
      {diag && <Text style={{ position: "absolute", left: 6, bottom: 4, color: "rgba(255,255,255,0.75)", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, backgroundColor: "rgba(0,0,0,0.45)" }}>3D: {etap.current}{start ? "" : " (start=nie)"} · widać={widoczny ? "tak" : "nie"} · kl={info.current.klatki} · {info.current.w}×{info.current.h} · {info.current.gpu}{info.current.blad ? ` · BŁĄD: ${info.current.blad}` : ""}</Text>}
    </View>
  );
  // podgląd do zwiedzania: płótno + nakładka z przyciskami + pasek gotowych ujęć; pełny ekran = ten sam kontekst WebGL
  return (
    <View style={pelny ? { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: "#000" } as any : undefined}>
      <View style={pelny ? { flex: 1 } : { width: "100%", height: wysokosc ?? 300, borderRadius: 10, overflow: "hidden", backgroundColor: "#0b1226" }}>
        <View ref={host} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any} />
        {api && <NakladkaZwiedzania api={api} pelny={pelny} ustawPelny={setPelny} />}
      </View>
      {api && <UjeciaZwiedzania api={api} pelny={pelny} />}
      {api && !pelny && <Text style={{ color: "#8fa3c0", fontSize: 10, marginTop: 4 }}>Szczypnij lub kółko myszy — przybliż · dwa palce / prawy przycisk — przesuń · stuknij dwa razy — leć w to miejsce</Text>}
    </View>
  );
}
