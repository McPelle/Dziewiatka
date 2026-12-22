// P96 (2.1.21) — gospodarz meczu Pucharu Polski: jedna reguła dla KAŻDEJ pary rundy (mecz klubu gracza i mecze klubów AI).
// Regulamin Pucharu Polski 2026/27 (PZPN): pkt 4.3 — runda wstępna: gospodarzem klub wymieniony w schemacie jako pierwszy
// (pkt 4.2, np. 15. drużyna 1. Ligi u siebie z 18. drużyną 2. Ligi); pkt 5.2 a — w I rundzie zdobywca Pucharu Polski ZPN
// zawsze gospodarzem; pkt 5.2 b, 6.2–9.2 — gospodarzem drużyna z niższej klasy, przy tej samej klasie — wylosowana jako
// pierwsza; pkt 11.2 — koszyki I rundy (zdobywcy PP ZPN / pozostali), od 1/16 jeden koszyk (generatorPucharow/losowanie.ts).
// Puchary ZPN (etap I): gospodarzem drużyna niższej klasy (regulaminy ZPN — jak dotąd).
import type { StanGry } from "../types";
import { paraWstepna, zdobywcaZpnWStsPP } from "../generatorPucharow/silnik";

const klasa = (s: StanGry, id: string) => (s.kluby[id]?.pozaLiga ? 99 : s.kluby[id]?.poziom ?? 0);
/** [gospodarz, gość] dla pary (a, b) w kolejności z losowania. `glowny` — szczebel centralny (STS PP), `runda` — indeks rundy. */
export function gospodarzPucharu(s: StanGry, a: string, b: string, o: { glowny?: boolean; runda?: number } = {}): [string, string] {
  if (o.glowny && o.runda === 0) { const pw = paraWstepna(s, a); if (pw && pw.includes(b)) return pw; } // pkt 4.3
  if (o.glowny && o.runda === 1) { const za = zdobywcaZpnWStsPP(s, a), zb = zdobywcaZpnWStsPP(s, b); if (za !== zb) return za ? [a, b] : [b, a]; } // pkt 5.2 a
  return klasa(s, b) > klasa(s, a) ? [b, a] : [a, b]; // niższa klasa u siebie; ta sama — pierwsza wylosowana
}
