// 2.3.0 UBIÓR: prawdziwe kluby hali i plaży grają w prawdziwych barwach (dawniej 22 z 26 w kolorach zgadniętych z nazwy); bez źródła tylko zapisane luki.   npx tsx scripts/ubior/tester.ts barwyFP
import { barwyKlubu, zrodloBarw } from "../../src/data/barwy";
import { KLUBY_FE_2026, KLUBY_PE_2026 } from "../../src/engine/futsalPlaza/kluby2026";
const LUKI = ["MUKS Włókniarz Pabianice", "Zgoda Chodecz BST", "13F Kostrzyn nad Odrą", "BS Currenda Sopot", "Gubernatorzy Zgierz"];
export function sprawdzBarwyFP(ok: (w: boolean, opis: string) => void): string {
  const L = [...KLUBY_FE_2026, ...KLUBY_PE_2026].map((k) => k.nazwa), bez = L.filter((n) => zrodloBarw(n) === "inne");
  for (const n of bez) ok(LUKI.includes(n), `${n}: barwy zgadnięte z nazwy`);
  for (const n of L) { const [a, b] = barwyKlubu(n); ok(/^#[0-9a-f]{6}$/i.test(a) && /^#[0-9a-f]{6}$/i.test(b) && a !== b, `${n}: złe barwy ${a} ${b}`); }
  ok(barwyKlubu("Futsal Wiara Lecha")[0] === "#18489c" && barwyKlubu("Legia Warszawa")[0] === "#14412b", "barwy pojedynczych klubów");
  return `BARWY HALI I PLAŻY: ${L.length} klubów, luki ${bez.length}`;
}
