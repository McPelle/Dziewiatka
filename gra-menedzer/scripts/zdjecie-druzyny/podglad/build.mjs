// Paczka podglądu zdjęcia 3D (esbuild, bez expo export): node build.mjs → $ZDJECIE_TMP/out/harness.js + index.html
import path from "node:path"; import fs from "node:fs"; import os from "node:os"; import { fileURLToPath } from "node:url";
const TU = path.dirname(fileURLToPath(import.meta.url)), G = path.resolve(TU, "../../..");
const OUT = process.env.ZDJECIE_TMP || path.join(os.tmpdir(), "zdjecie-druzyny");
fs.mkdirSync(OUT + "/out", { recursive: true });
fs.writeFileSync(OUT + "/index.html", '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111"><script src="out/harness.js"></script>');
const esbuild = await import(G + "/node_modules/esbuild/lib/main.js");
const stub = { name: "stub", setup(b) {
  b.onResolve({ filter: /^react-native$/ }, () => ({ path: G + "/node_modules/react-native-web/dist/cjs/index.js" }));
  b.onResolve({ filter: /assets-registry\/registry$/ }, () => ({ path: "reg", namespace: "stub" }));
  b.onResolve({ filter: /\/naszywkiObraz$/ }, () => ({ path: "nasz", namespace: "stub" }));
  b.onResolve({ filter: /data\/herby$/ }, () => ({ path: "herby", namespace: "stub" }));
  b.onLoad({ filter: /.*/, namespace: "stub" }, (a) => ({ contents: a.path === "nasz" ? "export function strojMeczu() { throw new Error('stub'); }" : a.path === "herby" ? "export const HERBY = {};" : "export const getAssetByID = () => null; export const registerAsset = () => 0;", loader: "js" }));
} };
await esbuild.build({ entryPoints: [path.join(TU, "harness.ts")], bundle: true, outfile: OUT + "/out/harness.js", format: "iife", plugins: [stub], nodePaths: [G + "/node_modules"],
  loader: { ".png": "dataurl", ".webp": "dataurl", ".jpg": "dataurl", ".ttf": "dataurl", ".glb": "dataurl" }, define: { "process.env.NODE_ENV": '"production"', __DEV__: "false", global: "window" }, jsx: "automatic", logLevel: "warning", minify: true,
  resolveExtensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js", ".mjs", ".json"], mainFields: ["browser", "module", "main"] });
console.log("ok", OUT);
