// P95 (2.1.20): przełożenia meczów klubu gracza w jednym miejscu — powód, organ, decyzja, zaległości (termin rezerwowy).
// Decyzje zapadają tam, gdzie dotąd (bez nowych reguł): aura — sezon.ts (decyzja sędziego / organu na podstawie stanu boiska
// i pogody z generatora pogody); powołania do kadry — generatorSwiataReprezentacji/powolania: wniosekOPrzelozenie (art. 18
// regulaminów 1., 2. i 3. Ligi PZPN 2026/27: powołanie na mecz w terminie FIFA — podstawa wniosku, decyduje organ prowadzący);
// puchary UEFA — kalendarz.ts: przelozenieZPowoduPucharow (mecz ligowy przesunięty o dzień). Tu: zapis i odczyt.
// Luka: przełożenia z powodu epidemii — bez aktualnego źródła w regulaminach 2026/27 (nie robione).
import type { StanGry } from "./types";

export type PowodPrzelozenia = "aura" | "kadra" | "uefa";
export const MAKS_PRZELOZEN = 30;
export function zapiszPrzelozenie(s: StanGry, w: { powod: PowodPrzelozenia; organ: string; opis: string; zgoda: boolean }) {
  const l = (s.przelozenia ??= []);
  l.push({ sezon: s.sezon, kolejka: s.kolejka, ...w });
  if (l.length > MAKS_PRZELOZEN) l.splice(0, l.length - MAKS_PRZELOZEN);
}

const DZIEN = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
/** Widok sezonu: przełożenia i wnioski (z decyzją), przesunięcia przez puchary UEFA, zaległe mecze. */
export function przelozeniaSezonu(s: StanGry): { wpisy: { kolejka: number; powod: PowodPrzelozenia; organ: string; opis: string; zgoda: boolean }[]; zalegle: number } {
  const wpisy = (s.przelozenia ?? []).filter((x) => x.sezon === s.sezon).map(({ kolejka, powod, organ, opis, zgoda }) => ({ kolejka, powod, organ, opis, zgoda }));
  const u = (s as { uefa?: { przelozenia?: Record<string, number> } }).uefa?.przelozenia ?? {};
  for (const [k, d] of Object.entries(u)) { const [sz, kol] = k.split(":").map(Number); if (sz === s.sezon && !wpisy.some((w) => w.powod === "uefa" && w.kolejka === kol)) wpisy.push({ kolejka: kol, powod: "uefa", organ: "organ prowadzący rozgrywki", opis: `mecz ligowy w ${DZIEN[d] ?? "inny dzień"} (puchary europejskie)`, zgoda: true }); }
  return { wpisy: wpisy.sort((a, b) => a.kolejka - b.kolejka), zalegle: (s as { zaleglosc?: number }).zaleglosc ?? 0 };
}
