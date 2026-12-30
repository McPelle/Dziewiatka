// GOSPODARZE TURNIEJÓW REGIONALNYCH (COSAFA, CECAFA, WAFU, Puchar Zatoki, SAFF, EAFF E-1) — GP1. Nie mają cyklu decyzji FIFA ani
// konfederacji, więc gospodarza wskazuje rotacja członków związku: kolejność z ziarna kariery, bez powtórki, dopóki nie zagrają
// wszyscy, bez krajów, które dziś nie mogą gościć meczów (BEZ_GOSPODARZA). Edycja już zapisana w świecie gry zachowuje swojego.
// Mistrzostwa ASEAN (u siebie i na wyjeździe) i Finalissima (jeden mecz na terenie neutralnym) gospodarza nie mają — jak naprawdę.
import { ziarno } from "../generatorReprezentacji/rozgrywki";
import { rng } from "../generatorWydarzen/los";
import { kodKraju } from "../generatorSwiataReprezentacji/kraje";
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

/** Rozgrywki hali i plaży w świecie gry (engine/futsalPlaza/reprezentacje.ts): gospodarz z zapisanej edycji to ostatnia drużyna listy. */
const EDYCJA_FP: Record<string, string> = { "uefa:euroF": "euroFutsal", "uefa:elEuroF": "euroFutsal", "uefa:u19F": "euroU19Futsal", "uefa:elU19F": "euroU19Futsal", "uefa:euroFK": "euroKFutsal", "uefa:elEuroFK": "euroKFutsal", "fifa:msP": "msPlaza", "fifa:elMsP": "msPlaza" };
export interface CyklG { co: number; od: number; pula: string[]; znane?: Record<number, string[]>; kandydaci?: Record<number, string[]> }
/** Czy rozgrywka z cyklem własnym ma edycję w danym roku. */
export const rokCyklu = (c: CyklG, rok: number) => rok >= c.od && (rok - c.od) % c.co === 0;
/** Gospodarz edycji rozgrywek z katalogu dodatkowego (kobiety, młodzież, futsal, plaża): zapis gry → ogłoszony → jeden z kandydatów →
 *  losowa rotacja puli: w każdej turze inna kolejność, nikt nie wraca, dopóki nie zagrają wszyscy. Bez granicy lat. */
export function gospodarzCyklu(s: Partial<StanGry> | undefined, klucz: string, c: CyklG, rok: number): string[] {
  if (!rokCyklu(c, rok)) return [];
  const fp = EDYCJA_FP[klucz], zap = fp ? (s as { futsalPlaza?: { swiat?: Record<string, { druzyny?: { kraj?: string }[] }> } } | undefined)?.futsalPlaza?.swiat?.[`${fp}|${rok}`]?.druzyny?.slice(-1)[0]?.kraj : undefined;
  const kz = zap ? kodKraju(zap) : undefined; if (kz) return [kz];
  if (c.znane?.[rok]) return c.znane[rok];
  const z = `gosp-cykl|${s?.kluby ? ziarno(s as StanGry) : "swiat"}|${klucz.replace(/:el/, ":")}`;
  if (c.kandydaci?.[rok]) return [rng(`${z}|${rok}`).wybierz(c.kandydaci[rok])];
  const pula = c.pula.filter((k) => !BEZ_GOSPODARZA.has(k)), nr = (rok - c.od) / c.co, tura = Math.floor(nr / pula.length);
  const lista = (t: number) => rng(`${z}|tura${t}`).tasuj([...pula]);
  const L = lista(tura); if (tura > 0 && pula.length > 1 && lista(tura - 1)[pula.length - 1] === L[0]) L.push(L.shift()!);
  const i = nr % pula.length, zn = [c.znane?.[rok - c.co]?.[0], c.znane?.[rok + c.co]?.[0]];
  // świeżo po ogłoszonych gospodarzach: nie ten sam kraj dwa razy z rzędu
  return [zn.includes(L[i]) && pula.length > 2 ? pula.find((k) => !zn.includes(k) && k !== L[i + 1] && k !== L[i - 1]) ?? L[i] : L[i]];
}
