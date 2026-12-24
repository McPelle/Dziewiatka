// Strój 360° — scena three.js (kawałek ładowany leniwie: Stroj360 → import("./Widok360") → ten plik).
// Postać z TEGO SAMEGO modelu co mecz (pilkarzModel → zawodnik3d.stworzPostac): twarz i karnacja z DNA zawodnika, wzrost i sylwetka
// z budowy ciała, poza „stoi” ze studia ruchu (oddech, mikroruchy). Komplet z projektu stroju (wzorStroju.malujProjekt: wzór, kołnierz,
// herb, producent, sponsorzy, nazwisko i numer na plecach, numer i herb na spodenkach) i osobnej tekstury rękawów (malujRekawy:
// naszywki ligi/UEFA, sponsor rękawa, opaski) — ten sam projekt co w Studiu strojów 3D (stroj3d.ts) i na zdjęciu drużyny.
// Tryb „sam strój”: ta sama siatka bez ciała (niewidzialny manekin, widać wnętrze kołnierza, rękawów i nogawek), jak zdjęcie produktowe.
// Wydajność: JEDEN wspólny WebGLRenderer dla wszystkich podglądów 360° (stos właścicieli — okno nad profilem przejmuje kontekst,
// a podgląd pod spodem pokazuje ostatnią klatkę jako obraz), pętla tylko gdy coś się rusza i widok jest na ekranie, kontekst
// zwalniany kilkanaście sekund po zamknięciu ostatniego podglądu (iOS ma twardy limit kontekstów i pamięci).
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ladujModelPilkarza } from "../three/pilkarzModel";
import { opisUbioru } from "../../engine/generatorUbioru";
import { opcjeModeluUbioru, ubiorPodgladu, warstwyPoUtworzeniu } from "../ubior3d";
import { dodajCzapkeISzalik, opcjePostaciSztabu, ubiorSztabuZBarw } from "../ubiorSztabu3d";
import { ustawPreferencjeStrojuTrenera } from "../../engine/generatorUbioru/lawka";
import { stworzPostac, ustawPozeZdjecia, wyglad3D, type Postac } from "../three/zawodnik3d";
import { ustawLod } from "../three/pilkarzModel";
import { rozluznijRece } from "./poza360";
import { opaskaKapitana3D } from "../three/wyglad3d2110";
import { drugaOpaska3D, kolorRekawaProjektu, malujProjekt, malujRekawy, projektZOpcji, wlaczRekawy, type OpcjeStroju3D } from "../three/wzorStroju";
import { nalozTkanine } from "../three/zasoby/tkaniny";
import { zwolnijScene } from "../three/sprzatanie";
import { pokrycie, PROG_PUSTEGO } from "../obraz3d/pamiec";
import { zwolnijObrazy3D } from "../obraz3d/renderer";
import type { Cel360, Cywil360Opcje, Getry360, Pogoda360, Rekaw360, Tryb360 } from "./typy";
import type { Zawodnik } from "../../engine/types";
import { podepnijDiagnostyke } from "../three/renderer/utworzRenderer";
import { webglJakikolwiek } from "../sondaWebgl";

// ————————————————————————————— wspólny renderer —————————————————————————————
interface Wspolny { r: THREE.WebGLRenderer; env: THREE.Texture }
let wspolny: Wspolny | null = null, brakWebgl = false, zwolnienie: ReturnType<typeof setTimeout> | null = null;
const stos: Widok360[] = []; // właściciele kontekstu (ostatni = aktywny)

export function webgl360(): boolean {
  if (brakWebgl) return false;
  if (wspolny) return true;
  if (typeof document === "undefined") return false;
  if (!webglJakikolwiek()) { brakWebgl = true; return false; } return true; // wspólna próba (sondaWebgl.ts)
}

function renderer(): Wspolny | null {
  if (zwolnienie) { clearTimeout(zwolnienie); zwolnienie = null; }
  if (wspolny) return wspolny;
  if (!webgl360()) return null;
  try {
    const tR = performance.now();
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "default" });
    podepnijDiagnostyke(r, "stroj-360");
    r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.setClearColor(0x000000, 0);
    Object.assign(r.domElement.style, { width: "100%", height: "100%", display: "block", touchAction: "inherit", outline: "none" });
    r.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); const w = wspolny; wspolny = null; try { w?.r.dispose(); } catch { /* nic */ } for (const v of stos) v.utrataKontekstu(); });
    const pm = new THREE.PMREMGenerator(r); const env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    wspolny = { r, env }; staty.msRenderera = Math.round(performance.now() - tR);
    return wspolny;
  } catch { brakWebgl = true; return null; }
}
/** Zwolnienie kontekstu po zamknięciu ostatniego podglądu (z opóźnieniem — szybkie ponowne otwarcie nie tworzy go od nowa). */
function planujZwolnienie() {
  if (zwolnienie) clearTimeout(zwolnienie);
  zwolnienie = setTimeout(() => {
    zwolnienie = null; if (stos.length || !wspolny) return;
    const w = wspolny; wspolny = null;
    try { w.env.dispose(); w.r.renderLists.dispose(); w.r.dispose(); w.r.forceContextLoss(); w.r.domElement.remove(); } catch { /* nic */ }
  }, 15000);
}

