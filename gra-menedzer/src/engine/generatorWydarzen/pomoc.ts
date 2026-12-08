// Drobne pomocniki szablonów: bohaterowie łańcucha (czy nadal w klubie), odmiana, nazwy rywali.
import { bierOsoby, dopOsoby, narzOsoby, imieINazwisko } from "../odmiana";
import type { Zawodnik } from "../types";
import type { Kontekst, Lancuch } from "./typy";

/** Zawodnik z danych łańcucha — tylko jeśli nadal jest w Twoim klubie. */
export function zaw(c: Kontekst, l: Lancuch, klucz = "z1"): Zawodnik | undefined {
  const id = l.dane[klucz]; if (id == null) return undefined;
  const z = c.s.zawodnicy[String(id)];
  return z && z.klubId === c.k.id && c.k.zawodnicy.includes(z.id) ? z : undefined;
}
export const pelne = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji
export const dop = (z: Zawodnik) => dopOsoby(z);
/** Biernik osoby („pyta o Kubę Zawiszę”). */
export const bier = (z: Zawodnik) => bierOsoby(z);
export const narz = (z: Zawodnik) => narzOsoby(z);
/** Ostatni mecz ligowy Twojej drużyny (do kontekstu „po porażce z …”). */
export function ostatniMecz(c: Kontekst): { rywal: string; my: number; oni: number } | null {
  const a = c.s.archiwumMeczow; const m = a?.[a.length - 1];
  return m && m.sezon === c.s.sezon ? { rywal: m.rywal, my: m.my, oni: m.oni } : null;
}
export const koniecBezBohatera = (): { tekst?: string; koniec: true } => ({ koniec: true });
