// G61 (sesja 3): PRAWDZIWE dane klubów Ekstraklasy piłki plażowej 2026 — oficjalny serwis BSWW (beachsoccer.com), odczyt 25.12.2026:
// /event/euro-winners-cup-2026/participating-teams/kp-lodz-2 — KP Łódź na Euro Winners Cup 2026 (Nazaré, 7–14.06.2026): trener „Bistula
// Jakub”, zgłoszeni zawodnicy (nazwisko, imię, numer, pozycja, kraj — jak na stronie; numer 21 strona podaje u dwóch zawodników). To kadra
// turnieju, nie pełna kadra ligowa (luka: reszta kadry). Pozostałe kluby — w EWC 2026 nie grały, kadr i trenerów brak w dostępnych źródłach.
// Jakub Bistuła jest też w składzie meczowym kadry Polski (kadryPolskiFP.ts) — przy podłączeniu to jedna osoba (unikalność globalna).
// Dane jeszcze NIE są podłączone do gry. Źródła tylko tu i w README.
export interface ZawodnikKadryPE { nazwisko: string; imie: string; nr?: number; poz?: "BR" | "OBR" | "NAP"; kraj?: string }
export interface KadraPE { druzyna: string; trener?: string; zrodlo: string; czesciowa?: true; kadra: ZawodnikKadryPE[] }
export const KADRY_PE: KadraPE[] = [
  { druzyna: "KP Łódź", trener: "Jakub Bistuła", zrodlo: "Euro Winners Cup 2026 (BSWW)", czesciowa: true, kadra: [
    { nazwisko: "Szadkowski", imie: "Wiktor", nr: 29, poz: "OBR", kraj: "Polska" },
    { nazwisko: "Niesler", imie: "Mateusz", nr: 21, poz: "OBR", kraj: "Polska" },
    { nazwisko: "Łoś", imie: "Łukasz Stanisław", nr: 13, poz: "BR", kraj: "Polska" },
    { nazwisko: "Batis El Asri", imie: "Soleiman", nr: 19, poz: "NAP", kraj: "Hiszpania" },
    { nazwisko: "Witkowski", imie: "Michał", nr: 21, poz: "NAP", kraj: "Polska" },
    { nazwisko: "Brochocki", imie: "Grzegorz", nr: 17, poz: "NAP", kraj: "Polska" },
  ] },
];
