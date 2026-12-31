// 2.2.0 UBIÓR: termo i lajkry w hali i na plaży — ta sama zasada co 11 × 11: termo w kolorze koszulki, lajkry i spodnie bramkarza w kolorze
// spodenek, cała drużyna jednakowo. FIFA Futsal Laws of the Game 2025-26 i Beach Soccer Laws of the Game 2024/25, Law 4 „Colours”
// (undershirts — kolor rękawa koszulki; undershorts/tights — kolor spodenek; jeden kolor w drużynie). Prawdziwe komplety meczów lig; 8° — chłodny wieczór albo zimna hala, żeby termo zakładało wielu zawodników.
import { nowaGra } from "../../src/engine/swiat";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { TEMP_HALI } from "../../src/engine/generatorUbioru/wspolne";
import { opcjeModeluUbioru, strojUbioru } from "../../src/ui/ubior3d";
import { kitLotnegoFP, strojeMeczuFP } from "../../src/ui/futsalPlaza/strojeFP";

export function sprawdzBielizneFP(ok: (w: boolean, opis: string) => void): string {
  const s = nowaGra("Bielizna FP"); let termo = 0, lajkry = 0, kompl = 0;
  for (const [kod, plaza] of [["fEkstra", false], ["fI", false], ["pEkstra", true], ["pI", true]] as const) {
    const L = ligaFP(s, kod, s.sezon, undefined); if (!L?.druzyny?.length) continue;
    L.druzyny.forEach((a, i) => { const b = L.druzyny[(i + 1) % L.druzyny.length], st = strojeMeczuFP([a.nazwa, b.nazwa], L.nazwa, L.poziom, L.dysc); if (!st) return;
      for (const d of [st.dom, st.gosc]) for (const [rola, k] of [["pole", d.pole], ["bramkarz", d.br], ...(plaza ? [] : [["pole", kitLotnegoFP(d)] as const])] as const) { kompl++;
        const u0 = strojUbioru(k);
        for (const temp of plaza ? [8, 18, 26, 32] : [8, TEMP_HALI]) for (let o = 0; o < 24; o++) {
          const m = opcjeModeluUbioru(ubiorZawodnika({ id: `${kod}${i}-${o}`, dna: i * 7919 + o * 104729 + 17 }, { temp, hala: !plaza, organizator: "PZPN" }, u0, rola)), gdzie = `${kod} ${a.nazwa} ${rola} ${temp}°`;
          if (m.termo) { termo++; ok(m.termo === k.baza, `${gdzie}: termo ${m.termo} ≠ koszulka ${k.baza}`); }
          if (m.lajkry) { lajkry++; ok(m.lajkry === (k.spodenki ?? k.dodatek), `${gdzie}: lajkry ${m.lajkry} ≠ spodenki ${k.spodenki}`); }
        } } });
  }
  ok(termo > 100 && lajkry > 1000, `bielizna FP: za mało przypadków (termo ${termo}, lajkry ${lajkry})`);
  return `TERMO I LAJKRY hala/plaża: ${kompl} kompletów, termo ${termo}, lajkry ${lajkry}`;
}