// ————————————————————————————— statystyki (pomiary, testy) —————————————————————————————
interface Statystyki { /** pomiar pierwszego otwarcia (ms): etapy ostatniej budowy postaci — model, tekstury, budowa, kompilacja, pierwsza klatka */ etapy?: Record<string, number>; msRenderera?: number; /** łatka 1.12: czas ostatniej podmiany postaci (ms), liczba podmian, czy tekstury stroju z pamięci */ msPodmiany?: number; podmiany?: number; zPamieci?: boolean; ubior?: string; widoki: number; aktywny: number; fps: number; klatki: number; msKlatki: number; kat: number; zoom: number; pochyl: number; tryb: string; gotowy: boolean; pamiec?: { geometrie: number; tekstury: number }; pokrycie?: number; wywolania?: number; trojkaty?: number }
const staty: Statystyki = { widoki: 0, aktywny: 0, fps: 0, klatki: 0, msKlatki: 0, kat: 0, zoom: 1, pochyl: 0, tryb: "", gotowy: false };
if (typeof window !== "undefined") (window as unknown as { __stroj360?: unknown }).__stroj360 = {
  staty,
  /** do testów: ustawia kąt (stopnie) i przybliżenie aktywnego podglądu */
  ustaw: (katSt: number, zoom = 1) => stos[stos.length - 1]?.ustaw((katSt * Math.PI) / 180, zoom),
  pokaz: (c: Cel360) => stos[stos.length - 1]?.pokaz(c),
  /** do testów (scripts/stroje3d/skora360.mjs): aktywny podgląd — scena i kamera do pomiaru karnacji w punktach ciała */
  widok: () => stos[stos.length - 1],
  renderer: () => wspolny?.r,
};

/** Tekstury obiektu: mapy materiałów i tekstury w uniformach własnych shaderów (uniforms / userData { value }) —
 *  tylko widocznych siatek (ukryte części, np. ciało w trybie „sam strój”, nie zajmują pamięci GPU). */
function teksturyObiektu(g: THREE.Object3D): THREE.Texture[] {
  const s = new Set<THREE.Texture>();
  const dodaj = (v: unknown) => { const t = v as THREE.Texture | null; if (t && t.isTexture) s.add(t); };
  const wartosc = (v: unknown) => { dodaj(v); if (v && typeof v === "object") dodaj((v as { value?: unknown }).value); };
  g.traverseVisible((x) => {
    const mm = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    for (const m of !mm ? [] : Array.isArray(mm) ? mm : [mm]) {
      for (const v of Object.values(m)) dodaj(v);
      const u = (m as THREE.ShaderMaterial).uniforms; if (u) for (const v of Object.values(u)) wartosc(v);
      for (const v of Object.values(m.userData ?? {})) { wartosc(v); if (v && typeof v === "object" && !(v as THREE.Texture).isTexture) for (const v2 of Object.values(v as Record<string, unknown>)) wartosc(v2); }
    }
  });
  return [...s];
}

// ————————————————————————————— materiały trybu „sam strój” —————————————————————————————
/** Getry bez ciała: ściągacz i pasek pod kolanem w kolorze dodatku, wnętrze w cieniu (jak stroj3d.ts). */
function materialGetrow(kolor: string, trim: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: kolor, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const uT = { value: new THREE.Color(trim) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTrim = uT;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vYG;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvYG = position.y;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vYG; uniform vec3 uTrim;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nif (vYG > 0.472 || (vYG > 0.43 && vYG < 0.445)) diffuseColor.rgb = uTrim;\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.35;");
  };
  m.customProgramCacheKey = () => "stroj360-getry";
  nalozTkanine(m, "getry", { faldy: 0.6 });
  return m;
}
/** Części postaci bez cienia (wnętrze głowy i drobiazgi): mniej rysowań w przebiegu cienia (siatki z 81 morfami) i mniej
 *  programów głębi do kompilacji przy pierwszym otwarciu — cienia oczu, zębów, rzęs czy sznurówek i tak nie widać. */
const BEZ_CIENIA = new Set(["Oczy", "Rogowka", "Zeby", "Jezyk", "Rzesy", "Sznurowki", "KolnierzButa"]);
const CZESCI_STROJU = new Set(["Koszulka", "KolnierzSzyi", "Przedramie", "Spodenki", "Getry", "Buty", "KolnierzButa", "Sznurowki", "Korki", "Dlonie", "Opaski", "Dodatek2110"]);
/** Koszulka/spodenki modelu bez ciała: obie strony tkaniny (wnętrze ciemniejsze), nad gładkim dekoltem — brak materiału
 *  (model ma tam poszarpane cięcie siatki, które z postacią przykrywa kolor skóry). Dopisek do łańcucha onBeforeCompile. */
function bezCiala(m: THREE.Material, kosz: boolean) {
  if ((m.userData as { bezCiala?: boolean }).bezCiala) return;
  m.userData.bezCiala = true; m.side = THREE.DoubleSide;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    if (kosz) sh.fragmentShader = sh.fragmentShader.replace("diffuseColor.rgb = mix(diffuseColor.rgb, uSk, otwor);", "if (otwor > 0.5) discard;"); // otwór dekoltu (kolnierz3d) — bez materiału
    sh.fragmentShader = sh.fragmentShader.replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= 0.38;");
  };
  m.customProgramCacheKey = () => `${prevKey.call(m)}|bezCiala${kosz ? "K" : ""}`;
  m.needsUpdate = true;
}

// ————————————————————————————— widok —————————————————————————————
export interface Komplet3D { stroj: OpcjeStroju3D; tryb: Tryb360; pogoda: Pogoda360; zawodnik?: Zawodnik; poziom?: number; osoba?: string; rekaw?: Rekaw360; getry?: Getry360;
  /** łatka 1.12 (kreatory): klucz wersji wyglądu — zmiana przebudowuje samą postać (scena, kamera, kąt i tekstury stroju zostają) */ odswiez?: string;
  /** łatka 1.12: postać w ubraniu cywilnym (trener: garnitur, dres, kurtka…) zamiast stroju meczowego — kreator menedżera */ cywil?: Cywil360Opcje }

const PI2 = Math.PI * 2;
const hasz = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const tlumienie = (x: number, cel: number, k: number, dt: number) => cel + (x - cel) * Math.exp(-k * dt);
const ogr = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Punkty kadrów (układ modelu w pozie spoczynkowej, przodem do +Z; lewa strona zawodnika = +x), kąt obrotnicy i przybliżenie. */
const CELE: Record<Cel360, { p: [number, number, number]; kat: number; zoom: number }> = {
  przod: { p: [0, 0, 0], kat: 0, zoom: 1 },
  herb: { p: [0.088, 1.455, 0.13], kat: -0.3, zoom: 4.2 }, // lewa pierś
  rekaw: { p: [-0.29, 1.43, 0.02], kat: 1.25, zoom: 4 }, // prawy rękaw: naszywka rozgrywek
  plecy: { p: [0, 1.42, -0.14], kat: Math.PI, zoom: 2.6 }, // nazwisko i numer
  spodenki: { p: [-0.02, 0.88, 0.12], kat: 0.15, zoom: 3.2 }, // numer na prawej nogawce, herb na lewej
  korki: { p: [0, 0.16, 0.06], kat: 0.55, zoom: 3.4 },
};

