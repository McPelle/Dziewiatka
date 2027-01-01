// FUNDAMENT 4K (łatka 2.1.18) — profile jakości grafiki 3D: słaby / średni / wysoki / 4K. BEZ importu three.js
// (ekran ustawień i paczka startowa). Opis całości: README.md w tym katalogu.
//   • wykryjProfil(cechy) — czysta funkcja: renderer GPU, pamięć, rdzenie, DPR, ekran, iOS/WebGPU, maks. tekstura → profil + powód;
//   • ustawienie gracza: localStorage dz_profil ("auto" | profil) — Więcej → Ustawienia → Grafika (ta sama karta w obu karierach);
//   • rozgrzewka: krokRozgrzewki (pomiar klatek pierwszych sekund sceny 3D i potem co jakiś czas) obniża profil w „Auto”, gdy
//     urządzenie nie trzyma celu klatek, i podnosi z powrotem (najwyżej do wykrytego sufitu), gdy ma duży zapas — dz_profil_korekta;
//   • parametry profilu: rozdzielczość renderu (DPR, limit pikseli), maks. tekstura (do 4096), anizotropia, cienie, antyaliasing,
//     LOD tłumu, cel klatek, budżet pamięci tekstur (iOS: niższy limit — ochrona przed zamknięciem karty przez Safari);
//   • rozmiarTekstury(bazowy) — JEDNO źródło rozdzielczości tekstur proceduralnych (murawa, stroje, herby 3D, banery, piłka…).
// Profil nie zależy od trybu gry: 4 kariery (menedżer/zawodnik × symulowany/grany) czytają ten sam stan urządzenia.

export type ProfilGrafiki = "slaby" | "sredni" | "wysoki" | "ultra";
export type UstawienieProfilu = "auto" | ProfilGrafiki;
export const PROFILE: readonly ProfilGrafiki[] = ["slaby", "sredni", "wysoki", "ultra"];

export interface ParametryProfilu {
  profil: ProfilGrafiki;
  etykieta: string;
  /** maks. gęstość pikseli renderu (DPR) */
  dprMaks: number;
  /** maks. liczba pikseli bufora renderu (4K: 3840×2160 ≈ 8,3 Mpx) */
  pikseleMaks: number;
  /** maks. bok tekstury [px] */
  teksturaMaks: number;
  /** mnożnik bazowych rozmiarów tekstur proceduralnych (bazowy = dzisiejsza pełna jakość) */
  skalaTekstur: number;
  /** filtrowanie anizotropowe (ograniczane do możliwości GPU) */
  anizotropia: number;
  /** mapa cieni: bok w px (0 = bez cieni z mapy, tylko kontaktowe) */
  cienie: number;
  /** cienie miękkie (PCFSoft) */
  cienieMiekkie: boolean;
  /** MSAA kontekstu (antialias) */
  antyaliasing: boolean;
  /** LOD tłumu: maks. widzów (sylwetki z atlasu, 2 trójkąty na osobę). 2.2.0: tylu, ile mieści stadion — dawniej 9 000 na słabszym telefonie i 22 000 na średnim,
   *  więc przy 35 000 widzów trybuny świeciły pustkami (zgłoszenie gracza), promień kibiców 3D [m] i ich budżet na klatkę */
  tlum: { maks: number; pelneDo: number; budzet3d: number };
  /** cel klatek */
  fpsCel: 30 | 60;
  /** budżet pamięci tekstur [MB] (iOS przycinany w budzetTeksturMB) */
  budzetMB: number;
  /** lekka grafika (szybkie materiały, bez poświaty) — zgodność z dawnym dz_lekka */
  lekka: boolean;
}

