// Smaczki B (2.0.6) — realia PL 2026/27. Źródła wyłącznie w polach `zrodlo` (UI pokazuje tylko `tresc`).
// `pewnosc`: „zweryfikowane” (przeczytany dokument / oficjalny komunikat), „model” (wartość gry — luka opisana w README).
export interface ZasadaB { kod: string; punkt: number; tresc: string; zrodlo: string; pewnosc: "zweryfikowane" | "model" }

// ——— 20: podatki i składki 2026 (do 2027 r. przyjęto te same wartości — luka w README) ———
export const PODATKI_2026 = {
  prog: 120000, stawka1: 0.12, stawka2: 0.32, kwotaZmniejszajaca: 3600, liniowy: 0.19,
  ulgaMlodych: 85528, wiekUlgi: 26, kupEtat: 250, kupZlecenie: 0.2, ryczaltMaleZlecenie: 200,
  zusPrac: { emerytalna: 0.0976, rentowa: 0.015, chorobowa: 0.0245 },
  zusPracodawca: { emerytalna: 0.0976, rentowa: 0.065, wypadkowa: 0.0167, fp: 0.0245, fgsp: 0.001 },
  limit30: 282600, zdrowotna: 0.09, zdrowotnaLiniowy: 0.049, placaMinimalna: 4806,
  zusPrzedsiebiorcy: 1926.76, zdrowotnaMinimalna: Math.round(4806 * 0.75 * 0.09 * 100) / 100,
  danina: 0.04, progDaniny: 1000000, terminZeznania: "30 kwietnia",
} as const;

/** Dni ustawowo wolne od pracy (stałe) — kod, dzień, miesiąc (1–12), nazwa. Ruchome liczone z daty Wielkanocy. */
export const SWIETA_STALE: { kod: string; d: number; m: number; nazwa: string }[] = [
  { kod: "nowyRok", d: 1, m: 1, nazwa: "Nowy Rok" },
  { kod: "trzechKroli", d: 6, m: 1, nazwa: "Święto Trzech Króli" },
  { kod: "swietoPracy", d: 1, m: 5, nazwa: "Święto Pracy" },
  { kod: "3maja", d: 3, m: 5, nazwa: "Święto Konstytucji 3 Maja" },
  { kod: "wniebowziecie", d: 15, m: 8, nazwa: "Wniebowzięcie NMP / Święto Wojska Polskiego" },
  { kod: "wszystkichSwietych", d: 1, m: 11, nazwa: "Wszystkich Świętych" },
  { kod: "niepodleglosc", d: 11, m: 11, nazwa: "Narodowe Święto Niepodległości" },
  { kod: "wigilia", d: 24, m: 12, nazwa: "Wigilia Bożego Narodzenia" },
  { kod: "bozeNarodzenie1", d: 25, m: 12, nazwa: "Boże Narodzenie" },
  { kod: "bozeNarodzenie2", d: 26, m: 12, nazwa: "drugi dzień Bożego Narodzenia" },
];

