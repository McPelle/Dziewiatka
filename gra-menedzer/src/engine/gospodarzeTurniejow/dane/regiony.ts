// Regiony do wspólnych kandydatur (sąsiedzi, którzy realnie składają wspólne oferty), strefy rotacji AFC (Zachód/Wschód)
// i kraje, którym federacje nie powierzają turniejów (zakaz meczów u siebie / wojna / zawieszenie).
import type { Stadion } from "../typy";

/** Grupy sąsiedzkie (wspólne kandydatury: EURO 2008 AUT/SUI, EURO 2012 POL/UKR, MŚ 2002 KOR/JPN, PNA 2027 KEN/TAN/UGA…). */
export const REGIONY: string[][] = [
  // UEFA
  ["ENG", "SCO", "WAL", "NIR", "IRL"], ["NOR", "SWE", "DEN", "FIN", "ISL", "FRO"], ["EST", "LVA", "LTU", "FIN"], ["NED", "BEL", "LUX"], ["ESP", "POR", "AND"],
  ["AUT", "SUI", "LIE", "GER"], ["POL", "CZE", "SVK", "HUN", "GER"], ["CRO", "SVN", "BIH", "SRB", "MNE", "MKD", "ALB", "KOS"], ["ROU", "BUL", "MDA", "GRE", "SRB"],
  ["GEO", "ARM", "AZE"], ["ITA", "SMR", "MLT", "SUI"], ["TUR", "GRE", "CYP", "BUL"], ["FRA", "BEL", "SUI", "LUX", "MON"], ["HUN", "AUT", "SVK", "SVN", "CRO", "ROU"], ["KAZ", "UZB"],
  // CAF
  ["MAR", "ALG", "TUN", "LBY", "EGY"], ["KEN", "TAN", "UGA", "RWA", "BDI", "ETH"], ["RSA", "BOT", "NAM", "ZIM", "MOZ", "LES", "ESW", "ZAM"], ["SEN", "GAM", "GNB", "MTN", "MLI", "GUI"],
  ["CIV", "GHA", "BFA", "TOG", "BEN"], ["NGA", "BEN", "NIG", "CMR"], ["CMR", "GAB", "EQG", "CGO", "COD", "CTA"], ["ANG", "COD", "CGO", "ZAM"],
  // AFC
  ["KOR", "JPN", "CHN"], ["KSA", "UAE", "QAT", "KUW", "BHR", "OMA"], ["IRQ", "JOR", "SYR", "LBN"], ["THA", "VIE", "MAS", "IDN", "SGP", "CAM", "LAO", "PHI"], ["UZB", "KGZ", "TJK", "KAZ"], ["IND", "BAN", "NEP", "SRI"], ["AUS", "NZL"],
  // CONMEBOL
  ["ARG", "URU", "PAR", "CHI"], ["COL", "ECU", "PER", "VEN"], ["BRA", "PAR", "URU"], ["BOL", "PER", "CHI"],
  // CONCACAF
  ["USA", "CAN", "MEX"], ["CRC", "PAN", "HON", "SLV", "GUA", "NCA"], ["JAM", "TRI", "HAI", "DOM", "CUB"], ["USA", "CRC", "JAM"],
  // OFC
  ["NZL", "FIJ", "SAM", "TGA"], ["FIJ", "VAN", "SOL", "PNG", "NCL"], ["TAH", "COK", "SAM"],
];

/** Pary, które nie składają wspólnych kandydatur (spory, brak stosunków, zamknięte granice) — generator ich nie łączy. */
export const BEZ_WSPOLNEJ: [string, string][] = [
  ["CHN", "JPN"], ["CHN", "KOR"], ["SRB", "KOS"], ["SRB", "CRO"], ["SRB", "BIH"], ["SRB", "ALB"], ["ALB", "MKD"], ["ARM", "AZE"], ["TUR", "CYP"], ["MAR", "ALG"],
  ["IND", "PAK"], ["IRQ", "SYR"],
];

/** AFC: strefy rotacji Pucharu Azji (Zachód: Azja Zachodnia, Centralna, Południowa; Wschód: Azja Wschodnia i ASEAN + Australia). */
export const AFC_WSCHOD = new Set(["JPN", "KOR", "CHN", "PRK", "HKG", "TPE", "MAC", "MNG", "GUM", "THA", "VIE", "MAS", "IDN", "SGP", "PHI", "MYA", "CAM", "LAO", "BRU", "TLS", "AUS"]);

/** Bez turniejów: zawieszeni / mecze domowe na terenie neutralnym (decyzje UEFA/FIFA/CAF/AFC — wojna, bezpieczeństwo). */
export const BEZ_GOSPODARZA = new Set(["RUS", "BLR", "UKR", "ISR", "AFG", "SYR", "YEM", "LBY", "SDN", "SSD", "SOM", "PLE", "MYA", "HAI", "CTA", "ERI", "PRK"]);

/** Małe obiekty Oceanii i Karaibów (poniżej progu 8000 miejsc w danych stadionów) — turnieje OFC i młodzieżowe CONCACAF. */
export const STADIONY_MALE: Record<string, Stadion[]> = {
  VAN: [["Port Vila Municipal Stadium", "Port Vila", 6500], ["Korman Stadium", "Port Vila", 6000]],
  TAH: [["Stade Pater Te Hono Nui", "Pirae", 11700], ["Stade Fautaua", "Papeete", 5000]],
  NCL: [["Stade Numa-Daly Magenta", "Numea", 16000], ["Stade Yoshida", "Koné", 3000]],
  SAM: [["National Soccer Stadium", "Apia", 3500], ["Apia Park", "Apia", 15000]],
  TGA: [["Teufaiva Sport Stadium", "Nukuʻalofa", 10000]],
  COK: [["BCI Stadium", "Avarua", 3000]],
  PNG: [["Sir John Guise Stadium", "Port Moresby", 15000], ["PNG Football Stadium", "Port Moresby", 15000], ["Sir Ignatius Kilage Stadium", "Lae", 10000]],
  FIJ: [["HFC Bank Stadium", "Suva", 15000], ["Churchill Park", "Lautoka", 18000], ["Govind Park", "Ba", 13500], ["Prince Charles Park", "Nadi", 18000]],
  SOL: [["Lawson Tama Stadium", "Honiara", 20000], ["National Stadium", "Honiara", 10000]],
  NZL: [["North Harbour Stadium", "Auckland", 25000], ["Sky Stadium", "Wellington", 34500], ["Eden Park", "Auckland", 50000], ["Waikato Stadium", "Hamilton", 25800], ["Forsyth Barr Stadium", "Dunedin", 30748]],
  ASA: [["Pago Park Soccer Stadium", "Pago Pago", 2000]],
  BLZ: [["FFB Field", "Belmopan", 7500]], BRB: [["Wildey Turf", "Bridgetown", 4000]], CAY: [["Truman Bodden Sports Complex", "George Town", 3000]],
  SUR: [["Stadion Franklin Essed", "Paramaribo", 3500]], GUY: [["Leonora Stadium", "Leonora", 5000]], SKN: [["Warner Park", "Basseterre", 8000]], CUW: [["Stadion Ergilio Hato", "Willemstad", 10000]],
};