export const PARAMETRY: Record<ProfilGrafiki, ParametryProfilu> = {
  slaby: { profil: "slaby", etykieta: "Słaby", dprMaks: 1.5, pikseleMaks: 1.3e6, teksturaMaks: 1024, skalaTekstur: 0.5, anizotropia: 2, cienie: 0, cienieMiekkie: false, antyaliasing: false, tlum: { maks: 45000, pelneDo: 0, budzet3d: 0 }, fpsCel: 30, budzetMB: 96, lekka: true },
  // tłum 32 000 sylwetek także na wysokim; średni zostaje 22 000 do pomiaru na telefonie (koordynator 24.12) (sesja 7, Lech–Cracovia: 22 000 przy 34 tys. widzów rysowało co trzecie
  // zajęte miejsce puste; sylwetka = 2 trójkąty bez cienia — płynność iPhone w studiu bez zmian)
  sredni: { profil: "sredni", etykieta: "Średni", dprMaks: 2, pikseleMaks: 3.7e6, teksturaMaks: 2048, skalaTekstur: 1, anizotropia: 4, cienie: 1024, cienieMiekkie: true, antyaliasing: true, tlum: { maks: 60000, pelneDo: 40, budzet3d: 700 }, fpsCel: 60, budzetMB: 192, lekka: false },
  wysoki: { profil: "wysoki", etykieta: "Wysoki", dprMaks: 2, pikseleMaks: 5.9e6, teksturaMaks: 2048, skalaTekstur: 1, anizotropia: 8, cienie: 2048, cienieMiekkie: true, antyaliasing: true, tlum: { maks: 100000, pelneDo: 40, budzet3d: 700 }, fpsCel: 60, budzetMB: 384, lekka: false },
  ultra: { profil: "ultra", etykieta: "4K", dprMaks: 3, pikseleMaks: 8.3e6, teksturaMaks: 4096, skalaTekstur: 2, anizotropia: 16, cienie: 4096, cienieMiekkie: true, antyaliasing: true, tlum: { maks: 100000, pelneDo: 60, budzet3d: 1400 }, fpsCel: 60, budzetMB: 768, lekka: false },
};
/** iOS (Safari zamyka kartę po przekroczeniu pamięci WebContent): sufit budżetu tekstur [MB] */
export const BUDZET_IOS_MB: Record<ProfilGrafiki, number> = { slaby: 96, sredni: 160, wysoki: 320, ultra: 512 };

export interface CechyUrzadzenia {
  ios: boolean; android: boolean;
  /** wersja iOS (Safari 26 = iOS 26), 0 = nieznana */
  iosWersja: number;
  rdzenie: number; pamiecGB?: number; dpr: number;
  /** ekran w punktach CSS */ ekranW: number; ekranH: number;
  /** UNMASKED_RENDERER_WEBGL (Safari: „Apple GPU”) */ gpu: string;
  webgpu: boolean;
  /** MAX_TEXTURE_SIZE (0 = nieznane) */ maxTekstura: number;
  /** test procesora z ds/autoJakosc [ms], jeśli był */ testCpuMs?: number;
}

const PROGRAMOWY = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i;
const GPU_DESKTOP_MOCNY = /NVIDIA|GeForce|RTX|Radeon RX|Radeon Pro|Apple M[1-9]|Arc A|Arc B/i;
const GPU_MOBILNY_MOCNY = /Adreno \(TM\) (7[3-9]\d|8\d\d)|Adreno (7[3-9]\d|8\d\d)|Immortalis|Mali-G(7[1-9]|9\d|\d{3})|Xclipse/i;
const GPU_MOBILNY_SLABY = /Adreno \(TM\) ([1-5]\d\d|6[0-1]\d)|Adreno ([1-5]\d\d|6[0-1]\d)|Mali-(4|T|G(3|5)\d)|PowerVR|GE8\d{3}/i;

/** Telefon z klasą iPhone 16/17 Pro Max (ekran 440×956 pt, DPR 3) z WebGPU (iOS 26+) — najwyższy profil. */
export function iosProMax(c: Pick<CechyUrzadzenia, "ios" | "dpr" | "ekranW" | "ekranH" | "webgpu" | "iosWersja">): boolean {
  return c.ios && c.dpr >= 3 && Math.max(c.ekranW, c.ekranH) >= 950 && (c.webgpu || c.iosWersja >= 26);
}

