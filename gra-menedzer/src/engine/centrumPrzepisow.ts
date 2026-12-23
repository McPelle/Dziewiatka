// P120 (2.1.18): centrum przepisów sezonu — jeden ekran ze zmianami IFAB / PZPN / ZPN sezonu 2026/27 i ich skutkami w grze.
// Każda pozycja: organ, co się zmieniło, jak działa w grze, gdzie w silniku (`gdzie` + `znak` — nazwa funkcji/stałej, którą
// tester 96 odnajduje w pliku) i źródło (`zrodlo` — TYLKO w kodzie, nigdy w UI). Treść przepisów wzięta z modułów, które
// już ich używają (przepisyGry2026.ts, przepisyIfab/README.md, przepisyPzpn/*, kadryLimity/*) — bez nowych reguł.
// Liczniki „w Twoich meczach” — z protokołów meczów drużyny gracza (Wynik.zdarzenia, typ „przepis”), te same w obu karierach.
// Zmiany wcześniejszych sezonów (np. przypadkowe podwójne dotknięcie przy karnym — Law 14.2, 2025/26) nie są tu „nowe”;
// obowiązują dalej i opisuje je przepisyIfab/README.md.
import type { StanGry } from "./types";

export interface ZmianaSezonu {
  id: string;
  organ: "IFAB" | "PZPN" | "ZPN" | "FIFA/UEFA";
  tytul: string;
  /** co się zmieniło (prosto, dla gracza) */
  co: string;
  /** jak to działa w grze */
  wGrze: string;
  /** pliki silnika i znak (funkcja/stała), który tam jest — sprawdza parytet 96 */
  gdzie: { plik: string; znak: string }[];
  /** źródło — tylko w kodzie */
  zrodlo: string;
  /** słowa w opisie zdarzenia „przepis” w protokole meczu (licznik w Twoich meczach) */
  slowaProtokolu?: RegExp;
}

export const SEZON_PRZEPISOW = 2026;

