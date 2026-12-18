// P21: „Moje szablony wyglądu” — do 5 zapisanych zestawów wartości edytora wyglądu (twarz, włosy, ciało, detale, sprzęt).
// Zapis lokalny w tym samym magazynie co ustawienia gry (localStorage, klucz dz_…), wspólny dla wszystkich kreatorów
// (kariera zawodnika, zawodnik tworzony przez menedżera, menedżer). Wczytanie idzie przez historię edytora (cofnij działa).
export interface SzablonWygladu { nazwa: string; v: Record<string, number>; kiedy: number }
export const KLUCZ_SZABLONOW = "dz_szablony_wygladu";
export const MAKS_SZABLONOW = 5;
const ls = (): Storage | undefined => { try { return typeof window !== "undefined" ? window.localStorage : undefined; } catch { return undefined; } };

export function szablonyWygladu(): SzablonWygladu[] {
  try { const t = ls()?.getItem(KLUCZ_SZABLONOW); const x = t ? JSON.parse(t) : []; return Array.isArray(x) ? x.filter((s) => s && typeof s.nazwa === "string" && s.v && typeof s.v === "object").slice(0, MAKS_SZABLONOW) : []; } catch { return []; }
}
function zapiszListe(l: SzablonWygladu[]): void { try { ls()?.setItem(KLUCZ_SZABLONOW, JSON.stringify(l.slice(0, MAKS_SZABLONOW))); } catch { /* brak miejsca — bez zapisu */ } }
/** Zapisuje bieżące wartości jako szablon (najnowszy na początku; ponad 5 — najstarszy wypada). Liczby tylko skończone. */
export function zapiszSzablon(v: Record<string, number>, nazwa?: string): SzablonWygladu[] {
  const l = szablonyWygladu(), czyste: Record<string, number> = {};
  for (const [k, x] of Object.entries(v)) if (typeof x === "number" && Number.isFinite(x) && !k.startsWith("__")) czyste[k] = x;
  const n: SzablonWygladu = { nazwa: nazwa ?? `Szablon ${new Date().toLocaleDateString("pl-PL")} ${String(l.length + 1)}`, v: czyste, kiedy: Date.now() };
  const out = [n, ...l].slice(0, MAKS_SZABLONOW); zapiszListe(out); return out;
}
export function usunSzablon(i: number): SzablonWygladu[] { const l = szablonyWygladu(); l.splice(i, 1); zapiszListe(l); return l; }
/** Wartości szablonu nałożone na bieżące (pola spoza szablonu zostają). */
export function wczytajSzablon(v: Record<string, number>, s: SzablonWygladu): Record<string, number> { return { ...v, ...s.v }; }
