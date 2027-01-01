// 2.4.0 (SK1): prawdziwe stroje klubów Futsal Ekstraklasy 2026/27 — barwy bez znaków producentów i sponsorów.
// ŹRÓDŁO: futsalekstraklasa.pl/zawodnicy/<klub> (oficjalna strona ligi, zdjęcia zawodników i bramkarzy w strojach sezonu 2026/27; odczyt 1.01.2027); wyjazdowy Bochni —
// bsfbochnia.pl, „Nowe koszulki meczowe BSF ABJ Bochnia na sezon 2026/2027” (opis klubu). Jedno źródło; zdjęcia pokazują koszulkę: spodenki i getry w jej barwie (albo w drugiej
// barwie klubu) oraz rola „domowy” = MODEL. Braki do 3 + 3 uzupełnia dobór z barw klubu (ui/strojeDane.kity). Spis braków: docs/LUKI_STROJOW_KADR_I_EUROPY.md.
/** [koszulka, druga barwa, spodenki, getry, wzór] */
export type StrojHali = readonly [baza: string, dodatek: string, spodenki: string, getry: string, wzor?: "rekaw" | "prazki" | "pasy"];
const j = (b: string, d: string, w?: StrojHali[4]): StrojHali => [b, d, b, b, w];
export const STROJE_HALI: Record<string, { pole: readonly StrojHali[]; bramkarz: readonly StrojHali[] }> = {
  "AZS UŚ Katowice": { pole: [["#1d7a3e", "#f5f5f3", "#1d7a3e", "#1d7a3e", "rekaw"]], bramkarz: [j("#1d1d1f", "#f5f5f3", "rekaw")] },
  "BSF ABJ Bochnia": { pole: [j("#f3f3f4", "#1f6fc0"), j("#1f62b0", "#f3f3f4")], bramkarz: [j("#f2d93a", "#f5f1dc")] },
  "Constract Olsztyn": { pole: [j("#f2f2f5", "#d8323a")], bramkarz: [j("#9a1f38", "#f2f2f5")] },
  "ENEA Red Dragons Pniewy": { pole: [j("#b8101c", "#1a1a1a")], bramkarz: [j("#5fc97c", "#1a1a1a")] },
  "FC Reiter Toruń": { pole: [j("#ea6a14", "#1a1a1a")], bramkarz: [j("#b9adc4", "#f2f2f5")] },
  "Futsal Wiara Lecha": { pole: [j("#1c46b4", "#dfe8fa", "prazki")], bramkarz: [j("#f2f4f8", "#2a56b8", "prazki")] },
  "Futsal Świecie": { pole: [j("#e6b820", "#1a1a1a")], bramkarz: [j("#1a4c92", "#e6b820")] },
  "GI Malepszy Leszno": { pole: [j("#f0f0f2", "#d8282c")], bramkarz: [j("#1e1f24", "#f0f0f2"), j("#dc3434", "#f0f0f2")] },
  "Jagiellonia Białystok": { pole: [j("#231e1e", "#f2f2f2")], bramkarz: [j("#0f7a44", "#f2f2f2")] },
  "Jaxan Śląsk Wrocław": { pole: [j("#14683a", "#f2f2f2")], bramkarz: [j("#6e1a30", "#f2f2f2")] },
  "KKF Motus Kazimierza Wielka": { pole: [j("#1e1f24", "#4a5068")], bramkarz: [j("#1a7ad2", "#1c3a9a")] },
  "Legia Warszawa": { pole: [j("#1f8f58", "#f5f5f3", "prazki")], bramkarz: [j("#f28a3c", "#f5f5f3"), j("#d83a2c", "#f5f5f3")] },
  "Piast Gliwice": { pole: [j("#2a8ed0", "#f2f2f5")], bramkarz: [j("#7350b4", "#f2f2f5")] },
  "Rekord Bielsko-Biała": { pole: [j("#eeeef0", "#2a7a4a")], bramkarz: [j("#4a34a8", "#f2f2f5")] },
  "TEXOM EUROBUS PRZEMYŚL": { pole: [j("#b81e24", "#f2f2f2")], bramkarz: [] },
  "We-Met Futsal Club Gmina Sierakowice": { pole: [j("#1a4f3a", "#f2f2f2")], bramkarz: [j("#eef0f2", "#1a4f3a")] },
};
/** Ekstraklasa piłki plażowej 2026. ŹRÓDŁA (odczyt 1.01.2027): bscpoddebice.pl (zdjęcia drużyny z medalem MP 2026 i zawodników), kpzpn.pl, 18.08.2026 (Zgoda Chodecz z medalem MP 2026).
 *  Rola (domowy / wyjazdowy) = MODEL. Nie znaleziono (1.01.2027): KP Łódź (na zdjęciu koszulki mistrzowskie, nie meczowe), Laktoza, Hemako, Red Devils Dragon, Włókniarz, 13F, Currenda, Gubernatorzy. */
export const STROJE_PLAZY: typeof STROJE_HALI = {
  "BSC Termy Poddębice": { pole: [j("#ee6a1c", "#1a1a1a"), j("#5cc4b0", "#e6f6f2")], bramkarz: [["#8fc6ea", "#f5f5f5", "#8fc6ea", "#8fc6ea", "pasy"]] },
  "Zgoda Chodecz BST": { pole: [j("#f4f4f5", "#c8202c")], bramkarz: [j("#c8202c", "#f4f4f5")] },
};
