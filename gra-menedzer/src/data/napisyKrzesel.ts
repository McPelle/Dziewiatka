// G46 (2.4.0): napisy ułożone z krzesełek. Tylko te, które widać na zdjęciu albo opisuje źródło; bez źródła krzesełka zostają, jak były.
// ŹRÓDŁA (odczyt 31.12.2026): Poznań, biały napis z logo miasta na dolnym poziomie trybuny naprzeciw kamer — zdjęcie Carte (CC BY-SA 3.0) w lodzkisport.pl (13.09.2021); Widzew, białe litery z ciemnym cieniem na czerwieni — widzewtomy.net (07.2016), zdjęcie z otwarcia;
// Jagiellonia, czerwone litery z żółtymi krzesełkami w czarnej ramce, na obu poziomach — isokolka.eu i urokipodlasia.pl (08.2026); Korona, „Korona” u góry i „Kielce” u dołu z białych i czarnych — cksport.pl; Motor, żółte na niebieskim, cała trybuna rodzinna — radio.lublin.pl (6.10.2023);
// Lechia, białe „Lechia Gdańsk”, litery na 16 krzesełek, trzy sektory dołu i trzy góry — tvn24.pl; ŁKS, czerwone na białym, trybuna główna obok lóż — zdjęcie w lodzkisport.pl (04.2022); Śląsk, 676 białych krzesełek „Śląsk Wrocław” — lodzkisport.pl; Legia, białe „LEGIA” na trybunie wschodniej — pl.wikipedia.org (Stadion Wojska Polskiego).
// MODEL: strona trybuny Lechii, Śląska i Motoru (źródła jej nie podają), kształt liter. Gdynia, Wrocław poza napisem, Katowice, Szczecin, Tychy: bez potwierdzonego napisu.
export interface NapisKrzesel { /** N — naprzeciw kamer, S — główna, W i E — za bramkami */ st: "N" | "S" | "W" | "E"; /** poziom: 0 dolny, 1 górny, 2 przez oba */ p: 0 | 1 | 2; wiersze: string[]; kol: string; /** druga barwa wymieszana w literach */ mix?: string; ramka?: string; /** tło tej trybuny */ tlo?: string[]; /** szerokość napisu jako część trybuny */ szer: number; /** środek napisu: −0,5…0,5 (od lewej, patrząc z boiska) */ sr?: number }
export const NAPISY_KRZESEL: Record<string, NapisKrzesel[]> = {
  "Lech Poznań": [{ st: "N", p: 0, wiersze: ["POZnań*"], kol: "#f4f5f7", szer: 0.72 }],
  "Widzew Łódź": [{ st: "N", p: 0, wiersze: ["WIDZEW"], kol: "#f4f4f4", ramka: "#2a1a1c", szer: 0.5, tlo: ["#c8102e"] }],
  "Jagiellonia Białystok": [{ st: "N", p: 2, wiersze: ["JAGA"], kol: "#d2232a", mix: "#f2c230", ramka: "#17171a", szer: 0.6, tlo: ["#f2b21e", "#f2c230"] }],
  "Korona Kielce": [{ st: "N", p: 2, wiersze: ["KORONA", "KIELCE"], kol: "#f6f6f4", szer: 0.7, tlo: ["#c8102e", "#c8102e", "#b80e28", "#e3ab1c"] }],
  "Motor Lublin": [{ st: "N", p: 2, wiersze: ["MOTOR"], kol: "#f2c81e", szer: 0.86, tlo: ["#3a7cc4", "#2f66a8", "#3a7cc4"] }],
  "Lechia Gdańsk": [{ st: "N", p: 1, wiersze: ["LECHIA"], kol: "#f4f5f2", szer: 0.42 }, { st: "N", p: 0, wiersze: ["GDAŃSK"], kol: "#f4f5f2", szer: 0.42 }],
  "ŁKS Łódź": [{ st: "S", p: 0, wiersze: ["ŁKS"], kol: "#b3122a", szer: 0.2, sr: -0.32 }],
  "Śląsk Wrocław": [{ st: "N", p: 0, wiersze: ["ŚLĄSK WROCŁAW"], kol: "#f5f6f4", szer: 0.66 }],
  "Legia Warszawa": [{ st: "N", p: 0, wiersze: ["LEGIA"], kol: "#f5f6f4", szer: 0.5 }],
};
/** Litery 5 × 7 (ze znakiem nad literą: 5 × 9 od góry). */
const L: Record<string, string> = { A: "01110 10001 10001 11111 10001 10001 10001", C: "01110 10001 10000 10000 10000 10001 01110", D: "11110 10001 10001 10001 10001 10001 11110", E: "11111 10000 10000 11110 10000 10000 11111", G: "01110 10001 10000 10111 10001 10001 01110", H: "10001 10001 10001 11111 10001 10001 10001", I: "00100 00100 00100 00100 00100 00100 00100", J: "00111 00010 00010 00010 00010 10010 01100", K: "10001 10010 10100 11000 10100 10010 10001",
  L: "10000 10000 10000 10000 10000 10000 11111", M: "10001 11011 10101 10101 10001 10001 10001", N: "10001 11001 11001 10101 10011 10011 10001", O: "01110 10001 10001 10001 10001 10001 01110", P: "11110 10001 10001 11110 10000 10000 10000", R: "11110 10001 10001 11110 10100 10010 10001", S: "01111 10000 10000 01110 00001 00001 11110", T: "11111 00100 00100 00100 00100 00100 00100", W: "10001 10001 10001 10101 10101 11011 10001", Z: "11111 00001 00010 00100 01000 10000 11111",
  Ł: "10000 10000 10100 11000 10000 10000 11111", Ą: "01110 10001 10001 11111 10001 10001 10011", Ś: "00100 01111 10000 01110 00001 00001 11110", Ń: "00100 10001 11001 10101 10011 10001 10001", n: "00000 00000 11110 10001 10001 10001 10001", a: "00000 00000 01110 00001 01111 10001 01111", ń: "00010 00100 11110 10001 10001 10001 10001", "*": "00100 10101 01110 11111 01110 10101 00100", " ": "000 000 000 000 000 000 000" };
/** Pole napisu: 0 nic, 1 litera, 2 ramka. u, v — położenie w napisie 0…1 (od lewej, od góry), kol — ile krzesełek w jednej komórce litery (grubość ramki). */
export function poleNapisu(n: NapisKrzesel, u: number, v: number): 0 | 1 | 2 {
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return 0; const w = n.wiersze.length, i = Math.floor(v * w), t = n.wiersze[i], q = [...t].map((z) => (L[z] ?? L[" "]).split(" ")), ile = q.reduce((a, z) => a + z[0].length + 1, -1), y = (v * w - i) * (w > 1 ? 8 : 7) - (w > 1 ? 0.5 : 0);
  const traf = (x: number, yy: number) => { if (yy < 0 || yy >= 7) return false; let o = 0; for (const z of q) { const b = z[0].length; if (x >= o && x < o + b) return z[Math.floor(yy)][Math.floor(x - o)] === "1"; o += b + 1; } return false; }, x = u * ile;
  if (traf(x, y)) return 1; if (n.ramka) for (const [a, b] of [[0.26, 0], [-0.26, 0], [0, 0.3], [0, -0.3], [0.2, 0.22], [-0.2, 0.22], [0.2, -0.22], [-0.2, -0.22]]) if (traf(x + a, y + b)) return 2; return 0;
}