/** Ubiór trenera w kreatorze menedżera: ten sam generator co ławka w meczu, z preferencją gracza (osoba podglądu). */
function ubCywila(c: Cywil360Opcje) {
  ustawPreferencjeStrojuTrenera("trener-kreator", c.pref);
  return ubiorSztabuZBarw(c.poziom, c.barwy, c.kit, "trener", "trener-kreator", c.temp);
}
export class Widok360 {
  private scena = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(26, 1, 0.05, 30);
  private obrotnica = new THREE.Group();
  private klucz!: THREE.DirectionalLight;
  private postac: Postac | null = null;
  /** 2.1.22: druga wersja tej samej postaci (z zawodnikiem ↔ sam strój) — przełącznik nie buduje jej i nie kompiluje shaderów od nowa */
  private zapas: { klucz: string; tryb: Tryb360; post: Postac } | null = null; private kluczBez = "";
  private tekstury: THREE.Texture[] = [];
  private zdjecie: HTMLImageElement;
  private raf = 0; private ost = 0; private widoczny = true; private aktywny = false; private zniszczony = false;
  private io?: IntersectionObserver; private ro?: ResizeObserver;
  private wysP = 1.85; private skala = 1; private gotowy = false; private wersja = 0;
  private kluczTex = ""; // projekt stroju, z którego namalowano bieżące tekstury (kreator: zmiana wyglądu nie maluje stroju od nowa)
  // stan kamery/obrotnicy
  kat = 0; pochyl = 0.06; zoom = 1; private v = 0; private auto = true; private trzyma = false;
  private cel: { kat: number; zoom: number; pochyl: number; t: THREE.Vector3 } | null = null;
  private tgt = new THREE.Vector3(); // przesunięcie celu kamery od osi (kadr na herb, rękaw…)
  private cy = 0; // wysokość celu kamery
  // dotyk
  private wsk = new Map<number, { x: number; y: number }>();
  private ostX = 0; private ostY = 0; private ostT = 0; private pinchD = 0; private tapT = 0; private tapXY = [0, 0]; private ruszyl = 0;
  private fpsT = 0; private fpsN = 0; private pomin = false; private tryb: Tryb360 = "postac";
  onDotyk?: () => void; onGotowy?: (ok: boolean) => void; /** opis ubioru (generator) — podpis pod chipami */ onUbior?: (opis: string) => void;
  /** pojedyncze stuknięcie (bez przeciągania) — true: obsłużone na zewnątrz (np. otwarcie okna), bez dwukliku-resetu */ onStukniecie?: () => boolean;

