// 2.4.0 (SK1): prawdziwe stroje bramkarskie kadr (2026) — barwy bez znaków producentów. Kolejność = kolejność użycia w grze.
// ŹRÓDŁA (sprawdzone 1.01.2027):
// [F] karty kolorów meczów FIFA (MŚ 2026, 1/8 finału i ćwierćfinały: koszulka, spodenki, getry bramkarza obu drużyn) — footyheadlines.com/0513447123/… i /3850749307/…
// [N] footyheadlines.com/2025/10/nike-2026-gk-kits.html · [A] …/2025/11/adidas-2026-gk-kits.html · [AW] …/2026/03/adidas-2026-away-gk-kits.html
// [P] …/2025/09/portugal-2026-gk-kit.html — zdjęcia samych koszulek: spodenki i getry w barwie koszulki = MODEL. Barwy odczytane ze zdjęć (przybliżenie).
// Kadry bez wpisu i brakujące do trzech — generator (ui/reprezentacje/strojeReprezentacji.bramkarzeZ). Braki: docs/LUKI_STROJOW_KADR_I_EUROPY.md.
/** [koszulka, druga barwa, spodenki, getry, źródło] */
export type BramkarskiKadry = readonly [baza: string, dodatek: string, spodenki: string, getry: string, zrodlo: "F" | "N" | "A" | "AW" | "P"];
const j = (b: string, d: string, z: BramkarskiKadry[4]): BramkarskiKadry => [b, d, b, b, z];
export const BRAMKARSKIE_KADR: Record<string, readonly BramkarskiKadry[]> = {
  "Meksyk": [["#e6208a", "#7a2a9a", "#c02a90", "#e6208a", "F"], j("#7a64c8", "#40307e", "AW")],
  "Anglia": [j("#f59a1e", "#f7d046", "F"), j("#2b2f8f", "#35a3e0", "N")],
  "Stany Zjednoczone": [j("#f4cf1e", "#f09a5a", "F"), j("#3cb060", "#a5e07a", "N")],
  "Belgia": [["#6fdc6a", "#1a1a1a", "#3a9a48", "#2fae5a", "F"], j("#ecd34a", "#1f3a86", "F")],
  "Brazylia": [j("#4a1fa0", "#8a3ad0", "F"), j("#1a6a2c", "#6fc06a", "N"), j("#3fc4b0", "#1a3a3a", "N")],
  "Norwegia": [j("#17904e", "#a6e04a", "F"), j("#f2cb2a", "#f09a6a", "N")],
  "Paragwaj": [["#f5943a", "#1a1a1a", "#f5943a", "#f0603a", "F"]],
  "Francja": [j("#f2d21e", "#1a1a1a", "F"), j("#29282b", "#a5694a", "N"), j("#f0568a", "#8a7ac8", "N")],
  "Kanada": [j("#f4cf1a", "#b04a2a", "F"), j("#1a3ab0", "#4a8ae0", "N")],
  "Maroko": [["#a0d45a", "#d8a04a", "#a0c45a", "#7ae04a", "F"]],
  "Portugalia": [["#c4e03a", "#9aa08a", "#c4e03a", "#c8f01e", "F"], j("#f0429a", "#d8f08a", "P"), j("#4fd0a8", "#d0f08a", "P")],
  "Hiszpania": [j("#1a8ac8", "#e4e04a", "F"), ["#7ae070", "#1f6a36", "#3a9a48", "#3ac060", "F"]],
  "Argentyna": [["#7ae070", "#1a1a1a", "#3a9a48", "#3ac060", "F"], j("#1b1b1e", "#3fb0d8", "A"), j("#1a9a8c", "#2430a8", "AW")],
  "Egipt": [["#c8d83a", "#8a8f6a", "#c8d83a", "#d4f01e", "F"]],
  "Szwajcaria": [j("#2a2a2c", "#8f8a86", "F")],
  "Kolumbia": [["#7ae070", "#1f6a36", "#3a9a48", "#3ac060", "F"]],
  "Niemcy": [j("#16907a", "#1a5a70", "A"), j("#fa9270", "#3038a0", "AW")],
  "Włochy": [j("#7a1428", "#e0b860", "A")],
  "Japonia": [j("#fa5060", "#c8203a", "A"), j("#f2d82e", "#3038b0", "AW")],
  "Chile": [j("#f2df5a", "#4050c8", "AW")],
  "Urugwaj": [j("#e02048", "#f58a9a", "N")],
  "Nigeria": [j("#f5408a", "#2a2050", "N")],
  "Holandia": [j("#34303a", "#a8b85a", "N")],
};
