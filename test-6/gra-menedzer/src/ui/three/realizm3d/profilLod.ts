// GENERATOR PROFILU LOD — poziom szczegółów sceny meczu wg urządzenia (iPhone / Android / iPad / komputer), auto-jakości
// i trybu lekkiego. Czysty moduł: Mecz3D (ustawJakosc), Konferencja3D (wykryjTelefon), tester CLI (tester.ts lod)
// i tester płynności (scripts/studio-meczu/plynnosc.mjs). Budżet: telefon 60 kl./s, komputer ≥ 55 kl./s.

export interface Urzadzenie { telefon: boolean; lekka: boolean; /** poziom auto-jakości 0..3 */ jakosc: number; /** studio z wymuszonym poziomem — pomiar bez limitu klatek */ wymuszona?: boolean }
export interface ProfilLod {
  /** gęstość aktualizacji szkieletów dalekich postaci (pilkarzModel.ustawOszczednosc): 0 = co klatkę … 2 = najrzadziej */ oszczednosc: 0 | 1 | 2;
  /** mnożnik odległości przejścia na sylwetkę: służby, sztab, fotoreporterzy */ mnSylwetek: number;
  /** jw. dla zawodników (dolna granica — sylwetka zawodnika widoczna w kadrze TV) */ mnZawodnikow: number;
  /** oszczędny rytm do 60 kl./s na poziomie 0 */ limit60: boolean;
  /** progi auto-jakości: zejście poziom niżej poniżej `fpsNizej`; wejście wyżej, gdy czas pracy wątku < `msWyzej` (z limitem) lub fps > `fpsWyzej` */
  fpsNizej: number; fpsWyzej: number; msWyzej: number;
}

/** Telefon / tablet: UA (iPhone, iPad, Android, Mobile) albo iPadOS (Safari przedstawia się jak Mac — ekran dotykowy). */
export function wykryjTelefon(ua: string | undefined, maxTouchPoints?: number): boolean {
  const u = ua ?? "";
  return /iPhone|iPad|Android|Mobile/i.test(u) || (/Macintosh/.test(u) && (maxTouchPoints ?? 0) > 1);
}
export const telefonTeraz = () => typeof navigator !== "undefined" && wykryjTelefon(navigator.userAgent, navigator.maxTouchPoints);

export function profilLod(u: Urzadzenie): ProfilLod {
  const j = Math.max(0, Math.min(3, Math.round(u.jakosc)));
  const tel = u.telefon && !u.wymuszona;
  const oszczednosc: 0 | 1 | 2 = j >= 3 ? 0 : j === 2 ? (tel ? 1 : 0) : j === 1 ? 1 : 2;
  const mnJ = (u.lekka ? 0.75 : 1) * (j >= 2 ? 1 : j === 1 ? 0.8 : 0.62);
  // telefon: cel 60 kl./s (ekrany 60 Hz; iPhone z ProMotion też dostaje 60 w Safari) — poziom niżej, gdy średnia < 50;
  // Na poziomie 0 odciąż wysokie odświeżanie bez odrzucania co drugiej klatki na ekranie 60 Hz.
  // W górę z histerezą: ≥ 57 kl./s ORAZ zapas wątku JS (< 8 ms na klatkę) — bez huśtawki 2 ↔ 1 (Mecz3D: blokada 12 s po zejściu).
  const limit60 = tel && j === 0;
  return { oszczednosc, mnSylwetek: mnJ * (tel ? 0.85 : 1), mnZawodnikow: Math.max(0.8, mnJ), limit60, fpsNizej: limit60 ? 34 : tel ? 50 : 31, fpsWyzej: tel ? 57 : 50, msWyzej: limit60 ? 11 : tel ? 8 : 99 };
}