/** Wykrycie profilu (czysta funkcja — testowana w scripts/jakosc4k/tester.ts i parytecie 76). */
export function wykryjProfil(c: CechyUrzadzenia): { profil: ProfilGrafiki; powod: string } {
  const gpu = c.gpu || "";
  const ogr = (p: ProfilGrafiki, powod: string) => { // GPU, które nie przyjmie tekstury 4096, nie dostaje 4K
    if (p === "ultra" && c.maxTekstura > 0 && c.maxTekstura < 4096) return { profil: "wysoki" as const, powod: `${powod}; GPU bez tekstur 4096` };
    return { profil: p, powod };
  };
  if (PROGRAMOWY.test(gpu)) return { profil: "slaby", powod: "programowy renderer WebGL (brak akceleracji GPU)" };
  if (c.maxTekstura > 0 && c.maxTekstura < 2048) return { profil: "slaby", powod: `GPU z małymi teksturami (${c.maxTekstura})` };
  if (c.ios) {
    if (iosProMax(c)) return ogr("ultra", "iPhone klasy Pro Max z WebGPU — 4K (60 kl./s, budżet pamięci iOS)");
    return { profil: "slaby", powod: "iPhone/iPad — lekka grafika domyślnie (bezpieczna pamięć Safari)" };
  }
  if (c.pamiecGB != null && c.pamiecGB <= 3) return { profil: "slaby", powod: `mało pamięci (${c.pamiecGB} GB)` };
  if (c.android && c.rdzenie <= 4) return { profil: "slaby", powod: `słaby procesor (${c.rdzenie} rdzenie)` };
  if (c.testCpuMs != null && c.testCpuMs > 14) return { profil: "slaby", powod: `wolny procesor (test ${c.testCpuMs.toFixed(1)} ms)` };
  if (c.android) {
    if (GPU_MOBILNY_SLABY.test(gpu)) return { profil: "sredni", powod: `GPU średniej klasy (${gpu.slice(0, 40)})` };
    if (GPU_MOBILNY_MOCNY.test(gpu) && (c.pamiecGB ?? 0) >= 8) return { profil: "wysoki", powod: `mocny telefon (${gpu.slice(0, 40)}, ${c.pamiecGB} GB)` };
    return { profil: "sredni", powod: "telefon z Androidem — profil średni" };
  }
  // komputer / tablet bez iOS
  const piks = c.ekranW * c.ekranH * c.dpr * c.dpr;
  if (GPU_DESKTOP_MOCNY.test(gpu) && (c.pamiecGB == null || c.pamiecGB >= 8) && c.rdzenie >= 8)
    return ogr(piks >= 3840 * 2160 * 0.85 ? "ultra" : "wysoki", piks >= 3840 * 2160 * 0.85 ? "mocne GPU i ekran 4K — 4K" : "mocne GPU — wysoki");
  if (c.rdzenie <= 4) return { profil: "sredni", powod: `komputer z ${c.rdzenie} rdzeniami` };
  return { profil: "wysoki", powod: "komputer — wysoki" };
}

export const obnizProfil = (p: ProfilGrafiki, o = 1): ProfilGrafiki => PROFILE[Math.max(0, Math.min(PROFILE.length - 1, PROFILE.indexOf(p) - o))];

// ——— rozgrzewka: pomiar klatek i automatyczne obniżanie / podnoszenie (czyste) ———
export interface StanRozgrzewki { profil: ProfilGrafiki; sufit: ProfilGrafiki; probki: number[]; ostZmiana: number }
export const OKNO_ROZGRZEWKI = 90;
const BLOKADA_MS = 4000, POWROT_MS = 30000;
export function nowaRozgrzewka(profil: ProfilGrafiki, sufit: ProfilGrafiki = profil, teraz = 0): StanRozgrzewki {
  return { profil, sufit, probki: [], ostZmiana: teraz };
}
/** Jedna klatka [ms]. Zwraca nowy profil, gdy się zmienił (obniżenie przy medianie > 125% czasu celu, podniesienie przy < 55%
 *  po 30 s spokoju i nie wyżej niż sufit = profil wykryty), inaczej null. Pojedyncze przycięcia (mediana) nic nie zmieniają. */
export function krokRozgrzewki(st: StanRozgrzewki, msKlatki: number, teraz: number): ProfilGrafiki | null {
  if (!(msKlatki > 0) || msKlatki > 1000) return null; // karta w tle / pauza
  st.probki.push(msKlatki); if (st.probki.length > OKNO_ROZGRZEWKI) st.probki.shift();
  if (st.probki.length < OKNO_ROZGRZEWKI || teraz - st.ostZmiana < BLOKADA_MS) return null;
  const med = [...st.probki].sort((a, b) => a - b)[Math.floor(OKNO_ROZGRZEWKI / 2)];
  const cel = 1000 / PARAMETRY[st.profil].fpsCel, i = PROFILE.indexOf(st.profil), s = PROFILE.indexOf(st.sufit);
  let nowy = st.profil;
  if (med > cel * 1.25 && i > 0) nowy = PROFILE[i - 1];
  else if (med < cel * 0.55 && i < s && teraz - st.ostZmiana >= POWROT_MS) nowy = PROFILE[i + 1];
  if (nowy === st.profil) return null;
  st.profil = nowy; st.probki = []; st.ostZmiana = teraz;
  return nowy;
}

