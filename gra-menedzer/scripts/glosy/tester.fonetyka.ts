// Tester fonetyzacji: porównuje src/ui/glosy/fonetyka.ts z wzorcem espeak-ng (plik TSV „słowo\tfonemy”, wygenerowany
// narzędziem deweloperskim — espeak-ng NIE trafia do gry). Liczy zgodność bez akcentów i z akcentami, pokazuje najczęstsze różnice.
// Użycie: npx tsx scripts/glosy/tester.fonetyka.ts <wzorzec.tsv> [--pokaz 40]
import { readFileSync } from "node:fs";
import { fonemyZdania } from "../../src/ui/glosy/fonetyka";
import { normalizujTekst } from "../../src/ui/glosy/normalizacja";
const [, , plik, ...rest] = process.argv;
const pokaz = rest.includes("--pokaz") ? +rest[rest.indexOf("--pokaz") + 1] : 30;
const wiersze = readFileSync(plik, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t").map((x) => x.trim()));
let ok = 0, okA = 0; const bledy: string[] = [];
const bezA = (s: string) => s.replace(/[ˈˌ]/g, "").replace(/[|.!?,]/g, "").trim();
for (const [slowo, wz] of wiersze) {
  const my = fonemyZdania(normalizujTekst(slowo));
  const w = wz.replace(/\|/g, " ").replace(/[.!?]$/, "");
  if (bezA(my) === bezA(w)) { ok++; if (my.replace(/[.!?]$/, "") === w) okA++; else if (bledy.length < 4000) bledy.push(`A ${slowo}: ${my} ≠ ${w}`); }
  else bledy.push(`F ${slowo}: ${my} ≠ ${w}`);
}
console.log(`fonemy zgodne: ${(100 * ok / wiersze.length).toFixed(1)}%  z akcentem: ${(100 * okA / wiersze.length).toFixed(1)}%  (${wiersze.length} wpisów)`);
const f = bledy.filter((b) => b.startsWith("F")), a = bledy.filter((b) => b.startsWith("A"));
console.log(f.slice(0, pokaz).join("\n")); console.log("--- akcent:"); console.log(a.slice(0, Math.ceil(pokaz / 2)).join("\n"));
