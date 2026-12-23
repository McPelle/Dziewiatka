// Laboratorium silnika — WARTOŚCI REFERENCYJNE (realia polskiej piłki) per szczebel.
//
// Każda wartość ma źródło albo jest oznaczona jako SZACUNEK. Tolerancja (±) wyznacza status OK / ZA_DUŻO / ZA_MAŁO.
// Indeks poziomu jak w grze: 1 = Ekstraklasa … 9 = Klasa C.
//
// Źródła (wartości przybliżone, wielosezonowe średnie — nie dane z jednego sezonu):
//  [E]   Ekstraklasa — statystyki sezonów 2018/19–2024/25 (ekstraklasa.org, 90minut.pl, ekstrastats.pl):
//        ~2,6–2,95 gola/mecz, gospodarze ~43–46% zwycięstw, remisy ~25–29%, 0:0 ~6–9% meczów,
//        żółte i czerwone — od 23.12 wzorcem jest [EK] (najnowszy pełny sezon); wcześniej: żółte ~4,3–5,0, czerwone ~0,15–0,25, karne (era VAR) ~0,28–0,33 podyktowanego/mecz, skuteczność ~75–80%.
//        Mistrz: 63–76 pkt w 34 kolejkach (1,85–2,24 pkt/mecz), ostatni zespół ~0,7–0,9 pkt/mecz.
//  [EK]  PKO BP Ekstraklasa 2025/26 — oficjalne statystyki drużynowe ekstraklasa.org (?tab=team&season=2025-2026&ranking=
//        druzynowe-zolte-kartki / druzynowe-czerwone-kartki): żółte 1215, czerwone 44 w 306 meczach → 3,97 i 0,14 na mecz
//        (2024/25: 1175 i 53 → 3,84 i 0,17). Jeden wzorzec dla laboratorium silnika i laboratorium 3D (decyzja koordynatora 23.12).
//  [U]   UEFA Elite Club Injury Study (Ekstrand i in., BJSM 2011 i kolejne raporty): drużyna 25 zawodników ≈ 50 urazów
//        (time-loss) na sezon, ≈ 2 urazy na zawodnika, w każdej chwili ≈ 12% kadry niedostępne z powodu urazu.
//  [TM]  Transfermarkt — liczba przyjść do klubu Ekstraklasy / 1. Ligi w sezonie (z wypożyczeniami): typowo 8–14.
//  [D]   Krzywe rozwoju wg wieku: szczyt formy 26–29 lat (np. Dendir 2016, „When do soccer players peak?”),
//        szybki przyrost do ~22 r.ż., spadek po 30–31 — przełożone na skalę OVR gry: SZACUNEK.
//  [SZ]  SZACUNEK autora laboratorium (brak pełnych, publicznych statystyk niższych lig — wartości wywiedzione z tabel
//        90minut.pl / regionalnych serwisów wyników i ogólnych prawidłowości: im niżej, tym więcej goli, mniej remisów,
//        większy rozrzut punktów, nieco mocniejszy atut własnego boiska).
//  [M]   Mikro-statystyki lig europejskich (Opta / footystats / transfermarkt — wartości wielosezonowe, przybliżone):
//        ~13% goli pada w 1–15 min, ~22% w 76–90+ (zmęczenie, otwarta gra w końcówce); drużyna prowadząca do przerwy
//        wygrywa ~70% meczów, przegrywa ~9%; rozrzut żółtych kartek między meczami większy niż w rozkładzie Poissona
//        (wariancja/średnia ≈ 1,1–1,4 — różni sędziowie, różna temperatura meczów); frekwencja Ekstraklasy ~9–11 tys.,
//        średnie pensje w Ekstraklasie ~40–60 tys. zł brutto/mies. (doniesienia medialne, raporty Deloitte/Ekstraklasa SA).
//  [P]   Wartość pochodna z modelu Poissona przy referencyjnej średniej goli (stąd ten sam status „szacunku”).