export const ZASADY_B: ZasadaB[] = [
  // 16 — obozy
  { kod: "osrodki-cos", punkt: 16, tresc: "Ośrodki przygotowań olimpijskich Centralnego Ośrodka Sportu (Wałcz, Spała, Zakopane, Szklarska Poręba, Władysławowo-Cetniewo) przyjmują drużyny piłkarskie na zgrupowania — boiska, hale, odnowa, laboratoria wydolnościowe.", zrodlo: "cos.pl — oddziały COS OPO (Wałcz, Spała, Zakopane, Szklarska Poręba, Cetniewo); lista miejsc w generatorOkresuPrzygotowawczego/osrodki.ts", pewnosc: "zweryfikowane" },
  { kod: "oboz-plan", punkt: 16, tresc: "Typowy dzień zgrupowania: rozruch rano, dwie jednostki treningowe, odnowa, odprawa wieczorna i cisza nocna; pokoje dwuosobowe.", zrodlo: "model gry (praktyka klubów, relacje medialne z obozów) — brak przepisu", pewnosc: "model" },
  // 17 — trener personalny
  { kod: "trener-zgoda", punkt: 17, tresc: "W klubach zawodowych indywidualny trening poza klubem uzgadnia się ze sztabem (przygotowanie motoryczne, obciążenia). Nadmiar pracy podnosi ryzyko urazu.", zrodlo: "model gry — monitorowanie obciążeń (ACWR) jak w generatorTreningu; brak przepisu PZPN", pewnosc: "model" },
  // 18 — kursy w trakcie kariery
  { kod: "kurs-czynny", punkt: 18, tresc: "Czynny zawodnik może zrobić kurs trenerski (Grassroots C / UEFA C, potem UEFA B) — te same warunki co po karierze; obecność 100% (do 10% nieobecności do odrobienia). Uprawnienia przechodzą do życia po karierze.", zrodlo: "Uchwała Zarządu PZPN nr V/75 z 25.05.2017 (t.j. publ. 02.2025): § 1 ust. 5, § 4, § 30, § 46 — wspólne z engine/koniecKariery/zasady.ts", pewnosc: "zweryfikowane" },
  { kod: "kurs-weekendy", punkt: 18, tresc: "Zjazdy kursu odbywają się w weekendy — kolidują z meczami; mecz zamiast zjazdu to nieobecność.", zrodlo: "model gry (plany kursów ZPN 2026/27 nieprzeczytane)", pewnosc: "model" },
  // 19 — kalendarz
  { kod: "wigilia-wolna", punkt: 19, tresc: "Od 2025 r. Wigilia Bożego Narodzenia jest dniem wolnym od pracy.", zrodlo: "ustawa z 18.01.1951 o dniach wolnych od pracy, nowelizacja z grudnia 2024 r. (Wigilia wolna od 2025 r.)", pewnosc: "zweryfikowane" },
  { kod: "swieta-ustawowe", punkt: 19, tresc: "Dni ustawowo wolne: Nowy Rok, Trzech Króli, Wielkanoc i Poniedziałek Wielkanocny, 1 i 3 maja, Zielone Świątki, Boże Ciało, 15 sierpnia, 1 i 11 listopada, Wigilia, dwa dni Bożego Narodzenia.", zrodlo: "ustawa o dniach wolnych od pracy (t.j.) — art. 1", pewnosc: "zweryfikowane" },
  { kod: "przerwa-zimowa", punkt: 19, tresc: "Przerwa zimowa trwa od ostatniej kolejki jesieni do startu wiosny — urlop, potem okres przygotowawczy.", zrodlo: "kalendarz.ts / okres.ts (terminarze PZPN i ZPN 2026/27)", pewnosc: "zweryfikowane" },
  // 20 — podatki
  { kod: "pit-skala", punkt: 20, tresc: "Skala podatkowa 2026: 12% do 120 000 zł dochodu, 32% od nadwyżki; kwota wolna 30 000 zł (kwota zmniejszająca podatek 3600 zł).", zrodlo: "ustawa o PIT art. 27 ust. 1 (t.j. 2025)", pewnosc: "zweryfikowane" },
  { kod: "ulga-mlodych", punkt: 20, tresc: "Do 26. roku życia przychody z etatu i umowy zlecenia są zwolnione z PIT do 85 528 zł rocznie (składki ZUS i zdrowotna płaci się dalej).", zrodlo: "ustawa o PIT art. 21 ust. 1 pkt 148", pewnosc: "zweryfikowane" },
  { kod: "zus-prac", punkt: 20, tresc: "Składki pracownika: emerytalna 9,76%, rentowa 1,5%, chorobowa 2,45% (przy zleceniu dobrowolna); zdrowotna 9%. Emerytalną i rentową płaci się do rocznego limitu 282 600 zł (2026).", zrodlo: "ustawa o systemie ubezpieczeń społecznych art. 22; zus.pl — limit 30-krotności 2026", pewnosc: "zweryfikowane" },
  { kod: "student", punkt: 20, tresc: "Uczeń i student do 26 lat na umowie zlecenia nie płaci składek ZUS ani zdrowotnej.", zrodlo: "ustawa o systemie ubezpieczeń społecznych art. 6 ust. 4", pewnosc: "zweryfikowane" },
  { kod: "male-zlecenie", punkt: 20, tresc: "Drobne zlecenie do 200 zł miesięcznie od jednego płatnika — zryczałtowany podatek 12% (amatorzy z ryczałtem za mecz).", zrodlo: "ustawa o PIT art. 30 ust. 1 pkt 5a", pewnosc: "zweryfikowane" },
  { kod: "dzialalnosc", punkt: 20, tresc: "Kontrakt w formie działalności gospodarczej: podatek liniowy 19%, składka zdrowotna 4,9% dochodu (nie mniej niż minimum), składki społeczne przedsiębiorcy (ok. 1927 zł miesięcznie w 2026 r. po okresie ulg).", zrodlo: "ustawa o PIT art. 30c; ustawa o świadczeniach opieki zdrowotnej art. 79 — kwota ZUS i minimum zdrowotnej: model (komunikaty ZUS 2026 nieprzeczytane w całości)", pewnosc: "model" },
  { kod: "zeznanie", punkt: 20, tresc: "Zeznanie roczne składa się do 30 kwietnia — wynik to zwrot nadpłaty albo dopłata.", zrodlo: "ustawa o PIT art. 45 ust. 1", pewnosc: "zweryfikowane" },
  { kod: "danina", punkt: 20, tresc: "Od dochodu ponad 1 mln zł rocznie płaci się dodatkowo 4% daniny solidarnościowej.", zrodlo: "ustawa o PIT art. 30h", pewnosc: "zweryfikowane" },
  // 21 — kadry wojewódzkie
  { kod: "kadra-u15", punkt: 21, tresc: "Reprezentacje wojewódzkich związków U-15 grają turnieje w grupach regionalnych (jesień i wiosna); powołuje trener kadry ZPN po konsultacjach.", zrodlo: "PZPN — Rozgrywki reprezentacji WZPN U-15 2025/26 (terminarz turniejów, 4 grupy po 4 ZPN)", pewnosc: "zweryfikowane" },
  { kod: "kadra-u13", punkt: 21, tresc: "Puchar im. Kazimierza Górskiego: reprezentacje 16 wojewódzkich związków w kategorii do 13 lat, faza grupowa jesienią i wiosną, turniej finałowy.", zrodlo: "PZPN — Regulamin rozgrywek o Puchar im. K. Górskiego (D1) 2025/26 i nast., § 3–5", pewnosc: "zweryfikowane" },
  { kod: "kadra-starsze", punkt: 21, tresc: "Starsze roczniki (16–19 lat): konsultacje szkoleniowe i obserwacje trenerów kadr ZPN — w grze bez osobnych rozgrywek.", zrodlo: "model gry — regulaminów kadr wojewódzkich U-16–U-19 2026/27 nie znaleziono", pewnosc: "model" },
  // 22 — dyscyplina
  { kod: "napomnienia", punkt: 22, tresc: "Pauza za żółte kartki w lidze: 4. i 8. — jeden mecz, 12. i 16. — dwa mecze (wojewódzkie związki mogą zastąpić pauzy karami pieniężnymi w najniższych klasach).", zrodlo: "Regulamin Dyscyplinarny PZPN (01.2026) art. 58 § 1 — generatorDyscypliny/przepisy.ts", pewnosc: "zweryfikowane" },
  { kod: "odwolanie", punkt: 22, tresc: "Od orzeczenia przysługuje odwołanie do komisji odwoławczej w ciągu 7 dni (opłata wg szczebla).", zrodlo: "Regulamin Dyscyplinarny PZPN — generatorDyscypliny (zlozOdwolanie)", pewnosc: "zweryfikowane" },
  { kod: "kary-wewn", punkt: 22, tresc: "Regulamin wewnętrzny drużyny (kary za czerwoną kartkę za dyskusję, spóźnienia) — kwoty ustala klub albo rada drużyny.", zrodlo: "model gry — regulaminy wewnętrzne klubów nie są publikowane", pewnosc: "model" },
  // 23 — testy
  { kod: "leger", punkt: 23, tresc: "Test wahadłowy 20 m (beep test): pierwszy poziom 8,5 km/h, każdy kolejny +0,5 km/h; pułap tlenowy dorosłego ≈ 6 × prędkość końcowa − 24,4.", zrodlo: "Léger L.A. i in. (1988) J Sports Sci 6:93–101 — równanie dla dorosłych", pewnosc: "zweryfikowane" },
  { kod: "yoyo", punkt: 23, tresc: "Yo-Yo IR1: pułap tlenowy ≈ dystans × 0,0084 + 36,4.", zrodlo: "Bangsbo J. i in. (2008) Sports Med 38:37–51", pewnosc: "zweryfikowane" },
  { kod: "normy", punkt: 23, tresc: "Normy wyników wg szczebla i pozycji — model gry (bez oficjalnych norm PZPN).", zrodlo: "model gry — progi skalowane jak w generatorOkresuPrzygotowawczego (testyStartowe)", pewnosc: "model" },
  // 24 — wyjazdy
  { kod: "nocleg", punkt: 24, tresc: "Na dalekie wyjazdy (ok. 350 km i więcej) kluby centralne jadą dzień wcześniej i nocują w hotelu; niżej — jeden dzień, autokar lub prywatne auta.", zrodlo: "model gry (praktyka klubów) — brak przepisu", pewnosc: "model" },
  // 25 — transfer vs wypożyczenie
  { kod: "wyp-okno", punkt: 25, tresc: "Transfer i wypożyczenie dochodzą do skutku w oknie transferowym; wypożyczony gra w nowym klubie, ale wraca do klubu macierzystego po terminie umowy.", zrodlo: "engine/kontrakty/przepisy.ts (ZASADY_KONTRAKTOW) — wspólne z 2.0.2", pewnosc: "zweryfikowane" },
  // 26 — boisko
  { kod: "walkower", punkt: 26, tresc: "Niestawienie się drużyny na mecz kończy się walkowerem 0:3 i karą dla klubu; przełożenie meczu z powodu boiska wyznacza organ prowadzący rozgrywki.", zrodlo: "Uchwała IX/140 Zarządu PZPN (organizacja rozgrywek) — generatorDyscypliny / sezon.ts (przełożenia)", pewnosc: "zweryfikowane" },
  // 27 — sponsorzy lokalni
  { kod: "sponsor-konflikt", punkt: 27, tresc: "Osobisty sponsor nie może kolidować z umową klubu (ta sama branża co sponsor klubu wymaga zgody klubu).", zrodlo: "model gry — typowe zapisy kontraktów o wizerunku; brak przepisu PZPN", pewnosc: "model" },
  // 28 — rytuały
  { kod: "przesady", punkt: 28, tresc: "Przesądy i rytuały dodają pewności siebie (mniej stresu przed meczem); złamany rytuał na chwilę ją odbiera.", zrodlo: "Damisch L., Stoberock B., Mussweiler T. (2010) Psychological Science 21:1014–1020 — wielkość efektu w grze to model", pewnosc: "model" },
  // 29 — szatnia
  { kod: "kasa-druzyny", punkt: 29, tresc: "Kasa drużyny: kary wewnętrzne (spóźnienia, telefon na odprawie) idą na wspólne cele — kolacja wigilijna, wyjazd na koniec sezonu.", zrodlo: "model gry (zwyczaj szatni)", pewnosc: "model" },
  // 30 — po 35
  { kod: "oldboje", punkt: 30, tresc: "Po 35. roku życia można grać w drużynach oldbojów, w futsal i piłkę plażową oraz prowadzić grupy dzieci (z licencją trenerską — najpierw Grassroots C).", zrodlo: "model gry + uchwała o licencjach trenerskich (prowadzenie grup młodzieżowych wymaga licencji) — engine/koniecKariery", pewnosc: "model" },
];

