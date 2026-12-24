// Analiza grafu importów gry: co trafia do paczki startowej (statyczne importy od index.ts),
// a co jest za granicą import() (części ładowane leniwie). Bez zależności — parsuje importy regexem.
// Użycie:  node scripts/paczka/graf.mjs [--top 40] [--sciezka plik]   (z katalogu gra-menedzer)
//   --sciezka src/data/otoczenieOsm.ts  → pokaż łańcuch statycznych importów od index.ts do pliku
//   --lista  → wszystkie pliki kodu paczki startowej (np. ile modułów silnika src/engine trafia przed menu)
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const TOP = Number(arg("--top", 40));
const ROZSZ = [".ts", ".tsx", ".js", ".jsx", ".json", "/index.ts", "/index.tsx", "/index.js"];

function rozwiaz(z, spec) {
  if (!spec.startsWith(".")) return null; // node_modules — liczone osobno nie są
  const b = resolve(dirname(z), spec);
  if (existsSync(b) && statSync(b).isFile()) return b;
  for (const r of ROZSZ) if (existsSync(b + r)) return b + r;
  return null;
}

const wezly = new Map(); // plik -> { rozmiar, stat: Set, dyn: Set }
function wczytaj(p) {
  if (wezly.has(p)) return wezly.get(p);
  const src = readFileSync(p, "utf8");
  const w = { rozmiar: Buffer.byteLength(src), stat: new Set(), dyn: new Set() };
  wezly.set(p, w);
  if (p.endsWith(".json")) return w;
  const bezKom = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const re = /(?:^|[\s;])(import|export)\s+(type\s+)?([^;]*?)\s+from\s+["']([^"']+)["']|(?:^|[\s;])import\s+["']([^"']+)["']|\brequire\(\s*["']([^"']+)["']\s*\)|(?<!typeof\s)\bimport\(\s*["']([^"']+)["']\s*\)(?!\s*(?:<|\.(?!then\b)))/g;
  let m;
  while ((m = re.exec(bezKom))) {
    if (m[4]) { if (m[2]) continue; if (/^\{[^}]*\}$/.test(m[3].trim()) && m[3].replace(/[{}]/g, "").split(",").every((x) => !x.trim() || /^type\s/.test(x.trim()))) continue; const r = rozwiaz(p, m[4]); if (r) w.stat.add(r); }
    else if (m[5] || m[6]) { const r = rozwiaz(p, m[5] || m[6]); if (r) w.stat.add(r); }
    else if (m[7]) { const r = rozwiaz(p, m[7]); if (r) w.dyn.add(r); }
  }
  for (const d of [...w.stat, ...w.dyn]) wczytaj(d);
  return w;
}

// --leniwe a.tsx,b.ts → „co by było, gdyby" te pliki ładować przez import() (krawędzie statyczne do nich pomijane)
const LENIWE = new Set((arg("--leniwe", "") || "").split(",").filter(Boolean).map((x) => resolve(REPO, x)));
const START = join(REPO, "index.ts");
wczytaj(START);
// zbiór startowy = domknięcie statyczne
const start = new Set(); const rodzic = new Map();
const kol = [START]; start.add(START);
while (kol.length) { const p = kol.shift(); for (const d of wezly.get(p).stat) if (!start.has(d) && !LENIWE.has(d)) { start.add(d); rodzic.set(d, p); kol.push(d); } }
const KOD = (p) => !/\.(png|jpe?g|webp|gif|glb|mp3|ogg|wav|ttf)$/i.test(p); // obrazy/dźwięki to osobne pliki, nie JS
const suma = (s) => [...s].filter(KOD).reduce((a, p) => a + wezly.get(p).rozmiar, 0);
const wszystkie = new Set(wezly.keys());
const leniwe = [...wszystkie].filter((p) => !start.has(p));
const mb = (n) => (n / 1048576).toFixed(2) + " MB";
console.log(`Źródła w paczce startowej: ${start.size} plików, ${mb(suma(start))}; za import(): ${leniwe.length} plików, ${mb(suma(new Set(leniwe)))}`);
const rel = (p) => relative(REPO, p);
const sc = arg("--sciezka");
if (process.argv.includes("--lista")) { for (const p of [...start].filter(KOD).sort()) console.log(rel(p)); } // --lista: wszystkie pliki kodu paczki startowej
else if (sc) {
  let p = resolve(REPO, sc); const lan = [];
  if (!start.has(p)) console.log("(plik nie jest w paczce startowej)");
  else { while (p) { lan.unshift(rel(p)); p = rodzic.get(p); } console.log(lan.join("\n  → ")); }
} else {
  console.log(`\nNajwiększe pliki w paczce startowej:`);
  for (const p of [...start].filter(KOD).sort((a, b) => wezly.get(b).rozmiar - wezly.get(a).rozmiar).slice(0, TOP)) console.log(`  ${mb(wezly.get(p).rozmiar).padStart(9)}  ${rel(p)}   ← ${rodzic.get(p) ? rel(rodzic.get(p)) : ""}`);
}
