// 2.4.0 (SK1): prawdziwe stroje klubów Futsal Ekstraklasy 2026/27 — barwy bez znaków producentów i sponsorów.
// ŹRÓDŁO: futsalekstraklasa.pl/zawodnicy/<klub> (oficjalna strona ligi, zdjęcia zawodników i bramkarzy w strojach sezonu 2026/27; odczyt 1.01.2027); wyjazdowy Bochni —
// bsfbochnia.pl, „Nowe koszulki meczowe BSF ABJ Bochnia na sezon 2026/2027” (opis klubu). Jedno źródło; zdjęcia pokazują koszulkę: spodenki i getry w jej barwie (albo w drugiej
// barwie klubu) oraz rola „domowy” = MODEL. DRUGIE ŹRÓDŁO (odczyt 1.01.2027) — zdjęcia z meczów sezonu 2026/27 w galeriach klubów, cała sylwetka (koszulka, spodenki, getry): bsfbochnia.pl/posts/galleries
// (We-Met 5.09, Red Dragons 16.09, Śląsk 27.09, Constract 11.10, Legia 30.10, Piast 29.11, AZS UŚ 5. i 18.12, Motus 12.12), torunfc.pl/posts/galleries (Bochnia, Constract, Świecie), futsalswiecie.pl
// (relacje: Motus 7.09, We-Met 17.09, Red Dragons 27.09, Śląsk 7.10, Bochnia 25.10, Legia 29.11, Piast 13.12). Biała koszulka Świecia z zapowiedzi 4.08.2026 pochodzi ze starszego sezonu — nie użyta. Braki do 3 + 3 uzupełnia dobór z barw klubu (ui/strojeDane.kity). Spis braków: docs/LUKI_STROJOW_KADR_I_EUROPY.md.
/** [koszulka, druga barwa, spodenki, getry, wzór] */
export type StrojHali = readonly [baza: string, dodatek: string, spodenki: string, getry: string, wzor?: "rekaw" | "prazki" | "pasy" | "pasSrodek"];
const j = (b: string, d: string, w?: StrojHali[4]): StrojHali => [b, d, b, b, w];
export const STROJE_HALI: Record<string, { pole: readonly StrojHali[]; bramkarz: readonly StrojHali[] }> = {
  "AZS UŚ Katowice": { pole: [["#1d7a3e", "#f5f5f3", "#1d7a3e", "#1d7a3e", "rekaw"], ["#1f6fc4", "#f5f5f3", "#15213c", "#15213c", "rekaw"]], bramkarz: [j("#1d1d1f", "#f5f5f3", "rekaw")] },
  "BSF ABJ Bochnia": { pole: [j("#f3f3f4", "#1f6fc0"), ["#1f62b0", "#f3f3f4", "#f3f3f4", "#1d3f9c"]], bramkarz: [["#f2d93a", "#f5f1dc", "#17181b", "#f2d93a"], ["#bf3a8c", "#f3f3f4", "#f3f3f4", "#f3f3f4"]] },
  "Constract Olsztyn": { pole: [j("#f2f2f5", "#d8323a"), j("#7fd6c8", "#1c2a3a"), j("#1f3fbe", "#f2f2f5")], bramkarz: [j("#9a1f38", "#f2f2f5")] },
  "ENEA Red Dragons Pniewy": { pole: [j("#b8101c", "#1a1a1a"), j("#1a1a1c", "#b8101c")], bramkarz: [j("#5fc97c", "#1a1a1a")] },
  "FC Reiter Toruń": { pole: [["#ea6a14", "#1a1a1a", "#1a1a1a", "#ea6a14"]], bramkarz: [j("#b9adc4", "#f2f2f5"), j("#1c1d20", "#ea6a14")] },
  "Futsal Wiara Lecha": { pole: [j("#1c46b4", "#dfe8fa", "prazki")], bramkarz: [j("#f2f4f8", "#2a56b8", "prazki")] },
  "Futsal Świecie": { pole: [["#e6b820", "#1a1a1a", "#1a1a1a", "#e6b820"]], bramkarz: [j("#1a4c92", "#e6b820")] },
  "GI Malepszy Leszno": { pole: [j("#f0f0f2", "#d8282c"), j("#1f3fa4", "#f0f0f2")], bramkarz: [j("#1e1f24", "#f0f0f2"), j("#dc3434", "#f0f0f2")] },
  "Jagiellonia Białystok": { pole: [j("#231e1e", "#f2f2f2")], bramkarz: [j("#0f7a44", "#f2f2f2")] },
  "Jaxan Śląsk Wrocław": { pole: [j("#14683a", "#f2f2f2"), j("#f4f5f4", "#14683a")], bramkarz: [j("#6e1a30", "#f2f2f2")] },
  "KKF Motus Kazimierza Wielka": { pole: [["#1e1f24", "#4a5068", "#4a4f5a", "#4a4f5a"]], bramkarz: [j("#1a7ad2", "#1c3a9a")] },
  "Legia Warszawa": { pole: [j("#1f8f58", "#f5f5f3", "prazki"), ["#f4f4f1", "#1a1a1a", "#161616", "#161616", "prazki"]], bramkarz: [j("#f28a3c", "#f5f5f3"), j("#d83a2c", "#f5f5f3")] },
  "Piast Gliwice": { pole: [j("#2a8ed0", "#f2f2f5"), ["#c81f2c", "#2a72c8", "#2a72c8", "#2a72c8"]], bramkarz: [j("#7350b4", "#f2f2f5")] },
  "Rekord Bielsko-Biała": { pole: [j("#eeeef0", "#2a7a4a")], bramkarz: [j("#4a34a8", "#f2f2f5")] },
  "TEXOM EUROBUS PRZEMYŚL": { pole: [j("#b81e24", "#f2f2f2")], bramkarz: [] },
  "We-Met Futsal Club Gmina Sierakowice": { pole: [j("#1a4f3a", "#f2f2f2")], bramkarz: [j("#eef0f2", "#1a4f3a"), j("#b81c28", "#f2f2f2")] },
  // I i II liga, drugi komplet Leszna (odczyt 1.01.2027, jedno źródło każdy): futsalkoscian.pl (galeria i zawodnicy, cała sylwetka), futsalswiecie.pl (Puchar Polski 15.11.2026, rywal w niebieskim),
  // bsfbochnia.pl/posts/galleries — drużyny U-19 w Centralnej Lidze Juniorów (Warriors Słomniki, FC Tarnów): strój klubu na zdjęciu drużyny młodzieżowej, pierwszy zespół może grać w innym.
  // gksfutsaltychy.pl (mecze sezonu 2026/27 w Tychach: Rekord 16.11, Moravia 23.11, Busko-Zdrój 1.12 — gospodarze, bramkarz i rywale w całej sylwetce), heirorzeszow.pl (zawodnicy 12. i 18.11, drużyna z bramkarzem 18.12.2026).
  // lodzkifutbol.pl (regionalny serwis, zdjęcia z meczów sezonu 2026/27): Widzew 26.10, 6.12 i 13.12 (czerwony, czarny i zielony bramkarski), Bedlno 29.10 – 6.12, Ruch — prezentacja drużyn w hali w Chorzowie (zapowiedź 23.12, zdjęcie bez daty).
  // Nie znaleziono (1.01.2027): Futsal Piła i Jaguar Gdańsk (strony klubów bez zdjęć z meczów), pozostałe kluby I i II ligi — brak wyniku w wyszukiwarce.
  "Futsal Kościan": { pole: [j("#1a1a1c", "#d0a44c", "pasy")], bramkarz: [j("#2fa84a", "#1a1a1c")] },
  "Widzew Łódź": { pole: [j("#c81f2c", "#f2f2f4"), ["#1b1b1e", "#c81f2c", "#1b1b1e", "#1b1b1e", "rekaw"]], bramkarz: [j("#45cc6c", "#1b1b1e")] },
  "Ruch Chorzów": { pole: [["#5f8ad0", "#1f4fc0", "#1f4fc0", "#1f4fc0", "rekaw"]], bramkarz: [j("#8a2f96", "#f2f2f4")] },
  "GKS Bedlno": { pole: [["#e0c020", "#1a1a1c", "#1a1a1c", "#1a1a1c", "rekaw"]], bramkarz: [["#c8202c", "#1a1a1c", "#1a1a1c", "#c8202c"], j("#1a1a1c", "#e0c020")] },
  "Futbalo Białystok": { pole: [j("#1f7a4a", "#f2f2f4")], bramkarz: [] }, // futbalobialystok.pl, strona główna (zawodnicy na planszy partnera tytularnego; zdjęcie bez daty)
  "GKS Tychy": { pole: [j("#19191b", "#f0f0f2"), ["#f2f2f4", "#1a1a1c", "#1a1a1c", "#f2f2f4"]], bramkarz: [["#1f8f58", "#f2f2f4", "#1a1a1c", "#f2f2f4"]] },
  "Futsal Team Busko Zdrój": { pole: [["#f2f2f4", "#1a1a1c", "#f2f2f4", "#f2f2f4", "rekaw"]], bramkarz: [j("#cc2430", "#1a1a1c")] },
  "Moravia Obice": { pole: [j("#1a1a1c", "#e8e8ec")], bramkarz: [] },
  "Heiro Rzeszów": { pole: [["#f2f3f6", "#7a1f38", "#1f3f86", "#f2f3f6", "pasSrodek"]], bramkarz: [["#2aa6c0", "#1a1a1c", "#1a1a1c", "#1a1a1c"]] },
  "Warriors Słomniki": { pole: [j("#3f8fe0", "#8a96a4")], bramkarz: [j("#c8202c", "#f2f2f2")] },
  "Futsal Club Tarnów": { pole: [["#f0f0f2", "#1a1a1c", "#1a1a1c", "#1a1a1c", "rekaw"]], bramkarz: [] },
};
/** Ekstraklasa piłki plażowej 2026. ŹRÓDŁA (odczyt 1.01.2027): bscpoddebice.pl (zdjęcia drużyny z medalem MP 2026, zawodników i zdjęcia z meczów na grafikach wyników MP, 6–9.08.2026),
 *  kpzpn.pl, 18.08.2026 (Zgoda Chodecz z medalem MP 2026). Rywale na grafikach przypisani po napisach na koszulkach, nie po podpisie grafiki (zdjęcia bywają z innego meczu): Hemako („HEMAKO” na plecach),
 *  Currenda (napis na piersi). Jedno źródło; rola (domowy / wyjazdowy) = MODEL. lodzkifutbol.pl:
 *  KP Łódź (drużyna z bramkarzami 5.06.2026, mecz z Currendą 20.05.2026 — to też drugie źródło stroju Currendy), Laktoza (kadra na mistrzostwa U-21, 6.07.2026: pole i bramkarz). Nie znaleziono (1.01.2027): Red Devils Dragon, Włókniarz, 13F, Gubernatorzy. */
