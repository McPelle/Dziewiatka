// Federacje UEFA (55) — współczynniki krajowe sezonów 2021/22–2025/26 i ranking krajowy, który wyznacza listę dostępu 2026/27.
// ŹRÓDŁA:
// • współczynniki sezonowe i ranking 2026 (5 sezonów 2021/22–2025/26 → lista dostępu 2027/28): https://kassiesa.net/uefa/data/method5/crank2026.html
//   (Polska 12. — 46,750 pkt); oficjalnie: https://www.uefa.com/nationalassociations/uefarankings/country/
// • ranking 2025 (2020/21–2024/25 → lista dostępu 2026/27; Polska 15. — 35,000 pkt): https://kassiesa.net/uefa/data/method5/crank2025.html
//   oraz kolejność federacji 16–55 z tabeli uczestników LM 2026/27: https://en.wikipedia.org/wiki/2026%E2%80%9327_UEFA_Champions_League
// • okres odniesienia (ranking z końca sezonu N-2 → lista dostępu sezonu N): Regulamin LM 2026/27, Annex D.2 (rfef.es/sites/default/files/uefa_ucl_2627.pdf)
// Rosja — zawieszona przez UEFA (od 28.02.2022), jej sezonowy współczynnik UEFA zamraża (4,333). Liechtenstein — bez ligi (tylko zdobywca pucharu).
export interface KrajUefa {
  kod: string;           // kod UEFA (ENG, POL…)
  nazwa: string;         // polska nazwa
  sezony: [number, number, number, number, number]; // współczynnik sezonowy 2021/22 … 2025/26
  zawieszony?: boolean;  // Rosja
  bezLigi?: boolean;     // Liechtenstein — tylko zdobywca pucharu
}

