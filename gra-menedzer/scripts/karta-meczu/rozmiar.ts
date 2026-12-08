// Pomiar rozmiaru zapisu przez krótki przebieg meczów tła (Wynik.zt) — pełny sezon, Ekstraklasa / III liga / klasa B.
//   npx tsx scripts/karta-meczu/rozmiar.ts
// Wypisuje: liczba lig, mecze, mecze z zapisem przebiegu, bajty `zt` (+ narzut klucza) i JSON wszystkich wyników lig.
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";

for (const [opis, poziom] of [["Ekstraklasa", 0], ["III liga", 3], ["Klasa B", 7]] as const) {
  const s = nowaGra("Test");
  const p = Math.min(poziom, s.ligi.length - 1);
  rozpocznijKariere(s, s.ligi[p].kluby[1]);
  let n = 0; while (!s.koniecSezonu && n++ < 80) zagrajKolejke(s);
  let mecze = 0, zt = 0, b = 0;
  for (const l of s.ligi) for (const k of l.wyniki) for (const w of k ?? []) { if (!w) continue; mecze++; if (w.zt) { zt++; b += w.zt.length + 8; } }
  const json = JSON.stringify(s.ligi.map((l) => l.wyniki)).length;
  const caly = JSON.stringify(s).length;
  console.log(`${opis}: ligi ${s.ligi.length}, mecze ${mecze}, z przebiegiem ${zt}, zt ${(b / 1024).toFixed(1)} KB (śr. ${(b / Math.max(1, zt)).toFixed(0)} B), wyniki lig JSON ${(json / 1024).toFixed(0)} KB, cały stan ${(caly / 1024).toFixed(0)} KB`);
}
