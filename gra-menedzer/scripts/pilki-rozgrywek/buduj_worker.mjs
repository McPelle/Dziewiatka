// Kod wątku roboczego piłki 4K: engine/pilkaRozgrywek/pracaWTle.ts → ui/three/pilkaWorkerKod.ts (tekst, bez osobnego pliku w buildzie).
//   node scripts/pilki-rozgrywek/buduj_worker.mjs            — zapis
//   node scripts/pilki-rozgrywek/buduj_worker.mjs --sprawdz  — błąd, gdy plik nieaktualny
import { build } from "esbuild"; import { readFileSync, writeFileSync } from "node:fs"; import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const gra = join(dirname(fileURLToPath(import.meta.url)), "../.."), plik = join(gra, "src/ui/three/pilkaWorkerKod.ts");
const r = await build({ entryPoints: [join(gra, "src/engine/pilkaRozgrywek/pracaWTle.ts")], bundle: true, format: "iife", minify: true, target: "es2020", write: false, platform: "browser", logLevel: "error" });
const kod = `// PLIK GENEROWANY: node scripts/pilki-rozgrywek/buduj_worker.mjs (źródło: engine/pilkaRozgrywek/pracaWTle.ts, malowanie.ts, dna.ts)\nexport const KOD_WORKERA_PILKI = ${JSON.stringify("self.DZ_WATEK_PILKI=true;" + r.outputFiles[0].text)};\n`;
if (process.argv.includes("--sprawdz")) { const ok = readFileSync(plik, "utf8") === kod; console.log(ok ? "wątek piłki aktualny" : "✗ pilkaWorkerKod.ts nieaktualny — uruchom buduj_worker.mjs"); process.exit(ok ? 0 : 1); }
writeFileSync(plik, kod); console.log(`zapisano ${(kod.length / 1024).toFixed(0)} KB`);