/** Data Wielkanocy (algorytm Meeusa/Jonesa/Butchera) — do świąt ruchomych. */
export function wielkanoc(rok: number): Date {
  const a = rok % 19, b = Math.floor(rok / 100), c = rok % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mies = Math.floor((h + l - 7 * m + 114) / 31), dzien = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(rok, mies - 1, dzien);
}
/** Wszystkie dni ustawowo wolne w roku (z ruchomymi). */
export function swietaRoku(rok: number): { kod: string; data: Date; nazwa: string }[] {
  const w = wielkanoc(rok); const plus = (n: number) => new Date(w.getFullYear(), w.getMonth(), w.getDate() + n);
  return [
    ...SWIETA_STALE.map((x) => ({ kod: x.kod, data: new Date(rok, x.m - 1, x.d), nazwa: x.nazwa })),
    { kod: "wielkanoc", data: w, nazwa: "Wielkanoc" }, { kod: "poniedzialekWielkanocny", data: plus(1), nazwa: "Poniedziałek Wielkanocny" },
    { kod: "zieloneSwiatki", data: plus(49), nazwa: "Zielone Świątki" }, { kod: "bozeCialo", data: plus(60), nazwa: "Boże Ciało" },
  ].sort((a, b) => a.data.getTime() - b.data.getTime());
}
