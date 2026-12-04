// Eksport kompletów N losowych klubów (stałe ziarno) do JSON — wejście dla arkusz.py (arkusz porównawczy strojów).
// npx tsx scripts/stroje-audyt/arkusz_eksport.ts [--n 40] [--ziarno 7] > kluby.json
// npx tsx scripts/stroje-audyt/arkusz_eksport.ts --lista nazwy.txt > kluby.json   (wybrane kluby, np. z barwami ze źródeł)
// Każdy klub z plikiem oryginalnego herbu (pole „herb”) i opisem barw ze źródła (pole „opis”, gdy jest) — do oceny zgodności.
import "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { kity } from "../../src/ui/strojeDane";
import { barwyKlubu, zrodloBarw } from "../../src/data/barwy";
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { BARWY_ZE_ZRODEL, KOREKTY_ZE_ZRODEL } from "../../src/data/barwyZeZrodel";
const KORZEN = join(__dirname, "../..");
const PLIK: Record<string, string> = {};
for (const f of ["src/data/herby.ts", "src/data/herbyGen.ts", "src/data/herbyOryginaly.ts"])
  for (const m of readFileSync(join(KORZEN, f), "utf8").matchAll(/"([^"]+)":\s*require\("([^"]+)"\)/g)) PLIK[m[1]] = join(KORZEN, "src/data", m[2]);
const HERB_KLUBU: Record<string, string> = {};
for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby as { nazwa: string; herb?: string }[]) if (k.herb && !HERB_KLUBU[k.nazwa]) HERB_KLUBU[k.nazwa] = k.herb;
const plikHerbu = (n: string) => [HERB_PO_NAZWIE[n], HERB_KLUBU[n]].map((k) => (k ? PLIK[k] : undefined)).find((f) => f && existsSync(f));
const OPIS: Record<string, string> = {};
for (const t of [readFileSync(join(KORZEN, "src/data/barwyZeZrodel.ts"), "utf8")]) for (const m of t.matchAll(/^\s*"([^"]+)": \[[^\]]+\], \/\/ (.+)$/gm)) OPIS[m[1]] = m[2];
void BARWY_ZE_ZRODEL; void KOREKTY_ZE_ZRODEL;
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const N = Number(arg("--n", "40")); let z = Number(arg("--ziarno", "7")) >>> 0;
const los = () => { z = (Math.imul(z ^ (z >>> 15), 2246822507) + 0x9e3779b9) >>> 0; z = (z ^ (z >>> 13)) >>> 0; return z / 4294967296; };
const nazwy = new Map<string, string>();
for (const sc of SCIEZKI) sc.ligi.forEach((l) => l.kluby.forEach((k) => { if (!nazwy.has(k.nazwa)) nazwy.set(k.nazwa, l.nazwa); }));
const lista = [...nazwy.keys()].filter((n) => !/\s(II|III|IV)(\s|$)/.test(n)).sort();
const wyb: string[] = process.argv.includes("--lista") ? readFileSync(arg("--lista", ""), "utf8").split("\n").map((x) => x.split("\t")[0].trim()).filter((x) => nazwy.has(x)) : [];
if (!wyb.length) while (wyb.length < N && wyb.length < lista.length) { const n = lista[Math.floor(los() * lista.length)]; if (!wyb.includes(n)) wyb.push(n); }
process.stdout.write(JSON.stringify(wyb.map((n) => ({ klub: n, liga: nazwy.get(n), barwy: barwyKlubu(n), zrodlo: zrodloBarw(n), herb: plikHerbu(n), opis: OPIS[n], ...kity({ nazwa: n }) })), null, 1));
