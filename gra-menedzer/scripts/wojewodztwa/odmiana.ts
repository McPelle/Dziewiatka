// Pomocnik generatora: miejscownik miejscowości tą samą logiką co gra (generatorRozmow/odmiana.ts + generatorKarier/miejsca.ts).
//   npx tsx scripts/wojewodztwa/odmiana.ts <wej.json z listą nazw> <wyj.json>  →  { "Końskie": "Końskich" | null }
import { readFileSync, writeFileSync } from "fs";
import { miastoMs } from "../../src/engine/generatorRozmow/odmiana";
import { wMiejscowosci } from "../../src/engine/generatorKarier/miejsca";
const nazwy: string[] = JSON.parse(readFileSync(process.argv[2], "utf-8"));
const out: Record<string, string | null> = {};
for (const n of nazwy) {
  const a = miastoMs(n);
  const b = wMiejscowosci(n).replace(/^we? /, "");
  out[n] = a && a === b ? a : null; // obie odmiany zgodne → pewne; inaczej niepewne
}
writeFileSync(process.argv[3], JSON.stringify(out));
