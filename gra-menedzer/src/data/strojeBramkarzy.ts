// Prawdziwe stroje bramkarskie klubów (kolory przybliżone z publicznych źródeł: sklepy klubowe, producenci strojów,
// footballkitarchive, media). Klucz = nazwa klubu (zespoły rezerw korzystają ze strojów pierwszej drużyny).
// Kluby bez potwierdzonych danych dostają w grze generowane, różne komplety (strojeDane.ts).
export type StrojBR = { baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw"; nazwa: string; zrodlo?: string };
export const STROJE_BRAMKARZY: Record<string, StrojBR[]> = {
  "Arka Gdynia": [{"nazwa": "BR 1", "baza": "#0d0c10", "dodatek": "#d8bf75", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#f2f2f6", "dodatek": "#1a1a1a", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#69a5da", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Chrobry Głogów": [{"nazwa": "BR 1 2025/26", "baza": "#3c4045", "dodatek": "#ddf01e", "wzor": "jednolity"}],
  "Cracovia": [{"nazwa": "BR 1", "baza": "#d81e5b", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#74c25a", "dodatek": "#111111", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#4f8ac3", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "Korona Kielce": [{"nazwa": "BR 1", "baza": "#a8c56d", "dodatek": "#111111", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#7597b6", "dodatek": "#111111", "wzor": "jednolity"}],
  "Lechia Gdańsk": [{"nazwa": "BR 1", "baza": "#d0560a", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#14171e", "dodatek": "#3e4757", "wzor": "rekaw"}, {"nazwa": "BR 3", "baza": "#46174e", "dodatek": "#640450", "wzor": "rekaw"}],
  "Legia Warszawa": [{"nazwa": "BR 1", "baza": "#b0f3a5", "dodatek": "#4a7454", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#dadde7", "dodatek": "#a1a3b2", "wzor": "rekaw"}],
  "Motor Lublin": [{ baza: "#D2202F", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 3 (czerwony)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Pogoń Grodzisk Mazowiecki": [{ baza: "#000000", dodatek: "#FFD200", wzor: "jednolity", nazwa: "BR 1 (czarno-żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Polonia Warszawa": [{ baza: "#F57C00", dodatek: "#FFFFFF", wzor: "pasy", nazwa: "BR 1 (pomarańczowy, poziome pasy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Radomiak Radom": [{ baza: "#FFD500", dodatek: "#111111", wzor: "jednolity", nazwa: "BR żółty", zrodlo: "echodnia.eu (2026/27)" }, { baza: "#F7941D", dodatek: "#111111", wzor: "jednolity", nazwa: "BR pomarańczowy", zrodlo: "echodnia.eu (2026/27)" }, { baza: "#111111", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR czarny", zrodlo: "echodnia.eu (2026/27)" }],
  "Raków Częstochowa": [{"nazwa": "BR 1", "baza": "#c5f1c2", "dodatek": "#1f6b3a", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#333238", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#d3d3d5", "dodatek": "#111111", "wzor": "jednolity"}],
  "Ruch Chorzów": [{ baza: "#6A1B9A", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 1 (fioletowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }, { baza: "#EC407A", dodatek: "#000000", wzor: "jednolity", nazwa: "BR 4 (różowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Stal Mielec": [{"nazwa": "BR 1", "baza": "#40a8da", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#e8040a", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 3", "baza": "#f8b004", "dodatek": "#1a1a1a", "wzor": "jednolity"}],
  "Wisła Kraków": [{"nazwa": "BR 1", "baza": "#ed0159", "dodatek": "#eaeb63", "wzor": "jednolity"}],
  "Wisła Płock": [{"nazwa": "BR 1", "baza": "#a6f0b0", "dodatek": "#1e5a35", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#f0e46c", "dodatek": "#111111", "wzor": "jednolity"}],
  "Zagłębie Lubin": [{"nazwa": "BR 2 2025/26", "baza": "#f2e21b", "dodatek": "#111111", "wzor": "jednolity"}, {"nazwa": "BR 3 2025/26", "baza": "#151515", "dodatek": "#ffffff", "wzor": "jednolity"}],
  "ŁKS Łódź": [{ baza: "#D71920", dodatek: "#000000", wzor: "jednolity", nazwa: "BR 3 (czerwono-czarny)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Śląsk Wrocław": [{"nazwa": "BR 1", "baza": "#5e2f90", "dodatek": "#ffffff", "wzor": "jednolity"}, {"nazwa": "BR 2", "baza": "#5cb5a8", "dodatek": "#111111", "wzor": "jednolity"}],
};