export interface Wzorzec { wartosc: number; tol: number; zrodlo: string }
export type KluczMetryki =
  | "goleNaMecz" | "wygraneGospPct" | "remisyPct" | "wygraneGosciPct" | "zeroZeroPct" | "mecze5PlusPct"
  | "zolteNaMecz" | "czerwoneNaMecz" | "karneNaMecz" | "goleZKarnychNaMecz"
  | "urazyNaKlubSezon" | "dniUrazuNaKlubSezon" | "niedostepniUrazPct"
  | "przyjsciaNaKlubSezon"
  | "mistrzPktNaMecz" | "pierwszySpadkowyPktNaMecz" | "ostatniPktNaMecz"
  | "ovrSredniaDryf"
  | "golePierwsze15Pct" | "goleOstatnie15Pct" | "prowadzacyWygrywaPct" | "prowadzacyPrzegrywaPct" | "zolteDyspersja"
  | "seriaZwyciestwMaks" | "widzowieSrednio" | "pensjaMiesMediana" | "kwotaTransferuMediana";

export const NAZWY_METRYK: Record<KluczMetryki, string> = {
  goleNaMecz: "Gole na mecz",
  wygraneGospPct: "Wygrane gospodarzy %",
  remisyPct: "Remisy %",
  wygraneGosciPct: "Wygrane gości %",
  zeroZeroPct: "Mecze 0:0 %",
  mecze5PlusPct: "Mecze z 5+ golami %",
  zolteNaMecz: "Żółte kartki na mecz",
  czerwoneNaMecz: "Czerwone kartki na mecz",
  karneNaMecz: "Karne podyktowane na mecz (na żywo)",
  goleZKarnychNaMecz: "Gole z karnych na mecz",
  urazyNaKlubSezon: "Urazy na klub / sezon",
  dniUrazuNaKlubSezon: "Dni urazów na klub / sezon",
  niedostepniUrazPct: "Kadra niedostępna (uraz) %",
  przyjsciaNaKlubSezon: "Przyjścia na klub / sezon",
  mistrzPktNaMecz: "Mistrz — pkt/mecz",
  pierwszySpadkowyPktNaMecz: "1. miejsce spadkowe — pkt/mecz",
  ostatniPktNaMecz: "Ostatni — pkt/mecz",
  ovrSredniaDryf: "Dryf średniego OVR ligi (pkt)",
  golePierwsze15Pct: "Gole w 1.–15. min %",
  goleOstatnie15Pct: "Gole w 76.–90.+ min %",
  prowadzacyWygrywaPct: "Prowadzący do przerwy wygrywa %",
  prowadzacyPrzegrywaPct: "Prowadzący do przerwy przegrywa %",
  zolteDyspersja: "Żółte: wariancja/średnia (rozrzut sędziów)",
  seriaZwyciestwMaks: "Najdłuższa seria zwycięstw w lidze",
  widzowieSrednio: "Średnia frekwencja (widzowie)",
  pensjaMiesMediana: "Pensja miesięczna — mediana (zł)",
  kwotaTransferuMediana: "Kwota transferu (kupno) — mediana (zł)",
};