// ——— rozdzielczość renderu i tekstur (czyste) ———
/** Gęstość pikseli renderu dla sceny: scena podaje własny sufit (np. 2 w meczu, 1,25 w lekkiej grafice); profil może go tylko
 *  obniżyć (dprMaks), a 4K podnosi do natywnego DPR ekranu (iPhone Pro Max 3×, monitor 4K) — tylko ponad sufit sceny i tylko
 *  w limicie pikseli 4K (≈ 8,3 Mpx). Dzisiejsza ostrość niższych profili bez zmian (bez regresji), nigdy poniżej 1. */
export function dprSceny(p: ParametryProfilu, dprUrzadzenia: number, w: number, h: number, sufitSceny = 2): number {
  const dpr = dprUrzadzenia || 1, baza = Math.min(dpr, sufitSceny, p.dprMaks);
  if (p.profil !== "ultra") return Math.max(1, +baza.toFixed(3));
  let d = Math.min(dpr, Math.max(sufitSceny, p.dprMaks));
  if (w > 0 && h > 0 && w * h * d * d > p.pikseleMaks) d = Math.max(Math.min(dpr, sufitSceny), Math.sqrt(p.pikseleMaks / (w * h)));
  return Math.max(1, +d.toFixed(3));
}

export interface OpcjeRozmiaru {
  /** maks. bok tekstury GPU (MAX_TEXTURE_SIZE), 0 = nieznany */ gpuMax?: number;
  /** wolne bajty budżetu (rozmiar jest zmniejszany, aż się zmieści) */ wolneB?: number;
  /** proporcja wys./szer. (szacowanie pamięci) */ proporcja?: number;
  /** mipmapy (+⅓ pamięci) */ mipmapy?: boolean;
  /** najmniejszy bok */ min?: number;
}
export const bajtyTekstury = (w: number, h: number, mipmapy = true, bajtyNaPiksel = 4) => Math.ceil(w * h * bajtyNaPiksel * (mipmapy ? 4 / 3 : 1));

/** Rozmiar tekstury proceduralnej: `bazowy` = dzisiejsza pełna jakość (profil „wysoki”). 4K ×2 (do 4096), średni/wysoki
 *  bez zmian (do 2048), słaby do 1024 — niższe profile tylko przycinają (bez regresji tam, gdzie kod sam już zmniejsza w lekkiej
 *  grafice). Ograniczenie GPU i budżetu pamięci: bok połówkowany, aż się zmieści. */
export function rozmiarTekstury(p: ParametryProfilu, bazowy: number, o: OpcjeRozmiaru = {}): number {
  const skala = p.profil === "ultra" ? p.skalaTekstur : 1;
  let r = Math.min(Math.round(bazowy * skala), p.teksturaMaks);
  if (o.gpuMax && o.gpuMax > 0) r = Math.min(r, o.gpuMax);
  const min = Math.min(o.min ?? 128, r);
  if (o.wolneB != null) while (r > min && bajtyTekstury(r, r * (o.proporcja ?? 1), o.mipmapy ?? true) > o.wolneB) r = Math.max(min, Math.round(r / 2));
  return Math.max(1, r);
}
export function budzetTeksturMB(p: ParametryProfilu, ios: boolean): number {
  return ios ? Math.min(p.budzetMB, BUDZET_IOS_MB[p.profil]) : p.budzetMB;
}

// ——— stan urządzenia w przeglądarce (localStorage) ———
const ls = (): Storage | null => { try { return typeof window !== "undefined" ? window.localStorage : null; } catch { return null; } };
const KLUCZ = "dz_profil", KLUCZ_KOREKTY = "dz_profil_korekta", KLUCZ_AUTO_OD = "dz_profil_auto_od";

/** 2.3.0: o ile stopni niżej w „Auto” po zamknięciu gry przez iPhone'a z braku pamięci (czarna skrzynka: „awaria” = strona zginęła na
 *  ekranie). Każda awaria tej samej wersji gry z ostatnich 3 dni = stopień niżej; nowa wersja albo ponowny wybór „Auto” zaczyna od zera. */
