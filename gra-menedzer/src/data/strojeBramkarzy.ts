// Prawdziwe stroje bramkarskie klubów (kolory przybliżone z publicznych źródeł: sklepy klubowe, producenci strojów,
// footballkitarchive, media). Klucz = nazwa klubu (zespoły rezerw korzystają ze strojów pierwszej drużyny).
// Kluby bez potwierdzonych danych dostają w grze generowane, różne komplety (strojeDane.ts).
export type StrojBR = { baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw"; nazwa: string; zrodlo?: string; spodenki?: string; getry?: string; /** na zdjęciu sama koszulka: spodenki i getry przyjęte z jej barwy — do dalszego szukania */ zKoszulki?: true };
export const STROJE_BRAMKARZY: Record<string, StrojBR[]> = {
  "Piast Gliwice": [{"nazwa": "BR 1 2026/27", "baza": "#d7262e", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 2 2026/27", "baza": "#8fe3c8", "dodatek": "#1a1a1a", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 3 2026/27", "baza": "#2e9a4a", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}], // rejestr strojeWeryfikacja.ts (sklep klubu 2026/27)
  "Lech Poznań": [{"nazwa": "BR 1 2026/27", "baza": "#4a2a9c", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#4a2a9c", "getry": "#4a2a9c"}, {"nazwa": "BR 2 2026/27", "baza": "#d8f01c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#d8f01c", "getry": "#d8f01c"}, {"nazwa": "BR 3 2026/27", "baza": "#f0442c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0442c", "getry": "#f0442c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "GKS Katowice": [{"nazwa": "BR 1 2026/27", "baza": "#c8102e", "dodatek": "#111111", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#5a2ab4", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#5a2ab4", "getry": "#5a2ab4"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Górnik Zabrze": [{"nazwa": "BR 1 2026/27", "baza": "#f06a1c", "dodatek": "#1a1a1c", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#94f03c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#1c2034", "getry": "#1c2034"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Bruk-Bet Termalica Nieciecza": [{"nazwa": "BR 1 2026/27", "baza": "#1c44c0", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#d8b830", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#d8b830", "getry": "#d8b830"}, {"nazwa": "BR 2 2026/27", "baza": "#b02428", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#b02428", "getry": "#b02428"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Podbeskidzie Bielsko-Biała": [{"nazwa": "BR 1 2026/27", "baza": "#1c1e20", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}], // rejestr strojeWeryfikacja.ts (kadra na stronie klubu 2026/27)
  "Puszcza Niepołomice": [{"nazwa": "BR 1 2026/27", "baza": "#f0d01c", "dodatek": "#1a1a1c", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#d02428", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#d02428", "getry": "#d02428"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Stal Rzeszów": [{"nazwa": "BR 1 2026/27", "baza": "#2a9ad8", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}], // rejestr strojeWeryfikacja.ts (kadra na stronie klubu 2026/27)
  "Warta Poznań": [{"nazwa": "BR 1 2026/27", "baza": "#5c2c98", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}], // rejestr strojeWeryfikacja.ts (kadra na stronie klubu 2026/27)
  "Widzew Łódź": [{"nazwa": "BR 1 2026/27", "baza": "#4aa4e4", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#4aa4e4", "getry": "#4aa4e4"}, {"nazwa": "BR 2 2026/27", "baza": "#1c1c1e", "dodatek": "#d0a03c", "wzor": "jednolity", "spodenki": "#1c1c1e", "getry": "#1c1c1e"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Jagiellonia Białystok": [{"nazwa": "BR 1 2026/27", "baza": "#a8f034", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#a8f034", "getry": "#a8f034"}, {"nazwa": "BR 2 2026/27", "baza": "#4ad0a0", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#4ad0a0", "getry": "#4ad0a0"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Pogoń Szczecin": [{"nazwa": "BR 1 2026/27", "baza": "#1c1c20", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1c1c20", "getry": "#1c1c20"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Wieczysta Kraków": [{"nazwa": "BR 1 2026/27", "baza": "#c8202c", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#c8202c", "getry": "#c8202c"}, {"nazwa": "BR 1 2026/27", "baza": "#1c44b0", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1c44b0", "getry": "#1c44b0"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Odra Opole": [{"nazwa": "BR 1 2026/27", "baza": "#6cd86c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#6cd86c", "getry": "#6cd86c"}, {"nazwa": "BR 1 2026/27", "baza": "#b4f03c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#b4f03c", "getry": "#b4f03c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Unia Skierniewice": [{"nazwa": "BR 1 2026/27", "baza": "#1c7a48", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1c7a48", "getry": "#1c7a48"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Polonia Bytom": [{"nazwa": "BR 1 2026/27", "baza": "#a8dcc0", "dodatek": "#1c7a58", "wzor": "jednolity", "zKoszulki": true}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Miedź Legnica": [{"nazwa": "BR 1 2026/27", "baza": "#22252a", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#22252a", "getry": "#22252a"}, {"nazwa": "BR 1 2026/27", "baza": "#f0d81c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0d81c", "getry": "#f0d81c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Alkas Aleksandria": [{"nazwa": "BR 1", "baza": "#5a5a5a", "dodatek": "#141414", "wzor": "jednolity"}],
  "Arka Gdynia": [{"nazwa": "BR 1", "baza": "#0d0c10", "dodatek": "#d8bf75", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#f2f2f6", "dodatek": "#1a1a1a", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#69a5da", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Avia Świdnik": [{"nazwa": "BR 1 2026/27", "baza": "#d82834", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1a1a1c", "getry": "#d82834"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Barycz Sułów": [{"nazwa": "BR 1", "baza": "#f07a2a", "dodatek": "#2a2a2a", "wzor": "jednolity"}],
  "Bałtyk Koszalin": [{"nazwa": "BR 1", "baza": "#d22630", "dodatek": "#1a1a1a", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#f28a1c", "dodatek": "#1a1a1a", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#2e9a4a", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Błękitni Pasym": [{"nazwa": "BR 1", "baza": "#1a1a1a", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Chemik Bydgoszcz": [{"nazwa": "BR 1 2026/27", "baza": "#2e8a7a", "dodatek": "#0a5a55", "wzor": "jednolity", "zKoszulki": true}],
  "Chojniczanka Chojnice": [{"nazwa": "BR 1 2026/27", "baza": "#8a2a9a", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#94dca4", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#94dca4", "getry": "#94dca4"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Chrobry Głogów": [{"nazwa": "BR 1 2026/27", "baza": "#3c4045", "dodatek": "#ddf01e", "wzor": "jednolity", "spodenki": "#3c4045", "getry": "#3c4045"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Cracovia": [{"nazwa": "BR 1 2026/27", "baza": "#f0cc1c", "dodatek": "#1a1a1c", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#a8c4c8", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#a8c4c8", "getry": "#a8c4c8"}, {"nazwa": "BR 2 2026/27", "baza": "#f0288c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0288c", "getry": "#f0288c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Darłovia Darłowo": [{"nazwa": "BR 1", "baza": "#c8e03a", "dodatek": "#111111", "wzor": "jednolity"}],
  "Drwęca Golub-Dobrzyń": [{"nazwa": "BR 1", "baza": "#8ed35c", "dodatek": "#111111", "wzor": "pasy"}, {"nazwa": "BR 2", "baza": "#5aa9e6", "dodatek": "#111111", "wzor": "jednolity"}],
  "Dąb Dębno": [{"nazwa": "BR 1", "baza": "#16171d", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Dąbrovia Dąbrowa Tarnowska": [{"nazwa": "BR 1", "baza": "#5b9bda", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Dąbrovia Stara Dąbrowa": [{"nazwa": "BR 1", "baza": "#f5d000", "dodatek": "#111111", "wzor": "jednolity"}],
  "Elana Toruń": [{"nazwa": "BR 1", "baza": "#1c1c1c", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "GKS Tychy": [{"nazwa": "BR 1 2026/27", "baza": "#e8d0e4", "dodatek": "#1a1a1c", "wzor": "jednolity", "zKoszulki": true}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Garbarnia Kraków": [{"nazwa": "BR 1", "baza": "#e3b127", "dodatek": "#2c2832", "wzor": "jednolity"}],
  "Gedania Gdańsk": [{"nazwa": "BR 1", "baza": "#f0442a", "dodatek": "#b01e10", "wzor": "jednolity"}],
  "Góral Istebna": [{"nazwa": "BR 1", "baza": "#e2252f", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Górnik Łęczna": [{"nazwa": "BR 1 2026/27", "baza": "#f0d80c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#1a1a1c", "getry": "#f0d80c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Huragan Morąg": [{"nazwa": "BR 1", "baza": "#8ed35c", "dodatek": "#111111", "wzor": "pasy"}],
  "Hutnik Kraków": [{"nazwa": "BR 1 2026/27", "baza": "#f0cc1c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0cc1c", "getry": "#f0cc1c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Hutnik Tur": [{"nazwa": "BR 1", "baza": "#7ed321", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Jedność 32 Przyszowice": [{"nazwa": "BR 1", "baza": "#9a1530", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Jeziorak Szczecin": [{"nazwa": "BR 1", "baza": "#1e1e24", "dodatek": "#e8418c", "wzor": "jednolity"}],
  "KS Kleszczów": [{"nazwa": "BR 1", "baza": "#3a3f45", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "KS Wasilków": [{"nazwa": "BR 1", "baza": "#d21f2b", "dodatek": "#13223f", "wzor": "jednolity"}],
  "Kalwarianka Kalwaria Zebrzydowska": [{"nazwa": "BR 1", "baza": "#b04a78", "dodatek": "#f8c020", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#d8e040", "dodatek": "#222222", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#2a4fa0", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Kluczevia Stargard": [{"nazwa": "BR 1", "baza": "#d60000", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Korona Kielce": [{"nazwa": "BR 1", "baza": "#a8c56d", "dodatek": "#111111", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#7597b6", "dodatek": "#111111", "wzor": "jednolity"}, {"nazwa": "BR 1 2026/27", "baza": "#1e1e20", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1e1e20", "getry": "#1e1e20"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Kujawiak Kowal": [{"nazwa": "BR 1", "baza": "#1f2a5a", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#f2b705", "dodatek": "#111111", "wzor": "jednolity"}],
  "LZS Victoria Kościerzyce": [{"nazwa": "BR 1", "baza": "#1b8a3a", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Latarnik Choczewo": [{"nazwa": "BR 1", "baza": "#8a1e2e", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#8e3c9e", "dodatek": "#e04a9a", "wzor": "jednolity"}],
  "Lech Rypin": [{"nazwa": "BR 1", "baza": "#e03a3a", "dodatek": "#111111", "wzor": "jednolity"}],
  "Lechia Gdańsk": [{"nazwa": "BR 1 2026/27", "baza": "#1c2022", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1", "baza": "#d0560a", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#46174e", "dodatek": "#640450", "wzor": "rekaw"}], // rejestr strojeWeryfikacja.ts (kadra na stronie klubu 2026/27)
  "Lechia Zielona Góra": [{"nazwa": "BR 1 2026/27", "baza": "#d8283c", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#d8283c", "getry": "#d8283c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Legia II Warszawa": [{"nazwa": "BR 1", "baza": "#b5f0a5", "dodatek": "#0e4a2a", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#d3d5e0", "dodatek": "#6c6e78", "wzor": "rekaw"}, {"nazwa": "BR 1 2026/27", "baza": "#f08c1c", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#f08c1c", "getry": "#f08c1c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Legia Warszawa": [{"nazwa": "BR 1", "baza": "#b0f3a5", "dodatek": "#4a7454", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#dadde7", "dodatek": "#a1a3b2", "wzor": "rekaw"}],
  "Lubań Maniowy": [{"nazwa": "BR 1", "baza": "#ff9a1e", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "MKS Działdowo": [{"nazwa": "BR 1", "baza": "#111111", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "MKS Kluczbork": [{"nazwa": "BR 1", "baza": "#1a1f2e", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Motor Lublin": [{"nazwa": "BR 1 2026/27", "baza": "#f0483c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0483c", "getry": "#f0483c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Okręt Szczecin": [{"nazwa": "BR 1", "baza": "#f07d1a", "dodatek": "#111111", "wzor": "pasy"}],
  "Olimpia Grudziądz": [{"nazwa": "BR 1 2026/27", "baza": "#1c7ae0", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1c7ae0", "getry": "#1c7ae0"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Olimpia Zambrów": [{"nazwa": "BR 1 2026/27", "baza": "#f2e21b", "dodatek": "#111111", "wzor": "jednolity", "zKoszulki": true}],
  "Orlęta Reda": [{"nazwa": "BR 1", "baza": "#1a1f24", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Orlęta Reszel": [{"nazwa": "BR 1", "baza": "#f2e14a", "dodatek": "#111111", "wzor": "jednolity"}],
  "Piast Kołodziejewo": [{"nazwa": "BR 1", "baza": "#e8d31e", "dodatek": "#111111", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#4fb8d8", "dodatek": "#111111", "wzor": "jednolity"}],
  "Podhale Nowy Targ": [{"nazwa": "BR", "baza": "#e2cc30", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Pogoń Grodzisk Mazowiecki": [{"nazwa": "BR 1 2026/27", "baza": "#7ae0b0", "dodatek": "#1a1a1c", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 2 2026/27", "baza": "#2a80c4", "dodatek": "#ffffff", "wzor": "jednolity", "zKoszulki": true}, { baza: "#000000", dodatek: "#FFD200", wzor: "jednolity", nazwa: "BR 1 (czarno-żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }], // rejestr strojeWeryfikacja.ts (kadra na stronie klubu 2026/27)
  "Pogoń Lębork": [{"nazwa": "BR 1", "baza": "#ff7f1e", "dodatek": "#111111", "wzor": "jednolity"}],
  "Polonia Warszawa": [{ baza: "#F57C00", dodatek: "#FFFFFF", wzor: "pasy", nazwa: "BR 1 (pomarańczowy, poziome pasy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Radomiak Radom": [{ baza: "#FFD500", dodatek: "#111111", wzor: "jednolity", nazwa: "BR żółty", zrodlo: "echodnia.eu (2026/27)" , "zKoszulki": true}, { baza: "#F7941D", dodatek: "#111111", wzor: "jednolity", nazwa: "BR pomarańczowy", zrodlo: "echodnia.eu (2026/27)" , "zKoszulki": true}, { baza: "#111111", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR czarny", zrodlo: "echodnia.eu (2026/27)" , "zKoszulki": true}],
  "Radunia Stężyca": [{"nazwa": "BR 1", "baza": "#1a1a1a", "dodatek": "#f0da1e", "wzor": "jednolity"}],
  "Raków Częstochowa": [{"nazwa": "BR 1", "baza": "#c5f1c2", "dodatek": "#1f6b3a", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#333238", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 1 2026/27", "baza": "#f0e01c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0e01c", "getry": "#f0e01c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Rekord Bielsko-Biała": [{"nazwa": "BR 1 2026/27", "baza": "#1c2c54", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1c2c54", "getry": "#1c2c54"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Resovia": [{"nazwa": "BR 1 2026/27", "baza": "#d8ec1c", "dodatek": "#2a2a2a", "wzor": "jednolity", "zKoszulki": true}, {"nazwa": "BR 1 2026/27", "baza": "#3cb894", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#3cb894", "getry": "#3cb894"}, {"nazwa": "BR 1 2026/27", "baza": "#4a5058", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#4a5058", "getry": "#4a5058"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Rokita 1946 Brzeg Dolny": [{"nazwa": "BR 1", "baza": "#f2a900", "dodatek": "#111111", "wzor": "jednolity"}],
  "Ruch Chorzów": [{ baza: "#6A1B9A", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 1 (fioletowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }, { baza: "#EC407A", dodatek: "#000000", wzor: "jednolity", nazwa: "BR 4 (różowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Ruch Radzionków": [{"nazwa": "BR 1", "baza": "#6cc8d8", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Sandecja Nowy Sącz": [{"nazwa": "BR 1 2026/27", "baza": "#5a2c98", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#5a2c98", "getry": "#5a2c98"}, {"nazwa": "BR 2 2026/27", "baza": "#f0502c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#f0502c", "getry": "#f0502c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Sarmacja Będzin": [{"nazwa": "BR 1", "baza": "#6a3fa0", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Skrwa Skrwilno": [{"nazwa": "BR 1", "baza": "#1e7a4a", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Sokół Kleczew": [{"nazwa": "BR 1 2026/27", "baza": "#1a1a1c", "dodatek": "#f2f2f4", "wzor": "rekaw", "spodenki": "#1a1a1c", "getry": "#1a1a1c"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Sparta Katowice": [{"nazwa": "BR 1", "baza": "#7fd3c6", "dodatek": "#111111", "wzor": "jednolity"}],
  "Stal Brzeg": [{"nazwa": "BR 1", "baza": "#e0502a", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Stal Mielec": [{"nazwa": "BR 1 2026/27", "baza": "#e8141c", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#e8141c", "getry": "#e8141c"}, {"nazwa": "BR 1", "baza": "#40a8da", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#f8b004", "dodatek": "#1a1a1a", "wzor": "jednolity"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Stal Stalowa Wola": [{"nazwa": "BR 1 2026/27", "baza": "#f07a3c", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#f07a3c", "getry": "#f07a3c"}, {"nazwa": "BR 2 2026/27", "baza": "#f4dc8c", "dodatek": "#f0902c", "wzor": "jednolity", "spodenki": "#f2ece4", "getry": "#f2ece4"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Stomil Olsztyn": [{"nazwa": "BR 1", "baza": "#e2d04a", "dodatek": "#1a3a6a", "wzor": "jednolity"}],
  "Szombierki Bytom": [{"nazwa": "BR 1", "baza": "#1e50c8", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Tęcza Biskupiec": [{"nazwa": "BR 1", "baza": "#f00a2a", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Unia Solec Kujawski": [{"nazwa": "BR 1", "baza": "#e6f000", "dodatek": "#111111", "wzor": "jednolity"}],
  "Unia Wąbrzeźno": [{"nazwa": "BR 1", "baza": "#7e3fb0", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Victoria Żyrowa": [{"nazwa": "BR 1", "baza": "#7a1e2e", "dodatek": "#111111", "wzor": "pasy"}, {"nazwa": "BR 2", "baza": "#1a1a1a", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Watra Białka Tatrzańska": [{"nazwa": "BR 1", "baza": "#5b4fb0", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Wigry Suwałki": [{"nazwa": "BR 1", "baza": "#0e8a55", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Wisła Kraków": [{"nazwa": "BR 1", "baza": "#ed0159", "dodatek": "#eaeb63", "wzor": "jednolity"}, {"nazwa": "BR 1 2026/27", "baza": "#e4ee30", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#e4ee30", "getry": "#e4ee30"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Wisła Płock": [{"nazwa": "BR 1", "baza": "#a6f0b0", "dodatek": "#1e5a35", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#f0e46c", "dodatek": "#111111", "wzor": "jednolity"}],
  "Zagłębie Lubin": [{"nazwa": "BR 1 2026/27", "baza": "#1c1c1e", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#1c1c1e", "getry": "#1c1c1e"}, {"nazwa": "BR 2 2025/26", "baza": "#f2e21b", "dodatek": "#111111", "wzor": "jednolity"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Zatoka Braniewo": [{"nazwa": "BR 1", "baza": "#f5f5f5", "dodatek": "#111111", "wzor": "jednolity"}],
  "Zawisza Bydgoszcz": [{"nazwa": "BR 1 2026/27", "baza": "#3cc84c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#3cc84c", "getry": "#1a8a50"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "Zawisza Serby": [{"nazwa": "BR 1", "baza": "#e86aa8", "dodatek": "#2b2f4a", "wzor": "jednolity"}],
  "Zieloni Mokrzeszów": [{"nazwa": "BR 1", "baza": "#1e3a8a", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#9a9c9e", "dodatek": "#151515", "wzor": "jednolity"}],
  "Znicz Biała Piska": [{"nazwa": "BR 1", "baza": "#d21f2b", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Znicz Pruszków": [{"nazwa": "BR 1 2026/27", "baza": "#1c9078", "dodatek": "#f0b84c", "wzor": "jednolity", "spodenki": "#1c9078", "getry": "#1c9078"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
  "ŁKS Łódź": [{ baza: "#D71920", dodatek: "#000000", wzor: "jednolity", nazwa: "BR 3 (czerwono-czarny)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Śląsk II Wrocław": [{"nazwa": "BR 1", "baza": "#5e2e8e", "dodatek": "#371458", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#5dbaad", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Śląsk Wrocław": [{"nazwa": "BR 1", "baza": "#5e2f90", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#5cb5a8", "dodatek": "#111111", "wzor": "jednolity"}],
  "Świt Szczecin": [{"nazwa": "BR 1 2026/27", "baza": "#f0e02c", "dodatek": "#1a1a1c", "wzor": "jednolity", "spodenki": "#1a1a1c", "getry": "#1a1a1c"}, {"nazwa": "BR 2 2026/27", "baza": "#c02830", "dodatek": "#f2f2f4", "wzor": "jednolity", "spodenki": "#c02830", "getry": "#c02830"}], // rejestr strojeWeryfikacja.ts (zdjęcia z meczów 2026/27)
};
