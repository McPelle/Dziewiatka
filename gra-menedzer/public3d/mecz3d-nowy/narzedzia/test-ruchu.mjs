#!/usr/bin/env node
// node narzedzia/test-ruchu.mjs [--zgodnosc] [--odczyt] [--skladanie [--ile=10000]] [--czas] — mechanizm ruchu (silnik/ruch) bez przeglądarki: te same akcje z klipu studia i z póz liczonych na żywo.
import { createRequire } from "node:module"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url"; import { GRA, MOJE, wtyczka } from "./wtyczka.mjs";
const plik = path.join(os.tmpdir(), `test-ruchu-${process.pid}.mjs`), jest = (n) => process.argv.includes(`--${n}`); process.on("exit", () => fs.rmSync(plik, { force: true }));
await createRequire(GRA + "/package.json")("esbuild").build({ entryPoints: [path.join(MOJE, "narzedzia/test-ruchu-wejscie.ts")], bundle: true, outfile: plik, format: "esm", platform: "node", plugins: [wtyczka], nodePaths: [GRA + "/node_modules"], logLevel: "error" }); const t = await import(pathToFileURL(plik).href);
const model = Buffer.from(/PILKARZ_GLB\s*=\s*["`]([^"`]+)/.exec(fs.readFileSync(path.join(GRA, "src/ui/three/modelPilkarza.ts"), "utf8"))[1], "base64"), studio = fs.readFileSync(path.join(GRA, "public3d/ruch-studio-73f18b24b1.glb"));
let zle = 0; const pisz = (L) => { console.log(L.join("\n")); zle += L.filter((q) => q[0] === "✗").length; };
if (jest("zgodnosc") || process.argv.length < 3) pisz(t.zgodnosc(new Uint8Array(model), new Uint8Array(studio)));
if (jest("odczyt") || process.argv.length < 3) pisz(t.odczyt(new Uint8Array(model), new Uint8Array(studio)));
if (jest("skladanie") || process.argv.length < 3) pisz(t.skladanie(Number(process.argv.find((a) => a.startsWith("--ile="))?.slice(6) ?? 10000)));
if (jest("czas") || process.argv.length < 3) console.log(t.czas(new Uint8Array(model)));
process.exit(zle ? 1 : 0);