  constructor(private host: HTMLElement, private o: { pelny: boolean }) {
    staty.widoki++;
    this.zdjecie = document.createElement("img");
    Object.assign(this.zdjecie.style, { position: "absolute", inset: "0", width: "100%", height: "100%", objectFit: "contain", pointerEvents: "none", display: "none" });
    host.appendChild(this.zdjecie);
    host.style.touchAction = o.pelny ? "none" : "pan-y";
    host.style.cursor = "grab";
    this.scena.add(this.obrotnica);
    // oświetlenie studyjne: klucz z lewej-góry (rzuca cień), wypełnienie z prawej, kontra od tyłu (obrys tkaniny), półsfera
    const kl = new THREE.DirectionalLight(0xfff4e6, 2.2); kl.position.set(-0.9, 4.2, 1.3); kl.castShadow = true; // wysoko i blisko osi: krótki cień pod postacią (bez „ściany” cienia za nią)
    kl.shadow.mapSize.set(1024, 1024); kl.shadow.camera.left = -1.1; kl.shadow.camera.right = 1.1; kl.shadow.camera.top = 2.2; kl.shadow.camera.bottom = -0.4; kl.shadow.camera.near = 0.5; kl.shadow.camera.far = 8; kl.shadow.bias = -0.0008; kl.shadow.normalBias = 0.02; kl.shadow.radius = 4;
    this.scena.add(kl); this.scena.add(kl.target); kl.target.position.set(0, 0.9, 0); this.klucz = kl;
    const sw = (x: number, y: number, z: number, c: number, i: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); this.scena.add(l); };
    sw(2.0, 1.4, 1.8, 0xdfe8ff, 0.75); sw(0.4, 2.2, -2.6, 0xffffff, 1.35); sw(-2.2, 0.8, -1.2, 0xffe9d0, 0.45);
    this.scena.add(new THREE.HemisphereLight(0xe4ebf5, 0x2c3038, 0.55));
    // podłoga: sam cień (tło robi gradient w barwach klubu pod przezroczystym płótnem)
    const pod = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.ShadowMaterial({ opacity: 0.38, transparent: true }));
    pod.rotation.x = -Math.PI / 2; pod.receiveShadow = true; pod.visible = false; // bez tła: także bez cienia na podłodze (decyzja gracza)
    this.scena.add(pod);
    this.podpnijDotyk();
    if (typeof IntersectionObserver !== "undefined") { this.io = new IntersectionObserver((e) => { this.widoczny = e.some((x) => x.isIntersecting); if (this.widoczny) this.budz(); }, { threshold: 0.02 }); this.io.observe(host); }
    if (typeof ResizeObserver !== "undefined") { this.ro = new ResizeObserver(() => { this.dopasuj(); this.budz(); }); this.ro.observe(host); }
    document.addEventListener("visibilitychange", this.naWidocznosc);
    zwolnijObrazy3D(); stos.push(this); this.przejmij();
  }

  // ——— kontekst ———
  private przejmij() {
    const poprz = stos[stos.length - 2];
    if (poprz && poprz.aktywny) poprz.oddaj();
    const w = renderer(); if (!w) { this.onGotowy?.(false); return; }
    this.aktywny = true; staty.aktywny = stos.length;
    this.scena.environment = w.env; this.scena.environmentIntensity = 0.5;
    this.host.appendChild(w.r.domElement);
    this.zdjecie.style.display = "none";
    this.dopasuj(); this.budz();
  }
  /** Oddaje kontekst innemu podglądowi: zostaje ostatnia klatka jako obraz. */
  private oddaj() {
    const w = wspolny;
    if (w && this.gotowy) { try { this.rysuj(w.r); this.zdjecie.src = w.r.domElement.toDataURL("image/png"); this.zdjecie.style.display = "block"; } catch { /* nic */ } }
    this.aktywny = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0;
  }
  utrataKontekstu() { this.aktywny = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; if (stos[stos.length - 1] === this) setTimeout(() => { if (!this.zniszczony && stos[stos.length - 1] === this) this.przejmij(); }, 300); }
  private naWidocznosc = () => { if (document.visibilityState === "visible") this.budz(); };

  private dopasuj() {
    const w = wspolny; if (!w || !this.aktywny) return;
    const W = Math.max(40, this.host.clientWidth), H = Math.max(60, this.host.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.o.pelny ? 2 : 2.5);
    w.r.setPixelRatio(dpr); w.r.setSize(W, H, false); this.kamera.aspect = W / H; this.kamera.updateProjectionMatrix();
  }

  // ——— komplet ———
  async ustawKomplet(k: Komplet3D, proba = false): Promise<boolean> {
    const nr = ++this.wersja; const t00 = performance.now();
    const klB = JSON.stringify({ ...k, tryb: 0, zawodnik: k.zawodnik?.id }); // wszystko poza trybem
    if (this.gotowy && this.postac && this.zapas?.klucz === klB && this.kluczBez === klB && this.zapas.tryb === k.tryb && this.tryb !== k.tryb) {
      const z = this.zapas; this.zapas = { klucz: klB, tryb: this.tryb, post: this.postac };
      this.postac.g.visible = false; z.post.g.visible = true; this.postac = z.post; this.tryb = k.tryb;
      staty.gotowy = true; staty.tryb = k.tryb; staty.msPodmiany = Math.round(performance.now() - t00); staty.podmiany = (staty.podmiany ?? 0) + 1; staty.zPamieci = true;
      this.onGotowy?.(true); this.budz(); return true;
    }
    const et: Record<string, number> = {}; let tE = t00; const etap = (n: string) => { const t = performance.now(); et[n] = Math.round(t - tE); tE = t; };
    const p = projektZOpcji(k.stroj);
    // iOS/iPadOS nie podaje deviceMemory — rozpoznanie po platformie (Safari na iPhonie ma ciasny limit pamięci WebGL)
    const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : null;
    const ios = !!nav && (/iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1));
    const mobilny = !!nav && (ios || (nav.deviceMemory ?? 8) <= 4);
    // okno 360° ma jedną teksturę: atlas 2048 także na telefonie (≈21 MB z mipmapami) — zbliżenia nadruków bez rozmycia
    const R = this.o.pelny || !mobilny ? 1024 : 768;
    const t0 = performance.now();
    // łatka 1.12: tekstury stroju z pamięci, gdy projekt się nie zmienił (podgląd na żywo w kreatorze: twarz, włosy, ciało)
    const kT = k.cywil ? "cywil" : `${R}|${JSON.stringify(p)}`;
    const zPamieci = kT === this.kluczTex && this.tekstury.length === 2;
    // pierwsze otwarcie: malowanie kompletu (herb, logotypy — dekodowanie obrazów poza wątkiem) RÓWNOLEGLE z wczytaniem modelu
    const plotno = zPamieci ? null : document.createElement("canvas"), plotnoR = zPamieci ? null : document.createElement("canvas");
    const malowanie = plotno && plotnoR && !k.cywil ? (async () => { try { await malujProjekt(p, R, plotno, { rekawy: "osobno" }); await malujRekawy(p, R / 2, plotnoR, { opaska3d: true, opaskiDrugie3d: true }); } catch { /* projekt z kolorów */ } })() : Promise.resolve();
    const okModel = await ladujModelPilkarza(); etap("model");
    await malowanie;
    if (this.zniszczony || nr !== this.wersja) return false;
    etap("teksturyStroju");
    let tex: THREE.Texture, texR: THREE.Texture;
    if (zPamieci || !plotno || !plotnoR) [tex, texR] = this.tekstury as [THREE.Texture, THREE.Texture];
    else {
      tex = new THREE.CanvasTexture(plotno); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      texR = new THREE.CanvasTexture(plotnoR); texR.colorSpace = THREE.SRGBColorSpace; texR.anisotropy = 8;
    }
    const sam = k.tryb === "stroj", br = !!p.bramkarz;
    const ub = ubiorPodgladu(k, p);
    const { nazwisko: _bezNazwiska, ...warstwy } = opcjeModeluUbioru(ub); // nazwisko z projektu (plecy) — nie z nadruków ligi
    const w = k.zawodnik ? wyglad3D(k.zawodnik, { poziom: k.poziom }) : { osoba: k.osoba ?? `manekin:${p.baza}${p.dodatek}`, rola: br ? ("bramkarz" as const) : ("zawodnik" as const) };
    const seed = hasz(k.zawodnik?.id ?? k.osoba ?? p.baza) % 997;
    let post: Postac;
    try {
      if (k.cywil) post = stworzPostac({ ...w, rola: "trener", ...opcjePostaciSztabu(ubCywila(k.cywil)), nr: 0, seed, model: okModel, cywil: true });
      else post = stworzPostac({ ...w, bezTwarzy: sam, koszulka: p.baza, dodatek: p.dodatek, wzor: "jednolity", spodenki: p.spodenki, getry: p.getry, nr: 0, nazwisko: p.nazwisko, seed, model: okModel,
        projekt: { tex, gotowe: { value: 1 } }, ...warstwy });
    } catch { this.onGotowy?.(false); return false; }
    etap("budowaPostaci");
    { const lq = typeof location !== "undefined" ? new URLSearchParams(location.search).get("lod") : null; if (lq && post.g) ustawLod(post.g, (+lq as 0 | 1 | 2)); } // 2.1.20 (sesja 5): podgląd poziomów LOD (zrzuty360 &lod=)
    if (k.cywil) {
      try { ustawPozeZdjecia(post, "stoi", (seed % 100) / 100); rozluznijRece(post, seed); dodajCzapkeISzalik(post, ubCywila(k.cywil)); } catch { /* postać proceduralna */ }
      return this.wstaw(post, k, tex, texR, kT, zPamieci, proba, t0, nr, klB, et, etap);
    }
    // getry: wysokość wg zwyczaju z DNA albo chipu (próg skóry w shaderze getra), potem warstwy (nagolennik pod getrem, taśma, lajkry)
    // (próg getra wg wariantu kompletu — wspólny ubior3d.synchronizujProgGetrow w warstwyPoUtworzeniu, 2.1.12)
    try { warstwyPoUtworzeniu(post.rig, ub); } catch { /* postać proceduralna */ }
    try { if (post.rig) opaskaKapitana3D(post.rig, p.opaski?.kapitan ?? null, false, kolorRekawaProjektu(p), drugaOpaska3D(p)); } catch { /* postać proceduralna */ } // 2.1.15: opaska kapitana 3D
    staty.ubior = opisUbioru(ub); this.onUbior?.(staty.ubior);
    // rękawy z osobnej tekstury: naszywki ligi/UEFA, sponsor rękawa, opaski — ostre przy zbliżeniu
    const kosz = post.rig?.stroj?.kosz;
    if (kosz) wlaczRekawy(kosz, texR, { value: 1 }, { poz: "vPozM", kotwica: "diffuseColor.rgb = mix(cT, cP, przod);" });
    if (sam && post.rig) {
      const trimG = p.getry.toLowerCase() === p.dodatek.toLowerCase() ? p.baza : p.dodatek;
      const getry = materialGetrow(p.getry, trimG);
      post.g.traverse((x) => {
        const m = x as THREE.Mesh; const cz = m.userData?.czesc as string | undefined;
        if (!m.isMesh) return;
        if (!cz) { m.visible = false; return; } // dodatki postaci (numer z tyłu itp.)
        // 2.1.22: lista CZĘŚCI STROJU, nie części ciała — oczy, zęby i włosy modelu 4K wisiały w powietrzu bez zawodnika
        if (!CZESCI_STROJU.has(cz) || (cz === "Przedramie" && !warstwy.dlugiRekaw && !warstwy.termo) || (cz === "Dlonie" && !br)) m.visible = false;
        else if (cz === "Koszulka" || (cz === "Przedramie" && warstwy.dlugiRekaw)) bezCiala(m.material as THREE.Material, true);
        else if (cz === "Przedramie") bezCiala(m.material as THREE.Material, false); // termo pod krótkim rękawem
        else if (cz === "Spodenki") bezCiala(m.material as THREE.Material, false);
        else if (cz === "Getry") m.material = getry;
      });
    }
    // poza: spokojne stanie (studio ruchu) — bez pozy T/A już w pierwszej klatce; dalej oddech i mikroruchy z klipu
    try { ustawPozeZdjecia(post, "stoi", (seed % 100) / 100); rozluznijRece(post, seed); } catch { /* postać proceduralna */ }
    return this.wstaw(post, k, tex, texR, kT, zPamieci, proba, t0, nr, klB, et, etap);
  }
  /** Najpierw kompilacja shaderów w tle (telefon nie zamiera, stara postać dalej się obraca), potem podmiana. */
  private async wstaw(post: Postac, k: Komplet3D, tex: THREE.Texture, texR: THREE.Texture, kT: string, zPamieci: boolean, proba: boolean, t0: number, nr: number, klB: string, et: Record<string, number>, etap: (n: string) => void): Promise<boolean> {
    const w = wspolny;
    etap("warstwy");
    if (w && this.aktywny) {
      try {
        const kompilacja = w.r.compileAsync(post.g, this.kamera, this.scena);
        // pierwsze otwarcie: tekstury postaci (atlas skóry, oczy, włosy, strój) wgrywane do GPU, gdy shadery kompilują się w tle —
        // dotąd szły dopiero w pierwszej klatce, po kompilacji (te same tekstury, bez dodatkowej pamięci)
        for (const t of teksturyObiektu(post.g)) { try { w.r.initTexture(t); } catch { /* wgra pierwsza klatka */ } }
        await Promise.race([kompilacja, new Promise((ok) => setTimeout(ok, 6000))]);
      } catch { /* kompilacja w pierwszej klatce */ }
    }
    etap("kompilacja");
    if (this.zniszczony || nr !== this.wersja) { // w międzyczasie nowszy komplet albo zamknięte okno
      this.zwolnijPostac(post, this.postac ? [this.postac, ...(this.zapas ? [this.zapas.post] : [])] : [], this.tekstury);
      if (!zPamieci) { tex.dispose(); texR.dispose(); }
      return false;
    }
    const wynik = this.podmienPostac(post, k, tex, texR, kT, zPamieci, proba, t0, klB);
    if (wynik === true) { etap("pierwszaKlatka"); staty.etapy = et; }
    return wynik;
  }
  /** Zwalnia tylko to, czego nie używają postacie z `zostaja` ani tekstury `chron` (geometrie modelu i materiały bywają wspólne). */
  private zwolnijPostac(stara: Postac, zostaja: Postac[], chron: readonly THREE.Texture[]) {
    const nowe = new Set<unknown>(chron);
    const mat = (m: THREE.Mesh) => { const mm = m.material as THREE.Material | THREE.Material[] | undefined; return !mm ? [] : Array.isArray(mm) ? mm : [mm]; };
    for (const p of zostaja) p.g.traverse((x) => { const m = x as THREE.Mesh; if (m.geometry) nowe.add(m.geometry); for (const q of mat(m)) { nowe.add(q); for (const v of Object.values(q as unknown as Record<string, unknown>)) if (v && (v as THREE.Texture).isTexture) nowe.add(v); } });
    stara.g.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.geometry && !nowe.has(m.geometry)) m.geometry.dispose();
      for (const q of mat(m)) { if (nowe.has(q) || q.userData?.wspolny) continue; for (const v of Object.values(q as unknown as Record<string, unknown>)) { const t = v as THREE.Texture; if (t && t.isTexture && !nowe.has(t)) t.dispose(); } q.dispose(); }
      const sm = x as THREE.SkinnedMesh; if (sm.isSkinnedMesh && sm.skeleton) sm.skeleton.dispose();
    });
  }
  /** Wstawia nową postać w miejsce starej. Przy podglądzie na żywo (kreator) zwalnia tylko to, czego nowa postać nie używa:
   *  geometrie modelu są wspólne (bez ponownego wgrywania do GPU), tekstury stroju z pamięci zostają. */
  private podmienPostac(post: Postac, k: Komplet3D, tex: THREE.Texture, texR: THREE.Texture, kT: string, zPamieci: boolean, proba: boolean, t0: number, klB: string): boolean | Promise<boolean> {
    // decyzja gracza: sam strój, bez tła — bez plamy cienia kontaktowego pod stopami (stworzPostac dokłada ją dla scen)
    post.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; if (m.geometry instanceof THREE.CircleGeometry && !m.userData?.czesc) m.visible = false; else if (m.userData?.czesc) m.castShadow = !BEZ_CIENIA.has(m.userData.czesc as string); });
    const stara = this.postac;
    // zmienił się tylko tryb (z zawodnikiem ↔ sam strój): poprzednia wersja zostaje ukryta w scenie — powrót bez budowania od nowa
    const zostaw = !!stara && this.gotowy && !k.cywil && zPamieci && klB === this.kluczBez && this.tryb !== k.tryb;
    if (this.zapas) { const z = this.zapas; this.zapas = null; this.obrotnica.remove(z.post.g); this.zwolnijPostac(z.post, stara ? [post, stara] : [post], [tex, texR]); }
    if (stara && zostaw) { stara.g.visible = false; this.zapas = { klucz: klB, tryb: this.tryb, post: stara }; }
    else if (stara) {
      this.obrotnica.remove(stara.g);
      if (this.gotowy) this.zwolnijPostac(stara, [post], [tex, texR]); // podmiana na żywo: bez geometrii wspólnych
      else { try { zwolnijScene(stara.g); } catch { /* nic */ } }
    }
    this.kluczBez = klB;
    if (!zPamieci) for (const t of this.tekstury) if (t !== tex && t !== texR) t.dispose();
    this.tekstury = [tex, texR]; this.kluczTex = kT;
    this.postac = post; this.obrotnica.add(post.g);
    post.g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(post.g);
    this.wysP = ogr(box.max.y - Math.min(0, box.min.y), 1.4, 2.2); if (!Number.isFinite(this.wysP)) this.wysP = 1.85; // bryła w NaN — kadr domyślny this.skala = post.g.scale.y || 1;
    const pierwsza = !this.gotowy;
    if (pierwsza || !Number.isFinite(this.cy)) { this.cy = this.cyDomyslne(); }
    this.gotowy = true; this.tryb = k.tryb;
    // kontrola pierwszej klatki: postać naprawdę narysowana (kontekst żywy, bryła skończona, piksele kryjące) — inaczej jedna
    // ponowna próba, potem zapas 2D (Stroj360: obrót przód/tył StrojSvg) zamiast pustej sceny (zgłoszenie 1.4, iPhone).
    // Podmiana na żywo (kreator) pomija odczyt pikseli — kontekst już sprawdzony, a odczyt kosztuje klatkę na telefonie.
    if (pierwsza && !this.klatkaWidoczna()) {
      if (!proba) return this.ustawKomplet(k, true);
      this.gotowy = false; staty.gotowy = false; this.onGotowy?.(false); return false;
    }
    staty.gotowy = true; staty.tryb = k.tryb; staty.msPodmiany = Math.round(performance.now() - t0); staty.podmiany = (staty.podmiany ?? 0) + 1; staty.zPamieci = zPamieci;
    this.onGotowy?.(true); this.budz();
    return true;
  }
  /** Czy bieżąca klatka pokazuje postać (render teraz + odczyt w tym samym zadaniu — bez preserveDrawingBuffer). Gdy podgląd
   *  nie trzyma kontekstu (okno nad nim) albo pomiar niemożliwy — true (nie da się sprawdzić, nie blokujemy). */
  private klatkaWidoczna(): boolean {
    if (!Number.isFinite(this.wysP) || !this.postac) return false;
    const w = wspolny; if (!w || !this.aktywny) return true;
    try { if (w.r.getContext().isContextLost()) return false; } catch { return false; }
    if (w.r.domElement.width < 8 || w.r.domElement.height < 8) return true;
    this.rysuj(w.r);
    const pk = pokrycie(w.r.domElement); staty.pokrycie = pk;
    return pk < 0 || pk >= PROG_PUSTEGO * 0.5;
  }

  // ——— sterowanie ———
  private cyDomyslne() { return this.wysP * 0.5; }
  private odlDomyslna() {
    const pol = Math.tan(((this.kamera.fov / 2) * Math.PI) / 180);
    const polWys = Math.max(this.wysP * 0.56, 0.62 / Math.max(0.3, this.kamera.aspect)); // cała postać + rozpiętość ramion
    return polWys / pol;
  }
  /** łatka 1.12 (kreatory): obrót o kąt (płynnie), przybliżenie o czynnik, auto-obrót wł./wył. */
  obroc(d: number) { this.auto = false; this.v = 0; this.cel = { kat: (this.cel?.kat ?? this.kat) + d, zoom: this.zoom, pochyl: this.pochyl, t: new THREE.Vector3(this.tgt.x, this.cy, this.tgt.z) }; this.budz(); }
  przybliz(f: number) { this.cel = null; this.zoomuj(f); }
  autoObrot(w: boolean) { this.auto = w; this.cel = null; this.budz(); }
  get autoWlaczony() { return this.auto; }
  reset() { this.cel = { kat: Math.round(this.kat / PI2) * PI2, zoom: 1, pochyl: 0.06, t: new THREE.Vector3(0, this.cyDomyslne(), 0) }; this.v = 0; this.budz(); }
  ustaw(kat: number, zoom = 1) { this.auto = false; this.v = 0; this.cel = null; this.kat = kat; this.zoom = ogr(zoom, 0.8, 6); this.tgt.set(0, 0, 0); this.cy = this.cyDomyslne(); this.budz(); }
  pokaz(c: Cel360) {
    this.auto = false; this.v = 0;
    if (c === "przod") { this.reset(); return; }
    const d = CELE[c]; const s = this.skala;
    // najbliższy obrót do kąta kadru (bez kręcenia kilku pełnych obrotów)
    const k = this.kat + Math.atan2(Math.sin(d.kat - this.kat), Math.cos(d.kat - this.kat));
    const pt = new THREE.Vector3(d.p[0] * s, d.p[1] * s, d.p[2] * s).applyAxisAngle(new THREE.Vector3(0, 1, 0), d.kat);
    this.cel = { kat: k, zoom: d.zoom, pochyl: c === "korki" ? 0.25 : 0.04, t: new THREE.Vector3(pt.x, pt.y, pt.z) };
    this.budz();
  }
  private dotknal() { if (this.auto || this.cel) { this.auto = false; this.cel = null; } this.onDotyk?.(); }
  private zoomuj(f: number, sy?: number) {
    const z0 = this.zoom, z1 = ogr(z0 * f, 0.8, 6);
    if (sy != null) { // przybliżenie w stronę palca/kursora (pionowo): punkt pod palcem zostaje pod palcem
      const H = Math.max(60, this.host.clientHeight);
      const widH = 2 * Math.tan(((this.kamera.fov / 2) * Math.PI) / 180) * (this.odlDomyslna() / z0);
      const yW = this.cy + (0.5 - sy / H) * widH;
      this.cy = yW + (this.cy - yW) * (z0 / z1);
    }
    this.zoom = z1; this.ogrCy(); this.budz();
  }
  private ogrCy() {
    if (this.zoom <= 1.02) { this.cy = tlumienie(this.cy, this.cyDomyslne(), 8, 0.05); }
    this.cy = ogr(this.cy, this.wysP * 0.06, this.wysP * 0.97);
  }

  private podpnijDotyk() {
    const h = this.host;
    const xy = (e: PointerEvent) => { const r = h.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    h.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      this.dotknal(); this.trzyma = true; this.v = 0; this.ruszyl = 0;
      try { h.setPointerCapture(e.pointerId); } catch { /* nic */ }
      const p = xy(e); this.wsk.set(e.pointerId, p); this.ostX = p.x; this.ostY = p.y; this.ostT = e.timeStamp;
      if (this.wsk.size === 2) { const [a, b] = [...this.wsk.values()]; this.pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
      h.style.cursor = "grabbing"; this.budz();
    });
    h.addEventListener("pointermove", (e) => {
      if (!this.wsk.has(e.pointerId)) return;
      const p = xy(e); this.wsk.set(e.pointerId, p);
      const W = Math.max(40, h.clientWidth), H = Math.max(60, h.clientHeight);
      if (this.wsk.size >= 2) { // szczypanie: przybliżenie
        const [a, b] = [...this.wsk.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinchD > 0 && d > 0) this.zoomuj(d / this.pinchD, (a.y + b.y) / 2);
        this.pinchD = d; this.ruszyl += 10; e.preventDefault(); return;
      }
      const t = e.timeStamp, dt = Math.max(4, t - this.ostT) / 1000; // czas zdarzeń (nie obsługi) — rzut działa też przy wolnej klatce
      const dx = p.x - this.ostX, dy = p.y - this.ostY; this.ostX = p.x; this.ostY = p.y; this.ostT = t; this.ruszyl += Math.abs(dx) + Math.abs(dy);
      const dk = (dx / W) * PI2 * 0.85; // pełna szerokość widoku ≈ 300°
      this.kat += dk; this.v = 0.6 * this.v + 0.4 * (dk / dt);
      this.tgt.multiplyScalar(0.9); // obrót wraca kadr na oś postaci
      if (this.zoom > 1.25) { // przybliżony: pionowy ruch przesuwa kadr (od korków po kołnierz)
        const widH = 2 * Math.tan(((this.kamera.fov / 2) * Math.PI) / 180) * (this.odlDomyslna() / this.zoom);
        this.cy += (dy / H) * widH; this.ogrCy();
      } else this.pochyl = ogr(this.pochyl + (dy / H) * 1.1, -0.18, 0.5); // lekkie pochylenie z ograniczeniem
      this.budz();
    });
    const koniec = (e: PointerEvent) => {
      if (!this.wsk.has(e.pointerId)) return;
      this.wsk.delete(e.pointerId); if (this.wsk.size) { const [a] = [...this.wsk.values()]; this.ostX = a.x; this.ostY = a.y; this.pinchD = 0; return; }
      this.trzyma = false; h.style.cursor = "grab";
      // palec stał przed puszczeniem — bez rzutu; próg 250 ms: przy wolnej klatce (słabe GPU) zdarzenie puszczenia przychodzi później niż ruch
      if (e.timeStamp - this.ostT > 250) this.v = 0;
      this.v = ogr(this.v, -14, 14);
      // podwójne stuknięcie (dotyk) = reset
      if (e.type === "pointerup" && this.ruszyl < 8 && this.onStukniecie?.()) { this.budz(); return; }
      if (e.type === "pointerup" && this.ruszyl < 8) {
        const t = performance.now(), p = xy(e);
        if (t - this.tapT < 320 && Math.hypot(p.x - this.tapXY[0], p.y - this.tapXY[1]) < 30) { this.tapT = 0; this.reset(); } else { this.tapT = t; this.tapXY = [p.x, p.y]; }
      }
      this.budz();
    };
    h.addEventListener("pointerup", koniec); h.addEventListener("pointercancel", koniec); h.addEventListener("lostpointercapture", koniec as EventListener);
    h.addEventListener("dblclick", (e) => { e.preventDefault(); if (performance.now() - this.tapT > 400) this.reset(); });
    h.addEventListener("wheel", (e) => {
      if (!this.o.pelny && !e.ctrlKey && this.zoom <= 1.01 && e.deltaY > 0) return; // w profilu kółko przewija stronę, dopóki nie przybliżono
      e.preventDefault(); this.dotknal();
      const r = h.getBoundingClientRect(); this.zoomuj(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), e.clientY - r.top);
    }, { passive: false });
    h.tabIndex = 0;
    h.addEventListener("keydown", (e) => { // klawiatura (dostępność): strzałki obracają, +/− przybliżają, 0 — reset
      const k = e.key; if (k === "ArrowLeft") this.kat -= 0.26; else if (k === "ArrowRight") this.kat += 0.26; else if (k === "+" || k === "=") this.zoomuj(1.25); else if (k === "-") this.zoomuj(0.8); else if (k === "0") this.reset(); else return;
      e.preventDefault(); this.dotknal(); this.budz();
    });
  }

  // ——— pętla ———
  budz() { if (!this.raf && this.aktywny && !this.zniszczony) { this.ost = performance.now(); this.raf = requestAnimationFrame(this.klatka); } }
  private klatka = (t: number) => {
    this.raf = 0;
    const w = wspolny;
    if (!w || !this.aktywny || this.zniszczony || !this.widoczny || document.visibilityState === "hidden") return; // niewidoczny — pętla stoi
    if (!this.gotowy) return; // komplet się maluje — ustawKomplet obudzi pętlę
    const dt = Math.min(0.05, Math.max(0.001, (t - this.ost) / 1000)); this.ost = t;
    let ruch = this.trzyma;
    if (this.cel) { // płynny przejazd do kadru (reset, herb, plecy…)
      const c = this.cel;
      this.kat = tlumienie(this.kat, c.kat, 7, dt); this.zoom = tlumienie(this.zoom, c.zoom, 7, dt); this.pochyl = tlumienie(this.pochyl, c.pochyl, 7, dt);
      this.cy = tlumienie(this.cy, c.t.y, 7, dt); this.tgt.x = tlumienie(this.tgt.x, c.t.x, 7, dt); this.tgt.z = tlumienie(this.tgt.z, c.t.z, 7, dt);
      if (Math.abs(this.kat - c.kat) < 0.002 && Math.abs(this.zoom - c.zoom) < 0.003 && Math.abs(this.cy - c.t.y) < 0.002) this.cel = null;
      ruch = true;
    } else if (!this.trzyma) {
      if (Math.abs(this.v) > 0.02) { this.kat += this.v * dt; this.v *= Math.exp(-2.6 * dt); ruch = true; } // bezwładność
      else if (this.auto) { this.kat += 0.38 * dt; ruch = true; } // delikatny obrót w spoczynku — do pierwszego dotknięcia
      if (this.zoom <= 1.02 && Math.abs(this.cy - this.cyDomyslne()) > 0.002) { this.cy = tlumienie(this.cy, this.cyDomyslne(), 6, dt); ruch = true; }
    }
    // postać oddycha (klip „stoi”): w spoczynku ~30 kl./s zamiast 60 — oszczędność baterii; sam strój bez ruchu — pętla staje
    const animuje = !!this.postac?.rig && this.tryb !== "stroj";
    if (!ruch && !animuje) { this.rysuj(w.r); this.liczFps(t); return; }
    this.raf = requestAnimationFrame(this.klatka);
    if (!ruch && animuje) { this.pomin = !this.pomin; if (this.pomin) return; }
    this.rysuj(w.r); this.liczFps(t);
  };
  private liczFps(t: number) {
    this.fpsN++; staty.klatki++;
    if (t - this.fpsT > 1000) { staty.fps = Math.round((this.fpsN * 1000) / (t - this.fpsT)); this.fpsN = 0; this.fpsT = t; }
  }
  private rysuj(r: THREE.WebGLRenderer) {
    const t0 = performance.now();
    this.obrotnica.rotation.y = this.kat;
    const d = this.odlDomyslna() / this.zoom;
    const cel = new THREE.Vector3(this.tgt.x, this.cy, this.tgt.z);
    this.kamera.position.set(cel.x, cel.y + Math.sin(this.pochyl) * d, cel.z + Math.cos(this.pochyl) * d);
    this.kamera.near = Math.max(0.02, d * 0.1); this.kamera.updateProjectionMatrix();
    this.kamera.lookAt(cel);
    r.render(this.scena, this.kamera);
    staty.msKlatki = Math.round((performance.now() - t0) * 10) / 10; staty.kat = this.kat; staty.zoom = this.zoom; staty.pochyl = this.pochyl;
    staty.pamiec = { geometrie: r.info.memory.geometries, tekstury: r.info.memory.textures }; staty.wywolania = r.info.render.calls; staty.trojkaty = r.info.render.triangles;
  }

  zniszcz() {
    if (this.zniszczony) return; this.zniszczony = true; staty.widoki--;
    if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0;
    this.io?.disconnect(); this.ro?.disconnect(); document.removeEventListener("visibilitychange", this.naWidocznosc);
    const i = stos.indexOf(this); const bylAktywny = i === stos.length - 1; if (i >= 0) stos.splice(i, 1);
    if (wspolny && wspolny.r.domElement.parentElement === this.host) this.host.removeChild(wspolny.r.domElement);
    this.scena.environment = null; // otoczenie (PMREM) należy do wspólnego renderera
    try { zwolnijScene(this.scena); } catch { /* nic */ }
    for (const t of this.tekstury) t.dispose(); this.tekstury = [];
    this.postac = null; this.zapas = null;
    staty.aktywny = stos.length;
    if (bylAktywny && stos.length) stos[stos.length - 1].przejmij(); // okno zamknięte — podgląd pod spodem wraca do 3D
    if (!stos.length) { planujZwolnienie(); staty.gotowy = false; }
  }
}
