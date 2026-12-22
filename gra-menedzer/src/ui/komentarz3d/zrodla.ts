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
  cisza_uefa: { organ: "UEFA", zrodlo: "decyzja Komitetu Wykonawczego UEFA z 24.06.2021 — zniesienie zasady bramek na wyjeździe od sezonu 2021/22" },
  cisza_futsal: { organ: "FIFA", zrodlo: "Futsal Laws of the Game: Przepis 7 (czas gry zatrzymywany), Przepis 13 (faule akumulowane, drugi punkt karny 10 m), Przepisy 15–17 (4 sekundy)" },
  cisza_plaza: { organ: "FIFA / BSWW", zrodlo: "Beach Soccer Laws of the Game, Przepis 10 (bez remisów: dogrywka 3 min, potem rzuty karne)" },
};
/** Twierdzenia o przepisach (słowa-klucze): zdanie z nimi musi należeć do kategorii z listy ZRODLA_ZDAN. */
export const TWIERDZENIE_O_PRZEPISIE = /(?:\d+|jedenastu|dziesięciu|szesnastu)\s+metr|\bsekund|od sezonu|od szóstego|nie liczą się|nie ma remisów|dogrywka trzy|trzydzieści minut|pół godziny|rzutem wolnym|opuścić boisko|jedenastu|10 m|czas gry jest/i;
