// Test: dobór logo ligi/ZPN (src/ui/logoKlucz.ts) dla 16 województw + istnienie plików assets/ligi.
//   npx tsx scripts/herby-logotypy/test-logotypy.ts
import * as fs from "fs";
import * as path from "path";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojLigi } from "../../src/engine/regiony";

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

// oficjalne emblematy lig (src/ui/logaLigGen.ts — plik z require PNG, więc czytany jako tekst): dokładne nazwy + wzory szczebli
const gen = fs.readFileSync(path.join(__dirname, "../../src/ui/logaLigGen.ts"), "utf-8");
const dokl = new Map([...gen.matchAll(/^  ("(?:[^"\\]|\\.)*"): \{ src: require\("\.\.\/\.\.\/(assets\/ligi\/[^"]+)"\)/gm)].map((m) => [JSON.parse(m[1]) as string, m[2]]));
const wzory = [...gen.matchAll(/^  \[\/(.*)\/, \{ src: require\("\.\.\/\.\.\/(assets\/ligi\/[^"]+)"\)/gm)].map((m) => [new RegExp(m[1]), m[2]] as const);
const emblemat = (n: string) => dokl.get(n) ?? wzory.find(([w]) => w.test(n))?.[1];
// kategorie: emblemat ligi (oryginalny emblemat rozgrywek), znak podokręgu (organizator grupy), znak ZPN (gdy emblemat ligi publicznie nie istnieje)
const naWoj: Record<string, { e: number; p: number; z: number; zLista: string[] }> = {};
const bezPliku: string[] = [];
for (const n of ligi) {
  if (!/IV liga|V liga|okręg|Klasa [ABC]/i.test(n) || !wojLigi(n)) continue; // tylko szczeble wojewódzkie
  const w = wojLigi(n)!.join("/");
  const r = (naWoj[w] ??= { e: 0, p: 0, z: 0, zLista: [] });
  const e = emblemat(n);
  if (e && !fs.existsSync(path.join(__dirname, "../..", e))) bezPliku.push(`${n} → ${e}`);
  const k = e ? path.basename(e, ".png") : kluczLogoLigi(n) ?? "";
  if (/_pod_/.test(k)) r.p++;
  else if (/^zpn/.test(k)) { r.z++; r.zLista.push(`${n} → ${k}`); }
  else r.e++;
}
console.log(`\nemblematy lig z generatora: ${dokl.size} nazw dokładnych, ${wzory.length} wzorów`);
console.log(`${"województwo".padEnd(22)} emblemat ligi  znak podokręgu  znak ZPN`);
for (const [w, r] of Object.entries(naWoj).sort()) console.log(`${w.padEnd(22)} ${String(r.e).padStart(13)}  ${String(r.p).padStart(14)}  ${String(r.z).padStart(8)}`);
if (process.argv.includes("--lista")) for (const [w, r] of Object.entries(naWoj).sort()) for (const x of r.zLista) console.log(`  [${w}] ${x}`);
if (bezPliku.length) { console.log("BŁĄD — emblemat bez pliku:", bezPliku); process.exit(1); }
