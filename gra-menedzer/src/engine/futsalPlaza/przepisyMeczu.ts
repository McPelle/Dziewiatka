// Sesja 3 (2.1.19) — przepisy meczowe hali i plaży (lista P122–P150): czyste funkcje + teksty do zakładki „Zasady” (bez źródeł w UI —
// organ, uchwała i artykuł w README). Ten sam kod w 4 karierach.
import type { Dyscyplina } from "./typy";

export interface ZawodnikProtokolu { id: string; wiek: number; rokUr?: number; polak: boolean; ue: boolean; bramkarz?: boolean }
export interface PozycjaPrzepisu { kod: string; dysc: Dyscyplina | "obie"; tresc: string }
export const PRZEPISY_MECZU: PozycjaPrzepisu[] = [];
const dodaj = (p: PozycjaPrzepisu) => { if (!PRZEPISY_MECZU.some((x) => x.kod === p.kod)) PRZEPISY_MECZU.push(p); };

// ——— P122: protokół meczu futsalu — do 14 zawodników (5 + 9 rezerwowych), zmiany lotne bez limitu ———
// Przepisy Gry w Futsal FIFA 2025/26: Przepis 3.1 (najwyżej 5 zawodników na boisku, w tym bramkarz; mecz nie rozpoczyna się / nie jest
// wznawiany, gdy drużyna ma mniej niż 3), 3.2 (zmiany bez limitu, w rozgrywkach oficjalnych najwyżej 9 rezerwowych), 3.4 (zmiany „lotne”
// w strefie zmian, także w czasie gry, bez zgody sędziego; zmieniony zawodnik może wrócić). Regulamin Futsal Ekstraklasy art. 32.4
// (protokół 14 zawodników, pierwszych pięciu rozpoczyna mecz), art. 26.5 (dziewięciu rezerwowych).
export const PROTOKOL = { futsal: { naBoisku: 5, rezerwowiMax: 9, max: 14, min: 3 }, plaza: { naBoisku: 5, rezerwowiMax: 7, max: 12, min: 3 } };
dodaj({ kod: "P122", dysc: "futsal", tresc: "Protokół meczu futsalu: do 14 zawodników — pięciu rozpoczyna mecz, dziewięciu rezerwowych; zmiany lotne bez limitu, w strefie zmian, także w trakcie gry; zmieniony zawodnik może wrócić. Mecz nie rusza, gdy drużyna ma mniej niż trzech zawodników." });

export interface WynikProtokolu { ok: boolean; sklad: string[]; rezerwowi: string[]; bledy: string[] }
/** Sprawdzenie protokołu (liczba zawodników; kolejne przepisy dopisują swoje warunki — P124, P140). */
export function sprawdzProtokol(d: Dyscyplina, lista: ZawodnikProtokolu[]): WynikProtokolu {
  const P = PROTOKOL[d]; const bledy: string[] = [];
  if (lista.length > P.max) bledy.push(`za dużo zawodników w protokole (${lista.length} > ${P.max})`);
  if (lista.length < P.min) bledy.push(`za mało zawodników — mecz nie może się rozpocząć (${lista.length} < ${P.min})`);
  for (const w of WARUNKI_PROTOKOLU) { const b = w(d, lista); if (b) bledy.push(b); }
  return { ok: !bledy.length, sklad: lista.slice(0, P.naBoisku).map((z) => z.id), rezerwowi: lista.slice(P.naBoisku, P.max).map((z) => z.id), bledy };
}
/** Warunki dodatkowe (P124 — obcokrajowcy i młodzieżowcy). */
export const WARUNKI_PROTOKOLU: ((d: Dyscyplina, l: ZawodnikProtokolu[]) => string | undefined)[] = [];
/** Zmiany lotne: liczba zmian w meczu nie jest ograniczona (Przepis 3.2) — zmiana dozwolona zawsze, gdy zawodnik jest w protokole. */
export const zmianaDozwolona = (d: Dyscyplina, rezerwowi: string[], kto: string) => rezerwowi.includes(kto) && (d === "futsal" || d === "plaza");
