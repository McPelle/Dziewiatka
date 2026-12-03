// Ryczałty sędziowskie (koszt obsady meczu) — ŹRÓDŁA (zrodla.ts):
// • Konwencja Sędziowska PZPN (PZPN IV/2025), zał. nr 6 — szczebel centralny (kwoty brutto, zł za mecz);
// • zał. nr 5 — stawki bazowe dla ZPN (IV liga i niżej; ZPN może je zmienić o ±10%, waloryzacja co 2 lata);
// • Wielkopolski ZPN 2026/27 — „Ekwiwalent za mecze mistrzowskie” (kwoty brutto) — stawki konkretnego ZPN.
// Kto płaci: rozgrywki centralne — organizator (PZPN / Ekstraklasa) z opłat klubów; ZPN — gospodarz meczu (wg regulaminów ZPN;
// w grze: gospodarz, MODEL — część ZPN rozlicza ryczałty centralnie z kaucji klubów).
import type { Szczebel } from "../obsadaSedziowska";
import type { RundaPP } from "./zasady";

export interface Ryczalt { glowny: number; asystent: number; techniczny?: number; var?: number; avar?: number; obserwator?: number; delegat?: number; zrodlo: string }

const ZAL6 = "Konwencja Sędziowska PZPN, zał. 6";
const CENTRALNE: Partial<Record<Szczebel, Ryczalt>> = {
  ekstraklasa: { glowny: 4200, asystent: 2200, techniczny: 700, var: 2400, avar: 1900, obserwator: 1250, delegat: 1250, zrodlo: ZAL6 },
  "1liga": { glowny: 2300, asystent: 1200, techniczny: 550, var: 1250, avar: 1100, obserwator: 900, zrodlo: ZAL6 },
  "2liga": { glowny: 1500, asystent: 900, techniczny: 350, obserwator: 800, zrodlo: ZAL6 },
  "3liga": { glowny: 700, asystent: 500, obserwator: 450, zrodlo: ZAL6 },
};
const PP: Record<RundaPP, Ryczalt> = {
  wstepna: { glowny: 600, asystent: 400, obserwator: 400, zrodlo: ZAL6 },
  "1/32": { glowny: 1500, asystent: 900, techniczny: 250, var: 1100, avar: 900, obserwator: 550, zrodlo: ZAL6 },
  "1/16": { glowny: 1800, asystent: 1100, techniczny: 550, var: 1200, avar: 1050, obserwator: 800, zrodlo: ZAL6 },
  "1/8": { glowny: 1800, asystent: 1100, techniczny: 550, var: 1200, avar: 1050, obserwator: 800, zrodlo: ZAL6 },
  "1/4": { glowny: 1800, asystent: 1100, techniczny: 550, var: 2400, avar: 1900, obserwator: 800, zrodlo: ZAL6 },
  "1/2": { glowny: 4200, asystent: 2200, techniczny: 700, var: 2400, avar: 1900, obserwator: 1250, zrodlo: ZAL6 },
  final: { glowny: 4200, asystent: 2200, techniczny: 700, var: 2400, avar: 1900, obserwator: 1250, zrodlo: ZAL6 },
  superpuchar: { glowny: 4200, asystent: 2200, techniczny: 700, var: 2400, avar: 1900, obserwator: 1250, zrodlo: ZAL6 },
};
const ZAL5: Partial<Record<Szczebel, Ryczalt>> = {
  "4liga": { glowny: 360, asystent: 255, zrodlo: "Konwencja Sędziowska PZPN, zał. 5 (stawka bazowa)" },
  "5liga": { glowny: 295, asystent: 225, zrodlo: "zał. 5 (V liga — stawka okręgówki, model)" },
  okregowa: { glowny: 295, asystent: 225, zrodlo: "Konwencja Sędziowska PZPN, zał. 5" },
  A: { glowny: 230, asystent: 165, zrodlo: "Konwencja Sędziowska PZPN, zał. 5" },
  B: { glowny: 205, asystent: 140, zrodlo: "Konwencja Sędziowska PZPN, zał. 5" },
  C: { glowny: 205, asystent: 140, zrodlo: "Konwencja Sędziowska PZPN, zał. 5" },
};
/** Stawki konkretnych ZPN 2026/27 (publiczne). */
const ZPN_2026: Record<string, Partial<Record<Szczebel, Ryczalt>>> = {
  WLKP: {
    "4liga": { glowny: 380, asystent: 270, obserwator: 320, zrodlo: "Wielkopolski ZPN — ekwiwalent 2026/27" },
    "5liga": { glowny: 310, asystent: 240, obserwator: 270, zrodlo: "Wielkopolski ZPN — ekwiwalent 2026/27" },
    okregowa: { glowny: 300, asystent: 230, obserwator: 260, zrodlo: "Wielkopolski ZPN — ekwiwalent 2026/27" },
    A: { glowny: 240, asystent: 170, obserwator: 210, zrodlo: "Wielkopolski ZPN — ekwiwalent 2026/27" },
    B: { glowny: 220, asystent: 150, obserwator: 190, zrodlo: "Wielkopolski ZPN — ekwiwalent 2026/27" },
    C: { glowny: 210, asystent: 140, zrodlo: "Wielkopolski ZPN — ekwiwalent 2026/27 (klasa C/oldboje)" },
  },
};

export function ryczaltMeczu(sz: Szczebel, o: { zpn?: string; puchar?: "polski" | "woj"; runda?: RundaPP } = {}): Ryczalt {
  if (o.puchar === "polski") return PP[o.runda ?? "1/32"];
  return CENTRALNE[sz] ?? (o.zpn ? ZPN_2026[o.zpn]?.[sz] : undefined) ?? ZAL5[sz] ?? ZAL5.B!;
}

/** Koszt obsady (zł): główny + asystenci związkowi + techniczny/VAR/AVAR wg składu + obserwator. */
export function kosztObsady(r: Ryczalt, sklad: { asystenciZwiazkowi: number; techniczny: boolean; var: boolean; avar: boolean; obserwator: boolean }): number {
  return r.glowny + r.asystent * sklad.asystenciZwiazkowi + (sklad.techniczny ? r.techniczny ?? 0 : 0) + (sklad.var ? r.var ?? 0 : 0) + (sklad.avar ? r.avar ?? 0 : 0) + (sklad.obserwator ? r.obserwator ?? 0 : 0);
}
/** Kto płaci (opis). */
export const ktoPlaci = (sz: Szczebel, puchar?: "polski" | "woj") =>
  puchar === "polski" || CENTRALNE[sz] ? "organizator rozgrywek (PZPN / Ekstraklasa)" : "gospodarz meczu (wg regulaminu ZPN — model)";
