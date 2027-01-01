// 2.4.0 (SK1): prawdziwe stroje bramkarskie kadr (2026) — barwy bez znaków producentów. Kolejność = kolejność użycia w grze.
// ŹRÓDŁA (sprawdzone 1.01.2027):
// [F] karty kolorów meczów FIFA (MŚ 2026, 1/8 finału i ćwierćfinały: koszulka, spodenki, getry bramkarza obu drużyn) — footyheadlines.com/0513447123/… i /3850749307/…
// [N] footyheadlines.com/2025/10/nike-2026-gk-kits.html · [A] …/2025/11/adidas-2026-gk-kits.html · [AW] …/2026/03/adidas-2026-away-gk-kits.html
// [P] …/2025/09/portugal-2026-gk-kit.html — zdjęcia samych koszulek: spodenki i getry w barwie koszulki = MODEL. Barwy odczytane ze zdjęć (przybliżenie).
// [D] thedassler.substack.com/p/2026-fifa-world-cup-adidas-kits-review (opis i zdjęcia obu bramkarskich 14 kadr; RPA pierwszy i Curaçao drugi — cały strój)
// [U] unisportstore.com/football-shirts/… (sklep: Dania, Turcja, Chorwacja, Wybrzeże Kości Słoniowej, Senegal; 2026/27) · [B] footyheadlines.com/2026/05/puma-x-salehe-bembury-pack.html (kraj rozpoznany po herbie)
// [S] footyheadlines.com/0663273708/no-more-adidas-sudu-wales-2026-28-goalkeeper-kits-released.html (Walia: trzy całe stroje)
// Kadry bez wpisu i brakujące do trzech — generator (ui/reprezentacje/strojeReprezentacji.bramkarzeZ). Braki: docs/LUKI_STROJOW_KADR_I_EUROPY.md.
/** [koszulka, druga barwa, spodenki, getry, źródło] */
export type BramkarskiKadry = readonly [baza: string, dodatek: string, spodenki: string, getry: string, zrodlo: "F" | "N" | "A" | "AW" | "P" | "D" | "U" | "B" | "S"];
const j = (b: string, d: string, z: BramkarskiKadry[4]): BramkarskiKadry => [b, d, b, b, z];
export const BRAMKARSKIE_KADR: Record<string, readonly BramkarskiKadry[]> = {
  "Meksyk": [["#e6208a", "#7a2a9a", "#c02a90", "#e6208a", "F"], j("#7a64c8", "#40307e", "AW")],
  "Anglia": [j("#f59a1e", "#f7d046", "F"), j("#2b2f8f", "#35a3e0", "N")],
  "Stany Zjednoczone": [j("#f4cf1e", "#f09a5a", "F"), j("#3cb060", "#a5e07a", "N")],
  "Belgia": [["#6fdc6a", "#1a1a1a", "#3a9a48", "#2fae5a", "F"], j("#ecd34a", "#1f3a86", "F"), j("#1f86d8", "#8fc8f0", "D")],
  "Brazylia": [j("#4a1fa0", "#8a3ad0", "F"), j("#1a6a2c", "#6fc06a", "N"), j("#3fc4b0", "#1a3a3a", "N")],
  "Norwegia": [j("#17904e", "#a6e04a", "F"), j("#f2cb2a", "#f09a6a", "N")],
  "Paragwaj": [["#f5943a", "#1a1a1a", "#f5943a", "#f0603a", "F"], j("#c05ad2", "#f2f2f2", "B")],
  "Francja": [j("#f2d21e", "#1a1a1a", "F"), j("#29282b", "#a5694a", "N"), j("#f0568a", "#8a7ac8", "N")],
  "Kanada": [j("#f4cf1a", "#b04a2a", "F"), j("#1a3ab0", "#4a8ae0", "N")],
  "Maroko": [["#a0d45a", "#d8a04a", "#a0c45a", "#7ae04a", "F"], j("#e9e8e3", "#1a8a5a", "B")],
  "Portugalia": [["#c4e03a", "#9aa08a", "#c4e03a", "#c8f01e", "F"], j("#f0429a", "#d8f08a", "P"), j("#4fd0a8", "#d0f08a", "P")],
  "Hiszpania": [j("#1a8ac8", "#e4e04a", "F"), ["#7ae070", "#1f6a36", "#3a9a48", "#3ac060", "F"], j("#5f1d2a", "#1a1a1a", "D")],
  "Argentyna": [["#7ae070", "#1a1a1a", "#3a9a48", "#3ac060", "F"], j("#1b1b1e", "#3fb0d8", "A"), j("#1a9a8c", "#2430a8", "AW")],
  "Egipt": [["#c8d83a", "#8a8f6a", "#c8d83a", "#d4f01e", "F"]],
  "Szwajcaria": [j("#2a2a2c", "#8f8a86", "F")],
  "Kolumbia": [["#7ae070", "#1f6a36", "#3a9a48", "#3ac060", "F"], j("#d872d0", "#f2ece0", "D")],
  "Niemcy": [j("#16907a", "#1a5a70", "A"), j("#fa9270", "#3038a0", "AW")],
  "Włochy": [j("#7a1428", "#e0b860", "A")],
  "Japonia": [j("#fa5060", "#c8203a", "A"), j("#f2d82e", "#3038b0", "AW")],
  "Chile": [j("#f2df5a", "#4050c8", "AW")],
  "Urugwaj": [j("#e02048", "#f58a9a", "N")],
  "Nigeria": [j("#f5408a", "#2a2050", "N")],
  "Holandia": [j("#34303a", "#a8b85a", "N")],
  "Szkocja": [j("#f0d93a", "#1a1a1a", "D"), j("#b9bbbb", "#4a4d50", "D")],
  "Szwecja": [j("#b8b6b4", "#1a1a1a", "D"), j("#d872d0", "#f2ece0", "D")],
  "Algieria": [j("#2c2d31", "#dcdcdc", "D"), j("#35a0e4", "#22309a", "D")],
  "RPA": [["#f07a2e", "#f7f2ea", "#f07a2e", "#f07a2e", "D"], j("#d06cc8", "#f2ece0", "D")],
  "Katar": [j("#f0e04a", "#1a1a1a", "D"), ["#1f9a66", "#f2ece0", "#1f9a66", "#1f9a66", "D"]],
  "Arabia Saudyjska": [j("#45aebf", "#1f6f8a", "D"), j("#6a1d28", "#1a1a1a", "D")],
  "Curaçao": [j("#f5962a", "#f7c81e", "D"), ["#b87ad6", "#4ac0d8", "#a878cc", "#b08ad0", "D"]],
  "Dania": [j("#14694a", "#f2f2f2", "U"), j("#d8cf2a", "#1a1a1a", "U"), j("#3a3b3d", "#d8a0a8", "U")],
  "Turcja": [j("#7f99e2", "#5f78c8", "U")],
  "Chorwacja": [j("#ecd21e", "#f5b04a", "U")],
  "Wybrzeże Kości Słoniowej": [j("#1f9c8c", "#5fd8c0", "U")],
  "Senegal": [j("#f4702a", "#f7a860", "U")],
  "Ghana": [j("#b2e02a", "#3a8a3a", "B")],
  "Czechy": [j("#e3e6c6", "#c0303a", "B")],
  "Austria": [j("#58a2dc", "#f2f2f2", "B")],
  "Nowa Zelandia": [j("#e22a86", "#f29ac4", "B")],
  "Walia": [["#2e3034", "#8c8c8e", "#26282c", "#1c1e24", "S"], ["#1f5fc4", "#3f9ae8", "#1f5fc4", "#1c4ab8", "S"], ["#7fd88a", "#dff0a8", "#7fd88a", "#4fc87a", "S"]],
};
