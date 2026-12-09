// Audyt 2026 — czasownik w czasie przeszłym zgodny z rodzajem nazwy klubu: „Legia odrzuciła”, „Czarni wycofali się”,
// „Zagłębie złożyło”, „Górnik wygrał”. Bez importów (moduł liść — wołany z sezon.ts, ofert pracy, dyscypliny; import
// generatorSwiata/teksty tworzył cykl z data/sedziowie.ts). Reguła jak rodzajKlubu w generatorSwiata/teksty.ts.
type Rodzaj = "m" | "z" | "n" | "mn";
const MNOGIE = /^(Czarni|Błękitni|Zieloni|Biali|Wiślanie|Górale|Kolejarze|Hutnicy|Górnicy|Sokoły|Orły|Rolnicy|Strażacy|Leśnicy|Pogórzanie|Kurpie|Karpaty|Tatry|Bory|Orlęta|Zjednoczeni|Budowlani|Wigry|Żubry|Lwy|Wilki|Rysie|Szombierki|Mamry|Sudety|Gorce|Kaszuby|Karkonosze)$/;
export function rodzajNazwyKlubu(nazwa: string): Rodzaj {
  const w = nazwa.split(" ")[0] ?? "";
  if (/^[A-ZŁŚŻ0-9.\-]{2,}$/.test(w)) return "m"; // LKS, KS, GKS… → „klub”
  if (MNOGIE.test(w) || /^\p{Lu}\p{Ll}+(rzy|[^ia]cy|dzy|owie)$/u.test(w)) return "mn"; // audyt r8: „Kosynierzy Łuczyce pytają”, „Strzelcy”, „Rycerze”-podobne na -rzy/-cy/-dzy/-owie
  if (/a$/.test(w) && !/^(Kuba|Zawisza)$/.test(w)) return "z";
  if (/^(Stal|Pogoń|Jedność|Młodość|Wolność|Przyjaźń|Sól)$/.test(w)) return "z"; // audyt r8: „Stal Pleszew wycofała się”
  if (/(ie|ze|łe|ce|um|o)$/.test(w)) return "n"; // Zagłębie, Wybrzeże, Podbeskidzie, Pogórze, Ogniwo
  return "m";
}
/** `m` — forma męska („wycofał”), `mn` — mnoga („wycofali”); żeńska i nijaka tworzone z męskiej (+a / +o). */
export function czKlubu(nazwa: string, m: string, mn: string): string {
  const r = rodzajNazwyKlubu(nazwa);
  return r === "mn" ? mn : r === "z" ? `${m}a` : r === "n" ? `${m}o` : m;
}
/** Imiesłów przymiotnikowy zgodny z nazwą klubu: „Legia ukarana”, „Zagłębie ukarane”, „Czarni ukarani”, „Górnik ukarany”. */
export function ukaranyKlub(nazwa: string): string {
  const r = rodzajNazwyKlubu(nazwa);
  return r === "mn" ? "ukarani" : r === "z" ? "ukarana" : r === "n" ? "ukarane" : "ukarany";
}
/** Czas teraźniejszy zgodny z liczbą: „Legia odrzuca” / „Czarni odrzucają”. */
export function czTer(nazwa: string, poj: string, mn: string): string {
  return rodzajNazwyKlubu(nazwa) === "mn" ? mn : poj;
}
