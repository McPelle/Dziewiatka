// Prawdziwe stroje bramkarskie klubów (kolory przybliżone z publicznych źródeł: sklepy klubowe, producenci strojów,
// footballkitarchive, media). Klucz = nazwa klubu (zespoły rezerw korzystają ze strojów pierwszej drużyny).
// Kluby bez potwierdzonych danych dostają w grze generowane, różne komplety (strojeDane.ts).
export type StrojBR = { baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw"; nazwa: string; zrodlo?: string };
export const STROJE_BRAMKARZY: Record<string, StrojBR[]> = {
  "Polonia Warszawa": [{ baza: "#F57C00", dodatek: "#FFFFFF", wzor: "pasy", nazwa: "BR 1 (pomarańczowy, poziome pasy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "ŁKS Łódź": [{ baza: "#D71920", dodatek: "#000000", wzor: "jednolity", nazwa: "BR 3 (czerwono-czarny)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Lechia Gdańsk": [{ baza: "#F57C00", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 1 (pomarańczowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }, { baza: "#6A1B9A", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 3 (fioletowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Ruch Chorzów": [{ baza: "#6A1B9A", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 1 (fioletowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }, { baza: "#EC407A", dodatek: "#000000", wzor: "jednolity", nazwa: "BR 4 (różowy)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Arka Gdynia": [{ baza: "#000000", dodatek: "#FFD200", wzor: "rekaw", nazwa: "BR 1 (czarno-żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Pogoń Grodzisk Mazowiecki": [{ baza: "#000000", dodatek: "#FFD200", wzor: "jednolity", nazwa: "BR 1 (czarno-żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Zagłębie Lubin": [{ baza: "#1E4FA0", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 1 (niebieski)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }, { baza: "#FFD500", dodatek: "#111111", wzor: "jednolity", nazwa: "BR 2 (żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Wisła Kraków": [{ baza: "#FFD500", dodatek: "#111111", wzor: "jednolity", nazwa: "BR 1 (żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Motor Lublin": [{ baza: "#D2202F", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR 3 (czerwony)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Korona Kielce": [{ baza: "#8A8D91", dodatek: "#FFD500", wzor: "pasy", nazwa: "BR 1 (szary z żółtym pasem)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Wisła Płock": [{ baza: "#111111", dodatek: "#FFD500", wzor: "jednolity", nazwa: "BR 2 (czarno-żółty)", zrodlo: "footballkitarchive.com (sezon 2025/26)" }],
  "Radomiak Radom": [{ baza: "#FFD500", dodatek: "#111111", wzor: "jednolity", nazwa: "BR żółty", zrodlo: "echodnia.eu (2026/27)" }, { baza: "#F7941D", dodatek: "#111111", wzor: "jednolity", nazwa: "BR pomarańczowy", zrodlo: "echodnia.eu (2026/27)" }, { baza: "#111111", dodatek: "#FFFFFF", wzor: "jednolity", nazwa: "BR czarny", zrodlo: "echodnia.eu (2026/27)" }],
};
