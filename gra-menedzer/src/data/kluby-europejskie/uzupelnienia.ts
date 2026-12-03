// UZUPEŁNIENIA KLUBÓW ZAGRANICZNYCH — miejsce dla agenta „prawdziwe kluby europejskie” (składy, trenerzy, stadiony, stroje).
// Klucz = `id` z baza.ts (np. „ESP-real-madrid”). Każdy rekord nadpisuje pola bazy; format: typy.ts (UzupelnienieKlubu).
// Każdy fakt ze źródłem (pole `zrodla`). Plik ładowany leniwie razem z bazą (index.ts → wczytajKlubyEuropejskie).
import type { UzupelnienieKlubu } from "./typy";

export const UZUPELNIENIA: UzupelnienieKlubu[] = [
  // przykład (format):
  // { id: "SCO-celtic", miasto: "Glasgow", stadion: "Celtic Park", pojemnosc: 60411, kategoriaUefa: 4, zalozony: 1887,
  //   barwy: ["#018749", "#ffffff"], przydomek: "The Bhoys", trener: { imie: "…", nazwisko: "…", kraj: "…" },
  //   kadra: [{ imie: "…", nazwisko: "…", pozycja: "BR", numer: 1, dataUr: "1990-01-01", kraj: "…", lista: "A" }],
  //   stroje: { sezon: "2026/27", domowy: { koszulka: "#018749", wzor: "pasyPoziome", kolor2: "#ffffff", spodenki: "#ffffff", getry: "#ffffff" },
  //             wyjazdowy: { koszulka: "#000000", spodenki: "#000000", getry: "#000000" } },
  //   zrodla: ["https://en.wikipedia.org/wiki/Celtic_F.C."] },
];
