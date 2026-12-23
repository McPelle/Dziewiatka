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
    luki: [
      "Transfery zimowe 2026/27 lig zawodowych: okno PZPN 1–25 lutego 2027 (uchwała Zarządu PZPN VIII/124 — generatorRynku/okna) jeszcze się nie otworzyło; oficjalne potwierdzenia transferów nie istnieją.",
      "Skład lig 2027/28 (awanse i spadki): rozstrzygnie się po ostatnich kolejkach i barażach 2026/27 (maj–czerwiec 2027).",
      "Nazwy lig i sponsorzy tytularni 2027/28: brak komunikatów Ekstraklasy S.A. i PZPN na sezon 2027/28.",
      "Przepisy gry 2027/28: IFAB ogłasza zmiany Laws of the Game po dorocznym zgromadzeniu (AGM, zwykle marzec); edycja 2027/28 nieopublikowana.",
      "Regulaminy UEFA 2027/28 (LM, LE, LK): nieopublikowane; Regulamin Ligi Konferencji 2026/27 — strony documents.uefa.com niedostępne (404) przy sprawdzaniu 22.12.2026.",
      "Uchwały PZPN na 2027/28 (młodzieżowiec, limity, licencje): brak — obowiązuje stan 2026/27 w grze.",
    ],
  },
];