/** Średnia goli na mecz per szczebel: [E] dla Ekstraklasy, reszta [SZ]. */
const GOLE = [2.75, 2.65, 2.8, 3.0, 3.3, 3.6, 4.0, 4.5, 5.0];
const GOLE_TOL = [0.2, 0.25, 0.3, 0.3, 0.35, 0.4, 0.5, 0.6, 0.8];
/** Wynik 1X2 (%): [E] dla Ekstraklasy, reszta [SZ] (więcej goli → mniej remisów; w niższych klasach mocniejszy atut boiska). */
const DOM = [44, 44, 44, 45, 46, 47, 47, 47, 47];
const REMIS = [27, 28, 27, 25, 23, 21, 19, 17, 16];
const ZERO = [7.5, 8, 7, 5.5, 4.5, 3.5, 2.5, 1.8, 1.2];
const ZOLTE = [3.97, 3.97, 3.97, 3.97, 3.97, 3.97, 3.97, 3.97, 3.97]; // [EK] 2025/26; niższe szczeble — MODEL: jak Ekstraklasa (brak oficjalnego źródła ZPN/PZPN; decyzja koordynatora 23.12)
const CZERW = [0.14, 0.14, 0.14, 0.14, 0.14, 0.14, 0.14, 0.14, 0.14]; // [EK] 2025/26; niższe szczeble — MODEL: jak Ekstraklasa
const KARNE = [0.3, 0.28, 0.27, 0.26, 0.26, 0.26, 0.26, 0.26, 0.26];
const MISTRZ = [2.1, 2.05, 2.05, 2.2, 2.35, 2.4, 2.5, 2.5, 2.5];
const SPADEK = [1.05, 1.05, 1.0, 0.95, 0.85, 0.8, 0.7, 0.6, 0.5];
const OSTATNI = [0.8, 0.8, 0.75, 0.65, 0.5, 0.45, 0.4, 0.35, 0.3];
const NIEDOST = [10, 9, 8, 7, 6, 6, 6, 6, 6];
const URAZY = [40, 35, 30, 26, 22, 18, 16, 14, 12];
const PRZYJSCIA = [10, 10, 10, 8, 8, 6, 5, 5, 5];

const SERIA = [6, 6, 6.5, 7, 8, 8.5, 9, 9, 9];
const WIDZOWIE_REF = [10000, 3000, 1000, 450, 250, 150, 80, 50, 30];
const PENSJA_REF = [50000, 15000, 7000, 3000, 1200, 500, 200, 80, 50];
const KWOTA_REF = [1_200_000, 150_000, 40_000, 15_000, 5_000, 2_000, 1_000, 500, 500];

const idx = (p: number) => Math.max(0, Math.min(8, p - 1));
/** P(X ≥ 5) dla sumy goli ~ Poisson(λ) — [P]. */
function poisson5Plus(lam: number): number {
  let p = 0, t = Math.exp(-lam);
  for (let k = 0; k < 5; k++) { p += t; t *= lam / (k + 1); }
  return 100 * (1 - p);
}

