// GENERATOR PROFILU LOD — poziom szczegółów sceny meczu wg urządzenia (iPhone / Android / iPad / komputer), auto-jakości
// i trybu lekkiego. Czysty moduł: Mecz3D (ustawJakosc), Konferencja3D (wykryjTelefon), tester CLI (tester.ts lod)
// i tester płynności (scripts/studio-meczu/plynnosc.mjs). Budżet: telefon 60 kl./s (awaryjnie równe 30 na poziomie 0), komputer ≥ 55 kl./s.

export interface Urzadzenie { telefon: boolean; lekka: boolean; /** poziom auto-jakości 0..3 */ jakosc: number; /** studio z wymuszonym poziomem — pomiar bez limitu klatek */ wymuszona?: boolean }
export interface ProfilLod {
  /** gęstość aktualizacji szkieletów dalekich postaci (pilkarzModel.ustawOszczednosc): 0 = co klatkę … 2 = najrzadziej */ oszczednosc: 0 | 1 | 2;
  /** mnożnik odległości przejścia na sylwetkę: służby, sztab, fotoreporterzy */ mnSylwetek: number;
  /** jw. dla zawodników (dolna granica — sylwetka zawodnika widoczna w kadrze TV) */ mnZawodnikow: number;
  /** limit 30 kl./s (telefon na poziomie 0: równy rytm zamiast 35–45 z szarpnięciami, mniej ciepła) */ limit30: boolean;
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
  // limit 30 kl./s dopiero na poziomie 0 (ostatnia deska ratunku: równe 30 zamiast szarpanych 35–45).
  // W górę z histerezą: ≥ 57 kl./s ORAZ zapas wątku JS (< 8 ms na klatkę) — bez huśtawki 2 ↔ 1 (Mecz3D: blokada 12 s po zejściu).
  const limit30 = tel && j === 0;
  return { oszczednosc, mnSylwetek: mnJ * (tel ? 0.85 : 1), mnZawodnikow: Math.max(0.8, mnJ), limit30, fpsNizej: limit30 ? 26 : tel ? 50 : 31, fpsWyzej: tel ? 57 : 50, msWyzej: limit30 ? 11 : tel ? 8 : 99 };
}
