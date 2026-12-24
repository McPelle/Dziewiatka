// Sesja 7: generator src/data/cljSklad.ts z konfiguracji sezonów (konfig/sezony/RRRR-RR.json, pole „clj”).
// Bierze tylko składy z polem `zrodlo` (oficjalne PZPN: tytuł, https, data) i `potwierdzone: true`; reszta — pominięta z powodem.
// Format pola w konfiguracji sezonu:
//   "clj": { "potwierdzone": true, "zrodlo": { "tytul": "…", "url": "https://…", "data": "RRRR-MM-DD" },
//            "U19": [ { "nazwa": "Grupa A", "kluby": ["Lech Poznań", …] } ], "U17": [ … ] }
//   npx tsx scripts/aktualizacja-swiata/clj.ts [--sucho]
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const KAT = join(dirname(fileURLToPath(import.meta.url)), "konfig/sezony"), WY = join(dirname(fileURLToPath(import.meta.url)), "../../src/data/cljSklad.ts");
type Grupa = { nazwa?: string; kluby: string[] };
const sklady: unknown[] = [];
for (const f of readdirSync(KAT).filter((x) => /^\d{4}-\d{2}\.json$/.test(x)).sort()) {
  const d = JSON.parse(readFileSync(join(KAT, f), "utf8")); const c = d.clj;
  if (!c) { console.log(`${f}: brak pola clj — model`); continue; }
  const z = c.zrodlo;
  if (!c.potwierdzone || !z?.url?.startsWith("https://") || !z?.tytul || !/^\d{4}-\d{2}-\d{2}$/.test(z?.data ?? "")) { console.log(`${f}: clj niepotwierdzone albo bez źródła — pominięte`); continue; }
  const ok = (g: Grupa[] | undefined) => !g || (Array.isArray(g) && g.every((x) => Array.isArray(x.kluby) && x.kluby.length >= 3 && x.kluby.every((n) => typeof n === "string" && n.trim())));
  if (!ok(c.U19) || !ok(c.U17) || (!c.U19 && !c.U17)) { console.log(`${f}: clj — zły format grup (min. 3 kluby)`); continue; }
  sklady.push({ sezon: Number(f.slice(0, 4)), zrodlo: z, ...(c.U19 ? { U19: c.U19 } : {}), ...(c.U17 ? { U17: c.U17 } : {}) });
  console.log(`${f}: clj — ${(c.U19 ?? []).length} gr. U-19, ${(c.U17 ?? []).length} gr. U-17 (${z.url})`);
}
const kod = readFileSync(WY, "utf8").replace(/export const CLJ_SKLADY: SkladClj\[\] = [\s\S]*$/, `export const CLJ_SKLADY: SkladClj[] = ${JSON.stringify(sklady, null, 2)};\n`);
if (process.argv.includes("--sucho")) console.log("(na sucho — bez zapisu)"); else { writeFileSync(WY, kod); console.log(`zapisano ${WY}: ${sklady.length} sezonów`); }
