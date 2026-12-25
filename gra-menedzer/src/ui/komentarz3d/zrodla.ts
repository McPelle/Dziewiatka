// KROK 0 (plan komentatorów, zasada „nic nie zmyślamy”): kategorie zdań, które mówią o PRZEPISACH lub regulaminach, z organem
// i źródłem. Źródeł nie pokazujemy w grze — lista służy testom (tester-zdania: zdanie z twierdzeniem o przepisie w kategorii
// spoza listy = czerwony) i README modułu. Pozostałe zdania są opisowe/oceniające (bez twierdzeń o przepisach, bez liczb
// spoza silnika).
export interface ZrodloZdania { organ: string; zrodlo: string }
export const ZRODLA_ZDAN: Record<string, ZrodloZdania> = {
  dogrywka: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 7 i Procedury wyłonienia zwycięzcy (dogrywka 2 × 15 min)" },
  czerwona: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 12 (wykluczenie — zawodnik opuszcza pole gry)" },
  kartkaSztab: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 12 (osoby funkcyjne zespołu)" },
  spalony: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 11 (spalony — rzut wolny pośredni)" },
  spalonyBezLiniowych: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 11" },
  golKarny: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 14 (rzut karny z punktu 11 m)" },
  eGolKarny: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 1 (punkt karny 11 m od bramki) i Przepis 14" },
  // K8 (wyjaśnienia eksperta po zdarzeniach; tylko piłka 11-osobowa — hala i plaża mają własne przepisy)
  ePrzepisSpalony: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 11 (pozycja spalona: bliżej linii bramkowej niż piłka i przedostatni przeciwnik, na połowie przeciwnika; rzut wolny pośredni)" },
  ePrzepisMur: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 13 (odległość 9,15 m; mur z 3 lub więcej zawodników — atakujący co najmniej 1 m od muru)" },
  ePrzepisRozny: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 17 (bramka bezpośrednio z rzutu rożnego) i Przepis 11 (brak spalonego bezpośrednio z rzutu rożnego)" },
  ePrzepisAut: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 15 (bramka nie może być zdobyta bezpośrednio z wrzutu) i Przepis 11 (brak spalonego bezpośrednio z wrzutu)" },
  ePrzepisKarny: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 14 (bramkarz na linii bramkowej do chwili kopnięcia, co najmniej część stopy na linii lub nad nią)" },
  eDrugaZolta: { organ: "IFAB", zrodlo: "Przepisy Gry, Przepis 12 (druga żółta kartka w tym samym meczu — wykluczenie)" },
  kPauzaZolte: { organ: "PZPN", zrodlo: "Regulamin Dyscyplinarny PZPN (styczeń 2026), art. 58 § 1 — 4. i 8. napomnienie: 1 mecz, 12. i kolejne co 4.: 2 mecze; od IV ligi w dół wg wojewódzkiego ZPN (engine/generatorDyscypliny/przepisy: PAUZA_ZA_NAPOMNIENIA, bezPauzyZaZolte); liczba z ewidencji silnika (z.kartki)" },
  kZolteKrawedz: { organ: "PZPN", zrodlo: "Regulamin Dyscyplinarny PZPN (styczeń 2026), art. 58 § 1 — próg pauzy za napomnienia (PAUZA_ZA_NAPOMNIENIA); liczba z ewidencji silnika (z.kartki)" },
  eVar: { organ: "IFAB / PZPN", zrodlo: "Przepisy Gry — Protokół VAR (bramka jako sytuacja sprawdzana przez VAR); VAR w PKO BP Ekstraklasie — Kolegium Sędziów PZPN (w grze: tylko liga, szczebel 1)" },
  pSuperpuchar: { organ: "PZPN", zrodlo: "uchwały Zarządu PZPN V/81 (2017) i VII/92 (16.07.2026) — Superpuchar Polski: mistrz Polski z triumfatorem Pucharu Polski (gdy ten sam klub — z finalistą), przy remisie od razu rzuty karne (engine/przepisyPzpn/rejestr)" },
  cisza_uefa: { organ: "UEFA", zrodlo: "decyzja Komitetu Wykonawczego UEFA z 24.06.2021 — zniesienie zasady bramek na wyjeździe od sezonu 2021/22" },
  fFaul5: { organ: "FIFA", zrodlo: "Futsal Laws of the Game 2025/26, Przepis 13 (faule akumulowane: od 6. faulu drużyny w połowie rzut wolny bezpośredni z punktu 10 m) i Przepis 1 (punkt 10 m)" },
  fFaul6: { organ: "FIFA", zrodlo: "Futsal Laws of the Game 2025/26, Przepis 13 (od 6. faulu akumulowanego rzut wolny z punktu 10 m, bez muru; bramkarz 5 m od piłki)" },
  fFaul6Bez: { organ: "FIFA", zrodlo: "Futsal Laws of the Game 2025/26, Przepis 13 (faule akumulowane drużyny liczone w każdej połowie)" },
  plRemis: { organ: "FIFA / BSWW", zrodlo: "Beach Soccer Laws of the Game 2025/26, Przepis 10 (dogrywka nie dłuższa niż 3 min, potem rzuty karne: po 5, dalej do rozstrzygnięcia); BSWW „Laws of the game”: 3 × 12 min, bez remisów" },
  fTimeout: { organ: "FIFA", zrodlo: "Futsal Laws of the Game 2025/26, Przepis 7 (każda drużyna ma prawo do jednej 1-minutowej przerwy na żądanie w każdej połowie)" },
  fOslabienie: { organ: "FIFA", zrodlo: "Futsal Laws of the Game 2025/26, Przepis 3 (po wykluczeniu rezerwowy może wejść po 2 pełnych minutach gry albo wcześniej, gdy drużyna osłabiona straci bramkę)" },
  plOslabienie: { organ: "FIFA / BSWW", zrodlo: "Beach Soccer Laws of the Game 2024/25, Przepis 3 i 12 (wykluczony zawodnik nie wraca; drużyna może go zastąpić po 2 minutach gry)" },
  kKadraStawka: { organ: "UEFA", zrodlo: "zasady rozgrywek w grze (generatorReprezentacji/etapy: ZASADY_LN, ZASADY_EURO) zgodne z: Regulations of the UEFA Nations League 2026/27 (art. 16, awanse, baraże, spadki) i Regulations of the UEFA European Football Championship 2026–28 (art. 16, 23: zwycięzcy grup + 8 najlepszych drugich, baraże)" },
  cisza_futsal: { organ: "FIFA", zrodlo: "Futsal Laws of the Game 2025/26: Przepis 7 (czas gry zatrzymywany), Przepis 13 (faule akumulowane, drugi punkt karny 10 m), Przepisy 15–17 (4 sekundy)" },
  cisza_plaza: { organ: "FIFA / BSWW", zrodlo: "Beach Soccer Laws of the Game 2025/26, Przepis 10 (dogrywka do 3 min, potem rzuty karne: po 5, dalej do rozstrzygnięcia); BSWW „Laws of the game” (bez remisów, 3 × 12 min)" },
};
/** Twierdzenia o przepisach (słowa-klucze): zdanie z nimi musi należeć do kategorii z listy ZRODLA_ZDAN. */
export const TWIERDZENIE_O_PRZEPISIE = /z 10 metrów|dogrywka|rzuty karne|od razu rzuty karne|mistrz Polski kontra|\bVAR\b|spalon(?:ego|y)\b(?=.*\b(?:nie ma|pośredni|bliżej))|\bbezpośrednio\b|\bkartka w meczu|dwie żółte|metr od muru|\d+,\d+ metra|nie ma spalonego|bramkarz \S+ na linii|na linii bramkowej|(?:\d+|jedenastu|dziesięciu|szesnastu)\s+metr|\bsekund|od sezonu|od szóstego|nie liczą się|nie ma remisów|dogrywka trzy|trzydzieści minut|pół godziny|rzutem wolnym|opuścić boisko|jedenastu|10 m|czas gry jest/i;
