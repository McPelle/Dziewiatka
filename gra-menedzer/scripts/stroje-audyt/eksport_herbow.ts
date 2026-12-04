// Eksport do korekty barw z herbów: kluby z audytu (E04 — domowy poza barwami, E14 — barwy zgadywane) + plik herbu (oryginał).
// npx tsx scripts/stroje-audyt/eksport_herbow.ts > /tmp/herby.json   (wejście dla barwy_z_herbow.py)
import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { barwyKlubu, zrodloBarw } from "../../src/data/barwy";
import { kity } from "../../src/ui/strojeDane";

const KORZEN = join(__dirname, "../..");
const PLIK: Record<string, string> = {};
for (const f of ["src/data/herby.ts", "src/data/herbyGen.ts", "src/data/herbyOryginaly.ts"])
  for (const m of readFileSync(join(KORZEN, f), "utf8").matchAll(/"([^"]+)":\s*require\("([^"]+)"\)/g)) PLIK[m[1]] = join(KORZEN, "src/data", m[2]);
const wynik = JSON.parse(readFileSync(join(__dirname, "wynik/po.json"), "utf8")) as { kluby: Record<string, string[]> };
const bezRez = (n: string) => n.replace(/\s+(II|III|IV|2)\b/g, "").replace(/\s+/g, " ").trim();
const out: Record<string, { herb: string; barwy: [string, string]; zrodlo: string; dom?: { baza: string; dodatek: string; prawdziwy?: boolean; sezon: boolean }; kod: string[] }> = {};
for (const [n, bl] of Object.entries(wynik.kluby)) {
  const kod = bl.map((x) => x.split(":")[0]).filter((x) => x === "E04_dom_barwy" || x === "E14_barwy_brak");
  if (!kod.length) continue;
  const b = bezRez(n); if (b !== n) continue; // rezerwy dziedziczą barwy pierwszego zespołu
  const klucz = HERB_PO_NAZWIE[n]; const f = klucz ? PLIK[klucz] : undefined;
  if (!f || !existsSync(f)) continue;
  const d = kity({ nazwa: n }).pole[0];
  const sezon = (STROJE_KLUBOW[n] ?? []).some((r) => /\d{4}\/\d{2}/.test(r.nazwa));
  out[n] = { herb: f, barwy: barwyKlubu(n), zrodlo: zrodloBarw(n), dom: { baza: d.baza, dodatek: d.dodatek, prawdziwy: d.prawdziwy, sezon }, kod };
}
process.stdout.write(JSON.stringify(out, null, 1));