export function obnizkaPoZamknieciach(historia: readonly { kiedy: number; przyczyna: string; poprzednia?: { wersja?: string } }[], wersja: string | undefined, od: number, teraz: number): number {
  return Math.min(3, historia.filter((r) => r.przyczyna === "awaria" && !!wersja && r.poprzednia?.wersja === wersja && r.kiedy > od && teraz - r.kiedy < 3 * 86_400_000).length);
}
function zamknieciaIPhone(): number {
  if (!jestIOS()) return 0;
  try { return obnizkaPoZamknieciach(JSON.parse(ls()?.getItem("dz_restarty") ?? "[]"), (window as unknown as { __WERSJA?: string }).__WERSJA, +(ls()?.getItem(KLUCZ_AUTO_OD) ?? 0) || 0, Date.now()); } catch { return 0; }
}

export function ustawienieProfilu(): UstawienieProfilu {
  const v = ls()?.getItem(KLUCZ);
  return v && (PROFILE as readonly string[]).includes(v) ? (v as ProfilGrafiki) : "auto";
}
/** Wybór gracza. Ręczny profil ustawia też dawną „lekką grafikę” (słaby = lekka), „Auto” oddaje decyzję auto-jakości. */
export function ustawUstawienieProfilu(v: UstawienieProfilu) {
  const l = ls(); if (!l) return;
  l.removeItem(KLUCZ_KOREKTY);
  if (v === "auto") { l.setItem(KLUCZ_AUTO_OD, String(Date.now())); l.removeItem(KLUCZ); if (l.getItem("dz_lekka_auto") !== "1") l.removeItem("dz_lekka"); }
  else { l.setItem(KLUCZ, v); l.setItem("dz_lekka", PARAMETRY[v].lekka ? "1" : "0"); l.removeItem("dz_lekka_auto"); }
  _aktywny = null; powiadom();
}

const jestIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && ((navigator as { maxTouchPoints?: number }).maxTouchPoints ?? 0) > 1));
let _cechy: CechyUrzadzenia | null = null;
/** Cechy tego urządzenia (raz na sesję). `gpu`/`maxTekstura` z dostarczonej sondy WebGL (ui/sondaWebgl) — bez nowego kontekstu. */
export function cechyUrzadzenia(sonda?: () => { renderer: string; maxTekstura?: number }): CechyUrzadzenia {
  if (_cechy) return _cechy;
  if (typeof navigator === "undefined" || typeof window === "undefined") return { ios: false, android: false, iosWersja: 0, rdzenie: 4, dpr: 1, ekranW: 0, ekranH: 0, gpu: "", webgpu: false, maxTekstura: 0 };
  const ua = navigator.userAgent, ios = jestIOS();
  const mv = /OS (\d+)_/.exec(ua) ?? /Version\/(\d+)/.exec(ua);
  let gpu = "", maxTekstura = 0; try { const s = sonda?.(); gpu = s?.renderer ?? ""; maxTekstura = s?.maxTekstura ?? 0; } catch { /* */ }
  return (_cechy = {
    ios, android: /Android/i.test(ua), iosWersja: ios && mv ? +mv[1] : 0,
    rdzenie: (navigator as { hardwareConcurrency?: number }).hardwareConcurrency ?? 4,
    pamiecGB: (navigator as { deviceMemory?: number }).deviceMemory,
    dpr: window.devicePixelRatio || 1, ekranW: window.screen?.width ?? window.innerWidth, ekranH: window.screen?.height ?? window.innerHeight,
    gpu, webgpu: !!(navigator as { gpu?: unknown }).gpu, maxTekstura,
  });
}
/** Podmiana cech (testy / studio zrzutów). */
export function ustawCechy(c: CechyUrzadzenia | null) { _cechy = c; _aktywny = null; }

let _aktywny: { profil: ProfilGrafiki; wykryty: ProfilGrafiki; powod: string; reczny: boolean } | null = null;
let _sonda: (() => { renderer: string; maxTekstura?: number }) | undefined;
/** Sonda GPU (ustawiana przez ds/autoJakosc — żeby ten plik nie wciągał niczego). */
export function ustawSondeGpu(s: () => { renderer: string; maxTekstura?: number }) { _sonda = s; }

