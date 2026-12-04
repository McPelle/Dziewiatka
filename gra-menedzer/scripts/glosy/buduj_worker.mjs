// Pakuje worker głosów (src/ui/glosy/worker.ts + fonetyka, generator, DSP) w jeden skrypt i zapisuje jako tekst do
// src/ui/glosy/workerKod.ts — silnik tworzy z niego Web Workera przez Blob URL (bez osobnego pliku w buildzie Expo).
// Uruchom po każdej zmianie fonetyki/DSP/generatora:  node scripts/glosy/buduj_worker.mjs
import { build } from "esbuild";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const kat = join(dirname(fileURLToPath(import.meta.url)), "../../src/ui/glosy");
const r = await build({ entryPoints: [join(kat, "worker.ts")], bundle: true, format: "iife", minify: true, target: "es2020", write: false, platform: "browser", logLevel: "error" });
const kod = r.outputFiles[0].text;
writeFileSync(join(kat, "workerKod.ts"), `// PLIK GENEROWANY — nie edytuj. Źródło: worker.ts + fonetyka/generator/DSP; przebuduj: node scripts/glosy/buduj_worker.mjs\n/* eslint-disable */\nexport const KOD_WORKERA_GLOSOW: string = ${JSON.stringify(kod)};\n`);
console.log(`workerKod.ts (głosy): ${(kod.length / 1024).toFixed(1)} KB`);
