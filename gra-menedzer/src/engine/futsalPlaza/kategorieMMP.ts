// 2.1.22 (a) — wspólne podstawy młodzieży i akademii futsalu (bez zależności zwrotnych): kategorie MMP i wiek (art. 6 regulaminu MMP
// w futsalu, uchwała Zarządu PZPN nr II/28 z 11.08.2025), zasady turnieju, nazwa sekcji juniorów i drużyna akademii (akademia.ts —
// źródła tam), ocena halowa/plażowa z umiejętności. Wydzielone z mlodziez.ts, akademia.ts i dzien.ts, żeby przerwać cykl importów
// akademia ↔ mlodziez ↔ dzien; tamte moduły dalej je re-eksportują. Kod bez zmian (czysta refaktoryzacja, bez losowania).
import type { StanGry, Zawodnik } from "../types";
import { dataB } from "../smaczkiB/stan";
import { um } from "../umiejetnosci";
import { sekcjaFutsalu } from "./zgoda";
import type { Dyscyplina } from "./typy";

export type KatMMP = "U-19" | "U-17" | "U-15" | "U-13";
export const KATEGORIE_MMP: KatMMP[] = ["U-19", "U-17", "U-15", "U-13"];
/** Art. 6: wiek ukończony w roku kalendarzowym startu sezonu (najstarszy — najmłodszy). */
export const WIEK_MMP: Record<KatMMP, { max: number; min: number }> = { "U-19": { max: 18, min: 16 }, "U-17": { max: 16, min: 14 }, "U-15": { max: 14, min: 12 }, "U-13": { max: 12, min: 11 } };
/** Regulamin MMP: 16 drużyn w finale (4 grupy po 4), 2 z grupy do ćwierćfinałów, kadra 14, czas gry w minutach. */
export const MMP_ZASADY = { finalDruzyn: 16, grup: 4, zGrupy: 2, kadra: 14, minuty: { eliminacje: 20, finalGrupy: 20, finalPuchar: 24, u13: 20 }, pary: { cf: [["A", 1, "B", 2], ["B", 1, "A", 2], ["C", 1, "D", 2], ["D", 1, "C", 2]] } };

/** Kategoria osoby (art. 6): wiek ukończony w roku startu sezonu. */
export function kategoriaOsoby(s: StanGry, z: Zawodnik, R: number): KatMMP | undefined {
  const ur = z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : dataB(s).getFullYear() - z.wiek;
  const w = R - ur; return (["U-13", "U-15", "U-17", "U-19"] as KatMMP[]).find((k) => w <= WIEK_MMP[k].max && w >= WIEK_MMP[k].min);
}

export const nazwaSekcjiJuniorow = (nazwaKlubu: string, kat: KatMMP) => `${nazwaKlubu} Futsal ${kat}`;
/** Drużyna MMP osoby-juniora klubu z sekcją futsalu (bez gry futsalu w innej drużynie). */
export function druzynaAkademii(s: StanGry, z: Zawodnik, kat: KatMMP): string | undefined {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k || !sekcjaFutsalu(s, z.klubId)) return undefined;
  return nazwaSekcjiJuniorow(k.nazwa, kat);
}

/** Ocena „halowa/plażowa” z umiejętności (0–100) — podstawa ofert. */
export function ocenaDyscypliny(z: Zawodnik, d: Dyscyplina): number {
  const k = d === "futsal" ? (["tech", "dryb", "przyj", "dec", "zwin"] as const) : (["rown", "skocz", "sila", "tech", "wyk"] as const);
  return Math.round(k.reduce((a, x) => a + um(z, x), 0) / k.length);
}
