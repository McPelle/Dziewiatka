// P63 (sesja 2): położenie stadionów klubów europejskich (lat/lon z Wikidanych P625 — data/kluby-europejskie/szczegoly.ts, CC0)
// w małej tabeli ładowanej z silnikiem pucharów (odległość podróży na mecz wyjazdowy). Szczegóły (985 KB) ładują się leniwie,
// a dzień gry potrzebuje odległości od razu — stąd osobna tabela (zaokrąglenie 0,01° ≈ 1 km).
//   npx tsx scripts/puchary-europejskie/polozenie.ts   → src/data/kluby-europejskie/polozenie.ts
import fs from "node:fs"; import path from "node:path";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KLUBY_BAZA } from "../../src/data/kluby-europejskie/baza";
const ids = new Set(KLUBY_BAZA.map((w) => w[0]));
const wiersze = Object.entries(SZCZEGOLY).filter(([id, s]) => ids.has(id) && typeof (s as { lat?: number }).lat === "number" && typeof (s as { lon?: number }).lon === "number")
  .map(([id, s]) => `  "${id}": [${(s as { lat: number }).lat.toFixed(2)}, ${(s as { lon: number }).lon.toFixed(2)}],`).sort();
const out = `// WYGENEROWANE: scripts/puchary-europejskie/polozenie.ts — nie edytować ręcznie.
// Położenie stadionów klubów europejskich [szerokość, długość] z Wikidanych (P625, CC0) przez data/kluby-europejskie/szczegoly.ts.
// ${wiersze.length} z ${ids.size} klubów bazy; brak = środek klubów tej samej federacji (MODEL, engine/generatorPucharowEuropejskich/podroze.ts).
export const POLOZENIE_EURO: Record<string, [number, number]> = {
${wiersze.join("\n")}
};
`;
fs.writeFileSync(path.join(__dirname, "../../src/data/kluby-europejskie/polozenie.ts"), out);
console.log(`${wiersze.length} / ${ids.size} klubów z położeniem`);
