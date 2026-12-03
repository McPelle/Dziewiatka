// Szybki podgląd: co resolver (ui/herbZNazwy.ts) pokaże dla podanych nazw — bez świata gry (pliki herbów, barwy, kluby spoza świata).
//   npx tsx scripts/herby-transferow/sprawdz_nazwy.ts braki.json [--nieznane]     (plik JSON z listą nazw albo nazwy jako argumenty)
import "../herby-brakujace/png";
import { existsSync, readFileSync } from "fs";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";

const a = process.argv.slice(2).filter((x) => !x.startsWith("--"));
const nazwy: string[] = a.length === 1 && existsSync(a[0]) ? JSON.parse(readFileSync(a[0], "utf8")) : a;
const tylkoNieznane = process.argv.includes("--nieznane");
let nz = 0;
for (const n of nazwy) {
  const h = herbDlaNazwy(undefined, n);
  if (h.typ === "nieznany") nz++;
  if (tylkoNieznane && h.typ !== "nieznany") continue;
  const opis = h.typ === "plik" ? `plik ${h.nazwa}` : h.typ === "barwy" ? `barwy ${h.nazwa} ${h.barwy.join("/")}${h.fikcyjny ? " (fikcyjny)" : ""}` : h.typ === "bez" ? `bez (${h.rodzaj})` : h.typ;
  console.log(`${n} → ${opis}`);
}
console.log(`— nazw ${nazwy.length}, emblemat z nazwy ${nz}`);