export const STROJE_PLAZY: typeof STROJE_HALI = {
  "BSC Termy Poddębice": { pole: [j("#ee6a1c", "#1a1a1a"), ["#f3f6f8", "#5bb8e4", "#1f3a66", "#1f3a66", "pasy"], j("#5cc4b0", "#e6f6f2")], bramkarz: [["#8fc6ea", "#f5f5f5", "#8fc6ea", "#8fc6ea", "pasy"], ["#1f4f9c", "#5bb8e4", "#5bb8e4", "#1f4f9c"]] },
  "Zgoda Chodecz BST": { pole: [j("#f4f4f5", "#c8202c")], bramkarz: [j("#c8202c", "#f4f4f5")] },
  "BSC Hemako Sztutowo": { pole: [["#1b3c62", "#f5f5f5", "#1c1e22", "#1b3c62"]], bramkarz: [] },
  "KP Łódź": { pole: [j("#e0301c", "#1c2450"), j("#7ad6d2", "#1c2450")], bramkarz: [j("#3f9a3a", "#1c2450")] },
  "BSC Laktoza Łyszkowice": { pole: [j("#8a1c34", "#c8a04c")], bramkarz: [j("#1c6a5c", "#c8a04c")] },
  "BS Currenda Sopot": { pole: [j("#e9501f", "#f7f5f3")], bramkarz: [] },
};
