// Paczki zmian prawdziwego świata. KAŻDA zmiana ma źródło z listy `zrodla` paczki; bez źródła — tylko wpis w `luki`.
import type { PaczkaSwiata } from "./typy";

export const PACZKI_SWIATA: readonly PaczkaSwiata[] = [
  {
    numer: 1,
    dataStanu: "2026-12-22",
    sezon: 2026,
    opis: "Stan na 22.12.2026: przerwa zimowa 2026/27 — okno zimowe jeszcze zamknięte, skład lig 2027/28 nierozstrzygnięty",
    zrodla: [],
    zmiany: [],
    // luka „zmiany trenerów” sprawdzona w serwisach ekstraklasa.org i 1liga.org (23.12.2026)
    luki: [
      "Zmiany trenerów w grudniu 2026 (PKO BP Ekstraklasa, Betclic 1. Liga): stan na 23.12.2026 — bez nowych zmian względem danych gry (ostatnie: Wieczysta Kraków — J. Zieliński, Korona Kielce — R. Kolendowicz, listopad; Miedź Legnica — D. Kroczek, Arka Gdynia — T. Grzegorczyk, jesień — już w danych).",
      "Transfery zimowe 2026/27 lig zawodowych: okno PZPN 1–25 lutego 2027 jeszcze się nie otworzyło; transfery nie są jeszcze oficjalnie ogłoszone.",
      "Skład lig 2027/28 (awanse i spadki): rozstrzygnie się po ostatnich kolejkach i barażach 2026/27 (maj–czerwiec 2027).",
      "Nazwy lig i sponsorzy tytularni 2027/28: brak komunikatów Ekstraklasy S.A. i PZPN na sezon 2027/28.",
      "Przepisy gry 2027/28: IFAB ogłasza zmiany Laws of the Game po dorocznym zgromadzeniu (AGM, zwykle marzec); edycja 2027/28 nieopublikowana.",
      "Regulaminy UEFA 2027/28 (LM, LE, LK) nie są jeszcze opublikowane.",
      "Uchwały PZPN na 2027/28 (młodzieżowiec, limity, licencje): brak — obowiązuje stan 2026/27 w grze.",
    ],
  },
];
