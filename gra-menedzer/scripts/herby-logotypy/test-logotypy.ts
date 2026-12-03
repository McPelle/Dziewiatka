// Test: dobór logo ligi/ZPN (src/ui/logoKlucz.ts) dla 16 województw + istnienie plików assets/ligi.
//   npx tsx scripts/herby-logotypy/test-logotypy.ts
import * as fs from "fs";
import * as path from "path";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { SCIEZKI } from "../../src/data/sciezki";

const PRZYKLADY = ["Decathlon IV Liga Mazowiecka", "KEEZA B Klasa — Radom I", "MetaLaser IV Liga", "PROTON A Klasa, grupa 3", "Macron 4. Liga", "KEEZA 4 Liga Świętokrzyska",
  "IV Liga (ŁZPN)", "IV liga podkarpacka", "Puchar Polski — Wielkopolski ZPN", "Bank Spółdzielczy w Leśnicy 4. Liga Opolska", "PKO BP Ekstraklasa", "Betclic 3. Liga, gr. I"];
for (const n of PRZYKLADY) console.log(`${n.padEnd(46)} → ${kluczLogoLigi(n)}`);

// każda liga regionalna w danych gry (IV liga → klasa B/C): logo ligi albo znak ZPN, nigdy brak
const tsx = fs.readFileSync(path.join(__dirname, "../../src/ui/LogoLigi.tsx"), "utf-8");
const pliki = Object.fromEntries([...tsx.matchAll(/(\w+): require\("\.\.\/\.\.\/assets\/ligi\/([^"]+)"\)/g)].map((m) => [m[1], m[2]]));
const brak: string[] = []; const zle: string[] = []; const licz: Record<string, number> = {};
const ligi = new Set<string>();
for (const sc of SCIEZKI) for (const l of sc.ligi) ligi.add(l.nazwa);
for (const n of ligi) {
  const k = kluczLogoLigi(n);
  if (!k) { brak.push(n); continue; }
  licz[k] = (licz[k] ?? 0) + 1;
  if (!pliki[k] || !fs.existsSync(path.join(__dirname, "../../assets/ligi", pliki[k]))) zle.push(`${n} → ${k}`);
}
console.log(`\nligi w danych: ${ligi.size}; bez logo: ${brak.length}; klucz bez pliku: ${zle.length}`);
console.log("użycie kluczy:", Object.entries(licz).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(" "));
if (brak.length) console.log("bez logo (pierwsze 25):", brak.slice(0, 25));
if (zle.length) { console.log("BŁĄD:", zle); process.exit(1); }
