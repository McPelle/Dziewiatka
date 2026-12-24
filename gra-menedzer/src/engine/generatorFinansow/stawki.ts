// Stawki ekonomii szczebli (zł) — jedno źródło dla generatora finansów i dla swiat.ts (pensje, kasa startowa, skala sponsorów).
// Tablice mają indeks poziomu − 1 (0 = PKO BP Ekstraklasa … 8 = klasa C, dalej ewentualne niższe klasy).
// Moduł NIE importuje niczego z silnika (swiat.ts importuje stąd stałe — bez cykli).
//
// Skąd liczby (szacunki, przybliżone — źródła: doniesienia medialne, raporty finansowe klubów w KRS, budżety gmin, rozmowy
// działaczy w mediach regionalnych; dla klas A–C — typowe uchwały dotacyjne gmin i regulaminy opłat ZPN):
//  • Ekstraklasa: mediana ~40–60 tys. zł brutto/mies., budżety 40–250 mln zł.
//  • 1. Liga: ~10–20 tys. zł/mies., budżety 8–30 mln. • 2. Liga: ~5–9 tys. zł/mies., budżety 3–8 mln.
//  • III liga: ~2–4 tys. zł/mies. (kontrakty + umowy cywilnoprawne), budżety 1–3 mln.
//  • IV liga: ~0,8–1,5 tys. zł/mies. (ryczałty), budżety 0,3–1 mln. • Okręgówka: ~300–800 zł (ryczałt/„za mecz”), 100–300 tys.
//  • Klasa A: ~100–300 zł (zwrot kosztów dojazdu, premie meczowe), 30–80 tys. • Klasa B/C: kilkadziesiąt zł (paliwo), 5–30 tys.

/** Referencyjna mediana pensji miesięcznej (zł) — ta sama, co w laboratorium (scripts/laboratorium/wzorce.ts). */
export const PENSJA_REF_MIES = [50000, 15000, 7000, 3000, 1200, 500, 200, 80, 50, 40, 30, 25];

/** Pensja „średniaka” szczebla za kolejkę (zł) — wejście `pensjaDla` (swiat.ts). Po reformie finansów (generatorFinansow) —
 *  wcześniej [16000, 3300, 900, 280, 100, 50, 25, 12, 8, 6, 5, 4] (pensje II ligi i niżej 2–4× poniżej realiów). */
export const PENSJA_BAZA = [16000, 5000, 2450, 1000, 480, 205, 88, 37, 25, 19, 15, 12];
/** Stawki sprzed reformy — do migracji starych zapisów. */
export const PENSJA_BAZA_STARA = [16000, 3300, 900, 280, 100, 50, 25, 12, 8, 6, 5, 4];

/** Skala sponsoringu szczebla (zł/sezon) — baza wartości umów sponsorskich i progów „pod kreską”. Wcześniej
 *  [12 mln, 2,5 mln, 700 tys., 220 tys., 70 tys., 30 tys., 14 tys., 8 tys., 5 tys., …]. */
export const SPONSOR_SEZON = [12_000_000, 3_000_000, 1_150_000, 420_000, 150_000, 55_000, 20_000, 8_000, 5_000, 3_800, 2_800, 2_000];
export const SPONSOR_SEZON_STARY = [12_000_000, 2_500_000, 700_000, 220_000, 70_000, 30_000, 14_000, 8_000, 5_000, 3_500, 2_500, 1_800];

/** Kasa klubu na starcie gry (zł) — ok. 10–25% rocznego budżetu. Wcześniej [6 mln, 1,5 mln, 400 tys., 120 tys., 40 tys., …]. */
export const KASA_START = [6_000_000, 2_000_000, 750_000, 250_000, 80_000, 30_000, 10_000, 4_000, 2_500, 2_000, 1_500, 1_200];
export const KASA_START_STARA = [6_000_000, 1_500_000, 400_000, 120_000, 40_000, 15_000, 6_000, 3_000, 1_500, 1_200, 900, 700];