// ——— łatka 1.8: jakość STARTOWA dopasowana do urządzenia ———
// Dotąd każdy mecz startował od stałego poziomu (telefon 2, komputer 3) i auto-jakość przez kilkanaście sekund schodziła
// w dół co 2 s — słaby telefon zaczynał mecz zacięciami. Teraz: (1) poziom, na którym auto-jakość USTALIŁA się w poprzednim
// meczu na tym urządzeniu (zapamiętany), a bez niego (2) ocena sprzętu: rdzenie, pamięć, GPU (WEBGL_debug_renderer_info),
// liczba pikseli ekranu. Nigdy wyżej niż dawny start (telefon 2, komputer 3) — więc fps nie może spaść względem 1.7.
export interface SprzetUrzadzenia {
  telefon: boolean; lekka?: boolean;
  /** navigator.hardwareConcurrency */ rdzenie?: number;
  /** navigator.deviceMemory [GB] (Chrome/Android; Safari nie podaje) */ pamiecGB?: number;
  /** nazwa GPU (UNMASKED_RENDERER_WEBGL) */ gpu?: string;
  /** piksele bufora rysowania (szer. × wys. × dpr²) */ piksele?: number;
  /** poziom ustalony przez auto-jakość w poprzednim meczu (localStorage) */ zapamietana?: number;
}
const GPU_PROGRAMOWE = /swiftshader|llvmpipe|softpipe|microsoft basic render|software/i;
const GPU_SLABE_TEL = /mali-(t\d|g(31|51|52|57|68))|adreno \(tm\) ([2-5]\d\d|6[0-1]\d)|powervr|videocore/i;
const GPU_SLABE_KOMP = /intel\(r\) (hd|uhd) graphics (4\d\d|5\d\d|6[0-2]\d)?\b|intel hd graphics|gma/i;

export function jakoscStartowa(u: SprzetUrzadzenia): number {
  const sufit = u.lekka ? 2 : u.telefon ? 2 : 3;
  if (u.zapamietana != null && Number.isFinite(u.zapamietana)) return Math.max(0, Math.min(sufit, Math.round(u.zapamietana)));
  const gpu = u.gpu ?? "";
  if (GPU_PROGRAMOWE.test(gpu)) return Math.min(sufit, 1); // rysowanie na procesorze
  let j = sufit;
  if (u.telefon) {
    const slaby = (u.rdzenie != null && u.rdzenie <= 4) || (u.pamiecGB != null && u.pamiecGB <= 3) || GPU_SLABE_TEL.test(gpu);
    if (slaby) j = 1;
    if (u.piksele != null && u.piksele > 3.2e6 && j > 1 && (u.pamiecGB ?? 8) < 6) j = 1; // ekran QHD+ na średnim telefonie
  } else {
    if (GPU_SLABE_KOMP.test(gpu) || (u.rdzenie != null && u.rdzenie <= 2)) j = 2;
    if (u.piksele != null && u.piksele > 8.5e6 && GPU_SLABE_KOMP.test(gpu)) j = 1; // 4K na zintegrowanej karcie
  }
  return Math.max(0, Math.min(sufit, j));
}
/** Odczyt sprzętu w przeglądarce (bez wyjątków; nieznane pola — undefined). */
export function sprzetTeraz(gl?: WebGLRenderingContext | WebGL2RenderingContext | null, piksele?: number): Omit<SprzetUrzadzenia, "telefon"> {
  const nav = typeof navigator !== "undefined" ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
  let gpu: string | undefined;
  try { const ext = gl?.getExtension("WEBGL_debug_renderer_info"); if (gl && ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)); } catch { gpu = undefined; }
  return { rdzenie: nav?.hardwareConcurrency, pamiecGB: nav?.deviceMemory, gpu, piksele };
}
const KLUCZ_JAKOSCI = "dz_jakosc3d_ustalona";
export function zapamietanaJakosc(): number | undefined { try { const v = localStorage.getItem(KLUCZ_JAKOSCI); return v == null || v === "" ? undefined : Number(v); } catch { return undefined; } }
export function zapamietajJakosc(j: number) { try { localStorage.setItem(KLUCZ_JAKOSCI, String(Math.round(j))); } catch { /* */ } }

/** Poziom oszczędny. Na ekranach 60/90/120 Hz przy równych odstępach daje 60/45/60 wywołań. */
export function odlozKlatke(oszczedny: boolean, odOstatniejMs: number): boolean {
  return oszczedny && odOstatniejMs < 1000 / 60 - 2;
}
