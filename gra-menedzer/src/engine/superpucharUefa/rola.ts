// Superpuchar UEFA — liść bez zależności (tylko typy): rola klubu w edycji sezonu. Importowany przez generatorNaszywek
// (rozpoznanie rozgrywek meczu), oprawę TV i stadion — bez wciągania silnika świata (brak cykli importów).
import type { StanGry } from "../types";

/** Klucz klubu gry w generatorze UEFA (polski „pl:<id>”, gość — jego klucz europejski). */
export function kluczUefaKlubu(s: Pick<StanGry, "kluby">, klubId: string): string {
  const k = s.kluby[klubId] as { uefaKlucz?: string } | undefined;
  return k?.uefaKlucz ?? `pl:${klubId}`;
}
/** Rola klubu w Superpucharze UEFA tego sezonu: „LM” (obrońca LM), „LE” (obrońca LE) albo null. Czyta tylko stan. */
export function rolaWSuperpucharzeUefa(s: Pick<StanGry, "kluby">, klubId: string): "LM" | "LE" | null {
  const sp = (s as Partial<Pick<StanGry, "superpucharUefa">>).superpucharUefa; if (!sp) return null;
  const k = kluczUefaKlubu(s, klubId); return k === sp.lm ? "LM" : k === sp.le ? "LE" : null;
}
