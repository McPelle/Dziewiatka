// Kluby kadrowiczów (wszystkie reprezentacje i kategorie, data/reprezentacje-zagraniczne/kadry) BEZ oryginalnego herbu — ta sama
// droga co UI (herbDlaNazwy) i co tester.ts (grupa „2. kadry wszystkich reprezentacji”). Lekki (jedna nowaGra, ~5 s).
//   npx tsx scripts/herby-obce/braki.ts [plik.json]   (domyślnie scripts/herby-obce/.dane/braki_kadry.json → sportsdb.py)
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { writeFileSync } from "fs";
import { join } from "path";
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { nowaGra } from "../../src/engine/swiat";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";
console.warn = () => {}; console.info = () => {}; const log = console.log; console.log = () => {};
const s = nowaGra("p1");
const braki = new Map<string, { kraj?: string; repr: Set<string>; n: number }>(); let ok = 0; const wszystkie = new Set<string>();
for (const [kraj, kat] of Object.entries(KADRY_Z)) for (const [k, w] of Object.entries(kat)) for (const z of w ?? []) {
  const klub = z[5] as string, kk = (z[6] as string) || undefined; if (!klub || /^(unattached|free agent)$/i.test(klub)) continue;
  const h = herbDlaNazwy(s, klub, undefined, kk);
  if (h.typ === "bez" || h.typ === "klub") continue;
  if (h.typ === "plik" && !h.klucz.startsWith("obcy-")) continue;
  if (h.typ === "barwy" && (!h.zagraniczny || h.fikcyjny)) continue;
  wszystkie.add(klub);
  if (h.typ === "plik") continue;
  const b = braki.get(klub) ?? { kraj: kk, repr: new Set(), n: 0 }; b.repr.add(`${kraj}/${k}`); b.n++; braki.set(klub, b);
}
log(`kluby kadrowiczów: ${wszystkie.size}, bez oryginału: ${braki.size}, z oryginałem: ${wszystkie.size - braki.size}`);
writeFileSync(process.argv[2] ?? join(__dirname, ".dane/braki_kadry.json"), JSON.stringify([...braki].map(([n, b]) => ({ nazwa: n, kraj: b.kraj, repr: [...b.repr].slice(0, 4), n: b.n })), null, 1));