export const ZMIANY_SEZONU: ZmianaSezonu[] = [
  { id: "ifab53", organ: "IFAB", tytul: "Minuta poza boiskiem po opiece medycznej",
    co: "Zawodnik opatrywany na boisku albo powodujący przerwę z powodu urazu schodzi i wraca dopiero minutę po wznowieniu gry (czas biegnie). Wyjątki: bramkarz i uraz po faulu ukaranym kartką.",
    wGrze: "W meczu drużyna gra chwilę w osłabieniu; w komentarzu widać zejście i powrót zawodnika.",
    gdzie: [{ plik: "src/engine/przepisyGry2026.ts", znak: "minutaPozaBoiskiem" }, { plik: "src/engine/meczNaZywo.ts", znak: "minutaPozaBoiskiem" }],
    zrodlo: "IFAB Laws of the Game 2026/27, Law 5.3 (zmiany z 28.04.2026, theifab.com/law-changes/latest)" },
  { id: "ifab5s", organ: "IFAB", tytul: "Odliczanie 5 sekund przy wrzucie i rzucie od bramki",
    co: "Przy grze na czas sędzia odlicza 5 sekund. Wrzut niewykonany — wrzut dla rywala; rzut od bramki niewykonany — rzut rożny dla rywala. Kartka dopiero przy dalszym opóźnianiu.",
    wGrze: "Drużyna prowadząca, która gra na czas, może stracić aut albo oddać rzut rożny.",
    gdzie: [{ plik: "src/engine/przepisyGry2026.ts", znak: "skutekOdliczania" }, { plik: "src/engine/meczNaZywo.ts", znak: "SEKUNDY_ODLICZANIA" }],
    zrodlo: "IFAB Laws of the Game 2026/27, Law 15.2 i 16.2 (zmiany z 28.04.2026)" },
  { id: "ifabVar", organ: "IFAB", tytul: "VAR: druga żółta i pomyłka co do osoby",
    co: "Wideoweryfikacja może objąć czerwoną kartkę po ewidentnie błędnej drugiej żółtej oraz kartkę pokazaną niewłaściwemu zawodnikowi.",
    wGrze: "W meczach z VAR sędzia może cofnąć takie decyzje po analizie.",
    gdzie: [{ plik: "src/engine/przepisyGry2026.ts", znak: "varMozePrzejrzec" }, { plik: "src/engine/meczNaZywo.ts", znak: "varMozePrzejrzec(\"druga_zolta\")" }],
    zrodlo: "IFAB Laws of the Game 2026/27 — protokół VAR (zmiany z 28.04.2026)" },
  { id: "kapitan", organ: "PZPN", tytul: "Tylko kapitan rozmawia z sędzią",
    co: "W rozgrywkach PZPN i związków wojewódzkich z sędzią rozmawia wyłącznie kapitan. W rozgrywkach FIFA i UEFA zasada staje się obowiązkowa od 1 lipca 2027.",
    wGrze: "Gdy kapitanem jest bramkarz, drużyna wyznacza do rozmów z sędzią zawodnika z pola — widać to w komentarzu przed meczem. W meczach pod egidą UEFA zasada obowiązuje od lata 2027.",
    gdzie: [{ plik: "src/engine/przepisyGry2026.ts", znak: "tylkoKapitanObowiazuje" }, { plik: "src/engine/meczNaZywo.ts", znak: "tylkoKapitanObowiazuje" }],
    zrodlo: "PZPN — Przepisy Gry 2026/27 art. 3 pkt 3; IFAB — obowiązek od 1.07.2027 (theifab.com)" },
  { id: "pjs", organ: "PZPN", tytul: "Pro Junior System — rocznik 2008 i młodsi",
    co: "W 3. Lidze młodzieżowcem w programie jest polski zawodnik kończący w roku zakończenia sezonu najwyżej 19 lat — w tym sezonie rocznik 2008 i młodsi.",
    wGrze: "Minuty młodzieżowców liczą się do klasyfikacji programu i nagród dla klubu.",
    gdzie: [{ plik: "src/engine/mlodziezowiec20/index.ts", znak: "uprawnionyPJS" }, { plik: "src/engine/mlodziezowiec20/index.ts", znak: "zapiszWystepPJS" }],
    zrodlo: "Uchwała Zarządu PZPN V/66 (Pro Junior System 2026/27) — opis w src/engine/przepisyPzpn" },
  { id: "licencje", organ: "PZPN", tytul: "Podręczniki licencyjne 2026/27",
    co: "Kluby szczebla centralnego składają wnioski licencyjne wg nowych podręczników (terminy, kryteria infrastruktury, finansów i kadry).",
    wGrze: "Procedura licencyjna na przyszły sezon rusza w styczniu; braki widać w karcie „Licencja na przyszły sezon” niżej.",
    gdzie: [{ plik: "src/engine/przepisyPzpn/licencjaCykl.ts", znak: "brakiLicencyjne" }],
    zrodlo: "Podręczniki licencyjne PZPN 2026/27: Ekstraklasa (VI/133 z 10.12.2025), 1. Liga (I/5 z 30.01.2026) i dalsze (rejestr.ts)" },
  { id: "delegat", organ: "PZPN", tytul: "Delegaci meczowi w 1., 2. i 3. Lidze",
    co: "Regulamin rozgrywek określa obsadę delegatów meczowych PZPN na mecze lig centralnych.",
    wGrze: "Delegat jest na meczach lig centralnych (a niżej — na meczach podwyższonego ryzyka); uchybienia organizacyjne z jego raportu mogą skończyć się karą.",
    gdzie: [{ plik: "src/engine/przepisyPzpn/delegat.ts", znak: "delegatNaMecz" }],
    zrodlo: "Regulamin rozgrywek 1., 2. i 3. Ligi 2026/27 (uchwała VI/78 Zarządu PZPN), art. 3 ust. 4" },
  { id: "pkr", organ: "ZPN", tytul: "Podkarpacie: V liga od sezonu 2027/28",
    co: "Po tym sezonie Podkarpacki ZPN tworzy V ligę: trafią do niej spadkowicze z IV ligi (miejsca 14–18) oraz drużyny z miejsc 2–6 klas okręgowych.",
    wGrze: "W lidze podkarpackiej tabela na koniec sezonu decyduje o miejscu w nowej V lidze.",
    gdzie: [{ plik: "src/engine/przepisyPzpn/reformaPkr.ts", znak: "SEZON_REFORMY_PKR" }],
    zrodlo: "Regulamin Rozgrywek Podkarpackiego ZPN 2026/27 (v. 10.08.2026), zał. 15 pkt 1; komunikat PZPN Podkarpacie z 17.07.2026" },
];

/** Ekran: pozycje bez źródeł (UI nie dostaje pola `zrodlo` ani ścieżek). */
export function zmianySezonuDlaGracza(s: StanGry): { id: string; organ: string; tytul: string; co: string; wGrze: string; wMoichMeczach: number | null }[] {
  const moje = protokolyMojejDruzyny(s);
  return ZMIANY_SEZONU.map((z) => ({ id: z.id, organ: z.organ, tytul: z.tytul, co: z.co, wGrze: z.wGrze,
    wMoichMeczach: z.slowaProtokolu ? moje.filter((x) => z.slowaProtokolu!.test(x)).length : null }));
}
/** Opisy zdarzeń „przepis” z protokołów meczów drużyny gracza w bieżącym sezonie (wszystkie ligi świata — szuka po klubie). */
export function protokolyMojejDruzyny(s: StanGry): string[] {
  const out: string[] = [];
  for (const l of s.ligi ?? []) for (const kol of l.wyniki ?? []) for (const w of kol ?? []) {
    if (!w || (w.dom !== s.mojKlub && w.gosc !== s.mojKlub)) continue;
    for (const z of w.zdarzenia ?? []) if (z.typ === "przepis") out.push(z.opis);
  }
  return out;
}
