#!/usr/bin/env node
// Buduje stronę meczu do folderu gra/ (poza repo): nasza scena i ekran meczu z src/ + nowy silnik. node narzedzia/buduj.mjs [--szybko]
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
import { GRA, MOJE, wtyczka } from "./wtyczka.mjs";
const esbuild = createRequire(GRA + "/package.json")("esbuild");
const wyj = path.join(MOJE, process.env.MECZ_GRA ?? "gra"); /* MECZ_GRA=gra-proba — druga kopia, gdy na pierwszej trwa nagranie (ta sama zmienna przy uruchamianiu testu) */ fs.rmSync(wyj, { recursive: true, force: true });
const t = Date.now();
const r = await esbuild.build({ entryPoints: [path.join(MOJE, "strona/gra.tsx")], bundle: true, splitting: true, format: "esm", outdir: wyj, publicPath: "@@", write: false, plugins: [wtyczka], nodePaths: [GRA + "/node_modules"], metafile: true,
  loader: { ".png": "file", ".webp": "file", ".jpg": "file", ".ttf": "file", ".glb": "file", ".mp3": "file", ".ogg": "file" }, assetNames: "a/[name]-[hash]", chunkNames: "k/[name]-[hash]",
  define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, minify: !process.argv.includes("--szybko"), jsx: "automatic", charset: "ascii", /* jeden znak spoza Latin-1 (ł, ą…) podwaja plik w pamięci przeglądarki: 2 B na znak — polskie litery idą jako \uXXXX */ logLevel: "error", target: "es2022",
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
// kod: importy względem modułu; zasoby: względem strony gry (<base>) — działa też w podkatalogu (GitHub Pages)
for (const f of r.outputFiles) { const wzg = path.relative(wyj, f.path), wK = wzg.startsWith("k/"); fs.mkdirSync(path.dirname(f.path), { recursive: true });
  fs.writeFileSync(f.path, f.path.endsWith(".js") ? f.text.replaceAll('"@@/k/', wK ? '"./' : '"./k/').replaceAll('"@@/gra.js"', wK ? '"../gra.js"' : '"./gra.js"').replaceAll("@@/a/", "3d/mecz3d-nowy/gra/a/").replace(/[^\x00-\x7f]/g, (z) => "\\u" + z.charCodeAt(0).toString(16).padStart(4, "0")) /* także w szablonach (shadery), których esbuild nie zamienia */ : f.contents); }
const w = Object.entries(r.metafile.outputs), mb = (f) => (w.filter(([k]) => f(k)).reduce((a, [, v]) => a + v.bytes, 0) / 1048576).toFixed(1);
const start = new Set(); const dolicz = (k) => { if (start.has(k)) return; start.add(k); for (const i of r.metafile.outputs[k].imports) if (i.kind === "import-statement" && r.metafile.outputs[i.path]) dolicz(i.path); }; dolicz(w.find(([k]) => k.endsWith("/gra.js"))[0]);
console.log(`zbudowano w ${Date.now() - t} ms · kod ${mb((k) => k.endsWith(".js"))} MB (start ${mb((k) => start.has(k))} MB) · zasoby ${mb((k) => !k.endsWith(".js"))} MB · plików ${w.length}`);
// --sklad: z czego składa się kod potrzebny od razu (największe pliki źródłowe)
if (process.argv.includes("--sklad")) { const s = {}; for (const k of start) for (const [p, v] of Object.entries(r.metafile.outputs[k].inputs)) s[p] = (s[p] ?? 0) + v.bytesInOutput; const nowe = Object.entries(s).filter(([p]) => /mecz3d-nowy/.test(path.resolve(p))).reduce((a, [, b]) => a + b, 0); console.log(`własny kod nowego meczu: ${(nowe / 1048576).toFixed(2)} MB, reszta to zasoby i dane gry`); for (const [p, b] of Object.entries(s).sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log((b / 1048576).toFixed(2).padStart(7), "MB", path.relative(GRA, path.resolve(p))); }
