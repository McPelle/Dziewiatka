// PLIK GENEROWANY — scripts/kibice/scal.py (nie edytować ręcznie). Źródła i daty odczytu: scripts/kibice/zrodla.json.
export interface RelacjaSieci { a: string; b: string; typ: "zgoda" | "uklad" | "kosa"; stan: "aktualna" | "byla"; od?: number; do?: number; nazwa?: string }
export const RELACJE_SIECI: RelacjaSieci[] = [];
/** Relacje z klubami spoza gry (zagraniczne) — tylko tekst informacyjny. */
export const RELACJE_ZAGRANICZNE: Record<string, { klub: string; kraj?: string; typ: "zgoda" | "uklad" | "kosa" }[]> = {};
export const DERBY_SIECI: { a: string; b: string; nazwa: string }[] = [];
/** Rezerwy → pierwsza drużyna (dziedziczenie relacji). */
export const REZERWY_SIECI: Record<string, string> = {};
/** Nazwa w danych relacji → nazwa klubu w grze ("" = klub zagraniczny, para przeniesiona do RELACJE_ZAGRANICZNE). */
export const ALIASY_SIECI: Record<string, string> = {};
