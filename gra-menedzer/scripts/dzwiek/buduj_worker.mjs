// Pakuje worker syntezy (src/ui/dzwiek/worker.ts + cały DSP) w jeden skrypt i zapisuje jako tekst do
// src/ui/dzwiek/workerKod.ts — silnik tworzy z niego Web Workera przez Blob URL (bez osobnego pliku w buildzie Expo).
// Uruchom po każdej zmianie DSP:  node scripts/dzwiek/buduj_worker.mjs
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const kat = join(dirname(fileURLToPath(import.meta.url)), "../../src/ui/dzwiek");
const r = await build({ entryPoints: [join(kat, "worker.ts")], bundle: true, format: "iife", minify: true, target: "es2019", write: false, platform: "browser" });
const kod = r.outputFiles[0].text;
writeFileSync(join(kat, "workerKod.ts"), `// PLIK GENEROWANY — nie edytuj. Źródło: worker.ts + DSP; przebuduj: node scripts/dzwiek/buduj_worker.mjs\n/* eslint-disable */\nexport const KOD_WORKERA: string = ${JSON.stringify(kod)};\n`);
console.log(`workerKod.ts: ${(kod.length / 1024).toFixed(1)} KB`);
