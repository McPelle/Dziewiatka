// G61 (sesja 3): PRAWDZIWE dane reprezentacji Polski w piłce plażowej (mężczyźni) — oficjalny serwis BSWW (beachsoccer.com), odczyt 25.12.2026:
// /teams/Poland — trener „Szłapa Andrzej” (zgodnie: Wikipedia pl, „Andrzej Szłapa 2024–”); /match/80076_80350_poland-vs-lithuania — skład
// meczowy 24.05.2026 (EBSL 2026, El Puerto de Santa María, mecz o 5. miejsce, Polska 3:2 Litwa). Strona podaje same nazwiska (imię tylko
// u bramkarza na stronie drużyny: Filip Mańka) i nie podaje klubów — imion i klubów NIE uzupełniamy (luka, docs/LUKI_HALA_PLAZA.md).
// Futsal: trener i powołania tylko w Wikipedii (pl, en) bez drugiego niezależnego źródła — luka, brak danych tutaj.
// Dane jeszcze NIE są podłączone do gry (kadry Polski z osób świata — kadry.ts). Źródła tylko tu i w README, nie w grze.
export interface ZawodnikKadryPolskiFP { nazwisko: string; imie?: string; nr?: number; bramkarz?: true }
export const KADRA_POLSKI_PLAZA = {
  odczyt: "2026-12-25", mecz: "2026-05-24", trener: "Andrzej Szłapa",
  sklad: [
    { nazwisko: "Mańka", imie: "Filip", nr: 12, bramkarz: true },
    { nazwisko: "Fudała", nr: 20 }, { nazwisko: "Brochocki", nr: 17 }, { nazwisko: "Bistuła", nr: 10 }, { nazwisko: "Niesler", nr: 21 },
    { nazwisko: "Błaszczyk" }, { nazwisko: "Karolak" }, { nazwisko: "Kosmal" }, { nazwisko: "Mainka" }, { nazwisko: "Kubiak" },
    { nazwisko: "Pietrasiak" }, { nazwisko: "Poźniak" },
  ] as ZawodnikKadryPolskiFP[],
} as const;
