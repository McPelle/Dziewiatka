// Styl gwizdka z DNA sędziego i stylu sędziowania (generatorSedziow → stylZDna): wysokość gwizdka (konkretny
// gwizdek i sposób trzymania w ustach — z DNA), długość i siła dmuchnięcia (surowość, komunikacja), ostry atak
// (pewność siebie = odporność na presję), krótkie „pyknięcie” przy drobnych przewinieniach u sędziów puszczających grę.
import { Los, zakres } from "../dsp";
import type { StylGwizdka } from "./typy";

/** Cechy stylu sędziego 0–1 (podzbiór StylSedziego z generatorSedziow). */
export interface CechySedziego { surowosc?: number; przepuszczanie?: number; odpornosc?: number; komunikacja?: number; kondycja?: number }

export function stylGwizdka(kluczDna: string | number, c: CechySedziego = {}): StylGwizdka {
  const r = new Los(`gwizdek-sedziego:${kluczDna}`);
  const sur = c.surowosc ?? 0.5, prz = c.przepuszczanie ?? 0.5, odp = c.odpornosc ?? 0.5, kom = c.komunikacja ?? 0.5;
  return {
    f: r.od(2650, 3300),
    dl: zakres(0.78 + 0.5 * sur + 0.15 * kom + r.z() * 0.06, 0.65, 1.45),
    sila: zakres(0.78 + 0.25 * kom + 0.12 * odp + (c.kondycja ?? 0.5) * 0.05, 0.7, 1.15),
    atak: zakres(0.6 + 0.6 * odp + r.z() * 0.1, 0.4, 1.3),
    drobne: zakres(0.55 + 0.45 * prz - 0.25 * sur, 0.3, 1),
  };
}

/** Opis do testera/raportu. */
export const opisGwizdka = (g: StylGwizdka) => `${Math.round(g.f)} Hz, dmuchnięcia ×${g.dl.toFixed(2)}, siła ×${g.sila.toFixed(2)}${g.drobne < 0.6 ? ", drobne faule krótkim „pyk”" : ""}${g.atak > 1 ? ", ostry atak" : ""}`;
