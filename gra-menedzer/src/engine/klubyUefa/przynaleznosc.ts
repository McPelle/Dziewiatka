// Do kogo naprawdę należy zawodnik klubu UEFA: wypożyczonego sprzedaje klub macierzysty, a zapisany w dwóch kadrach gra w jednej (dane: data/kluby-europejskie/przynaleznosc.ts, generowane ze źródeł).
import { KLUBY_BAZA } from "../../data/kluby-europejskie/baza";
import { NAZWY_W_KARIERACH, WYPOZYCZENI, W_INNEJ_KADRZE } from "../../data/kluby-europejskie/przynaleznosc";
import type { WierszKadryEuro } from "../../data/kluby-europejskie/typyRealne";

export const kluczOsobyUefa = (klubId: string, nazwisko: string, dataUr?: string) => `${klubId}|${nazwisko}|${dataUr ?? ""}`;
/** wszystkie nazwy klubu (z gry, oryginalna i te z karier zawodników) — do rozpoznania jego wpisu w karierze */
export function nazwyKlubuUefa(klubId: string): string[] { const b = KLUBY_BAZA.find((k) => k[0] === klubId); return [...(b ? [b[1], b[2]] : []), ...(NAZWY_W_KARIERACH[klubId] ?? [])]; }
/** gra w tym klubie na wypożyczeniu: nazwa klubu macierzystego („” — źródło jej nie podaje) */
export const wypozyczonyZUefa = (klubId: string, o: { nazwisko: string; dataUr?: string }): string | undefined => WYPOZYCZENI[kluczOsobyUefa(klubId, o.nazwisko, o.dataUr)]?.[0];
/** zapisany także w innej kadrze i tam teraz gra — w kadrze tego klubu go nie pokazujemy */
export const wInnejKadrzeUefa = (klubId: string, o: { nazwisko: string; dataUr?: string }): string | undefined => W_INNEJ_KADRZE[kluczOsobyUefa(klubId, o.nazwisko, o.dataUr)];
/** Czy klub może sprzedać zawodnika: nie, gdy go tylko wypożyczył albo gdy zawodnik już od niego odszedł. Zwraca id klubu, w którym jest na wypożyczeniu, gdy sprzedaje macierzysty. */
export function sprzedawcaUefa(klubId: string, o: { nazwisko: string; dataUr?: string }): { wolno: boolean; wypDo?: string } {
  if (WYPOZYCZENI[kluczOsobyUefa(klubId, o.nazwisko, o.dataUr)]) return { wolno: false };
  const inny = wInnejKadrzeUefa(klubId, o); if (!inny) return { wolno: true };
  return WYPOZYCZENI[kluczOsobyUefa(inny, o.nazwisko, o.dataUr)]?.[1] === klubId ? { wolno: true, wypDo: inny } : { wolno: false };
}
/** Klub, od którego liczy się twarz (DNA): wypożyczony z klubu, który jest w danych, wygląda tak samo w obu. */
export function klubTwarzyUefa(klubId: string, o: { nazwisko: string; dataUr?: string }): string { const m = WYPOZYCZENI[kluczOsobyUefa(klubId, o.nazwisko, o.dataUr)]?.[1]; return m && wInnejKadrzeUefa(m, o) === klubId ? m : klubId; }
/** Kadra klubu bez osób, które grają już w innym klubie, i bez wiersza zapisanego dwa razy (dane źródłowe zostają bez zmian). */
export function kadraBezPowtorzen(id: string, l: WierszKadryEuro[]): WierszKadryEuro[] { const byl = new Set<string>(); return l.filter((z) => { if (wInnejKadrzeUefa(id, { nazwisko: z[1], dataUr: z[2] })) return false; const q = `${z[0]}|${z[1]}|${z[2]}`; if (z[2] && byl.has(q)) return false; byl.add(q); return true; }); }
export const kadryBezPowtorzen = (k: Record<string, WierszKadryEuro[]>): Record<string, WierszKadryEuro[]> => Object.fromEntries(Object.entries(k).map(([id, l]) => [id, kadraBezPowtorzen(id, l)]));