export function wzorce(poziom: number): Partial<Record<KluczMetryki, Wzorzec>> {
  const i = idx(poziom);
  const src = (e: string) => (i === 0 ? e : "[SZ]");
  return {
    goleNaMecz: { wartosc: GOLE[i], tol: GOLE_TOL[i], zrodlo: src("[E]") },
    wygraneGospPct: { wartosc: DOM[i], tol: 5, zrodlo: src("[E]") },
    remisyPct: { wartosc: REMIS[i], tol: 5, zrodlo: src("[E]") },
    wygraneGosciPct: { wartosc: 100 - DOM[i] - REMIS[i], tol: 5, zrodlo: src("[E]") },
    zeroZeroPct: { wartosc: ZERO[i], tol: i <= 3 ? 2.5 : 1.8, zrodlo: src("[E]") },
    mecze5PlusPct: { wartosc: Math.round(poisson5Plus(GOLE[i]) * 10) / 10, tol: i <= 3 ? 4 : 7, zrodlo: "[P]" },
    zolteNaMecz: { wartosc: ZOLTE[i], tol: i === 0 ? 0.4 : 0.9, zrodlo: i === 0 ? "[EK]" : "[EK]+MODEL" },
    czerwoneNaMecz: { wartosc: CZERW[i], tol: i === 0 ? 0.08 : 0.12, zrodlo: i === 0 ? "[EK]" : "[EK]+MODEL" },
    karneNaMecz: { wartosc: KARNE[i], tol: i === 0 ? 0.08 : 0.12, zrodlo: src("[E]") },
    goleZKarnychNaMecz: { wartosc: Math.round(KARNE[i] * (i === 0 ? 0.78 : 0.72) * 100) / 100, tol: i === 0 ? 0.07 : 0.1, zrodlo: src("[E]") },
    urazyNaKlubSezon: { wartosc: URAZY[i], tol: URAZY[i] * 0.45, zrodlo: i === 0 ? "[U]+[SZ]" : "[SZ]" },
    niedostepniUrazPct: { wartosc: NIEDOST[i], tol: 4, zrodlo: i === 0 ? "[U]+[SZ]" : "[SZ]" },
    przyjsciaNaKlubSezon: { wartosc: PRZYJSCIA[i], tol: 4, zrodlo: i <= 1 ? "[TM]" : "[SZ]" },
    mistrzPktNaMecz: { wartosc: MISTRZ[i], tol: 0.25, zrodlo: src("[E]") },
    pierwszySpadkowyPktNaMecz: { wartosc: SPADEK[i], tol: 0.2, zrodlo: src("[E]") },
    ostatniPktNaMecz: { wartosc: OSTATNI[i], tol: 0.25, zrodlo: src("[E]") },
    golePierwsze15Pct: { wartosc: 13, tol: 3, zrodlo: "[M]" },
    goleOstatnie15Pct: { wartosc: 22, tol: 3, zrodlo: "[M]" },
    prowadzacyWygrywaPct: { wartosc: 70, tol: 6, zrodlo: "[M]" },
    prowadzacyPrzegrywaPct: { wartosc: 9, tol: 4, zrodlo: "[M]" },
    zolteDyspersja: { wartosc: 1.25, tol: 0.35, zrodlo: "[M]" },
    seriaZwyciestwMaks: { wartosc: SERIA[i], tol: 2.5, zrodlo: "[SZ]" },
    widzowieSrednio: { wartosc: WIDZOWIE_REF[i], tol: WIDZOWIE_REF[i] * 0.4, zrodlo: i === 0 ? "[E]" : "[SZ]" },
    pensjaMiesMediana: { wartosc: PENSJA_REF[i], tol: PENSJA_REF[i] * 0.5, zrodlo: i === 0 ? "[M]" : "[SZ]" },
    kwotaTransferuMediana: { wartosc: KWOTA_REF[i], tol: KWOTA_REF[i] * 0.7, zrodlo: i <= 1 ? "[TM]" : "[SZ]" },
    ovrSredniaDryf: { wartosc: 0, tol: 2, zrodlo: "stabilność świata (OVR ligi nie powinien dryfować)" },
  };
}

/** Rozwój zawodnika (zmiana OVR w ciągu roku) wg wieku na początku sezonu — [D] (SZACUNEK w skali gry). */
export const ROZWOJ_WIEK: { od: number; do: number; wartosc: number; tol: number; br?: boolean }[] = [
  { od: 16, do: 19, wartosc: 3.0, tol: 1.5 },
  { od: 20, do: 22, wartosc: 1.8, tol: 1.0 },
  { od: 23, do: 26, wartosc: 0.6, tol: 0.8 },
  { od: 27, do: 29, wartosc: 0.0, tol: 0.7 },
  { od: 30, do: 32, wartosc: -1.0, tol: 0.8 },
  { od: 33, do: 45, wartosc: -2.2, tol: 1.2 },
  // bramkarze dojrzewają i starzeją się później (szczyt ~29–33 lat) — [D] SZACUNEK
  { od: 30, do: 32, wartosc: -0.2, tol: 0.7, br: true },
  { od: 33, do: 45, wartosc: -1.2, tol: 1.0, br: true },
];

/** Niespodzianki pucharowe: % meczów wygranych (z karnymi) przez drużynę NIŻSZEJ ligi wg różnicy szczebli — [SZ]
 *  (Puchar Polski / puchary ZPN: drużyna o 1 klasę niżej wygrywa ok. 1/3 meczów, o 3+ klasy — sporadycznie). */
export const NIESPODZIANKI: { roznica: string; min: number; max: number; wartosc: number; tol: number }[] = [
  { roznica: "1", min: 1, max: 1, wartosc: 33, tol: 9 },
  { roznica: "2", min: 2, max: 2, wartosc: 21, tol: 8 },
  { roznica: "3+", min: 3, max: 99, wartosc: 11, tol: 7 },
];
