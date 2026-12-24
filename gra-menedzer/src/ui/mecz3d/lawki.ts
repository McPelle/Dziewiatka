// Ławki rezerwowych w meczu 3D (sesja 4: miejsca w scenie; geometria wiaty i foteli — sesja 7, lawkaRezerwowych3d.ts).
// Liczby z oficjalnych przepisów (źródła niżej i w docs/ARCHITEKTURA_MECZ3D.md, „Ławki”):
//  • UEFA Stadium Infrastructure Regulations 2025, art. 8.01: dwie ławki, każda ≥ 20 miejsc, zadaszone, ≥ 4 m od linii bocznej;
//  • PZPN, Podręcznik Licencyjny Ekstraklasa 2026/27, I.24: ≥ 20 osób, zadaszone, ≥ 4 m od linii bocznej (+7 miejsc dodatkowych);
//  • PZPN, Podręczniki Licencyjne I i II ligi 2025/26: ≥ 16 osób, ≥ 3 m; od sezonu 2026/27 ≥ 21 miejsc;
//  • III liga (uchwały licencyjne ZPN, np. Lubuski ZPN 2023/24, I.12): 13–16 osób, zadaszone, ≥ 3 m, 10–30 m między ławkami;
//  • wszystkie szczeble PZPN: ławki symetrycznie względem linii środkowej, najwyżej 30 m od siebie;
//  • IFAB, Przepis 1: strefa techniczna 1 m po obu stronach miejsc siedzących i do 1 m od linii bocznej.
// LUKA: szczeble poniżej III ligi (IV liga, klasy okręgowe/A/B) — brak publicznego podręcznika z liczbami; przyjęto dolne
// wartości III ligi (MODEL), do potwierdzenia.

export interface LawkiSzczebla {
  /** miejsc siedzących na jednej ławce */ miejsca: number;
  /** miejsca dodatkowe obok ławki (Ekstraklasa) */ dodatkowe: number;
  /** odległość przodu ławki od linii bocznej [m] */ odLinii: number;
  /** maks. odległość między ławkami [m] (środek–środek ≤ ta wartość) */ rozstawMaks: number;
  zadaszone: boolean;
  /** szerokość miejsca [m] (III liga: 50 cm na osobę; wyżej — MODEL jak fotele stadionowe) */ naOsobe: number;
  zrodlo: string;
}

/** Ławki dla szczebla rozgrywek (1 = Ekstraklasa) i sezonu (rok rozpoczęcia). */
export function lawkiSzczebla(poziom: number, sezon = 2026): LawkiSzczebla {
  if (poziom <= 1) return { miejsca: 20, dodatkowe: 7, odLinii: 4, rozstawMaks: 30, zadaszone: true, naOsobe: 0.5, zrodlo: "PZPN Podręcznik Licencyjny Ekstraklasa 2026/27 I.24; UEFA SIR 2025 art. 8.01" };
  if (poziom <= 3) return { miejsca: sezon >= 2026 ? 21 : 16, dodatkowe: 0, odLinii: 3, rozstawMaks: 30, zadaszone: true, naOsobe: 0.5, zrodlo: "PZPN Podręcznik Licencyjny I/II liga 2025/26 (od 2026/27: 21 miejsc)" };
  if (poziom === 4) return { miejsca: 16, dodatkowe: 0, odLinii: 3, rozstawMaks: 30, zadaszone: true, naOsobe: 0.5, zrodlo: "Uchwała licencyjna III ligi (Lubuski ZPN 2023/24) I.12: 13–16 osób" };
  return { miejsca: 13, dodatkowe: 0, odLinii: 3, rozstawMaks: 30, zadaszone: true, naOsobe: 0.5, zrodlo: "MODEL (luka): dolna wartość III ligi" };
}

/** Środek ławki od linii środkowej [m]: symetrycznie, z zachowaniem rozstawu ≤ rozstawMaks i 1 m strefy technicznej. */
export function srodekLawki(l: LawkiSzczebla): number {
  const dl = l.miejsca * l.naOsobe;
  return Math.min(l.rozstawMaks / 2, dl / 2 + 1 + 2.5); // 2,5 m od osi do brzegu strefy (MODEL: miejsce dla sędziego technicznego)
}
