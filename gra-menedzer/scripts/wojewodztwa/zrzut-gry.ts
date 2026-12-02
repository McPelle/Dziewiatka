// Zrzut stanu danych gry dla generatora województw (npx tsx scripts/wojewodztwa/zrzut-gry.ts <plik.json>):
// nazwy klubów → województwo, istniejące klucze herbów, miejscowości ze współrzędnymi, grupy III ligi.
import { writeFileSync } from "fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { MIASTA } from "../../src/data/miasta";
import { MIASTA_WOJ } from "../../src/data/miastaWoj";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { ZALOZENIE_KLUBOW } from "../../src/data/zalozenie";
import { POJEMNOSC_KLUBOW } from "../../src/data/pojemnosci";

const kluby: Record<string, { woj: string; miasto: string; poziom: number; herb?: string }> = {};
const ligiIII: Record<string, string[]> = {};
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa) ?? "";
  sc.ligi.forEach((l, i) => {
    if (i === 3) ligiIII[l.nazwa] = l.kluby.map((k) => k.nazwa);
    for (const k of l.kluby) if (!kluby[k.nazwa] || i < kluby[k.nazwa].poziom - 1) kluby[k.nazwa] = { woj: i <= 3 ? "" : woj, miasto: k.miasto, poziom: i + 1, herb: k.herb ?? HERB_PO_NAZWIE[k.nazwa] };
  });
}
writeFileSync(process.argv[2], JSON.stringify({
  kluby, ligiIII, herbPoNazwie: HERB_PO_NAZWIE,
  miasta: Object.keys(MIASTA), miastaWoj: Object.keys(MIASTA_WOJ),
  barwy: Object.keys(BARWY_KLUBOW), zalozenie: Object.keys(ZALOZENIE_KLUBOW), pojemnosci: Object.keys(POJEMNOSC_KLUBOW),
}));
console.log("zrzut:", Object.keys(kluby).length, "klubów");
