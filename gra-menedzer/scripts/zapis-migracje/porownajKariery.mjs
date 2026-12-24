// Porównanie przebiegów czteryKariery.ts: „ciagly” vs „zapisy” — skrót stanu na koniec każdego miesiąca (tabela Markdown).
//   node scripts/zapis-migracje/porownajKariery.mjs <katalog>
import fs from "node:fs"; import path from "node:path";
const kat = process.argv[2]; const wiersze = [];
for (const k of ["menedzer", "zawodnik", "wlasnyKlub", "halaPlaza"]) {
  const c = path.join(kat, `${k}-ciagly.json`), z = path.join(kat, `${k}-zapisy.json`);
  if (!fs.existsSync(c) || !fs.existsSync(z)) { wiersze.push(`| ${k} | — | — | brak przebiegu |`); continue; }
  const a = JSON.parse(fs.readFileSync(c, "utf8")), b = JSON.parse(fs.readFileSync(z, "utf8"));
  const n = Math.min(a.skroty.length, b.skroty.length); const rozne = []; for (let i = 0; i < n; i++) if (a.skroty[i].hasz !== b.skroty[i].hasz) rozne.push(a.skroty[i].miesiac);
  wiersze.push(`| ${k} | ${a.dni} / ${a.sezonow}${a.zwolniony ? ` (trener zwolniony ${a.zwolniony})` : ""} | ${n} | ${rozne.length}${rozne.length ? ` (pierwsza: ${rozne[0]})` : ""} | ${a.skroty.at(-1)?.kb ?? "—"} KB |`);
}
console.log("| Kariera | dni / sezony | miesięcy z zapisem | różnice stanu | zapis na końcu |\n|---|---|---|---|---|\n" + wiersze.join("\n"));
