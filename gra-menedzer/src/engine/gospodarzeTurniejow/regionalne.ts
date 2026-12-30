// GOSPODARZE TURNIEJÓW REGIONALNYCH (COSAFA, CECAFA, WAFU, Puchar Zatoki, SAFF, EAFF E-1) — GP1. Nie mają cyklu decyzji FIFA ani
// konfederacji, więc gospodarza wskazuje rotacja członków związku: kolejność z ziarna kariery, bez powtórki, dopóki nie zagrają
// wszyscy, bez krajów, które dziś nie mogą gościć meczów (BEZ_GOSPODARZA). Edycja już zapisana w świecie gry zachowuje swojego.
// Mistrzostwa ASEAN (u siebie i na wyjeździe) i Finalissima (jeden mecz na terenie neutralnym) gospodarza nie mają — jak naprawdę.
import { ziarno } from "../generatorReprezentacji/rozgrywki";
import { rng } from "../generatorWydarzen/los";
import type { StanGry } from "../types";
import { BEZ_GOSPODARZA } from "./dane/regiony";

export const CZLONKOWIE: Record<string, { id: string; kraje: string[] }> = {
  "caf:cosafa": { id: "cosafa", kraje: ["ANG", "BOT", "COM", "SWZ", "LES", "MAD", "MWI", "MRI", "MOZ", "NAM", "SEY", "RSA", "ZAM", "ZIM"] },
  "caf:cecafa": { id: "cecafa", kraje: ["BDI", "DJI", "ETH", "KEN", "RWA", "TAN", "UGA"] },
  "caf:wafu": { id: "wafu", kraje: ["CPV", "GAM", "GNB", "GUI", "LBR", "MLI", "MTN", "SEN", "SLE", "BEN", "BFA", "CIV", "GHA", "NIG", "NGA", "TOG"] },
  "afc:gulf": { id: "gulf", kraje: ["BHR", "IRQ", "KUW", "OMA", "QAT", "KSA", "UAE"] },
  "afc:saff": { id: "saff", kraje: ["BAN", "BHU", "IND", "MDV", "NEP", "PAK", "SRI"] },
  "afc:eaff": { id: "eaff", kraje: ["JPN", "KOR", "CHN"] },
};

/** Gospodarze już ogłoszeni (źródła — tylko dane, nigdy UI). */
export const ZNANE_REG: Record<string, Record<number, string[]>> = {
  "afc:gulf": { 2028: ["IRQ"] }, // AGCFF 28.09.2026: 28. Puchar Zatoki, 9–22.12.2028 (shafaq.com, timesofoman.com, kuwaittimes.com)
};

/** Gospodarz edycji turnieju regionalnego (kod FIFA w tablicy) albo pusta lista, gdy turniej nie ma gospodarza. */
export function gospodarzRegionalny(s: Partial<StanGry> | undefined, klucz: string, rok: number): string[] {
  const c = CZLONKOWIE[klucz]; if (!c) return [];
  const zap = s?.swiatReprezentacji?.edycje?.[`${c.id}${rok}`]?.gosp; if (zap?.length) return zap;
  const zn = ZNANE_REG[klucz]?.[rok]; if (zn) return zn;
  const L = rng(`gosp-reg|${s ? ziarno(s as StanGry) : "swiat"}|${klucz}`).tasuj(c.kraje.filter((k) => !BEZ_GOSPODARZA.has(k)));
  const nr = klucz === "caf:cosafa" ? rok : Math.floor(rok / 2); // COSAFA co rok, pozostałe co dwa lata
  return [L[nr % L.length]];
}
