// Herby 232 klubów pucharowych 2026/27: czy droga UI (ui/herbZNazwy.ts → HerbEuro / HerbKlubuNazwa / Herb) daje ORYGINALNY herb
// z data/herbyObce.ts (typ „plik”, klucz obcy-*), a nie emblemat. Nazwy: jak w grze (baza/uzupełnienia: nazwa polska i UEFA).
//   npx tsx scripts/kluby-europejskie/herby.ts [--lista]
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { ALIASY_DANYCH, klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { UZUPELNIENIA } from "../../src/data/kluby-europejskie/uzupelnienia";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";
const ids = new Set(Object.keys(SZCZEGOLY));
const lista = [...klubyEuropejskie().filter((k) => ids.has(k.id) || ids.has({ "LVA-rfs-riga": "LVA-rfs", "FRO-hb-torshavn": "FRO-h-boltfelag", "ALB-dinamo-tirana": "ALB-dinamo-city" }[k.id] ?? "")),
  ...UZUPELNIENIA.filter((u) => u.kraj && !klubyEuropejskie().some((k) => k.id === u.id || ALIASY_DANYCH[k.id] === u.id)) as { id: string; nazwa?: string; nazwaUefa?: string }[]];
let ok = 0; const brak: string[] = [], rozne: string[] = [];
for (const k of lista) {
  const h1 = herbDlaNazwy(undefined, k.nazwa ?? ""), h2 = herbDlaNazwy(undefined, (k as { nazwaUefa?: string }).nazwaUefa ?? "");
  const a = h1.typ === "plik" && h1.klucz.startsWith("obcy-") ? h1.klucz : null, b = h2.typ === "plik" && h2.klucz.startsWith("obcy-") ? h2.klucz : null;
  if (a) ok++; else brak.push(`${k.id} „${k.nazwa}”${b ? ` (UEFA-nazwa ma: ${b})` : ""}`);
  if (a && b && a !== b) rozne.push(`${k.id}: ${a} ≠ ${b}`);
}
console.log(`herby oryginalne (nazwa w grze): ${ok}/${lista.length}`);
if (rozne.length) console.log("RÓŻNE herby dla nazwy PL i UEFA:\n  " + rozne.join("\n  "));
if (brak.length) console.log("BEZ oryginału:\n  " + brak.join("\n  "));
