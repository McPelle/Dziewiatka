// WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane leniwie).
// Rzeźba: Terrain Tiles (SRTM / EU-DEM — Copernicus). Zdjęcie: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0; zmodyfikowane dane Copernicus Sentinel).
// Indeks leniwych zasobów terenu: każdy plik jest osobnym kawałkiem JS pobieranym dopiero przy otwarciu mapy 3D danego obszaru.
export type Zdjecie = { rama: [number, number, number, number]; uri: string };
export const wysokosci = () => import("./wysokosci").then((m) => m.WYSOKOSCI);
export const zdjeciePolski = (): Promise<Zdjecie> => import("./sat_polska").then((m) => m.SAT);
export const ZDJECIA_WOJ: Record<string, () => Promise<Zdjecie>> = {
  "śląskie": () => import("./sat_slaskie").then((m) => m.SAT),
  "opolskie": () => import("./sat_opolskie").then((m) => m.SAT),
  "wielkopolskie": () => import("./sat_wielkopolskie").then((m) => m.SAT),
  "zachodniopomorskie": () => import("./sat_zachodniopomorskie").then((m) => m.SAT),
  "świętokrzyskie": () => import("./sat_swietokrzyskie").then((m) => m.SAT),
  "kujawsko-pomorskie": () => import("./sat_kujawsko_pomorskie").then((m) => m.SAT),
  "podlaskie": () => import("./sat_podlaskie").then((m) => m.SAT),
  "dolnośląskie": () => import("./sat_dolnoslaskie").then((m) => m.SAT),
  "podkarpackie": () => import("./sat_podkarpackie").then((m) => m.SAT),
  "małopolskie": () => import("./sat_malopolskie").then((m) => m.SAT),
  "pomorskie": () => import("./sat_pomorskie").then((m) => m.SAT),
  "warmińsko-mazurskie": () => import("./sat_warminsko_mazurskie").then((m) => m.SAT),
  "łódzkie": () => import("./sat_lodzkie").then((m) => m.SAT),
  "mazowieckie": () => import("./sat_mazowieckie").then((m) => m.SAT),
  "lubelskie": () => import("./sat_lubelskie").then((m) => m.SAT),
  "lubuskie": () => import("./sat_lubuskie").then((m) => m.SAT),
};
