// Spadek formy sportowej z wiekiem (2.0.0) — JEDNA reguła dla wszystkich zawodników świata (AI, wolni, zawodnik kariery
// zawodnika; docs/ZASADA_JEDNEGO_SILNIKA.md). Wcześniej spadek był bezwzględny (po 33. r.ż. średnio ok. 3 pkt OVR na rok
// niezależnie od poziomu), więc amator z klasy B (OVR ok. 20) w 6–7 lat „spadał do zera”, a 40-latek nie mógł grać nawet
// w klasie C — sprzecznie z realiami niższych lig (40–50-latkowie grają w A–C, 38–40-latkowie bywają podporą IV ligi).
// Teraz spadek jest WZGLĘDNY (procent bieżącego OVR) i łagodnie rośnie z wiekiem. Rozkład na umiejętności robi
// umiejetnosci.rozwinDetale: szybkość i siła tracą najwięcej, technika i bramkarstwo mało, a czytanie gry, pracowitość
// i doświadczenie (mentalne) nawet rosną. Dbałość o formę (profesjonalizm, cecha „profesjonalista”) spowalnia spadek.
import { KALIBRACJA } from "./kalibracja";
import { los } from "./losuj";
import type { Zawodnik } from "./types";

/** O ile lat później zaczyna się (i rośnie) spadek u bramkarzy — szczyt BR ok. 30–33 l. (spadekWiekowy.README.md). */
export const OPOZNIENIE_BR = 3;
/** Roczny ułamek OVR tracony w wieku `wiek` (średnia; bramkarze — o OPOZNIENIE_BR lata później). */
export function udzialSpadku(wiek: number, bramkarz = false): number {
  const w = bramkarz ? wiek - OPOZNIENIE_BR : wiek;
  let u = 0;
  for (const [od, proc] of KALIBRACJA.spadekWiekowyProc) if (w >= od) u = proc / 100;
  return u;
}

/** Roczny spadek OVR (liczba ≤ 0) dla zawodnika — losowo 60–140% średniej z krzywej wieku. */
export function spadekWiekowy(z: Zawodnik): number {
  const bramkarz = z.poz === "BR";
  const u = udzialSpadku(z.wiek, bramkarz);
  if (u <= 0) return 0;
  const prof = z.cechy?.includes("profesjonalista") ? 0.6 : 1; // dba o formę — wolniej słabnie z wiekiem
  const br = bramkarz ? 0.7 : 1; // #138 bramkarze starzeją się wolniej (doświadczenie, ustawianie się)
  return -Math.max(0.1, z.umiej * u * los(0.6, 1.4) * prof * br);
}
