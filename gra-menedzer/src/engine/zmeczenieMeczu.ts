// 2.1.22 (sesja 2): JEDNO zmęczenie meczowe dla meczu symulowanego (mecz.ts: zagrajMecz) i na żywo (meczNaZywo.ts: krokMinuty).
// Dotąd: symulacja — 12–22 pkt kondycji × taktyka × styl × wytrzymałość × sztuczna murawa (1,05) × sztab (rownowaga);
// na żywo — 12–22/90 na KAŻDĄ minutę (także doliczoną) bez murawy i sztabu, a w przerwie +3 → po meczu ok. 3 pkt mniej
// zmęczenia (pomiar 2.1.22: L1 81,2 vs 78,1; L5 80,4 vs 77,6; L8 80,0 vs 76,9 przy starcie 95). Wzorem — symulacja
// (kalibrowana); na żywo ten sam spadek na 90 minut regulaminowych (IFAB, Przepis 7) z odliczeniem regeneracji w przerwie.
// Poza wspólną ścieżką (świadomie): okrzyki trenera na żywo (pressing / naprzód) i przerwy na schłodzenie w upale (+2) —
// decyzje i zdarzenia, których szybka symulacja nie ma.
import type { StanGry, Zawodnik } from "./types";
import { wplywStylu } from "./tozsamosc/rdzen";
import { mnoznikZmeczeniaSztabu } from "./rownowaga";
import { detale, IDX } from "./umiejetnosci";
import { MINUT_REGULAMINOWYCH } from "./urazyMeczu";

/** Regeneracja w przerwie meczu na żywo (meczNaZywo.ts: koniec 1. połowy, +3 dla grających). */
export const REGENERACJA_PRZERWY = 3;

/** Mnożnik zmęczenia zawodnika w meczu: intensywność (taktyka), styl gry, wytrzymałość, sztuczna murawa, sztab. */
export function mnoznikZmeczenia(s: StanGry, z: Zawodnik, klubId: string, domMurawa: string | undefined, intens: number): number {
  return intens * wplywStylu(z).zmeczenie * (1.1 - detale(z)[IDX.wytrz] / 500) * (domMurawa === "sztuczna" ? 1.05 : 1) * mnoznikZmeczeniaSztabu(s, klubId);
}

/** Spadek kondycji w jednej regulaminowej minucie meczu na żywo: suma po 90 minutach minus regeneracja w przerwie = spadek
 *  z meczu symulowanego (`los` — to samo 12–22 co w zagrajMecz). */
export const spadekNaMinute = (los: number, mn: number) => (los * mn + REGENERACJA_PRZERWY) / MINUT_REGULAMINOWYCH;