/** Prawa TV / centralne wpływy z rozgrywek na sezon (Ekstraklasa liczona osobno wg podziału ESA). III liga: drobne
 *  wpływy z transmisji i dotacji PZPN; od IV ligi w dół — brak. */
// I liga: 2 690 000 zł = 48,5 mln zł scentralizowanych praw mediowych i marketingowych / 18 klubów w sezonie 2025/26 (raport
// „Finansowa pierwsza liga 2025/2026”, Grant Thornton we współpracy z Pierwszą Ligą Piłkarską, dane klubów, s. „Przychody
// w podziale na segmenty”; grantthornton.pl). II i III liga — MODEL (brak opublikowanych kwot).
export const PRAWA_TV = [15_000_000, 2_690_000, 800_000, 250_000, 0, 0, 0, 0, 0, 0, 0, 0];

/** Typowe koszty pozapłacowe klubu szczebla (zł/sezon). Kolejno: sztab (trenerzy, medycy, kierownik), obiekt (murawa, media,
 *  dzierżawa), sędziowie i delegaci (opłaty za obsadę), wyjazdy (autokar, noclegi), licencja i opłaty związkowe
 *  (ubezpieczenia, badania, opłaty ZPN/PZPN), młodzież (grupy juniorskie), administracja (biuro, księgowość, marketing). */
export const KOSZTY_TYP: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [9_000_000, 4_000_000, 300_000, 1_500_000, 1_000_000, 5_000_000, 6_000_000],
  [2_200_000, 1_000_000, 150_000, 600_000, 300_000, 1_000_000, 1_000_000],
  [800_000, 400_000, 80_000, 350_000, 120_000, 400_000, 350_000],
  [250_000, 150_000, 40_000, 120_000, 50_000, 150_000, 100_000],
  [80_000, 50_000, 15_000, 40_000, 15_000, 45_000, 25_000],
  [28_000, 22_000, 8_000, 15_000, 6_000, 18_000, 7_000],
  [6_000, 7_000, 4_000, 5_000, 2_500, 4_000, 1_500],
  [2_500, 6_000, 2_800, 2_500, 1_300, 1_200, 400],  // łatka 1.3: boisko (koszenie, nawóz, wapno, woda) ~5–6 tys. zł — jak murawa w grze
  [1_200, 6_000, 2_000, 1_800, 900, 400, 250],      // łatka 1.5: boisko klasy B kosztuje tyle co w A (te same koszenie, wapno, woda; murawa w grze ~6 tys. zł)
];
export const KOD_KOSZTU = ["sztab", "obiekt", "sedziowie", "wyjazdy", "licencja", "mlodziez", "administracja"] as const;

/** Typowa liczebność kadry (jak kalibracja AI) — do szacowania funduszu płac szczebla. */
export const KADRA_TYP = [24, 23, 22, 21, 20, 19, 19, 18, 18, 18, 18, 18];

/** Rezerwa na wynik (nadwyżka planu nad kosztami) — wyżej kluby planują budżet z marginesem na transfery. */
export const MARGINES = [0.06, 0.05, 0.04, 0.03, 0.03, 0.03, 0.03, 0.03, 0.03];

export const zPoziomu = <T>(t: readonly T[], poziom: number): T => t[Math.max(0, Math.min(t.length - 1, Math.round(poziom) - 1))];