/** Aktywny profil: wybór gracza albo „Auto” (wykryty − korekta z rozgrzewki). */
export function profilAktywny(): { profil: ProfilGrafiki; wykryty: ProfilGrafiki; powod: string; reczny: boolean } {
  if (_aktywny) return _aktywny;
  const u = ustawienieProfilu();
  const w = wykryjProfil(cechyUrzadzenia(_sonda));
  if (u !== "auto") return (_aktywny = { profil: u, wykryty: w.profil, powod: "wybór w ustawieniach", reczny: true });
  const k = Math.max(0, Math.min(3, +(ls()?.getItem(KLUCZ_KOREKTY) ?? 0) || 0));
  const z = zamknieciaIPhone(), p = obnizProfil(w.profil, Math.max(k, z));
  return (_aktywny = { profil: p, wykryty: w.profil, powod: z > 0 && z >= k ? `${w.powod}; obniżony, bo telefonowi zabrakło pamięci` : k ? `${w.powod}; obniżony po pomiarze klatek (−${k})` : w.powod, reczny: false });
}
export const parametryAktywne = (): ParametryProfilu => PARAMETRY[profilAktywny().profil];

/** Wynik rozgrzewki (tylko „Auto”): zapisuje korektę względem wykrytego profilu; następne sceny biorą nowy profil. */
export function zapiszKorekte(nowy: ProfilGrafiki) {
  const a = profilAktywny(); if (a.reczny) return;
  const k = Math.max(0, PROFILE.indexOf(a.wykryty) - PROFILE.indexOf(nowy));
  const l = ls(); if (!l) return; if (k) l.setItem(KLUCZ_KOREKTY, String(k)); else l.removeItem(KLUCZ_KOREKTY);
  _aktywny = null; powiadom();
}

/** „Lekka grafika” wg profilu, gdy gracz nie zdecydował (dz_lekka puste): iPhone domyślnie lekka, chyba że profil 4K/wysoki. */
export function lekkaDomyslna(iosDomyslnie: boolean): boolean {
  try { const a = profilAktywny(); if (a.profil === "ultra" || a.profil === "wysoki") return false; return iosDomyslnie; } catch { return iosDomyslnie; }
}

type Sluchacz = (p: ProfilGrafiki) => void;
const sluchacze = new Set<Sluchacz>();
export function naZmianeProfilu(f: Sluchacz): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }
function powiadom() { const p = profilAktywny().profil; for (const f of sluchacze) { try { f(p); } catch { /* */ } } }

// ——— cienie, antyaliasing, tłum (czyste; sceny podają swoje dotychczasowe wartości jako „bazowe”) ———
/** Bok mapy cieni: 4K podnosi do 4096 (o ile GPU przyjmie), średni przycina do 1024, wysoki/słaby bez zmian względem sceny. */
export function mapaCieni(p: ParametryProfilu, bazowa: number, gpuMax = 0): number {
  if (p.profil === "ultra") return Math.max(bazowa, Math.min(bazowa * 2, p.cienie, gpuMax > 0 ? gpuMax : p.cienie)); // ×2 — auto-jakość meczu dalej może zejść
  if (p.profil === "sredni") return Math.min(bazowa, p.cienie);
  return bazowa;
}
/** Próbki MSAA w łańcuchu efektów (render target): przy natywnym 3× na 4K 2 próbki wystarczą (gęstość pikseli wygładza
 *  krawędzie), oszczędzając przepustowość dla 60 kl./s; inaczej 4 (jak dotąd). Bez antyaliasingu w profilu — 0. */
export function probkiMsaa(p: ParametryProfilu, dprRenderu: number): number {
  if (!p.antyaliasing) return 0;
  return p.profil === "ultra" && dprRenderu >= 2.5 ? 2 : 4;
}
/** LOD tłumu sceny: lekka grafika zawsze jak dotąd (9000 sylwetek, bez kibiców 3D). */
export function tlumProfilu(p: ParametryProfilu, lekka: boolean): { maks: number; pelneDo: number; budzet3d: number } {
  if (lekka) return { ...PARAMETRY.slaby.tlum, maks: 24000 };
  return p.profil === "slaby" ? { ...PARAMETRY.sredni.tlum } : { ...p.tlum, maks: Math.max(p.tlum.maks, 48000) }; // ręcznie „słaby” bez lekkiej (gracz włączył pełną) — jak średni
}
