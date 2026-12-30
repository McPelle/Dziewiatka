// Producent piłki → NASZA marka sportowa (decyzja gracza 1.11.2): na piłkach nie ma prawdziwych producentów. Każdy prawdziwy
// producent ma STAŁE przypisanie do jednej marki z rejestru gry (generatorKorkow/marki — te same marki co na strojach i korkach,
// wymyślone, z własnym znakiem z generatora logo). Tabela tylko w kodzie — w UI pokazujemy wyłącznie naszą markę i nasz model.
//
//   adidas → Strefa · Select → Fjerda · Kipsta (Decathlon) → Orkan · Molten → Hayate · Puma → Vigor · Kelme → Remate
//   Nike → Aero · Erima → Haldner · KEEZA → Murawa · Jako → Kadar · Macron → Calvetta · JOMA → Mirello · REDBOX → Ligowiec
//
// Piłka gospodarza (rozgrywki bez oficjalnej piłki): marka producenta strojów klubu-gospodarza (umowa „producent”), a gdy jej
// nie ma w rejestrze sprzętu — stała marka średniej/budżetowej półki z nazwy gospodarza.
import { MARKA, MARKI, type Marka } from "../generatorKorkow/marki";

/** Klucz prawdziwego producenta (tylko kod) → id naszej marki. */
export const PRODUCENT_NA_MARKE: Readonly<Record<string, string>> = Object.freeze({
  adidas: "strefa", select: "fjerda", kipsta: "orkan", molten: "hayate", puma: "vigor", kelme: "remate",
  nike: "aero", erima: "haldner", keeza: "murawa", jako: "kadar", macron: "calvetta", joma: "mirello", redbox: "ligowiec",
});
export type ProducentPilki = keyof typeof PRODUCENT_NA_MARKE | "gospodarz" | "neutralna";

const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const idMarki = (n: string) => n.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
const KLUBOWE = MARKI.filter((m) => m.segment === "sredni" || m.segment === "budzet");

/** Nasza marka piłki. `gospodarz` — nazwa producenta strojów gospodarza (z umów klubu) albo nazwa gospodarza (ziarno). */
export function markaPilki(p: ProducentPilki, gospodarz?: { producent?: string; nazwa?: string }): Marka {
  if (p !== "gospodarz" && p !== "neutralna") return MARKA[PRODUCENT_NA_MARKE[p]];
  if (p === "neutralna") return MARKA.oskarp; // piłka organizatora bez zbadanej marki: jedna stała, skromna marka klubowa
  const wl = gospodarz?.producent ? MARKA[idMarki(gospodarz.producent)] : undefined;
  return wl ?? KLUBOWE[fnv(`pilka:${gospodarz?.nazwa ?? "?"}`) % KLUBOWE.length];
}