// ── Łatka 1.6: wspólne zasady płac amatorów (klasy A–C) dla klubu gracza i klubów AI ──
// W klasach A–C nikt nie ma pensji: zawodnik dostaje zwrot kosztów (paliwo, „dieta”) za mecz, w którym zagrał, a zarząd
// dokłada drobną premię za zwycięstwo. Stawki w gminnych klubach są podobne bez względu na to, czy w drużynie grają lepsi,
// czy słabsi amatorzy (uchwały zarządów stowarzyszeń, rozmowy działaczy w mediach regionalnych: klasa A — kilkadziesiąt zł
// za mecz, klasa B/C — „na paliwo”). Wcześniej dieta = pensja ze wzoru umiejętności (sześcian), więc silniejsze kluby AI
// płaciły po 80–90 zł za mecz, a słabsze 5–10 zł; teraz obowiązują te same widełki szczebla (środek ≈ PENSJA_BAZA).
// Premia za zwycięstwo: wcześniej tylko gracz, 60/40 zł na osobę (840/560 zł za wygraną — przy budżecie klasy A ~45 tys. zł
// mistrz oddawał w premiach ponad 1/4 budżetu); teraz „drobna premia” 30/20 zł na osobę dla każdego klubu.
/** Widełki diety za mecz (zł, zawodnik, który zagrał) wg typu ligi. */
export const DIETA_AMATORA: Readonly<Record<"A" | "B" | "C", readonly [number, number]>> = { A: [35, 40], B: [23, 27], C: [17, 21] };
/** Premia za zwycięstwo w klasach A–C (zł na zawodnika kadry meczowej) — płaci ją każdy klub, nie tylko gracz. */
export const PREMIA_ZWYCIESTWA_AMATOROW: Readonly<Record<"A" | "B" | "C", number>> = { A: 30, B: 20, C: 20 };
/** Kadra meczowa, która dostaje premię (jedenastka + zmiennicy). */
export const KADRA_MECZOWA_PREMII = 14;
/** Typ klasy amatorskiej z nazwy ligi („Klasa A (Kraków I)” → "A"); null — liga powyżej klasy A. Bez importów silnika. */
export function klasaAmatorska(nazwaLigi: string | undefined): "A" | "B" | "C" | null {
  const m = /klasa ([abc])\b/i.exec(nazwaLigi ?? "");
  return m ? (m[1].toUpperCase() as "A" | "B" | "C") : null;
}
/** Premia za gola (zł) z kontraktów zawodowych — szczeble 1–4 (silnik meczu). Łatka 1.6: III liga 2000 → 500 zł. */
export const PREMIA_ZA_GOLA = [25000, 12000, 5000, 500];

