// Generator mapy „nazwa kraju w grze → kod FIFA” (src/data/reprezentacje-zagraniczne/kodyKrajow.ts) z danych kraje.ts
// (REPREZENTACJE[kraj].kod) — lekka mapa dla miejsc, które znają tylko nazwę drużyny (futsal, plaża). Uruchom: npx tsx scripts/herby-kadr/kody.ts
import { writeFileSync } from "fs";
import { join as sciezkaGry } from "node:path";
const GRA = sciezkaGry(__dirname, "../..");   // katalog gry wg położenia skryptu — działa z dowolnego katalogu startowego
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
const m: Record<string, string> = {};
for (const [n, r] of Object.entries(REPREZENTACJE)) if (r.kod) m[n] = r.kod;
writeFileSync(sciezkaGry(GRA, "src/data/reprezentacje-zagraniczne/kodyKrajow.ts"), `// WYGENEROWANE przez scripts/herby-kadr/kody.ts z kraje.ts — nie edytuj ręcznie.\n/** Nazwa kraju (jak w grze) → kod FIFA (klucz herbów federacji, herby.ts). */\nexport const KOD_KRAJU: Record<string, string> = ${JSON.stringify(m)};\n`);
console.log(Object.keys(m).length, "krajów");
