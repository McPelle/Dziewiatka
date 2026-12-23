// Wzorce laboratorium meczu 3D — KROK 0: wartości z oficjalnych publikacji organizatorów (źródła w scripts/mecz3d/README.md).
// [EK] PKO BP Ekstraklasa 2024/25, ekstraklasa.org/statystyki (sumy drużyn ÷ mecze, 306 meczów) — obliczone z danych oficjalnych.
// [FIFA] FIFA World Cup 2022, raporty pomeczowe FIFA Training Centre (64 mecze; fizyka: TRACAB) — obliczone z raportów.
// [FIFA-F] FIFA Training Centre, analiza fizyczna MŚ 2022 („What distances did teams cover”) — wartości opublikowane.
// [FQP] FIFA Quality Programme for Football Turf, Test Manual I/II (2024) i Handbook 2015 — wymagania nawierzchni.
// [TEST] badania naukowe maks. uderzenia piłki (Sporis i in., JSSM 2007; Rađa i in., PLoS One 2019) — górna granica, nie średnia meczu.
// Tolerancje: szerokie (różnice lig, sezonów i definicji zdarzeń) — opisane w README jako MODEL oceny.
export interface Wzorzec { klucz: string; nazwa: string; wartosc: number; tol: number; zrodlo: string; /** tylko górna granica */ max?: boolean; /** tylko dolna */ min?: boolean }

export const WZORCE_MECZ: Wzorzec[] = [
  { klucz: "gole", nazwa: "gole / mecz", wartosc: 2.75, tol: 0.45, zrodlo: "EK" },
  { klucz: "strzaly", nazwa: "strzały / mecz", wartosc: 27.7, tol: 5.5, zrodlo: "EK" },
  { klucz: "celne", nazwa: "strzały celne / mecz", wartosc: 8.78, tol: 2.2, zrodlo: "EK" },
  { klucz: "podania", nazwa: "podania / mecz (obie drużyny)", wartosc: 814, tol: 160, zrodlo: "EK" },
  { klucz: "celnoscPodan", nazwa: "celność podań %", wartosc: 80.3, tol: 5, zrodlo: "EK" },
  { klucz: "faule", nazwa: "faule / mecz", wartosc: 24.0, tol: 5, zrodlo: "EK" },
  { klucz: "rozne", nazwa: "rzuty rożne / mecz", wartosc: 10.0, tol: 2.5, zrodlo: "EK" },
  { klucz: "spalone", nazwa: "spalone / mecz", wartosc: 3.0, tol: 1.5, zrodlo: "EK" },
  // jedna norma kartek dla laboratoriów sesji 4 i 6: ostatni pełny sezon 2025/26, ekstraklasa.org/statystyki (ustalenie z sesją 6)
  { klucz: "zolte", nazwa: "żółte kartki / mecz", wartosc: 3.97, tol: 1.0, zrodlo: "EK 2025/26" },
  { klucz: "czerwone", nazwa: "czerwone kartki / mecz", wartosc: 0.17, tol: 0.12, zrodlo: "EK" },
  { klucz: "karne", nazwa: "rzuty karne / mecz", wartosc: 0.31, tol: 0.15, zrodlo: "EK" },
  { klucz: "posiadanie60", nazwa: "mecze z posiadaniem > 60% jednej drużyny [%]", wartosc: 56, tol: 25, zrodlo: "FIFA" },
  { klucz: "dystans", nazwa: "dystans zawodnika z pola (pełny mecz) [km]", wartosc: 10.43, tol: 1.0, zrodlo: "FIFA" },
  { klucz: "dystWys", nazwa: "dystans > 20 km/h na zawodnika [m]", wartosc: 900, tol: 300, zrodlo: "FIFA-F" },
  { klucz: "sprinty", nazwa: "sprinty > 25 km/h na zawodnika", wartosc: 48, tol: 16, zrodlo: "FIFA" },
  { klucz: "vSzczyt", nazwa: "prędkość maks. zawodnika w meczu (średnia) [km/h]", wartosc: 31.3, tol: 2.0, zrodlo: "FIFA" },
  { klucz: "vSzczytMax", nazwa: "najwyższa prędkość w meczu [km/h]", wartosc: 37.6, tol: 0, max: true, zrodlo: "UEFA LM 2023/24 (raport techniczny)" },
  // Opta, Premier League 2024/25: udział podań bramkarzy ≥ 32 m (ustalone z sesją 6, laboratorium AI zawodnika — jedna norma)
  { klucz: "bramkarzDlugie", nazwa: "podania bramkarza ≥ 32 m [%]", wartosc: 47.0, tol: 5, zrodlo: "Opta PL 2024/25" },
  { klucz: "strzalP95", nazwa: "prędkość strzału p95 [km/h]", wartosc: 112.2, tol: 0, max: true, zrodlo: "TEST" },
];

/** Testy nawierzchni (FQP): odbicie piłki puszczonej z 2 m [m] i toczenie z rampy 45° z wysokości 1 m [m]. */
export const WZORCE_NAWIERZCHNI = { odbicie: [0.6, 1.0], toczenie: [4, 10] } as const;