// ── 2.1.21: skala ekonomii Ekstraklasy i I ligi wg raportów Grant Thornton (sezon 2025/26) ──
// Źródła: „Finansowa Ekstraklasa 2025/26” (Grant Thornton z Ekstraklasą SA) — przychody 18 klubów 1 587 mln zł
// (średnio ~88 mln zł/klub), fundusz wynagrodzeń 20,4–115,9 mln zł na klub (~46 mln średnio), w tym pierwsza drużyna ze
// sztabem ~78%, wynagrodzenia/przychody 32–150% (średnio ~50%), przychody z transferów 301 mln zł (2024/25: 220 mln);
// „Finansowa pierwsza liga 2025/2026” (Grant Thornton z Pierwszą Ligą Piłkarską) — przychody 360,2 mln zł (średnio ~20 mln
// zł/klub, 8,7–56 mln), wynagrodzenia > 298 mln zł (~83% przychodów), transfery 19,3 mln zł.
// Plan budżetu gry nie zawiera transferów, więc porównanie z GT bez transferów: Ekstraklasa (1 587 − 301) / 18 ≈ 71 mln zł,
// I liga (360,2 − 19,3) / 18 ≈ 18,9 mln zł średnio na klub. Gra przed 2.1.21 (pomiar dziesiecSezonow --poziomy, ziarno 2026):
// Ekstraklasa — przychody planu ~47 mln (≈ mediana GT 47 mln, ale ~2/3 średniej), pensje zawodników ~14 mln (0,31);
// I liga — ~11 mln i ~3,9 mln (0,35). Mnożniki poniżej to MODEL dopasowania do średnich GT:
//  • pensje zawodników (PENSJA_BAZA, wejście pensjaDla i funduszu płac planu): Ekstraklasa ×2,3 → ~33 mln zł/klub
//    (~78% z ~46 mln GT to pierwsza drużyna ze sztabem), I liga ×2,9 → ~11,5 mln zł/klub (GT: płace > 298 mln / 18 ≈ 16,6 mln
//    wszystkich pracowników); mediana pensji nowej gry (skalaGT.ts): Ekstraklasa ~97 tys., I liga ~34 tys. zł/mies.
//    (PENSJA_REF_MIES — referencja laboratorium sprzed skali);
//  • koszty pozapłacowe planu (KOSZTY_TYP: sztab, obiekt, wyjazdy, akademia, biuro…) i kasa startowa (KASA_START): Ekstraklasa
//    ×1,4, I liga ×1,15 — plan budżetu (przychody = koszty + margines) wychodzi ~72 mln i ~19,5 mln zł średnio na klub;
//    wpływy z planu, które nie są oficjalne (sponsorzy, właściciel, dotacja/umowa z miastem, inne), rosną jako reszta
//    budżetu. Płace zawodników i sztabu / przychody planu: Ekstraklasa ~0,6, I liga ~0,7 (GT bez transferów ~0,61 i ~0,87;
//    z transferami ~0,49 i ~0,83 — kluby I ligi pokrywają straty dokapitalizowaniem, którego plan nie odwzorowuje).
//    Oficjalne stałe bez zmian: pula praw TV Ekstraklasy (PULA_TV_ESA 301 mln), PRAWA_TV I ligi (2,69 mln), frekwencja
//    I ligi (5 300), ceny biletów, podział ESA. Luka: rozrzut budżetów w grze węższy niż w GT (Legia/Lech ponad 200 mln
//    przy medianie 47 mln) — gra trafia w średnią, kluby ze środka tabeli są bogatsze niż realna mediana.
// Szczeble II liga i niżej — bez zmian (brak raportu GT). Nowa gra od startu, stary zapis od kolejnego sezonu: flaga
// `StanGry.skalaGT` (nowaGra, nowySezon) i jednorazowe przeliczenie pensji i kasy (migracja.ts: migrujSkaleGT).
/** MODEL (GT 2025/26): mnożnik pensji zawodników szczebla (indeks poziom − 1; poza tabelą 1). */
export const SKALA_GT_PENSJE = [2.3, 2.9];
/** MODEL (GT 2025/26): mnożnik kosztów pozapłacowych planu i kasy startowej szczebla (indeks poziom − 1; poza tabelą 1). */
export const SKALA_GT_KOSZTY = [1.4, 1.15];
/** MODEL (GT 2025/26: transfery Ekstraklasy 301 mln zł, w większości sprzedaże za granicę; gra przed 2.1.21 ~30 mln zł
 *  za ~20 wyjazdów, czyli ~1,5 mln zł średnio): kwota sprzedaży za granicę × 4 względem krajowej wyceny kontraktu — tylko sprzedawca
 *  z Ekstraklasy (I liga: 19,3 mln zł wszystkich transferów ligi, bez skali). */
export const SKALA_GT_ZAGRANICA = 4;
/** Mnożnik skali GT dla gry `s` (1 — stary zapis przed przełomem sezonu albo szczebel bez skali). */
export function skalaGT(s: { skalaGT?: number } | undefined, poziom: number, co: "pensje" | "koszty"): number {
  if (!s?.skalaGT) return 1;
  const t = co === "pensje" ? SKALA_GT_PENSJE : SKALA_GT_KOSZTY;
  return t[Math.round(poziom) - 1] ?? 1;
}
/** Kasa startowa szczebla (zł) dla gry `s` — KASA_START × skala GT. */
export function kasaStartu(s: { skalaGT?: number } | undefined, poziom: number): number {
  const p = Math.max(1, Math.min(KASA_START.length, Math.round(poziom)));
  return KASA_START[p - 1] * skalaGT(s, p, "koszty");
}
