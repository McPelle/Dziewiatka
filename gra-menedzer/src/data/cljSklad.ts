// PLIK GENEROWANY — nie edytuj. Źródło: scripts/aktualizacja-swiata/konfig/sezony/RRRR-RR.json, pole „clj” (tylko potwierdzone,
// ze źródłem oficjalnym PZPN). Przebuduj: npx tsx scripts/aktualizacja-swiata/clj.ts
// Prawdziwy skład Centralnej Ligi Juniorów (U-19, U-17) na sezon. Brak sezonu / kategorii = gra zostaje przy modelu (ligaJuniorow.ts).
export interface GrupaClj { /** nazwa grupy (gdy CLJ ma kilka grup), np. „Grupa A” */ nazwa?: string; /** nazwy klubów jak w danych gry */ kluby: string[] }
export interface SkladClj { sezon: number; zrodlo: { tytul: string; url: string; data: string }; U19?: GrupaClj[]; U17?: GrupaClj[] }
export const CLJ_SKLADY: SkladClj[] = [];
