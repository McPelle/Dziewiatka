// Eksport flag (SVG z danych gry) po kodach FIFA → JSON dla barwy_flag.py (barwy krajów-gospodarzy w logo edycji turniejów).
// Użycie: npx tsx scripts/naszywki-reprezentacji/flagi_eksport.ts <plik.json>
import { writeFileSync } from "node:fs";
import { FLAGI } from "../../src/data/reprezentacje-zagraniczne/flagi";
import { KRAJE_SWIATA } from "../../src/engine/generatorSwiataReprezentacji/kraje";
const out: Record<string, string> = {}; const brak: string[] = [];
for (const k of KRAJE_SWIATA) { const f = FLAGI[k.n] ?? FLAGI[k.kod]; if (f) out[k.kod] = f; else brak.push(`${k.kod} ${k.n}`); }
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(`flagi: ${Object.keys(out).length}/${KRAJE_SWIATA.length}; brak: ${brak.join(", ") || "—"}`);
