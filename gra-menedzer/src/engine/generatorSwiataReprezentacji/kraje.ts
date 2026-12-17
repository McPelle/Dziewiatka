// Reprezentacje świata: 211 federacji FIFA (ranking FIFA mężczyzn 25.11.2026 — dane/kraje.ts, wygenerowane z publikacji FIFA)
// + członkowie konfederacji spoza FIFA (Martynika, Gwadelupa, Gujana Francuska — CONCACAF; grają w rozgrywkach CONCACAF,
// mecze nie wchodzą do rankingu FIFA). Siła w skali OVR gry — ta sama formuła co generatorReprezentacji/kraje.ts (79 + Δpkt/40),
// żeby kadra Polski i świat były w jednej skali. Odmiana: dopełniacz z danych, reszta przez generatorReprezentacji (63 kraje).
import { KRAJ as KRAJ_PL } from "../generatorReprezentacji/kraje";
import { ALIASY_KRAJOW, KRAJE_SUROWE, RANKING_DATA } from "./dane/kraje";

export type Konf = "UEFA" | "CONMEBOL" | "CONCACAF" | "CAF" | "AFC" | "OFC";
export const KONFEDERACJE: Konf[] = ["UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"];
export const NAZWA_KONF: Record<Konf, string> = {
  UEFA: "UEFA (Europa)", CONMEBOL: "CONMEBOL (Ameryka Południowa)", CONCACAF: "CONCACAF (Ameryka Północna, Środkowa i Karaiby)",
  CAF: "CAF (Afryka)", AFC: "AFC (Azja)", OFC: "OFC (Oceania)",
};

export interface KrajSwiat {
  kod: string; n: string; dop: string; konf: Konf; region: string;
  miejsce0: number; pkt0: number; // ranking FIFA 25.11.2026 (stan wyjściowy)
  hymn: string; hymnEn: string;
  fifa: boolean; // członek FIFA (mecze liczone do rankingu)
  zawieszony?: string; // wykluczenie z rozgrywek (np. Rosja — decyzja FIFA/UEFA z 28.02.2022)
}

export const KRAJE_SWIATA: KrajSwiat[] = KRAJE_SUROWE.map(([kod, n, dop, konf, region, miejsce0, pkt0, hymn, hymnEn]) => ({
  kod, n, dop, konf: konf as Konf, region, miejsce0, pkt0, hymn, hymnEn, fifa: true,
  zawieszony: kod === "RUS" ? "zawieszona przez FIFA i UEFA od 28.02.2022 — nie gra w eliminacjach ani turniejach" : undefined,
}));
// Członkowie CONCACAF spoza FIFA (Liga Narodów CONCACAF i Złoty Puchar) — en.wikipedia „2026–27 CONCACAF Nations League”.
for (const [kod, n, dop, hymn] of [["MTQ", "Martynika", "Martyniki", "La Marseillaise"], ["GLP", "Gwadelupa", "Gwadelupy", "La Marseillaise"], ["GUF", "Gujana Francuska", "Gujany Francuskiej", "La Marseillaise"],
  ["SMA", "Sint Maarten", "Sint Maarten", "O Sweet Saint Martin's Land"], ["SMN", "Saint-Martin", "Saint-Martin", "La Marseillaise"], ["BOE", "Bonaire", "Bonaire", "Tera di Solo y Suave Biento"]] as const)
  KRAJE_SWIATA.push({ kod, n, dop, konf: "CONCACAF", region: "CFU", miejsce0: 999, pkt0: 900, hymn, hymnEn: "", fifa: false });

export const PO_KODZIE: Record<string, KrajSwiat> = Object.fromEntries(KRAJE_SWIATA.map((k) => [k.kod, k]));
const PO_NAZWIE: Record<string, string> = Object.fromEntries(KRAJE_SWIATA.map((k) => [k.n, k.kod]));
export { RANKING_DATA };

/** Kod FIFA z nazwy w grze („Polska”, „DR Konga”, „Côte d'Ivoire”) albo z kodu. */
/** Nazwy i kody używane przez moduł reprezentacji zagranicznych (scripts/reprezentacje-zagraniczne/kraje_rz.py), gdy inne niż tu. */
const NAZWY_RZ: Record<string, string> = { COD: "DR Konga", TPE: "Tajwan" };
const KODY_RZ: Record<string, string> = { KVX: "KOS", SIN: "SGP", "DR Konga": "COD", Tajwan: "TPE" };
export function kodKraju(n: string | undefined): string | undefined {
  if (!n) return undefined;
  if (PO_KODZIE[n]) return n;
  return PO_NAZWIE[n] ?? ALIASY_KRAJOW[n] ?? KODY_RZ[n];
}
/** Nazwa kraju w danych reprezentacji zagranicznych (flagi, kadry, stroje — reprezentacjeZagraniczne). */
export const nazwaRz = (kod: string) => NAZWY_RZ[kod] ?? nazwaKraju(kod);
export const nazwaKraju = (kod: string) => PO_KODZIE[kod]?.n ?? HISTORYCZNE[kod] ?? kod;
export const dopKraju = (kod: string) => KRAJ_PL[nazwaKraju(kod)]?.dop ?? PO_KODZIE[kod]?.dop ?? nazwaKraju(kod);
/** Reprezentacje historyczne (archiwum finałów). */
export const HISTORYCZNE: Record<string, string> = { FRG: "RFN", URS: "ZSRR", YUG: "Jugosławia", TCH: "Czechosłowacja", GDR: "NRD" };

/** Siła seniorskiej reprezentacji w skali OVR gry z punktów rankingu (ta sama skala co generatorReprezentacji). */
export const silaZPunktow = (pkt: number) => 79 + (pkt - 1506.49) / 40;
/** Kadry młodzieżowe i olimpijska: rozrzut mniejszy niż u seniorów (jak mlodziezowaSila w generatorReprezentacji). */
const PRZES: Record<string, number> = { A: 0, U23: -8, U21: -10, U20: -12, U19: -14, U17: -17, U16: -18.5, U15: -20, K: -6 }; // U-16/U-15 jak generator PZPN (P5)
export function silaKat(pktSeniorow: number, kat: string): number {
  const a = silaZPunktow(pktSeniorow); if (kat === "A") return a;
  return 78 + (a - 78) * 0.8 + (PRZES[kat] ?? -12);
}
/** Kraje danej konfederacji (członkowie FIFA, bez zawieszonych) posortowane wg punktów. */
export function krajeKonf(konf: Konf, pkt: (kod: string) => number, tylkoFifa = true): string[] {
  return KRAJE_SWIATA.filter((k) => k.konf === konf && (!tylkoFifa || k.fifa) && !k.zawieszony).map((k) => k.kod).sort((a, b) => pkt(b) - pkt(a));
}
