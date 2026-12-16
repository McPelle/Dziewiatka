// Skaner twarzy — kalibracja kolorów i progów: jak NASZ render wygląda dla każdej wartości palety (te same pomiary co na zdjęciu).
// Wartości z testera scripts/latka1171/tester.ts (--kalibruj): renderujemy głowę gry ze znanymi parametrami, mierzymy kolory
// funkcją koloryTwarzy i zapisujemy tutaj. Skaner porównuje zdjęcie (po balansie bieli) z tymi pomiarami — dlatego kolor
// ze zdjęcia trafia w ten wybór palety, który w grze WYGLĄDA tak samo (a nie w ten o podobnym kodzie hex).
import type { RGB } from "./kolory";

export interface Kalibracja {
  /** białko oka na renderze gry (liniowe RGB) — wzorzec balansu bieli i ekspozycji */ bialko: RGB;
  /** zmierzony kolor skóry (sRGB) dla karnacji 0..7 (indeksy palety skóry gry) */ skora: RGB[];
  /** zmierzony kolor tęczówki dla kolorów oczu edytora 0..9 */ oczy: RGB[];
  /** zmierzony kolor włosów dla kolorów włosów edytora 0..10 */ wlosy: RGB[];
  /** linia włosów: pomiar (ułamek wysokości twarzy) przy linii 0 i zmiana pomiaru na jednostkę suwaka */ linia0: number; liniaNaJedn: number;
  /** brwi: pomiar grubości przy brwiGrub 0,25 i 1,35 */ brwiGrub: [number, number];
  /** zarost: ciemnienie obszaru (warga, broda, żuchwa) przy gładkiej twarzy i przy pełnym zaroście */ zarostTlo: [number, number, number]; zarostPelny: [number, number, number];
}

const h = (s: string): RGB => { const n = parseInt(s.slice(1), 16); return [((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255]; };
/** Wartości startowe = palety gry (nadpisywane wynikami testera). */
export const KALIBRACJA: Kalibracja = {
  bialko: [0.56, 0.52, 0.48],
  skora: ["#f6d6b8", "#efc7a4", "#e3b08b", "#d29b73", "#bd825a", "#9f6842", "#7f4f31", "#5e3922"].map(h),
  oczy: ["#4b3424", "#2f2a26", "#5e4630", "#6b5a2e", "#5a7a5a", "#7a8a6a", "#7b8790", "#3c5f7d", "#6d8aa8", "#8a6a2a"].map(h),
  wlosy: ["#16110d", "#2a1d14", "#3d2b1c", "#5b3f26", "#7c5a35", "#a27b48", "#cdb07a", "#6f6a66", "#a9a6a2", "#d8c49a", "#8c4020"].map(h),
  linia0: 0.02, liniaNaJedn: 2.5,
  brwiGrub: [0.08, 0.3],
  zarostTlo: [0.08, 0.12, 0.1], zarostPelny: [0.5, 0.55, 0.5],
};
