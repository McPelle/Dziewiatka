import "../herby-brakujace/png";
import { readFileSync } from "fs";
import { HERB_OBCE_NAZWY } from "../../src/data/herbyObce";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";
const N = JSON.parse(readFileSync(__dirname + "/.dane/nazwy.json", "utf8")) as { n: string }[];
const z = JSON.parse(readFileSync(__dirname + "/dane/zrodla.json", "utf8")) as Record<string, { nazwy: string[] }>;
const out: string[] = [];
for (const { n } of N) { if (HERB_OBCE_NAZWY[n]) continue; const h = herbDlaNazwy(undefined, n); if (h.typ === "plik" && h.klucz.startsWith("obcy-")) out.push(`${n}  →  ${z[h.klucz]?.nazwy[0] ?? h.klucz}`); }
process.stdout.write(out.length + "\n" + out.join("\n") + "\n");
