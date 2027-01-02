// OD58a: z dowodów (zrodla.json, drugie_zrodla.json, flagi_zrodla.json) robi listę potwierdzonych par i flag dla gry: src/data/relacjePewne.ts. Uruchomić po dopisaniu źródeł.
//   npx tsx scripts/kibice/pewne.ts            (--sprawdz: tylko porównuje)
import { readFileSync, writeFileSync } from "fs"; import { join } from "path";
import { paryDanych } from "../../src/engine/kibiceRelacje/siec"; import { drugieZrodla, potwierdzone, type Dowod } from "./regula";
const J = (p: string) => JSON.parse(readFileSync(join(__dirname, p), "utf8")), Z = J("zrodla.json").relacje as Record<string, (Dowod & { typ: string; stan: string })[]>, F = J("flagi_zrodla.json").kluby as Record<string, (Dowod & { t: string })[]>;
const pary = paryDanych().filter(([a, b, t]) => potwierdzone([...[...(Z[`${a} | ${b}`] ?? []), ...(Z[`${b} | ${a}`] ?? [])].filter((x) => x.stan === "aktualna" && (x.typ === "kosa") === (t === "kosa")), ...drugieZrodla(a, b, t === "kosa")])).map(([a, b]) => [a, b].sort()).sort((x, y) => x.join().localeCompare(y.join(), "pl"));
const flagi = Object.entries(F).flatMap(([k, l]) => [...new Set(l.map((x) => x.t))].filter((t) => potwierdzone(l.filter((x) => x.t === t))).map((t) => [k, t]));
const txt = `// PLIK GENEROWANY — scripts/kibice/pewne.ts (nie edytować ręcznie). OD58a: pary i flagi potwierdzone dwoma niezależnymi źródłami albo stroną oficjalną (reguła: scripts/kibice/regula.ts).
// Wszystko inne gra pokazuje z dopiskiem „niepotwierdzone”. Źródła: scripts/kibice/zrodla.json i flagi_zrodla.json, nigdy w tekstach dla gracza.
export const PARY_PEWNE: readonly (readonly [string, string])[] = [
${pary.map((p) => `  ${JSON.stringify(p)},`).join("\n")}
];
/** [klub, napis na fladze] */
export const FLAGI_PEWNE: readonly (readonly [string, string])[] = [${flagi.map((p) => `\n  ${JSON.stringify(p)},`).join("")}${flagi.length ? "\n" : ""}];
`, P = join(__dirname, "../../src/data/relacjePewne.ts");
if (process.argv.includes("--sprawdz")) { const ok = readFileSync(P, "utf8") === txt; console.log(ok ? "OK" : "✗ relacjePewne.ts nieaktualny — uruchom scripts/kibice/pewne.ts"); if (!ok) process.exit(1); } else writeFileSync(P, txt);
console.log(`pary potwierdzone: ${pary.length}, flagi: ${flagi.length}`);