export const KRAJE_UEFA_DANE: KrajUefa[] = [
  { kod: "ENG", nazwa: "Anglia", sezony: [21.0, 23.0, 17.375, 29.464, 28.68] },
  { kod: "ITA", nazwa: "Włochy", sezony: [15.714, 22.357, 21.0, 21.875, 19.0] },
  { kod: "ESP", nazwa: "Hiszpania", sezony: [18.428, 16.571, 16.062, 23.892, 22.093] },
  { kod: "GER", nazwa: "Niemcy", sezony: [16.214, 17.125, 19.357, 18.421, 21.785] },
  { kod: "FRA", nazwa: "Francja", sezony: [18.416, 12.583, 16.25, 17.928, 18.321] },
  { kod: "POR", nazwa: "Portugalia", sezony: [12.916, 12.5, 11.0, 16.25, 20.5] },
  { kod: "NED", nazwa: "Holandia", sezony: [19.2, 13.5, 10.0, 15.25, 9.979] },
  { kod: "BEL", nazwa: "Belgia", sezony: [6.6, 14.2, 14.4, 15.65, 11.4] },
  { kod: "TUR", nazwa: "Turcja", sezony: [6.7, 11.8, 12.0, 10.3, 11.075] },
  { kod: "CZE", nazwa: "Czechy", sezony: [6.7, 6.75, 13.5, 10.55, 11.025] },
  { kod: "GRE", nazwa: "Grecja", sezony: [8.0, 2.125, 11.4, 12.687, 14.2] },
  { kod: "POL", nazwa: "Polska", sezony: [4.625, 7.75, 6.875, 11.75, 15.75] },
  { kod: "DEN", nazwa: "Dania", sezony: [7.8, 5.9, 8.5, 7.656, 12.25] },
  { kod: "NOR", nazwa: "Norwegia", sezony: [7.625, 5.75, 8.0, 11.812, 8.05] },
  { kod: "CYP", nazwa: "Cypr", sezony: [4.125, 5.1, 3.75, 10.562, 12.156] },
  { kod: "SUI", nazwa: "Szwajcaria", sezony: [7.75, 8.5, 5.2, 7.05, 6.2] },
  { kod: "AUT", nazwa: "Austria", sezony: [10.4, 4.9, 4.8, 9.65, 4.1] },
  { kod: "SCO", nazwa: "Szkocja", sezony: [7.9, 3.5, 6.4, 9.25, 5.0] },
  { kod: "SWE", nazwa: "Szwecja", sezony: [5.125, 6.25, 1.875, 11.375, 5.0] },
  { kod: "CRO", nazwa: "Chorwacja", sezony: [6.0, 3.375, 5.875, 5.875, 7.031] },
  { kod: "ISR", nazwa: "Izrael", sezony: [6.75, 6.25, 8.75, 2.875, 2.875] },
  { kod: "HUN", nazwa: "Węgry", sezony: [2.75, 5.875, 4.5, 6.625, 7.437] },
  { kod: "UKR", nazwa: "Ukraina", sezony: [4.2, 5.7, 4.1, 3.6, 8.312] },
  { kod: "SRB", nazwa: "Serbia", sezony: [9.5, 5.375, 1.4, 3.725, 5.75] },
  { kod: "ROU", nazwa: "Rumunia", sezony: [2.25, 6.25, 3.25, 7.75, 5.75] },
  { kod: "SVN", nazwa: "Słowenia", sezony: [3.0, 2.125, 3.875, 9.093, 6.375] },
  { kod: "AZE", nazwa: "Azerbejdżan", sezony: [4.375, 4.0, 5.875, 2.875, 5.812] },
  { kod: "RUS", nazwa: "Rosja", sezony: [5.3, 4.333, 4.333, 4.333, 4.333], zawieszony: true },
  { kod: "SVK", nazwa: "Słowacja", sezony: [4.125, 6.0, 5.0, 4.625, 2.625] },
  { kod: "BUL", nazwa: "Bułgaria", sezony: [3.375, 4.5, 4.375, 3.625, 5.187] },
  { kod: "IRL", nazwa: "Irlandia", sezony: [2.875, 3.375, 1.5, 5.343, 4.25] },
  { kod: "ISL", nazwa: "Islandia", sezony: [1.5, 3.0, 3.833, 4.562, 3.625] },
  { kod: "ARM", nazwa: "Armenia", sezony: [1.875, 2.375, 2.25, 4.375, 4.187] },
  { kod: "MDA", nazwa: "Mołdawia", sezony: [5.25, 3.75, 2.0, 2.125, 1.5] },
  { kod: "FIN", nazwa: "Finlandia", sezony: [3.75, 2.625, 1.75, 2.25, 3.625] },
  { kod: "KOS", nazwa: "Kosowo", sezony: [2.333, 2.875, 3.0, 2.0, 3.781] },
  { kod: "KAZ", nazwa: "Kazachstan", sezony: [2.875, 1.125, 3.125, 3.0, 3.625] },
  { kod: "BIH", nazwa: "Bośnia i Hercegowina", sezony: [1.625, 2.0, 2.25, 4.531, 3.312] },
  { kod: "LVA", nazwa: "Łotwa", sezony: [2.625, 2.75, 1.625, 3.875, 2.0] },
  { kod: "FRO", nazwa: "Wyspy Owcze", sezony: [1.5, 2.25, 2.75, 1.5, 1.75] },
  { kod: "MLT", nazwa: "Malta", sezony: [1.875, 2.625, 1.5, 1.0, 2.0] },
  { kod: "LIE", nazwa: "Liechtenstein", sezony: [0.0, 6.5, 0.5, 0.5, 1.0], bezLigi: true },
  { kod: "EST", nazwa: "Estonia", sezony: [3.666, 1.166, 0.125, 1.625, 1.625] },
  { kod: "ALB", nazwa: "Albania", sezony: [1.625, 0.875, 2.125, 1.25, 2.25] },
  { kod: "MKD", nazwa: "Macedonia Północna", sezony: [0.625, 1.625, 1.5, 0.666, 3.343] },
  { kod: "LTU", nazwa: "Litwa", sezony: [1.75, 2.375, 1.125, 1.375, 1.125] },
  { kod: "NIR", nazwa: "Irlandia Północna", sezony: [1.625, 1.25, 1.125, 1.5, 1.75] },
  { kod: "GIB", nazwa: "Gibraltar", sezony: [1.25, 0.875, 0.166, 1.5, 3.333] },
  { kod: "AND", nazwa: "Andora", sezony: [1.5, 0.666, 1.666, 1.0, 2.0] },
  { kod: "BLR", nazwa: "Białoruś", sezony: [0.25, 0.625, 1.75, 1.875, 2.125] },
  { kod: "LUX", nazwa: "Luksemburg", sezony: [1.25, 1.125, 2.25, 1.25, 0.75] },
  { kod: "MNE", nazwa: "Czarnogóra", sezony: [0.75, 1.0, 1.333, 2.5, 1.0] },
  { kod: "GEO", nazwa: "Gruzja", sezony: [1.25, 1.125, 1.25, 1.25, 1.125] },
  { kod: "WAL", nazwa: "Walia", sezony: [1.5, 1.166, 0.625, 2.0, 0.333] },
  { kod: "SMR", nazwa: "San Marino", sezony: [0.166, 0.833, 0.333, 0.666, 0.833] },
];

/** Ranking krajowy UEFA 2025 (koniec sezonu 2024/25) — wyznacza listę dostępu 2026/27 (Annex D.2). Polska — 15. */
export const RANKING_2025: string[] = [
  "ENG", "ITA", "ESP", "GER", "FRA", "NED", "POR", "BEL", "CZE", "TUR", "NOR", "GRE", "AUT", "SCO", "POL", "DEN", "SUI", "ISR", "CYP", "SWE",
  "CRO", "SRB", "UKR", "HUN", "ROU", "RUS", "SVK", "SVN", "BUL", "AZE", "IRL", "MDA", "ISL", "BIH", "ARM", "LVA", "KOS", "FIN", "KAZ", "FRO",
  "MLT", "NIR", "LTU", "LIE", "EST", "ALB", "MNE", "LUX", "WAL", "GEO", "MKD", "BLR", "AND", "GIB", "SMR",
];

/** Pierwszy sezon (rok jesieni), którego współczynnik jest w `sezony[0]`. */
export const PIERWSZY_SEZON_DANYCH = 2021;
