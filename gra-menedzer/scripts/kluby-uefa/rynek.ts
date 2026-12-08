// Generator małego indeksu klubów LM/LE/LK dla rynku transferowego (src/data/kluby-europejskie/rynek.ts):
// tylko kluby KOMPLETNE do rynku (prawdziwa kadra ≥ 18, trener, kraj UEFA), bez federacji wykluczonych z kierunków rynku
// (Rosja — zawieszona przez UEFA; Białoruś, Izrael — poza polityką, jak BEZ_KRAJOW w generatorRynku/zagranica.ts).
// Plik jest mały (statyczny import w generatorze rynku); kadry dociąga leniwie engine/klubyUefa/rynek.ts.
// Uruchom po każdej przebudowie danych klubów:  npx tsx scripts/kluby-uefa/rynek.ts
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pokrycieEuro } from "../../src/engine/klubyEuropejskieRealne";
import { KRAJE_UEFA_DANE } from "../../src/data/kluby-europejskie/kraje";

const POZA = new Set(["RUS", "BLR", "ISR"]);
(async () => {
  const p = await pokrycieEuro();
  const kraj = new Map(KRAJE_UEFA_DANE.map((k) => [k.kod, k.nazwa]));
  const wiersze: [string, string, string, number][] = [];
  for (const k of p.baza) {
    const kd = p.kadry[k.id] ?? [];
    if (POZA.has(k.kraj) || kd.length < 18 || !k.trener?.nazwisko || !kraj.get(k.kraj)) continue;
    wiersze.push([k.id, k.nazwa, kraj.get(k.kraj)!, Math.round(k.sila)]);
  }
  wiersze.sort((a, b) => b[3] - a[3] || a[1].localeCompare(b[1]));
  const plik = join(__dirname, "../../src/data/kluby-europejskie/rynek.ts");
  writeFileSync(plik, "// WYGENEROWANE: scripts/kluby-uefa/rynek.ts — nie edytować ręcznie. Kluby LM/LE/LK z prawdziwą kadrą i trenerem\n"
    + "// (data/kluby-europejskie) jako kierunki rynku transferowego: [id danych, nazwa w grze, kraj, siła 40–92 (model z baza.ts)].\n"
    + "export type KlubRynkuUefa = [string, string, string, number];\n"
    + "export const KLUBY_RYNKU_UEFA: KlubRynkuUefa[] = [\n" + wiersze.map((w) => "  " + JSON.stringify(w) + ",").join("\n") + "\n];\n");
  console.log("klubów rynku:", wiersze.length);
})();
