// Tryb „jeden zapis” (Legendarny, #1159): kariery nie da się cofnąć do wcześniejszego stanu. Autozapis zapamiętuje
// (localStorage, klucz kariery) najdalszy dzień gry; wczytanie slotu, pliku albo schowka z WCZEŚNIEJSZYM dniem tej samej
// kariery jest odrzucane. Ręczny zapis nadpisuje zawsze jeden slot kariery. Bez localStorage (natywnie) — bez blokady.
import type { StanGry } from "../../engine/types";
import { jedenZapisAktywny, stanTrudnosci } from "../../engine/trudnosc/stan";

const klucz = (id: string) => `dz_jeden_${id}`;
const ls = (): Storage | null => { try { return typeof window !== "undefined" && window.localStorage ? window.localStorage : null; } catch { return null; } };

/** Po udanym autozapisie: zapamiętaj najdalszy dzień kariery. */
export function oznaczJedenZapis(s: StanGry): void {
  if (!jedenZapisAktywny(s)) return;
  const id = stanTrudnosci(s).idKariery; const l = ls(); if (!id || !l) return;
  try { const by = Number(l.getItem(klucz(id)) ?? -1); const dz = s.licznikDni ?? 0; if (dz > by) l.setItem(klucz(id), String(dz)); } catch { /* */ }
}

/** Komunikat odmowy, gdy wczytywany stan jest starszy niż najdalszy dzień kariery w trybie „jeden zapis” (albo null). */
export function odmowaJednegoZapisu(s: StanGry): string | null {
  if (!jedenZapisAktywny(s)) return null;
  const id = stanTrudnosci(s).idKariery; const l = ls(); if (!id || !l) return null;
  const by = Number(l.getItem(klucz(id)) ?? -1);
  if (by > (s.licznikDni ?? 0)) return "Ta kariera jest prowadzona na poziomie Legendarnym w trybie „jeden zapis” — nie można wrócić do wcześniejszego stanu. Kontynuuj z autozapisu.";
  return null;
}

/** Id slotu ręcznego zapisu kariery w trybie „jeden zapis” (zawsze ten sam). */
export function slotJednegoZapisu(s: StanGry): string | null {
  return jedenZapisAktywny(s) ? `jeden-${stanTrudnosci(s).idKariery ?? "kariera"}` : null;
}
