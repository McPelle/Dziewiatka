#!/usr/bin/env node
// node narzedzia/test-obiektow.mjs — hale i areny wszystkich drużyn z lig gry: każda inna, stała i zgodna z Przepisem 1 (futsal 2025/26, plaża 2024/25).
import { createRequire } from "node:module"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { GRA, MOJE, wtyczka } from "./wtyczka.mjs";
const plik = path.join(os.tmpdir(), `obiekty-${process.pid}.mjs`); process.on("exit", () => fs.rmSync(plik, { force: true }));
await createRequire(GRA + "/package.json")("esbuild").build({ entryPoints: [path.join(MOJE, "narzedzia/test-obiektow-wejscie.ts")], bundle: true, outfile: plik, format: "esm", platform: "node", plugins: [wtyczka], nodePaths: [GRA + "/node_modules"], logLevel: "error", loader: { ".png": "empty", ".webp": "empty", ".jpg": "empty", ".glb": "empty", ".mp3": "empty" }, banner: { js: 'import { createRequire as __cr220 } from "node:module"; const require = __cr220(import.meta.url);' } });
const T = await import(pathToFileURL(plik).href), L = process.argv.find((a) => a.startsWith("--lista="))?.slice(8); if (L) { console.log((await T.lista(L)).join("\n")); process.exit(0); } // --lista=plaza|futsal: drużyna, miejscowość, obiekt, województwo, miejsca
const w = await T.obiekty(); console.log(w.join("\n")); process.exit(w.some((q) => q[0] === "✗") ? 1 : 0);
